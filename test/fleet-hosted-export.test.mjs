import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, stat, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../dist/cli.js';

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
