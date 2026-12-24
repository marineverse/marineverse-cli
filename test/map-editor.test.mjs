import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../dist/cli.js';
import { MarineVerseClient } from '../dist/client.js';
import { Auth } from '../dist/auth.js';
import { CLIENT_NAME } from '../dist/version.js';
import { setEnvironment } from '../dist/config.js';
import { countPoints, joinRings, mapFileText, polygonAreaKm2, readMapFile, simplifyPolygon, waterAreas, waterFeature } from '../dist/map-editor-geometry.js';

const storage = process.platform === 'win32' ? 'keyring' : 'file';
const originalFetch = globalThis.fetch;
const inheritedEnvironment = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.startsWith('MARINEVERSE_')));
const square = (w, s, size) => [[w, s], [w + size, s], [w + size, s + size], [w, s + size], [w, s]].map(p => p.map(v => Number(v.toFixed(6))));
const birdham = { type: 'Feature', id: '11111111-2222-3333-4444-555555555555', geometry: { type: 'Point', coordinates: [-0.833395, 50.807738] },
  properties: { layer: 'mark', version: 'v1', name: 'Birdham [[[a],[b', type: 'beacon_lateral', category: 'starboard', colour: 'green', lights: [{ number: 1, colour: 'green', character: 'Fl', period: '5' }] } };
const itchenor = { type: 'Feature', id: '11111111-2222-3333-4444-666666666666', geometry: { type: 'Point', coordinates: [-0.866, 50.806] },
  properties: { layer: 'port', version: 'p1', name: 'Itchenor', type: 'anchorage', rank: 9 } };
const land = { type: 'Feature', id: 'land/1', properties: { layer: 'land' }, geometry: { type: 'Polygon', coordinates: [square(-0.83, 50.8, 0.01)] } };
const marina = { type: 'Feature', properties: { layer: 'open-water', origin: 'drawn', name: 'Marina' }, geometry: { type: 'Polygon', coordinates: [square(-0.82, 50.8, 0.002)] } };
const collection = (...features) => ({ type: 'FeatureCollection', features });
const status = { admin: false, permissions: [{ level: 'apply', kinds: ['seamark', 'port'], whole_world: false, region: { type: 'MultiPolygon', coordinates: [[square(-1, 50.7, 0.5)]] } }],
  limits: { items_out: 500, marks: 100, ports: 25, water_polygons: 500, range_km: 12.5, land_splits_out: 4000, land_points_out: 400000, upload_bytes: 5000000, waiting: 20, applying: 3,
    direct_water: { area_km2: 5, points: 1000, across_km: 15, splits: 250, touched_points: 200000 } }, mark_types: ['light_major', 'beacon_lateral'] };

// A pretend map editor, answering as the server will. lose: what happens to the next submissions:
// 'before' it is saved or 'after' it, the connection breaks.
// hold: { preview, saving, answering, cancel }: what the next such step waits for.
let server, directory, work, requests, submissions, cancelled, lose, answers, overpass, hold;
const preview = {
  preview_token: 'signed-token', can_apply: true, review_reasons: [],
  items: [{ index: 0, layer: 'mark', id: birdham.id, title: 'Birdham', operation: 'update', errors: [], warnings: [], changes: [{ field: 'name', before: 'Birdham', after: 'Birdham Pool' }] }],
  water: null, errors: [],
};
const saved = body => ({ submission_uuid: body.submission_uuid, state: body.apply ? 'applying' : 'pending', title: { marks: 1, ports: 0, water: 0, name: 'Birdham', operation: 'update' },
  counts: { pending: 0, applying: 1, applied: 0, failed: 0 }, at: [-0.83, 50.8], reason: body.reason, review_note: null, created_at: '2026-12-22T10:00:00Z', finished_at: null,
  can_undo: false, can_withdraw: !body.apply, undoes: null });

before(async () => {
  for (const key of Object.keys(inheritedEnvironment)) delete process.env[key];
  directory = await mkdtemp(join(tmpdir(), 'marineverse-map-'));
  process.env.MARINEVERSE_CONFIG_DIR = join(directory, 'config');
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    if (url.hostname === 'overpass-api.de') return overpass(url, options); // never contacted for real
    assert.equal(url.hostname, '127.0.0.1', 'Tests must not contact other services');
    return originalFetch(input, options);
  };
  server = createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    const body = text && JSON.parse(text);
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace('/api/v3/globe/', '');
    requests.push({ method: req.method, path, query: url.searchParams, body, authorization: req.headers.authorization });
    const send = (code, value) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value)); };
    const wait = async step => { const held = hold[step]; delete hold[step]; await held; };
    if (answers[path]) return send(...answers[path]);
    if (path === 'map-editor') return send(200, status);
    if (path === 'map-editor/items') return send(200, collection(...(url.searchParams.get('kinds').includes('seamark') ? [birdham] : []), ...(url.searchParams.get('kinds').includes('port') ? [itchenor] : [])));
    if (path === 'map-editor/land') return send(200, collection(land));
    if (path === 'map-edits/preview') { await wait('preview'); return send(200, preview); }
    if (path === 'map-edits' && req.method === 'POST') {
      const how = lose.shift();
      if (how === 'before') return req.socket.destroy();
      await wait('saving');
      if (cancelled.has(body.submission_uuid)) return send(409, { errors: [{ code: 'cancelled' }] });
      const known = submissions.get(body.submission_uuid);
      if (!known) submissions.set(body.submission_uuid, saved(body));
      if (how === 'after') return req.socket.destroy();
      await wait('answering');
      return send(known ? 200 : 201, submissions.get(body.submission_uuid));
    }
    if (path === 'map-edits') return send(200, { submissions: [...submissions.values()], page: 1, pages: 1 });
    const [, uuid, action] = path.split('/');
    const submission = submissions.get(uuid);
    if (action === 'cancel') {
      await wait('cancel');
      if (!submission) cancelled.add(uuid);
      return send(200, submission ? { arrived: true, submission } : { arrived: false });
    }
    if (!submission) return send(404, {});
    if (action) submission.state = { withdraw: 'withdrawn', undo: 'undoing' }[action];
    return send(200, submission);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  await setEnvironment('test', `http://127.0.0.1:${server.address().port}`, 'https://www.marineverse.com', 'test-client');
});
beforeEach(async () => {
  requests = []; submissions = new Map(); cancelled = new Set(); lose = []; answers = {}; hold = {};
  overpass = () => assert.fail('No OpenStreetMap search expected');
  work = await mkdtemp(join(directory, 'work-'));
  await signedIn();
});
after(async () => {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  await rm(directory, { recursive: true, force: true });
  delete process.env.MARINEVERSE_CONFIG_DIR;
  Object.assign(process.env, inheritedEnvironment);
  globalThis.fetch = originalFetch;
});

