import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MarineVerseClient } from '../dist/client.js';
import { run } from '../dist/cli.js';
import { CliError } from '../dist/errors.js';
import { nameable } from '../dist/names.js';
import { expandShort } from '../dist/find-command.js';
import { NEXT, nextCommands } from '../dist/next.js';
import { human } from '../dist/output.js';

const id = number => `b0a7b0a7-0000-4000-8000-${String(number).padStart(12, '0')}`;
const boat = (number, name, more = {}) => ({ uuid: id(number), name, location_name: 'Ross Sea', last_speed_kts: 5.74, is_owner: true, ...more });
const race = (number, name) => ({ publicKey: id(number), name, state: 'active', startTime: '2026-12-26T00:00:00Z' });
const club = (slug, name, city = 'Sydney') => ({ uuid: `uuid-${slug}`, slug, name, description: '', url: `https://www.marineverse.com/clubs/${slug}`, type: 'yacht_club', city, country_code: 'AU' });

// As the server decides it (GET names)
const plain = (text) => text.toLowerCase().replace(/\s+/g, ' ').trim();
function namesOf(rows, q, city = () => '') {
  const wanted = plain(q);
  const known = rows.filter(({ name }) => name);
  const exact = known.filter(({ name }) => plain(name) === wanted);
  const partial = known.filter(row => !exact.includes(row) && (plain(row.name).includes(wanted) || plain(city(row)).includes(wanted)));
  return { exact, partial, closest: exact.length || partial.length ? [] : known.filter(({ name }) => plain(name)[0] === wanted[0]).slice(0, 3), more: false };
}
const known = ({ uuid, publicKey, slug, name, location_name: place, last_speed_kts: speed, state, city, country_code: country }) => ({ id: slug ?? publicKey ?? uuid, name, about: [place, speed !== undefined && `${speed.toFixed(1)} kn`, state, city, country].filter(Boolean).join(', ') });

// The CLI with a client that answers from lists and tells what it was asked
function start({ own = [], followed = [], shared = [], races = [], clubs = [], boards = [], loggedIn = true, onScreen = false } = {}) {
  const asked = [];
  const client = new MarineVerseClient({ name: 'fixture', apiUrl: 'https://api.test', webUrl: 'https://example.test', clientId: 'client' });
  const answer = (name, value) => async (...given) => { asked.push([name, ...given]); return typeof value === 'function' ? value(...given) : value; };
  const needsLogin = () => { if (!loggedIn) throw new CliError('AUTH_REQUIRED', 'Run marineverse login for this environment.', 3); };
  const missing = () => { throw new CliError('NOT_FOUND', 'Not found', 5); };
  client.auth.credentials.read = async () => loggedIn ? {} : undefined;
  Object.assign(client, {
    boats: answer('boats', () => { needsLogin(); return { boats: own }; }), followedBoats: answer('followed', () => { needsLogin(); return { boats: followed }; }),
    names: answer('names', (kind, q, scope) => {
      if (scope) needsLogin();
      const rows = { boat: [...(loggedIn ? [...own, ...followed] : []), ...shared], club: clubs, race: races, board: boards }[kind];
      const { exact, partial, closest, more } = namesOf(rows, q, ({ city = '' }) => city);
      const marked = row => ({ ...known(row), mine: own.includes(row) || clubs.includes(row), crew: false, followed: followed.includes(row) });
      return { exact: exact.map(marked), partial: partial.map(marked), closest: closest.map(marked), more };
    }),
    showBoat: answer('show', uuid => { needsLogin(); return { boat: own.find(one => one.uuid === uuid) ?? missing() }; }), profile: answer('profile', uuid => ({ boat: boat(9, 'Any', { uuid }) })),
    updateBoat: answer('update', (uuid, change) => ({ boat: own.find(one => one.uuid === uuid), requested_change: change, update_accepted: true, verified: true })),
    followBoat: answer('follow', (uuid, remove) => ({ boat: { uuid, name: 'x', is_followed: !remove } })), logEntry: answer('log', () => ({ entry: { recorded_at: 'now', readings: {} } })),
    races: answer('races', { registration_open: [], active: races, finished: [], finished_limit: 10 }), race: answer('race', key => ({ publicKey: key, name: 'r', entries: [], entries_pagination: { current_page: 1 } })),
  });
  Object.assign(client.clubs, {
    search: answer('search', (words, { limit }) => ({ clubs: clubs.filter(({ name, city }) => `${name}|${city}`.toLowerCase().includes(words.toLowerCase())).slice(0, limit) })), list: answer('memberships', () => { needsLogin(); return { memberships: clubs.map(one => ({ club: one, role: 'member', status: 'active' })), pending_requests: [] }; }),
    show: answer('club', slug => ({ club: clubs.find(one => one.slug === slug) ?? missing() })), join: answer('join', slug => ({ status: 'joined', club: clubs.find(one => one.slug === slug) ?? missing() })),
    leave: answer('leave', slug => ({ status: 'left', club: clubs.find(one => one.slug === slug) ?? missing() })),
  });
  Object.assign(client.feedback, { boards: answer('boards', { boards }), posts: answer('posts', slug => boards.some(one => one.slug === slug) ? { posts: [] } : missing()), create: answer('create', { message: 'x', post: {} }) });
  const cli = async (...args) => {
    asked.length = 0;
    let out = '', err = '';
    const code = await run(['node', 'marineverse', '--env', 'local', ...args], { client: () => client, stdout: text => out += text, stderr: text => err += text, openBrowser: async () => {}, onScreen: () => onScreen });
    return { code, out, err, asked: [...asked], json: () => JSON.parse(out) };
  };
  return { cli, asked, client };
}

