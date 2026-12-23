import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../dist/cli.js';
import { MarineVerseClient } from '../dist/client.js';

const key = '1ca813f0-aae3-43bb-932f-8496fda7e181';
const web = 'https://www.marineverse.com/multiplayer/replays/' + key;
const endpoint = '/api/v3/racing/fleet-hosted/races';
const signed = 'https://fixture.s3.us-east-1.amazonaws.com/track.csv?fixture_signature=redact';
const csv = 'gameTime,boatPositionX,boatPositionY,boatPositionZ,boatRotationX,boatRotationY,boatRotationZ,boatSpeed,tillerAngle,mainSailAngle,mainSheetForce,jibAngle,jibSheetForce,spinnakerScale,raceState,windAngle\n0,1,0,2,0,2,0,2,0,1,0,0,0,1,2,0\n';
const dataUrl = 'data:text/csv;base64,' + Buffer.from(csv).toString('base64');

function setup() {
  const race = {
    public_key: key, name: 'Fixture regatta', boat_model: 'dinghy', created_at: '2026-11-17T12:00:00Z',
    course_name: 's1313', bot_skill: 'hard', entries_count: 2, bot_count: 1, base_wind_speed_kts: 10, finished: true,
    race_seed: 47, wind_model_version: 1, internal: signed,
    course: { markers: [{ x: 1, z: 100 }, { x: -85, z: 0 }, { x: -1, z: -105 }], order: [0, 2, 0, 2], start_line: [{ x: -40, z: 0 }, { x: 40, z: 0 }] },
    entries: [
      { public_key: 'entry-a', name: 'Fixture sailor', is_mine: true, is_bot: false, track_url: dataUrl, race_time_seconds: 199, position: 1, stats: { start_delay: 0.5, private: signed } },
      { public_key: 'entry-b', name: '../../a bot', is_mine: false, is_bot: true, track_url: signed, race_time_seconds: null, sample_count: 1, private: dataUrl },
    ],
  };
  const calls = [], opened = [];
  const client = { environment: { name: 'test', apiUrl: 'https://fixture.example' }, auth: { get: async (path, scope) => {
    calls.push({ path, scope });
    return { race };
  } } };
  async function call(...args) {
    let out = '', err = '';
    const code = await run(['node', 'marineverse', 'racing', 'fleet-hosted', 'races', ...args], {
      client: () => client, stdout: value => out += value, stderr: value => err += value, openBrowser: async url => opened.push(url),
    });
    assert.doesNotMatch(out + err, /amazonaws|fixture_signature|data:text|redact/);
    return { code, out, err, json: args.includes('--json') ? JSON.parse(out) : undefined };
  }
  return { call, calls, opened, race, client };
}
async function workspace(t) {
  const dir = await mkdtemp(join(tmpdir(), 'marineverse-replay-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('private export saves inline and S3 CSVs, clean geometry and safe relative file names', async t => {
  const dir = join(await workspace(t), 'private');
  const { call, race } = setup();
  const remote = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(String(url), signed);
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.equal(new Headers(options.headers).has('authorization'), false);
    return new Response(csv);
  });
  const result = await call('export', web, '--out', dir, '--json');
  assert.equal(result.code, 0, result.out);
  assert.equal(result.json.data.tracks, 2);
  const manifest = await readFile(join(dir, 'race.json'), 'utf8');
  assert.doesNotMatch(manifest, /amazonaws|data:text|fixture_signature|redact/);
  const data = JSON.parse(manifest);
  assert.deepEqual(data.course, race.course);
  assert.deepEqual(data.entries.map(e => e.file), ['track-001.csv', 'track-002.csv']);
  assert.equal(data.race_seed, 47);
  assert.equal(data.bot_skill, 'hard');
  assert.equal(data.entries[0].stats.start_delay, 0.5);
  for (const entry of data.entries) assert.equal(await readFile(join(dir, entry.file), 'utf8'), csv);
  if (process.platform !== 'win32') {
    assert.equal((await stat(dir)).mode & 0o777, 0o700);
    for (const file of await readdir(dir)) assert.equal((await stat(join(dir, file))).mode & 0o777, 0o600);
  }
  assert.equal((await call('export', key, '--out', dir)).code, 2);
  assert.equal(await readFile(join(dir, 'race.json'), 'utf8'), manifest);
  assert.equal(remote.mock.callCount(), 1);
});

