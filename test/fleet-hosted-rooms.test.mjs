import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../dist/cli.js';

const room = { public_key: 'room-1', boat_model: 'waszp', availability: 'open', joinable: true, watchable: true, human_places_available: 2, worker: 'private' };
const underway = { ...room, public_key: 'room-2', availability: 'closed', joinable: false };
const url = 'https://www.marineverse.com/multiplayer/rooms/room-1';

async function call(...args) {
  let output = '', error = '';
  const opened = [], requests = [];
  const auth = { async get(path, scope) {
    requests.push([path, scope]);
    return path.endsWith('/rooms') ? { rooms: [room, underway] } : { room };
  } };
  const code = await run(['node', 'marineverse', 'racing', 'fleet-hosted', 'rooms', ...args], {
    client: () => ({ auth }), stdout: s => output += s, stderr: s => error += s, openBrowser: async s => opened.push(s),
  });
  return { code, output, error, opened, requests };
}

test('lists available rooms, includes spectator rooms with --all and hides internal fields', async () => {
  const open = await call('list', '--json');
  assert.equal(open.code, 0, open.error);
  assert.deepEqual(open.requests, [['/api/v3/racing/fleet-hosted/rooms', 'sailing_cv']]);
  assert.deepEqual(JSON.parse(open.output).data.rooms.map(r => r.public_key), ['room-1']);
  assert.doesNotMatch(open.output, /private/);
  const all = await call('list', '--all');
  assert.match(all.output, /room-1/);
  assert.match(all.output, /room-2/);
});

test('reads a single room from its website link', async () => {
  const result = await call('show', url, '--json');
  assert.equal(result.code, 0, result.error);
  assert.equal(JSON.parse(result.output).data.room.web_url, url);
  assert.deepEqual(result.requests, [['/api/v3/racing/fleet-hosted/rooms/room-1', 'sailing_cv']]);
});

test('open is local navigation and supports --no-browser', async () => {
  const result = await call('open', 'room-1');
  assert.deepEqual(result.opened, [url]);
  assert.deepEqual(result.requests, []);
  const printed = await call('open', url, '--no-browser', '--json');
  assert.deepEqual(printed.opened, []);
  assert.equal(JSON.parse(printed.output).data.url, url);
});

test('invalid link inputs cannot choose another origin, kind or path', async () => {
  for (const arg of ['../room', url.replace('rooms','replays'), url + '?next=evil', url.replace('.com','.com.example.org'), 'https://other.example/']) {
    const result = await call('open', arg);
    assert.notEqual(result.code, 0);
    assert.deepEqual(result.opened, []);
  }
});