test('a boat is opened by its name or a part of it', async () => {
  const { cli } = start({ own: [boat(1, 'MV Club Boat'), boat(2, 'Sea Breeze')], followed: [boat(3, 'Claire Yacht Club Boat', { is_owner: undefined, last_speed_kts: 0 })], shared: [boat(4, 'Breeze Away'), boat(5, 'Zephyr')] });
  for (const [name, number] of [['MV Club Boat', 1], ['mv  club boat', 1], ['sea', 2], ['claire', 3], ['Zephyr', 5]]) {
    const { code, out, err } = await cli('open', 'boat', name);
    assert.equal(code, 0, err);
    assert.match(out, new RegExp(`/globe/boats-profiles/${id(number)}\n$`));
    assert.match(err, new RegExp(`^Boat: .*\\(${id(number)}\\)\n$`));
  }
  assert.deepEqual((await cli('open', 'boat', 'claire')).asked, [['names', 'boat', 'claire', undefined]]);
  const several = await cli('open', 'boat', 'club');
  assert.equal(several.code, 2);
  assert.equal(several.out, '');
  assert.equal(several.err, 'AMBIGUOUS: Several boats match "club". Use a full name or the uuid.\n  MV Club Boat            Ross Sea, 5.7 kn  b0a7b0a7-0000-4000-8000-000000000001\n  Claire Yacht Club Boat  Ross Sea, 0.0 kn  b0a7b0a7-0000-4000-8000-000000000003\n');
  const json = await cli('--json', 'open', 'boat', 'club');
  assert.equal(json.err, '');
  assert.deepEqual(json.json().error.matches, [{ id: id(1), name: 'MV Club Boat', about: 'Ross Sea, 5.7 kn' }, { id: id(3), name: 'Claire Yacht Club Boat', about: 'Ross Sea, 0.0 kn' }]);
  const none = await cli('--json', 'globe', 'boats', 'show', 'Sea Breese');
  assert.equal(none.code, 5);
  assert.match(none.json().error.message, /No boat called "Sea Breese" among the boats you own or crew\. Closest: "Sea Breeze"\./);
});

test('a guest finds public boats, and a uuid needs no other request', async () => {
  const { cli } = start({ shared: [boat(4, 'Calypso'), boat(5, 'Calypso II')], loggedIn: false });
  assert.deepEqual((await cli('globe', 'boats', 'profile', 'calypso')).asked, [['names', 'boat', 'calypso', undefined], ['profile', id(4)]]); // the full name wins
  assert.equal((await cli('globe', 'boats', 'profile', 'caly')).code, 2);
  assert.deepEqual((await cli('globe', 'boats', 'profile', id(7))).asked, [['profile', id(7)]]);
  assert.deepEqual((await cli('globe', 'boats', 'open', id(7))).asked, []);
  assert.equal((await cli('globe', 'boats', 'show', 'calypso')).code, 3);
  assert.equal((await cli('globe', 'boats', 'raise-sails', 'calypso')).code, 3);
});