test('export rejects bad data and unsafe track origins, hides fetch errors and removes partial output', async t => {
  const dir = await workspace(t);
  const { race, call } = setup();
  const remote = t.mock.method(globalThis, 'fetch', async () => { throw new Error(signed); });
  for (const url of [signed, 'http://localhost:3000/fakes3/track.csv', 'https://s3.amazonaws.com.invalid/track.csv',
    'file:///private/track.csv', dataUrl + '!', undefined]) {
    race.entries[1].track_url = url;
    const result = await call('export', key, '--out', dir, '--json');
    assert.equal(result.json.error.code, 'TRACK_UNAVAILABLE');
    assert.deepEqual(await readdir(dir), []);
  }
  assert.equal(remote.mock.callCount(), 1);
});

test('export rejects a symlink output directory', { skip: process.platform === 'win32' }, async t => {
  const parent = await workspace(t), empty = await workspace(t);
  await symlink(empty, join(parent, 'existing'));
  const { call } = setup();
  assert.equal((await call('export', key, '--out', join(parent, 'existing'))).code, 2);
  assert.deepEqual(await readdir(empty), []);
});

test('loopback development can read same-origin fakes3 but rejects redirects and invalid CSV', async t => {
  const dir = await workspace(t);
  const { race, client, call } = setup();
  client.environment.apiUrl = 'http://localhost:3000';
  race.entries[1].track_url = 'http://localhost:3000/fakes3/recording';
  const results = [new Response(null, { status: 302, headers: { location: signed } }),
    new Response('<html>Document</html>'), new Response(csv.split('\n')[0]), new Response(csv)];
  t.mock.method(globalThis, 'fetch', async () => results.shift());
  for (let i = 0; i < 3; i++) {
    const result = await call('export', key, '--out', dir, '--json');
    assert.equal(result.json.error.code, 'TRACK_UNAVAILABLE');
    assert.deepEqual(await readdir(dir), []);
  }
  assert.equal((await call('export', key, '--out', dir)).code, 0);
  assert.equal(await readFile(join(dir, 'track-002.csv'), 'utf8'), csv);
});

test('a different race key or malformed geometry cannot be exported', async t => {
  const dir = await workspace(t);
  const { race, call } = setup();
  t.mock.method(globalThis, 'fetch', assert.fail);
  race.public_key = 'other-key';
  assert.equal((await call('export', key, '--out', dir, '--json')).json.error.code, 'INVALID_RESPONSE');
  race.public_key = key;
  race.course.markers[1] = null;
  assert.equal((await call('export', key, '--out', dir, '--json')).json.error.code, 'INVALID_RESPONSE');
  assert.deepEqual(await readdir(dir), []);
});

const apiUrl = 'https://fixture.example';
const unityCsv = csv.replace('windAngle\n', 'windAngle,mainOuthaul,twa,awa,waypointVMG\n').replace(',2,0\n', ',2,0,0.1,-42.3,-38.8,3.2\n');

function setupCup(t, mode) {
  const recording = mode === 'drp' ? 'offline-race' : 'adhoc-race';
  const entry = number => ({ public_key: 'entry-' + number, race_public_key: 'race-one', name: '../../sailor ' + number, position: number, race_time_seconds: 100 + number,
    dnf: false, in_progress: false, results_available: true, replay_available: true, track_url: signed, stats: { start_delay: 0.5 }, links: { web: signed } });
  const race = { public_key: 'race-one', name: 'Fixture race', boat_model: 'yacht', finished: true, replay_available: true, results_available: true,
    location_key: 'seattle', simulation_mode: 'basic', wind_speed_kn: 12, links: { web: signed },
    course: { type: 'standard', markers: [{ x: 1, z: 100 }, { x: -85, z: 0 }], order: [0, 1, 0] } };
  const pages = [[entry(1), entry(2)]];
  const recordings = {}, reads = [];
  const client = new MarineVerseClient({ name: 'fixture', apiUrl, webUrl: 'https://example.test' });
  const login = {};
  client.auth.credentials.read = async () => login.token ? { scopes: ['sailing_cv'] } : null;
  client.auth.accessToken = async () => login.token ?? assert.fail('No saved login');
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    // A saved login goes to API v3 only, never to the public entry or to storage.
    assert.equal(new Headers(options.headers).get('authorization'), login.token && url.pathname.startsWith('/api/v3/') ? 'Bearer ' + login.token : null);
    if (url.origin !== apiUrl) { reads.push('csv'); return new Response(unityCsv); }
    reads.push(url.pathname + url.search);
    if (url.pathname === '/api/v3/racing/' + mode + '/races/race-one') {
      const page = Number(url.searchParams.get('page') ?? 1);
      return Response.json({ race: { ...race, entries: pages[page - 1], entries_pagination: { current_page: page, per_page: 25, total_entries: pages.flat().length, total_pages: pages.length } } });
    }
    const key = url.pathname.split('/').at(-1);
    assert.equal(url.pathname, '/api/v2/marineverse-cup/' + recording + '/entry/' + key);
    return Response.json({ entry: { publicKey: key, racePublicKey: 'race-one', raceSeed: 47, windModelVersion: 1, entryCsvUrl: signed, poseUrl: signed, ...recordings[key] } });
  });
  async function call(dir) {
    let out = '', err = '';
    const code = await run(['node', 'marineverse', 'racing', mode, 'races', 'export', 'race-one', '--out', dir, '--json'], {
      client: () => client, stdout: value => out += value, stderr: value => err += value, openBrowser: assert.fail,
    });
    assert.doesNotMatch(out + err, /amazonaws|fixture_signature|redact/);
    return { code, out, json: JSON.parse(out) };
  }
  return { call, race, pages, entry, recordings, reads, login };
}