async function signedIn(scopes = ['public', 'globe_read', 'globe_write', 'globe_map_write'], userUuid = 'user-key') {
  const auth = new Auth({ name: 'test', apiUrl: `http://127.0.0.1:${server.address().port}`, webUrl: 'https://www.marineverse.com', clientId: 'test-client' });
  await auth.credentials.lock(() => auth.credentials.write({ userUuid, accessToken: 'access', refreshToken: 'refresh', scopes, expiresAt: Date.now() + 7200_000 }, storage));
}
async function editor(...args) {
  let stdout = '', stderr = '';
  const code = await run(['node', 'marineverse', 'globe', 'map', 'editor', ...args], { client: env => new MarineVerseClient(env), stdout: s => stdout += s, stderr: s => stderr += s });
  return { code, stdout, stderr, json: () => JSON.parse(stdout) };
}
async function file(content, name = 'edit.geojson') {
  const path = join(work, name);
  await writeFile(path, typeof content === 'string' ? content : JSON.stringify(content));
  return path;
}
const sends = () => requests.filter(r => r.path === 'map-edits' && r.method === 'POST');
const reason = ['--reason', 'I berth here'];

test('status shows what may be edited, where, and the limits; without a permission it says how to ask', async () => {
  const result = await editor('status');
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Apply changes to marks, ports, in:\n {4}latitude 50\.700 to 51\.200, longitude -1\.000 to -0\.500/);
  assert.match(result.stdout, /12\.5 km range[\s\S]*100 marks, 25 ports[\s\S]*light_major/);
  assert.equal(requests[0].authorization, 'Bearer access');
  assert.deepEqual((await editor('status', '--json')).json().data.map_editor, status);
  answers['map-editor'] = [200, { ...status, permissions: [{ level: 'apply', kinds: ['land'], whole_world: true, region: null }], admin: true }];
  assert.match((await editor('status')).stdout, /as an admin\n {2}Apply changes to water and land, in:\n {4}everywhere/);
  answers['map-editor'] = [200, { ...status, permissions: [] }];
  assert.match((await editor('status')).stdout, /You aren't a map editor yet.*#globe-beta/);
});

test('an old session is asked to log in again, only here', async () => {
  await signedIn(['public', 'globe_read', 'globe_write']);
  const path = await file(collection(birdham));
  for (const args of [['status'], ['export', '--near', '50.8,-0.82', '--range', '2', '--out', join(work, 'out.geojson')], ['preview', path], ['apply', path, ...reason], ['edits', 'list']]) {
    const result = await editor(...args);
    assert.equal(result.code, 3);
    assert.match(result.stderr, /marineverse login again/);
  }
  assert.equal(requests.length, 0);
  // The server can know better than the saved session
  await signedIn();
  answers['map-editor'] = [403, { errors: [{ code: 'missing_scope' }] }];
  const result = await editor('status', '--json');
  assert.equal(result.code, 3);
  assert.match(result.json().error.message, /marineverse login again/);
  answers['map-editor/items'] = [403, { errors: [{ code: 'not_an_editor' }] }];
  const refused = await editor('export', '--near', '50.8,-0.82', '--range', '2', '--out', join(work, 'out.geojson'));
  assert.equal(refused.code, 4);
  assert.match(refused.stderr, /aren't a map editor yet/);
});

test('open prints the website address without asking the API', async () => {
  assert.equal((await editor('open', '--no-browser')).stdout, 'https://www.marineverse.com/globe/map/editor\n');
  assert.equal(requests.length, 0);
});

test('export saves marks, ports and land around a place, also at negative latitudes, and reads back unchanged', async () => {
  const out = join(work, 'all.geojson');
  const result = await editor('export', '--near', '-36.84,174.76', '--range', '2', '--out', out);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Saved 1 mark, 1 port, 1 land area in/);
  const box = requests[0].query.get('bbox').split(',').map(Number);
  assert.ok(box[0] < 174.76 && box[2] > 174.76 && box[1] < -36.84 && box[3] > -36.84);
  assert.ok(Math.abs((box[3] - box[1]) * 111.32 - 4) < 0.001 && Math.abs((box[2] - box[0]) * 111.32 * Math.cos(36.84 * Math.PI / 180) - 4) < 0.001);
  assert.equal(requests[0].query.get('kinds'), 'seamark,port');
  const text = await readFile(out, 'utf8');
  assert.deepEqual(JSON.parse(text).features, [birdham, itchenor, land]);
  assert.ok(text.split('\n').length > 7); // one point per line
  const only = join(work, 'ports.geojson');
  requests = [];
  assert.deepEqual((await editor('export', '--near=50.80, -0.82', '--range', '12.5', '--only', 'ports', '--out', only, '--json')).json().data.map_file.ports, 1);
  assert.deepEqual(requests.map(r => [r.path, r.query.get('kinds')]), [['map-editor/items', 'port']]);
});