test('commands that change something take only a uuid or the full name of exactly one thing', async () => {
  const { cli } = start({ own: [boat(1, 'MV Club Boat'), boat(2, 'Gusto'), boat(3, 'gusto')], followed: [boat(6, 'Pete')], shared: [boat(4, 'Zephyr'), boat(8, 'MV Club Boat')], clubs: [club('rsc', 'Royal'), club('rsyc', 'Royal Sydney')] });
  const changed = async (...args) => { const answer = await cli(...args); return { ...answer, changes: answer.asked.filter(([name]) => ['update', 'follow', 'log', 'join', 'leave'].includes(name)) }; };
  const right = await changed('globe', 'boats', 'set-heading', 'mv club boat', '--degrees', '90');
  assert.deepEqual(right.changes, [['update', id(1), { heading: 90 }]]);
  assert.match(right.out, /^Changed MV Club Boat: heading 90\.\n/);
  assert.equal(right.err, `Boat: MV Club Boat (${id(1)})\n`);
  const part = await changed('globe', 'boats', 'raise-sails', 'club');
  assert.deepEqual([part.code, part.changes], [5, []]);
  assert.match(part.err, /No boat called "club".*Closest: "MV Club Boat"\. This changes something, so it needs the full name or the uuid/);
  const twice = await changed('globe', 'boats', 'raise-sails', 'Gusto');
  assert.deepEqual([twice.code, twice.changes], [2, []]);
  assert.match(twice.err, new RegExp(`2 boats are called "Gusto".*\n  Gusto  Ross Sea, 5.7 kn  ${id(2)}\n`));
  assert.deepEqual((await changed('globe', 'boats', 'follow', 'zephyr')).changes, [['follow', id(4), false]]);
  assert.deepEqual((await changed('globe', 'boats', 'follow', 'zep')).changes, []);
  assert.deepEqual((await changed('globe', 'boats', 'unfollow', 'pete')).changes, [['follow', id(6), true]]);
  assert.deepEqual((await changed('groups', 'leave', 'Royal Sydney')).changes, [['leave', 'rsyc']]);
  assert.deepEqual((await changed('groups', 'join', 'rsc')).changes, [['join', 'rsc', undefined]]);
  assert.deepEqual((await changed('groups', 'join', 'Royal')).changes.at(-1), ['join', 'rsc', undefined]); // it is no slug, so it is a name
  assert.equal((await changed('groups', 'join', 'Royal S')).code, 5);
});

test('odd names are only names', async () => {
  const odd = ['--json', '77', 'a"b\'c $(rm) `x`', `${id(1)}`, 'Red\u001b[31m\nboat', 'x\u202ey', null];
  const { cli } = start({ own: odd.map((name, index) => boat(index + 10, name)) });
  assert.match((await cli('open', 'boat', '--', '--json')).out, new RegExp(id(10)));
  assert.match((await cli('open', 'boat', '77')).out, new RegExp(id(11)));
  assert.match((await cli('open', 'boat', odd[2])).out, new RegExp(id(12)));
  assert.match((await cli('open', 'boat', id(1))).out, new RegExp(id(1))); // a uuid is always a uuid
  const red = await cli('open', 'boat', 'red');
  assert.match(red.out, new RegExp(id(14)));
  assert.ok(!red.err.slice(0, -1).match(/[\u001b\n]/));
  assert.equal((await cli('open', 'boat', '7')).code, 2);
  for (const value of ['', ' ', '..', '../x', 'a?b', 'x'.repeat(201)]) assert.deepEqual((await cli('globe', 'boats', 'show', value)).asked.map(([name]) => name), ['show'], value); // for the command to refuse
});