for (const mode of ['multiplayer', 'drp']) test(mode + ' export saves the tracks of every results page without signed links', async t => {
  const dir = join(await workspace(t), 'race');
  const { call, race, pages, entry } = setupCup(t, mode);
  pages.push([entry(3)]);
  const result = await call(dir);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.json.data.tracks, 3);
  const manifest = await readFile(join(dir, 'race.json'), 'utf8');
  assert.doesNotMatch(manifest, /amazonaws|fixture_signature|redact/);
  const data = JSON.parse(manifest);
  assert.deepEqual(data.entries.map(e => [e.public_key, e.file]), [['entry-1', 'track-001.csv'], ['entry-2', 'track-002.csv'], ['entry-3', 'track-003.csv']]);
  assert.deepEqual(data.course, { markers: race.course.markers, order: race.course.order });
  assert.deepEqual([data.race_seed, data.wind_model_version, data.location_key, data.simulation_mode], [47, 1, 'seattle', 'basic']);
  for (const e of data.entries) assert.equal(await readFile(join(dir, e.file), 'utf8'), unityCsv);
});

for (const token of [undefined, 'fixture-token']) test('an unrevealed daily race is refused before any recording is read, ' + (token ? 'also for your own entry' : 'for a visitor'), async t => {
  const dir = join(await workspace(t), 'race');
  const { call, race, reads, entry, login } = setupCup(t, 'drp');
  race.replay_available = false;
  login.token = token;
  if (token) race.my_attempts = [entry(1)];
  const result = await call(dir);
  assert.equal(result.json.error.code, 'REPLAY_UNAVAILABLE');
  assert.deepEqual(reads, ['/api/v3/racing/drp/races/race-one']);
  await assert.rejects(stat(dir), { code: 'ENOENT' });
});

test('entries without a visible recording stay in race.json without a track', async t => {
  const dir = await workspace(t);
  const { call, pages, entry, recordings, reads } = setupCup(t, 'multiplayer');
  pages[0] = [entry(1), { ...entry(2), results_available: false }, { ...entry(3), replay_available: false }, entry(4), entry(5)];
  recordings['entry-4'] = { entryCsvUrl: null };
  const result = await call(dir);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.json.data.tracks, 2);
  assert.equal(reads.some(path => /entry-[23]$/.test(path)), false);
  assert.deepEqual((await readdir(dir)).sort(), ['race.json', 'track-001.csv', 'track-005.csv']);
  const data = JSON.parse(await readFile(join(dir, 'race.json'), 'utf8'));
  assert.deepEqual(data.entries.map(e => e.file), ['track-001.csv', undefined, undefined, undefined, 'track-005.csv']);
});

test('a race without a saved course exports', async t => {
  const dir = await workspace(t);
  const { call, race } = setupCup(t, 'multiplayer');
  race.course = {};
  assert.equal((await call(dir)).code, 0);
  assert.equal('course' in JSON.parse(await readFile(join(dir, 'race.json'), 'utf8')), false);
});

test('another race, another entry or an entry of another race cannot be exported', async t => {
  const dir = join(await workspace(t), 'race');
  const { call, race, recordings, reads } = setupCup(t, 'multiplayer');
  for (const wrong of [{ publicKey: 'entry-1' }, { racePublicKey: 'race-two' }]) {
    recordings['entry-2'] = wrong;
    assert.equal((await call(dir)).json.error?.code, 'INVALID_RESPONSE', JSON.stringify(wrong));
  }
  delete recordings['entry-2'];
  race.public_key = 'race-two';
  assert.equal((await call(dir)).json.error?.code, 'INVALID_RESPONSE');
  assert.equal(reads.includes('csv'), false);
  await assert.rejects(stat(dir), { code: 'ENOENT' });
});