test('export needs a place and a range within the limits, never overwrites, and leaves no partial file', async () => {
  const out = join(work, 'out.geojson');
  const place = ['--near', '50.80,-0.82'], range = ['--range', '2'], to = ['--out', out];
  for (const args of [[...range, ...to], [...place, ...to], [...place, ...range], ['--near', '50.80', ...range, ...to], ['--near', '91,0', ...range, ...to], ['--near', ',1', ...range, ...to], ['--near', '1,2,3', ...range, ...to],
    [...place, '--range', '12.6', ...to], [...place, '--range', '0', ...to], [...place, '--range', 'far', ...to], ['--near', '-17,179.99', ...range, ...to], [...place, ...range, ...to, '--only', 'marks,water']]) {
    assert.equal((await editor('export', ...args)).code, 2, args.join(' '));
  }
  const existing = await file('mine', 'mine.geojson');
  const refused = await editor('export', ...place, ...range, '--out', existing);
  assert.equal(refused.code, 2);
  assert.match(refused.stderr, /exists already/);
  assert.equal(await readFile(existing, 'utf8'), 'mine');
  assert.equal(requests.length, 0);
  answers['map-editor/land'] = [422, { errors: [{ code: 'too_many_splits', detail: { count: 5210, limit: 4000 } }] }];
  const large = await editor('export', ...place, ...range, ...to);
  assert.equal(large.code, 6);
  assert.match(large.stderr, /too many pieces \(5,210, the most is 4,000\)\. Use a smaller range/);
  assert.deepEqual(await readdir(work), ['mine.geojson']);
});

test('find-water asks OpenStreetMap once, without a login, and saves areas that can be previewed', async () => {
  await signedIn([]);
  const calls = [];
  const way = (id, name, ring) => ({ type: 'way', id, tags: { natural: 'water', name }, geometry: ring.map(([lon, lat]) => ({ lon, lat })) });
  overpass = async (url, options) => {
    calls.push(options);
    return Response.json({ elements: [way(1, 'Pond', square(-0.82, 50.8, 0.001)), way(2, 'Marina', square(-0.825, 50.8, 0.004)), way(3, 'Creek', square(-0.82, 50.8, 0.001).slice(0, 3))] });
  };
  const out = join(work, 'water.geojson');
  const result = await editor('find-water', '--near', '50.80,-0.82', '--range', '2', '--simplify', '3', '--out', out);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Saved 2 water areas[\s\S]*OpenStreetMap contributors[\s\S]*Marina[\s\S]*Pond/);
  assert.equal(calls.length, 1);
  assert.match(calls[0].body.get('data'), /way\["natural"="water"\]\(50\.78203,-0\.84843,50\.81797,-0\.79157\);/);
  const headers = new Headers(calls[0].headers);
  assert.match(headers.get('User-Agent'), new RegExp(`^${CLIENT_NAME}/[\\d.]+$`));
  assert.equal(headers.get('Authorization'), null);
  assert.deepEqual(readMapFile(await readFile(out, 'utf8')).features.map(f => f.properties), ['Marina', 'Pond'].map(name => ({ layer: 'open-water', origin: 'found', name })));
  assert.equal(requests.length, 0);
});