test('races, clubs and boards have names too', async () => {
  const { cli } = start({ races: [race(1, 'Sydney - Hobart 2026'), race(2, 'Wellington 2026')], clubs: [club('club-mocc', 'Ocean Cruising', 'Macroom'), club('x', 'Hobart Sailing')], boards: [{ slug: 'sailing-club', name: 'Sailing Club', post_count: 3 }] });
  assert.deepEqual((await cli('globe', 'races', 'show', 'wellington')).asked, [['names', 'race', 'wellington', undefined], ['race', id(2), undefined]]);
  assert.match((await cli('open', 'race', 'hobart')).out, new RegExp(`/globe/races/${id(1)}`));
  assert.match((await cli('open', 'race')).out, /\/globe\/races\n/);
  assert.match((await cli('open', 'club', 'cruising')).out, /https:\/\/example\.test\/clubs\/club-mocc\n/);
  assert.match((await cli('groups', 'show', 'Macroom')).out, /^Ocean Cruising\nyacht club, Macroom, AU\nPage: /); // by its city
  assert.deepEqual((await cli('groups', 'show', 'club-mocc')).asked, [['club', 'club-mocc']]);
  assert.match((await cli('--json', 'groups', 'show', 'hobart sailng')).json().error.message, /Closest: "Hobart Sailing"/);
  assert.match((await cli('feedback', 'boards', 'open', 'sailing')).out, /\/feedback\/sailing-club\n/);
  assert.deepEqual((await cli('feedback', 'posts', 'list', 'sailing')).asked.filter(([name]) => name === 'posts').map(([, slug]) => slug), ['sailing', 'sailing-club']);
  assert.equal((await cli('feedback', 'posts', 'list', 'nope')).code, 5);
});

test('what the server is asked for a name', async t => {
  const marks = [{ mine: true }, { crew: true }, { followed: true }, {}];
  const asks = { 'globe boats open': 4, 'globe boats follow': 4, 'globe boats show': 2, 'globe boats set-heading': 2, 'globe boats some-new-command': 2, 'globe boats unfollow': 1 };
  for (const [path, count] of Object.entries(asks)) assert.equal(marks.filter(nameable(path, 'boat-uuid').only ?? (() => true)).length, count, path);
  assert.equal(nameable('racing globe races show', 'race-key').kind, 'race');
  assert.equal(nameable('racing drp races show', 'race-key'), undefined); // only by key
  assert.equal(nameable('racing leagues show', 'league-key').kind, 'league');
  assert.equal(nameable('globe boats some-new-command', 'boat-uuid').reads, false); // what isn't known to only read counts as a change
  assert.equal(nameable('kb show', 'article-uuid'), undefined);
  // What a login needs for the server to tell what is yours
  assert.deepEqual([['groups leave', 'club'], ['globe boats show', 'boat-uuid'], ['groups join', 'club']].map(([path, argument]) => nameable(path, argument).scope), ['clubs_read', 'globe_read', undefined]);
  const client = new MarineVerseClient({ name: 'fixture', apiUrl: 'https://api.test', webUrl: 'https://example.test', clientId: 'client' });
  let session = null;
  let body = { exact: [{ id: 'a', name: 'A', about: null, extra: 1 }], partial: [], closest: [], more: true };
  const asked = [];
  client.auth.credentials.read = async () => session;
  client.auth.get = async (path, scope) => { asked.push([scope, path]); return body; };
  t.mock.method(globalThis, 'fetch', async url => { asked.push(['guest', String(url)]); return new Response(JSON.stringify(body)); });
  assert.deepEqual(await client.names('boat', 'a b&c'), { exact: [{ id: 'a', name: 'A', about: '', mine: false, crew: false, followed: false }], partial: [], closest: [], more: true });
  await client.names('boat', 'a', 'globe_read');
  session = {};
  await client.names('race', 'a');
  assert.deepEqual(asked, [['guest', 'https://api.test/api/v3/names?kind=boat&q=a+b%26c'], ['globe_read', '/api/v3/names?kind=boat&q=a'], [undefined, '/api/v3/names?kind=race&q=a']]);
  for (const wrong of [{ id: '--json', name: 1 }, { id: 'a b', name: 'x' }, { id: '$(rm)', name: 'x' }, null]) {
    body = { exact: [wrong], partial: [], closest: [] };
    await assert.rejects(client.names('boat', 'a'), { code: 'INVALID_RESPONSE' });
  }
});