for (const mode of ['multiplayer', 'drp']) test(mode + ' export sends a saved login to API v3 only', async t => {
  const { call, pages, entry, login, reads } = setupCup(t, mode);
  login.token = 'fixture-token';
  pages.push([entry(3)]);
  const result = await call(await workspace(t));
  assert.equal(result.code, 0, result.out);
  assert.equal(reads.length, 2 + 3 + 3);
});

test('a sailor who did not start is marked in race.json', async t => {
  const dir = await workspace(t);
  const { call, pages, entry } = setupCup(t, 'multiplayer');
  pages[0] = [{ ...entry(1), dns: false }, { ...entry(2), dns: true, race_time_seconds: null, results_available: false }];
  assert.equal((await call(dir)).code, 0);
  assert.deepEqual(JSON.parse(await readFile(join(dir, 'race.json'), 'utf8')).entries.map(e => [e.dns, e.file]), [[false, 'track-001.csv'], [true, undefined]]);
});

test('a folder with files in it is refused before anything is read', async t => {
  const dir = await workspace(t);
  await writeFile(join(dir, 'notes.txt'), 'mine');
  const { call, reads } = setupCup(t, 'multiplayer');
  assert.equal((await call(dir)).json.error.code, 'INVALID_USAGE');
  assert.deepEqual(reads, []);
  assert.deepEqual(await readdir(dir), ['notes.txt']);
});

// Ctrl-C ends the process at once, so this needs a real one and a server that stops answering.
const exporter = `import { run } from ${JSON.stringify(new URL('../dist/cli.js', import.meta.url).href)};
import { MarineVerseClient } from ${JSON.stringify(new URL('../dist/client.js', import.meta.url).href)};
const [apiUrl, mode, dir] = process.argv.slice(1);
const client = new MarineVerseClient({ name: 'fixture', apiUrl, webUrl: apiUrl });
client.auth.credentials.read = async () => null;
client.auth.get = async path => (await fetch(apiUrl + path)).json();
process.exitCode = await run(['node', 'marineverse', 'racing', mode, 'races', 'export', 'race-one', '--out', dir], { client: () => client, stdout() {}, stderr() {} });`;

for (const mode of ['multiplayer', 'fleet-hosted']) test(mode + ' export interrupted during a download leaves no files and can run again', { skip: process.platform === 'win32' }, async t => {
  const parent = await workspace(t), dir = join(parent, 'race');
  let holding = true, held;
  const thirdTrack = new Promise(resolve => { held = resolve; });
  const server = createServer((req, res) => {
    const origin = 'http://' + req.headers.host, key = req.url.split('/').at(-1);
    if (req.url.startsWith('/fakes3/')) {
      if (holding && key === 'entry-3') held();
      else res.end(unityCsv);
    } else if (req.url.startsWith('/api/v3/')) {
      const entries = ['entry-1', 'entry-2', 'entry-3'].map(public_key => ({ public_key, replay_available: true, results_available: true, track_url: origin + '/fakes3/' + public_key }));
      res.end(JSON.stringify({ race: { public_key: 'race-one', replay_available: true, entries, entries_pagination: { total_pages: 1 } } }));
    } else res.end(JSON.stringify({ entry: { publicKey: key, racePublicKey: 'race-one', entryCsvUrl: origin + '/fakes3/' + key } }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const start = () => spawn(process.execPath, ['--input-type=module', '-e', exporter, 'http://127.0.0.1:' + server.address().port, mode, dir], { stdio: 'inherit' });
  const interrupted = start();
  await Promise.race([thirdTrack, once(interrupted, 'exit').then(() => assert.fail('The export ended before the third track.'))]);
  interrupted.kill('SIGINT');
  const [, signal] = await once(interrupted, 'exit');
  const left = await readdir(parent, { recursive: true });
  holding = false;
  const [code] = await once(start(), 'exit');
  assert.deepEqual({ signal, left, runAgain: code }, { signal: 'SIGINT', left: [], runAgain: 0 });
  assert.deepEqual((await readdir(dir)).sort(), ['race.json', 'track-001.csv', 'track-002.csv', 'track-003.csv']);
});