test('a busy or incomplete OpenStreetMap answer is an error, tried once, and leaves no file', async () => {
  let calls = 0;
  const search = ['find-water', '--near', '50.80,-0.82', '--range', '2', '--out', join(work, 'water.geojson')];
  for (const answer of [() => new Response('busy', { status: 504 }), () => new Response('<html>'), () => { throw new Error('offline'); },
    () => Response.json({ elements: [], remark: 'runtime error: Query timed out' })]) {
    overpass = async () => { calls += 1; return answer(); };
    const result = await editor(...search);
    assert.equal(result.code, 7);
    assert.match(result.stderr, /busy or can't be reached/);
  }
  assert.equal(calls, 4);
  overpass = async () => Response.json({ elements: [] });
  assert.equal((await editor(...search)).code, 5);
  assert.equal((await editor(...search, '--simplify', '21')).code, 2);
  assert.deepEqual(await readdir(work), []);
});

test('preview sends marks, ports and water with their versions, not land, and sums up the answer', async () => {
  const path = await file(collection(land, { ...birdham, properties: { ...birdham.properties, name: 'Birdham Pool' } }, itchenor, marina));
  answers['map-edits/preview'] = [200, { ...preview, can_apply: false, review_reasons: [{ code: 'over_limit' }],
    items: [{ ...preview.items[0], warnings: [{ code: 'port_nearby', detail: { name: 'Itchenor', distance_m: 2900 } }, { code: 'brand_new' }],
      changes: [...preview.items[0].changes, { field: 'position', before: [-0.8, 50.8], after: [-0.81, 50.8] }, { field: 'lights', before: null, after: [{ colour: 'green', character: 'Fl', period: '5' }] }] },
    { ...preview.items[0], index: 1, layer: 'port', title: 'Itchenor', changes: [] }],
    water: { errors: [], warnings: [{ code: 'not_connected' }], size: { area_km2: 0.12, points: 101, across_km: 0.7, splits: 2 }, removed_km2: 0.11, removed: { type: 'MultiPolygon', coordinates: [[square(5, 5, 1)]] } } }];
  const result = await editor('preview', path);
  assert.equal(result.code, 0, result.stderr);
  const { features } = requests[0].body;
  assert.deepEqual(features.map(f => [f.properties.layer, f.properties.version]), [['mark', 'v1'], ['port', 'p1'], ['open-water', undefined]]);
  assert.deepEqual(features[2], marina);
  assert.match(result.stdout, /Change Birdham \(mark, features\[1\]\): name "Birdham" → "Birdham Pool"; position 50\.80000, -0\.80000 → 50\.80000, -0\.81000; lights unknown → green Fl 5s/);
  assert.match(result.stdout, /Open water: 0\.12 km², 101 points, 0\.7 km across, touching 2 pieces of land\n.*becomes water: 0\.11 km²\n.*Connected to the sea: no/);
  assert.match(result.stdout, /Unchanged: 1 mark or port\nNot used: 1 land area/);
  assert.match(result.stdout, /Itchenor is 2,900 m away[\s\S]*Check this carefully before you go on\. \(brand_new\)[\s\S]*boats can't sail in/);
  assert.match(result.stdout, /Needs review\. This is larger than you can apply yourself/);
  const data = (await editor('preview', path, '--json')).json().data.preview;
  assert.equal(data.items[0].index, 1);
  assert.equal(data.water.connected, false);
  assert.doesNotMatch(JSON.stringify(data), /signed-token|MultiPolygon/);
  assert.equal(sends().length, 0);
});

test('new land is sent as such, and the preview says what becomes land', async () => {
  const path = await file(collection(land, { ...marina, properties: { ...marina.properties, layer: 'new-land', name: 'Pier' } }));
  const newLand = { errors: [], warnings: [], size: { area_km2: 0.12, points: 4, across_km: 0.7, splits: 1 }, added_km2: 0.06, added: { type: 'MultiPolygon', coordinates: [[square(5, 5, 1)]] } };
  answers['map-edits/preview'] = [200, { ...preview, items: [], new_land: newLand }];
  const result = await editor('preview', path);
  assert.deepEqual(requests[0].body.features.map(f => f.properties), [{ layer: 'new-land', origin: 'drawn', name: 'Pier' }]);
  assert.match(result.stdout, /What will change\n {2}New land: 0\.12 km², 4 points, 0\.7 km across, touching 1 piece of land\n {4}Water that becomes land: 0\.06 km²\n/);
  assert.doesNotMatch((await editor('preview', path, '--json')).stdout, /MultiPolygon/);
  answers['map-edits/preview'] = [200, { ...preview, preview_token: null, can_apply: false, items: [], new_land: { ...newLand, errors: [{ code: 'boats_in_area' }] } }];
  const refused = await editor('preview', path);
  assert.equal(refused.code, 6);
  assert.match(refused.stdout, /New land: There are boats in this area/);
});

test('problems are named with their place in the file, and stop preview, apply and submit', async () => {
  const path = await file(collection(land, birdham));
  answers['map-edits/preview'] = [200, { ...preview, preview_token: null, can_apply: false, items: [{ ...preview.items[0], errors: [{ code: 'no_version' }], changes: [] }] }];
  for (const args of [['preview', path], ['apply', path, ...reason], ['submit', path, ...reason]]) {
    const result = await editor(...args);
    assert.equal(result.code, 6);
    assert.match(result.stdout, /Problems\n {2}Birdham \(mark, features\[1\]\): The "version" is missing/);
    assert.match(result.stderr, /can't be sent/);
    const { error } = (await editor(...args, '--json')).json(); // one object
    assert.deepEqual([error.problems[0].code, error.problems[0].index, error.problems[0].title], ['no_version', 1, 'Birdham']);
  }
  answers['map-edits/preview'] = [422, { errors: [{ code: 'too_many_marks', detail: { count: 101, limit: 100 } }, { code: 'unknown_layer', index: 0 }] }];
  const refused = await editor('preview', path);
  assert.equal(refused.code, 6);
  assert.match(refused.stderr, /too many marks at once \(101, the most is 100\)\. features\[1\]: "layer"/);
  assert.equal(sends().length, 0);
});

test('files that cannot be sent are refused before asking the server', async () => {
  const layer = (value, geometry = marina.geometry) => ({ type: 'Feature', properties: { layer: value }, geometry });
  for (const [content, message] of [['{', /isn't valid GeoJSON/], [collection(land), /no marks, ports, open water or new land/], [collection(marina, layer('water')), /features\[1\].*"layer" should be/],
    [collection(layer('open-water', { type: 'Polygon', coordinates: [square(500, 5, 1)] })), /longitude and latitude/],
    [collection({ ...birdham, properties: { ...birdham.properties, name: 'x'.repeat(5_000_001) } }), /over 5 MB/]]) {
    const result = await editor('preview', await file(content));
    assert.equal(result.code, 6);
    assert.match(result.stderr, message);
  }
  assert.equal((await editor('preview', join(work, 'missing.geojson'))).code, 2);
  assert.equal(requests.length, 0);
});

test('apply shows the changes, then sends exactly what was previewed with its token', async () => {
  const path = await file(collection(birdham, land));
  const result = await editor('apply', path, '--reason', ' 2026 harbour guide, page 12 ');
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /What will change[\s\S]*Within your limits[\s\S]*Change Birdham · Being applied[\s\S]*edits show/);
  assert.deepEqual(requests.map(r => r.path), ['map-edits/preview', 'map-edits']);
  const [{ body }] = sends();
  assert.deepEqual({ ...body, submission_uuid: '' }, { submission_uuid: '', apply: true, reason: '2026 harbour guide, page 12', features: requests[0].body.features, preview_token: 'signed-token' });
  const sent = await editor('submit', path, ...reason, '--json');
  assert.equal(sent.json().data.submission.state, 'pending');
  assert.ok(sent.json().data.preview.items.length);
  assert.equal(sends()[1].body.apply, false);
  assert.notEqual(sends()[1].body.submission_uuid, body.submission_uuid);
  for (const bad of [[], ['--reason', ' '], ['--reason', 'x'.repeat(1001)]]) assert.equal((await editor('apply', path, ...bad)).code, 2);
  assert.equal(sends().length, 2);
});

test('apply without the right to apply says to use submit, and sends nothing', async () => {
  answers['map-edits/preview'] = [200, { ...preview, can_apply: false, review_reasons: [{ code: 'suggest_only' }] }];
  const result = await editor('apply', await file(collection(birdham)), ...reason);
  assert.equal(result.code, 4);
  assert.match(result.stderr, /nothing was sent[\s\S]*editor submit/);
  assert.equal(sends().length, 0);
});

test('a lost answer is settled with the same submission, once', async () => {
  const path = await file(collection(birdham));
  for (const how of ['before', 'after']) {
    submissions.clear(); requests = []; lose = [how];
    const result = await editor('apply', path, ...reason);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(submissions.size, 1);
    assert.equal(sends().length, 2);
    assert.deepEqual(sends()[0].body, sends()[1].body);
  }
});

test('after two lost answers the same command first asks what became of it, and never sends it twice', async () => {
  const path = await file(collection(birdham));
  lose = ['after', 'after'];
  const unknown = await editor('apply', path, ...reason);
  assert.equal(unknown.code, 7);
  assert.match(unknown.stderr, /NO_ANSWER.*Run exactly the same command again/);
  requests = [];
  const again = await editor('apply', path, ...reason, '--json');
  assert.equal(again.code, 0, again.stdout);
  assert.equal(again.json().data.already_sent, true);
  assert.deepEqual(requests.map(r => r.path.split('/').at(-1)), ['cancel']);
  assert.equal(submissions.size, 1);

  submissions.clear(); lose = ['before', 'before'];
  assert.equal((await editor('apply', path, ...reason)).code, 7);
  const [{ body: late }] = sends();
  requests = [];
  const sent = await editor('apply', path, ...reason);
  assert.equal(sent.code, 0, sent.stderr);
  assert.match(sent.stderr, /didn't arrive, and can't any more/);
  assert.ok(cancelled.has(late.submission_uuid)); // so the late request is refused
  assert.equal(submissions.size, 1);

  // Changed since: the earlier one is named, and the new version is sent
  submissions.clear(); lose = ['after', 'after'];
  assert.equal((await editor('apply', path, ...reason)).code, 7);
  await file(collection({ ...birdham, properties: { ...birdham.properties, name: 'New' } }));
  const changed = await editor('apply', path, ...reason);
  assert.match(changed.stderr, /earlier version of this file did arrive/);
  assert.equal(submissions.size, 2);
});

test('a clear refusal is final: said in words, and not asked about later', async () => {
  const path = await file(collection(birdham));
  for (const [answer, code, message] of [[[409, { errors: [{ code: 'changed_since' }] }], 6, /Something changed on the map since the preview/],
    [[429, { errors: [{ code: 'too_many_waiting', detail: { limit: 20 } }] }], 7, /too many edits waiting for review \(the most is 20\)/]]) {
    answers['map-edits'] = answer;
    const result = await editor('submit', path, ...reason);
    assert.equal(result.code, code);
    assert.match(result.stderr, message);
  }
  assert.equal(sends().length, 2);
  answers = {}; requests = [];
  assert.equal((await editor('submit', path, ...reason)).code, 0);
  assert.deepEqual(requests.map(r => r.path), ['map-edits/preview', 'map-edits']);
});

// ---- Two runs of one file: real processes, as they share nothing but the settings folder ----

function start(...args) {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../bin/marineverse.js', import.meta.url)), 'globe', 'map', 'editor', ...args], { env: { ...process.env, MARINEVERSE_CONFIG_DIR: join(directory, 'config') } });
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => stdout += chunk);
  child.stderr.on('data', chunk => stderr += chunk);
  return { kill: () => child.kill('SIGKILL'), done: new Promise(resolve => child.on('close', code => resolve({ code, stdout, stderr }))) };
}
const gate = () => { let open; const held = new Promise(resolve => { open = resolve; }); return { held, open }; };
const arrives = async (path, count = 1) => { while (requests.filter(r => r.path.endsWith(path)).length < count) await new Promise(resolve => setTimeout(resolve, 5)); };
const records = () => readdir(join(directory, 'config', 'map-edits'));

test('two processes at once send a file once', async () => {
  const path = await file(collection(birdham));
  const { held, open } = gate();
  hold.preview = held; // the first to claim the file waits until the other has settled with it
  const runs = [start('submit', path, ...reason), start('submit', path, ...reason)];
  await arrives('/cancel');
  open();
  const results = (await Promise.all(runs.map(run => run.done))).sort((a, b) => a.code - b.code);
  assert.deepEqual(results.map(result => result.code), [0, 6], JSON.stringify(results));
  assert.match(results[1].stderr, /CONFLICT: Another run of this command took over the same file/);
  assert.equal(submissions.size, 1);
  assert.deepEqual(await records(), []);
});

test('a second process while the first waits for its answer: before and after the edit was saved', async () => {
  const path = await file(collection(birdham));
  for (const step of ['saving', 'answering']) {
    submissions.clear(); requests = [];
    const { held, open } = gate();
    hold[step] = held;
    const first = start('submit', path, ...reason);
    await arrives('map-edits');
    if (step === 'answering') while (!submissions.size) await new Promise(resolve => setTimeout(resolve, 5));
    const second = await start('submit', path, ...reason, '--json').done;
    // and a third: the first is still going, so it must not find the file free
    if (step === 'answering') assert.equal(JSON.parse((await start('submit', path, ...reason, '--json').done).stdout).data.already_sent, true);
    open();
    const result = await first.done;
    assert.equal(second.code, 0, second.stdout);
    assert.equal(JSON.parse(second.stdout).data.already_sent, step === 'answering' ? true : undefined);
    assert.equal(result.code, step === 'answering' ? 0 : 6, result.stderr);
    if (step === 'saving') assert.match(result.stderr, /took over the same file/);
    assert.equal(submissions.size, 1);
    assert.deepEqual(await records(), []);
  }
});

test('a run that was killed is settled by the next one, and never blocks the file', async () => {
  const path = await file(collection(birdham));
  for (const step of ['preview', 'saving', 'answering']) {
    submissions.clear(); requests = [];
    const { held, open } = gate();
    hold[step] = held;
    const first = start('submit', path, ...reason);
    await arrives(step === 'preview' ? '/preview' : 'map-edits');
    if (step === 'answering') while (!submissions.size) await new Promise(resolve => setTimeout(resolve, 5));
    first.kill();
    await first.done;
    assert.equal((await records()).length, 1);
    const next = await editor('submit', path, ...reason);
    open();
    assert.equal(next.code, 0, next.stderr);
    assert.match(next.stdout + next.stderr, step === 'answering' ? /arrived already/ : /didn't arrive, and can't any more/);
    await new Promise(resolve => setTimeout(resolve, 20)); // the killed run's request goes on at the server
    assert.equal(submissions.size, 1);
    assert.deepEqual(await records(), []);
  }
});

test('a run without an answer leaves no process id, so a reused one cannot block the file', async () => {
  const path = await file(collection(birdham));
  lose = ['after', 'after'];
  assert.equal((await start('submit', path, ...reason).done).code, 7);
  const [name] = await records();
  assert.equal(JSON.parse(await readFile(join(directory, 'config', 'map-edits', name), 'utf8')).pid, null);
  assert.match((await start('submit', path, ...reason).done).stdout, /arrived already/);
  assert.deepEqual(await records(), []);
  assert.equal((await start('submit', path, ...reason).done).code, 0); // free again, for example after an undo
  assert.equal(submissions.size, 2);
});

test('a file reached through a linked folder is the same file', { skip: process.platform === 'win32' }, async () => {
  const path = await file(collection(birdham));
  const linked = join(directory, 'linked');
  await symlink(work, linked);
  lose = ['after', 'after'];
  assert.equal((await editor('submit', path, ...reason)).code, 7);
  assert.equal((await editor('submit', join(linked, 'edit.geojson'), ...reason, '--json')).json().data.already_sent, true);
  assert.equal(submissions.size, 1);
});

test('of two runs that settle the same lost one, only one sends', async () => {
  const path = await file(collection(birdham));
  lose = ['before', 'before'];
  assert.equal((await editor('submit', path, ...reason)).code, 7);
  requests = [];
  const { held, open } = gate();
  hold.cancel = held;
  const runs = [editor('submit', path, ...reason), editor('submit', path, ...reason)];
  await arrives('/cancel', 2);
  hold.preview = new Promise(resolve => setTimeout(resolve, 100));
  open();
  const results = (await Promise.all(runs)).sort((a, b) => a.code - b.code);
  assert.deepEqual(results.map(result => result.code), [0, 6]);
  assert.match(results[1].stderr, /Another run for the same file just finished or took over/);
  assert.equal(submissions.size, 1);
});

test('apply after a lost submit names that edit instead of claiming success', async () => {
  const path = await file(collection(birdham));
  lose = ['after', 'after'];
  assert.equal((await editor('submit', path, ...reason)).code, 7);
  const result = await editor('apply', path, ...reason);
  assert.equal(result.code, 6);
  const [uuid] = submissions.keys();
  assert.match(result.stderr, new RegExp(`sent with submit: edit ${uuid}, In review\\. Nothing was applied now`));
  assert.equal(submissions.size, 1);
});

test('another account does not touch the record of the first', async () => {
  const path = await file(collection(birdham));
  lose = ['after', 'after'];
  assert.equal((await editor('submit', path, ...reason)).code, 7);
  requests = [];
  await signedIn(undefined, 'other-user');
  assert.equal((await editor('submit', path, ...reason)).code, 0);
  assert.ok(!requests.some(r => r.path.endsWith('/cancel')));
  await signedIn();
  assert.equal((await editor('submit', path, ...reason, '--json')).json().data.already_sent, true);
});

test('a broken record is named, with what to do', async () => {
  const path = await file(collection(birdham));
  lose = ['before', 'before'];
  assert.equal((await editor('submit', path, ...reason)).code, 7);
  const [name] = await records();
  const record = join(directory, 'config', 'map-edits', name);
  for (const content of ['', '{', '{"submission_uuid":"../x","digest":"a","apply":true,"pid":1}']) {
    await writeFile(record, content);
    const result = await editor('submit', path, ...reason);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /MAP_EDIT_RECORD_INVALID.*edits list, then delete the record/);
    assert.ok(result.stderr.includes(name));
  }
  await rm(record);
  assert.equal((await editor('submit', path, ...reason)).code, 0);
});

test('apply and submit show every change; preview shows the first ten', async () => {
  const path = await file(collection(...Array.from({ length: 12 }, () => birdham)));
  answers['map-edits/preview'] = [200, { ...preview, items: Array.from({ length: 12 }, (_, index) => ({ ...preview.items[0], index, title: `Mark ${index}` })) }];
  const count = result => result.stdout.match(/Change Mark \d+ \(/g).length;
  assert.deepEqual([count(await editor('preview', path)), count(await editor('apply', path, ...reason)), count(await editor('submit', path, ...reason))], [10, 12, 12]);
});

test('edits can be listed, shown, withdrawn and undone', async () => {
  const uuid = '99999999-2222-3333-4444-555555555555';
  submissions.set(uuid, { ...saved({ submission_uuid: uuid, apply: true, reason: 'I berth here' }), state: 'partly_applied', can_undo: true, review_note: 'Thanks',
    title: { marks: 2, ports: 1, water: 1, name: null, operation: null },
    items: [{ layer: 'mark', id: birdham.id, title: 'Birdham', operation: 'update', state: 'failed', failure_code: 'newer_edit_exists', changes: [] }] });
  assert.match((await editor('edits', 'list')).stdout, /Partly applied +Change 2 marks, 1 port, open water[\s\S]*Page 1 of 1/);
  const shown = await editor('edits', 'show', uuid);
  assert.match(shown.stdout, /Admin: Thanks[\s\S]*Birdham +Change +Couldn't be applied +A newer edit changed the same place\.[\s\S]*edits undo 99999999/);
  assert.match((await editor('edits', 'undo', uuid)).stdout, /Being undone/);
  assert.match(requests.at(-1).body.undo_uuid, /^[0-9a-f-]{36}$/);
  assert.match((await editor('edits', 'withdraw', uuid)).stdout, /Withdrawn/);
  assert.equal((await editor('edits', 'show', '99999999-2222-3333-4444-000000000000')).code, 5);
  answers[`map-edits/${uuid}/undo`] = [409, { errors: [{ code: 'wrong_state' }] }];
  assert.equal((await editor('edits', 'undo', uuid)).code, 6);
  const count = requests.length;
  for (const args of [['show', '../x'], ['undo', 'latest'], ['list', '--page', '0']]) assert.equal((await editor('edits', ...args)).code, 2);
  assert.equal(requests.length, count);
  answers[`map-edits/${uuid}/undo`] = [503, {}];
  assert.match((await editor('edits', 'undo', uuid)).stderr, /Check the edit first: marineverse globe map editor edits show/);
});

test('an undo that is refused or only partly done is explained as an undo', async () => {
  const uuid = '99999999-2222-3333-4444-777777777777';
  const item = { layer: 'mark', id: birdham.id, title: null, operation: 'update', changes: [] };
  submissions.set(uuid, { ...saved({ submission_uuid: uuid, apply: true, reason: 'x' }), state: 'partly_applied', can_undo: true,
    items: [{ ...item, state: 'undone', failure_code: null }, { ...item, title: 'Hook', state: 'undoing', failure_code: null }, { ...item, layer: 'port', title: 'Wick', state: 'applied', failure_code: 'changed_since' }] });
  const { stdout } = await editor('edits', 'show', uuid);
  assert.match(stdout, /a mark +Change +Undone +[\da-f-]{36}\n[\s\S]*Hook +Change +Being undone +[\da-f-]{36}\n[\s\S]*Wick +Change +Applied +Not undone: Someone changed this since/);
  answers[`map-edits/${uuid}/undo`] = [403, { errors: [{ code: 'cannot_apply' }] }];
  const refused = await editor('edits', 'undo', uuid);
  assert.equal(refused.code, 4);
  assert.match(refused.stderr, /can't undo this: that needs permission to apply/);
  assert.doesNotMatch(refused.stderr, /submit/);
  submissions.set(uuid, { ...submissions.get(uuid), state: 'failed', failure_code: 'boats_in_area' });
  assert.match((await editor('edits', 'list')).stdout, /Couldn't be applied .*There are boats in this area\./);
});

test('the server\'s answers with and without details are put in words', async () => {
  const path = await file(collection(birdham, marina));
  const water = { errors: [], warnings: [], size: null, removed_km2: null, removed: null };
  for (const [change, message] of [
    [{ items: [], errors: [{ code: 'nothing_changed' }] }, /Problems\n {2}Nothing would change\./],
    [{ water: { ...water, errors: [{ code: 'shape_too_large', detail: { count: 120000, limit: 100000 } }] } }, /Open water: The area has too many points \(120,000, the most is 100,000\)/],
    [{ water: { ...water, errors: [{ code: 'shape_too_large' }] } }, /Open water: This is too large for one edit/],
    [{ errors: [{ code: 'shape_too_large' }] }, /over 5 MB/],
    [{ items: [{ ...preview.items[0], title: null, errors: [{ code: 'unknown_type', detail: { field: 'category' } }] }] }, /a mark \(features\[0\]\): Unknown category/],
  ]) {
    answers['map-edits/preview'] = [200, { ...preview, preview_token: null, can_apply: false, ...change }];
    const result = await editor('preview', path);
    assert.equal(result.code, 6);
    assert.match(result.stdout, message);
  }
  const out = ['export', '--near', '50.8,-0.82', '--range', '2', '--out', join(work, 'out.geojson')];
  for (const [answer, code, message] of [[[422, { errors: [{ code: 'range_too_large', detail: { count: 12.8, limit: 12.5 } }] }], 6, /12\.8 km, the most is 12\.5 km/],
    [[429, { errors: [{ code: 'slow_down' }] }], 7, /Try again in a minute/], [[410, { error: 'User account deleted' }], 3, /ACCOUNT_DELETED: User account deleted/]]) {
    answers['map-editor/items'] = answer;
    const result = await editor(...out);
    assert.equal(result.code, code);
    assert.match(result.stderr, message);
  }
});

test('each group shows its help', async () => {
  for (const args of [[], ['edits']]) assert.match((await editor(...args)).stdout, /Usage: marineverse globe map editor/);
  assert.equal(requests.length, 0);
});

// Ported with the code from marineverse-frontend/src/utils/mapEditorGeometry.test.mjs
test('files without layers are water; reference shapes never are', () => {
  const read = value => readMapFile(JSON.stringify(value));
  const shape = (id, properties) => ({ type: 'Feature', id, properties, geometry: marina.geometry });
  const other = read(collection(shape('a', { name: 'Dock' }), { type: 'Feature', properties: null, geometry: { type: 'MultiPolygon', coordinates: [[square(1, 50, 0.01)], [square(2, 50, 0.01)]] } },
    { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [1, 50] } }, shape('land/1', null))); // properties lost in another tool
  assert.deepEqual(other.features.map(f => f.properties), [{ layer: 'open-water', origin: 'file', name: 'Dock' }, { layer: 'open-water', origin: 'file' }, { layer: 'open-water', origin: 'file' }]);
  assert.deepEqual([other.places, other.notUsed], [[0, 1, 1], { land: 1, other: 1 }]);
  assert.equal(read(marina.geometry).features.length, 1);
  assert.equal(read(birdham).features[0].id, birdham.id);
  assert.equal(read(collection(shape('land/1', { layer: 'open-water' }))).features.length, 1); // relabelled by the user
  for (const layer of ['Land', 'water', undefined]) assert.throws(() => read(collection(shape('a', { layer: 'open-water' }), shape('b', { layer }))), /"layer" should be/);
  for (const value of [null, 3, [], {}, { type: 'Feature' }, { type: 'FeatureCollection', features: {} }, { type: 'MultiPolygon' }]) assert.throws(() => read(value), /no marks, ports, open water or new land/);
  for (const coordinates of [undefined, [], [null], [[null, null, null, null]], [[[1, 2], [3, 4], [5, 6], [7, 8]]]]) assert.throws(() => read({ type: 'Polygon', coordinates }), /longitude and latitude/);
});

test('water from OpenStreetMap: rings join, the box cuts, ids stay the same, and a file reads back to the same shape', () => {
  const [a, b, c, d] = square(0, 0, 1);
  assert.equal(joinRings([[c, b], [a, b], [c, d, a]]).length, 1);
  assert.equal(joinRings([[a, b], [b, c]]).length, 0);
  const island = x => ({ type: 'way', role: 'outer', geometry: [[x, 0], [x + 1, 0], [x + 1, 1], [x, 0]].map(([lon, lat]) => ({ lon, lat })) });
  const search = (west, east) => waterAreas([{ type: 'relation', id: 1, tags: { natural: 'water' }, members: [island(0), island(10)] }], { west, south: -1, east, north: 2 });
  assert.deepEqual(search(-1, 15).map(area => area.id).sort(), ['relation/1/0,0', 'relation/1/10,0']);
  assert.deepEqual(search(5, 15).map(area => area.id), ['relation/1/10,0']);
  const [cut] = search(0.5, 5);
  assert.ok(cut.coordinates[0].every(([lng]) => lng >= 0.5) && cut.id !== 'relation/1/0,0');
  const text = mapFileText([waterFeature({ ...cut, name: 'a],[b' })], { west: 0.5, south: -1, east: 5, north: 2 });
  assert.deepEqual(readMapFile(text).features[0].geometry.coordinates, cut.coordinates);
});

test('simplify keeps outlines closed and close; a hole is not counted as area', () => {
  const circle = Array.from({ length: 361 }, (_, i) => [Math.cos(i % 360 * Math.PI / 180) * 0.01, Math.sin(i % 360 * Math.PI / 180) * 0.01]);
  const [simple] = simplifyPolygon([circle], 5);
  assert.ok(countPoints([simple]) < 150);
  assert.deepEqual(simple[0], simple.at(-1));
  assert.ok(Math.abs(polygonAreaKm2([simple]) / polygonAreaKm2([circle]) - 1) < 0.02);
  assert.equal(simplifyPolygon([square(0, 0, 0.0001)], 500)[0].length, 5);
  assert.ok(Math.abs(polygonAreaKm2([square(0, 0, 0.01), square(0.004, 0.004, 0.002)]) - 1.2392 * 0.96) < 0.001);
});

test('simplify never lets a narrow winding channel cross itself', () => {
  const bank = offset => Array.from({ length: 120 }, (_, i) => [i * 0.0001, Math.sin(i / 4) * 0.0008 + (i % 2) * 0.00003 + offset]);
  const channel = [...bank(0), ...bank(0.00005).reverse()]; // about 5 m wide
  channel.push(channel[0]);
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const crossings = ring => {
    const edges = ring.slice(1).map((end, i) => [ring[i], end]);
    return edges.flatMap(([a, b], i) => edges.slice(i + 1).filter(([c, d]) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0)).length;
  };
  assert.equal(crossings(channel), 0);
  for (const metres of [5, 10, 20]) {
    const [simple] = simplifyPolygon([channel], metres);
    assert.ok(simple.length < channel.length);
    assert.equal(crossings(simple), 0);
  }
});