test('search finds commands by everyday words, and a mistyped command gets the closest', async () => {
  const { cli } = start();
  for (const [words, first] of [['open boat', 'globe boats open'], ['leave club', 'groups leave'], ['change course', 'globe boats set-heading'], ['logbok', 'globe boats logbook'], ['how do I follow a boat', 'globe boats follow'], ['steer', 'globe boats set-heading']]) {
    const { code, asked, json } = await cli('--json', 'search', ...words.split(' '));
    assert.equal(code, 0);
    assert.equal(json().data.commands[0].command, first, words);
    assert.deepEqual(asked, []);
  }
  const wind = (await cli('search', 'wind')).out;
  assert.match(wind, /^globe boats show <boat-uuid>  /m);
  assert.ok(wind.split('\n').every(line => !line.includes('   ')));
  assert.equal((await cli('search', 'xyzzy')).out, 'No command found. help lists them all.\n');
  for (const [line, closest] of [['globe boats opne x', 'globe boats open'], ['opne boat', 'globe boats open'], ['racing drp race list', 'racing drp races list'], ['globee', '']]) {
    const { code, err } = await cli(...line.split(' '));
    assert.equal(code, 2);
    assert.match(err, new RegExp(`^INVALID_USAGE: error: unknown command '.*'\\.( Closest: ${closest})?`), line);
  }
});

test('short forms, and the defaults that are obvious', async () => {
  const { cli, asked, client } = start({ own: [boat(1, 'Aa')], races: [race(1, 'R')], clubs: [club('c', 'C')] });
  assert.deepEqual(expandShort(['boats', 'show', 'x']), ['globe', 'boats', 'show', 'x']);
  assert.deepEqual(expandShort(['boats', '--followed']), ['globe', 'boats', 'list', '--followed']);
  assert.deepEqual(expandShort(['help', 'boats']), ['help', 'globe', 'boats']);
  assert.deepEqual(expandShort(['boat', 'check']), ['boat', 'check']);
  for (const [line, last] of [['boats', 'boats'], ['races', 'races'], ['clubs', 'memberships'], ['globe boats list', 'boats'], ['clubs search c', 'search'], ['boats show Aa', 'show']]) {
    const answer = await cli(...line.split(' '));
    assert.deepEqual([answer.code, answer.asked.at(-1)[0]], [0, last], line);
  }
  assert.deepEqual((await cli('--json', 'boats')).json(), (await cli('--json', 'globe', 'boats', 'list', '--mine')).json());
  client.racing.entries = async (mode, filters) => { asked.push([mode, filters.mine]); return { entries: [], pagination: { current_page: 1 } }; };
  for (const mode of ['drp', 'multiplayer']) assert.deepEqual((await cli('racing', mode, 'entries', 'list')).asked, [[mode, true]]);
  assert.match((await cli('help', 'open', 'boat')).out, /Usage: marineverse globe boats open.*[^]*uuid, or the name or a part of it/);
  assert.match((await cli('help', 'globe', 'boats')).out, /Usage: marineverse globe boats /);
  assert.match((await cli('boats', '--help')).out, /Usage: marineverse globe boats /);
  assert.match((await cli('help')).out, /search open boat[^]*Short forms: open boat <name>/);
});

const KEY = `-${'aB3_'.repeat(11)}xy`; // as long as they get
const LISTS = {
  boats: { boats: [{ uuid: KEY, name: 'A' }] }, races: { registration_open: [{ publicKey: KEY, name: 'A' }], active: [], finished: [] }, leaderboard: { publicKey: 'r', name: 'R', entries: [{ publicKey: KEY, boat: { uuid: id(1), name: 'A' } }] },
  clubs: { clubs: [{ slug: KEY, uuid: 'u', name: 'A', description: 'long '.repeat(80), url: 'x' }] }, 'clubs without a slug': { clubs: [{ slug: null, uuid: KEY, name: 'A', url: 'x' }] }, memberships: { memberships: [{ club: { slug: KEY, name: 'A' }, role: 'member', status: 'active' }], pending_requests: [] },
  boards: { boards: [{ slug: KEY, name: 'A', description: 'x' }] }, posts: { posts: [{ board_slug: 'b', slug: KEY, title: 'A' }] }, topics: { topics: [{ slug: KEY, title: 'A', url: 'x' }] }, rooms: { rooms: [{ public_key: KEY }] },
  passages: { type: 'passages', items: [{ uuid: KEY }] }, 'port calls': { type: 'port-calls', items: [{ port: { name: 'P', uuid: KEY } }] },
  leagues: { leagues: [{ public_key: KEY, name: 'A' }] }, series: { series: [{ public_key: KEY, name: 'A' }] }, 'other races': { races: [{ public_key: KEY, name: 'A' }], pagination: {} }, entries: { entries: [{ public_key: KEY, name: 'A' }], pagination: {} },
  tournaments: { tournaments: [{ public_key: KEY, name: 'A' }], pagination: {} }, rankings: { rankings: [{ profile_uuid: KEY, name: 'A' }], pagination: {} }, results: { race: { public_key: 'r', entries: [{ public_key: KEY, name: 'A' }] } }, 'entry stats': { race: { public_key: 'r', entry_stats: [{ public_key: KEY, name: 'A' }] } },
  edits: { submissions: [{ submission_uuid: KEY, state: 'applied', title: { marks: 1, ports: 0, water: 0, name: 'A', operation: 'update' } }], page: 1, pages: 1 },
};
test('every list has the id that commands take, whole and last, and one thing has it too', async () => {
  for (const [what, data] of Object.entries(LISTS)) {
    const lines = human(data).split('\n');
    const row = lines.findIndex(line => line.includes(KEY));
    assert.ok(lines[row].endsWith(`  ${KEY}`), what);
    assert.match(lines[row - 1], /(UUID|KEY|SLUG)$/, what);
  }
  assert.match(human({ boats: [{ uuid: KEY, name: 'A' }] }, ['uuid', 'name']), /^BOAT UUID +NAME\n/); // --columns as they were asked for
  const { cli } = start({ own: [boat(1, 'Aa')], clubs: [club('abc', 'Abc')] });
  assert.equal((await cli('boats', 'show', 'Aa')).out, `Aa, Ross Sea\n5.7 kn through the water.\nuuid: ${id(1)}\n`);
  assert.match((await cli('groups', 'show', 'abc')).out, /\nslug: abc\n$/);
});

test('what next: on a screen only, filled in, and never with a name', async () => {
  const lists = { own: [boat(1, '$(rm -rf x)')], races: [race(1, '`x`')], clubs: [club('c', '; ls')] };
  const { cli } = start({ ...lists, onScreen: true });
  assert.match((await cli('boats')).out, new RegExp(`\nNext: marineverse globe boats show ${id(1)} · marineverse globe boats history ${id(1)} · marineverse globe boats view-3d ${id(1)}\n$`));
  assert.match((await cli('open', 'boat', '$(rm')).out, new RegExp(`\nNext: marineverse globe boats profile ${id(1)} · `));
  assert.match((await cli('globe', 'boats', 'raise-sails', id(1))).out, new RegExp(`\nNext: marineverse globe boats show ${id(1)}\n$`));
  for (const line of [['boats'], ['races'], ['clubs']]) assert.doesNotMatch((await cli(...line)).out.split('Next: ')[1], /[$`;]/);
  assert.doesNotMatch((await cli('--json', 'boats')).out, /Next/);
  assert.doesNotMatch((await start(lists).cli('boats')).out, /Next/);
  assert.deepEqual(nextCommands('globe boats list', { boats: [] }), ['globe races list']);
  assert.deepEqual(nextCommands('racing drp races list', { races: [{ public_key: '-aBc' }] }), ['racing drp races show -- -aBc', 'racing drp races open -- -aBc']);
  assert.deepEqual(nextCommands('racing drp races list', { races: [{ public_key: 'a b; rm' }] }), []);
  // They only read or open
  for (const line of Object.values(NEXT).flat()) assert.match(line, / (show|list|open|history|logbook|profile|view-3d|search)( |$)/);
});
