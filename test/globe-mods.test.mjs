import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../dist/cli.js';
import { MarineVerseClient } from '../dist/client.js';
import { Auth } from '../dist/auth.js';
import { setEnvironment } from '../dist/config.js';
import { FIELDS } from '../dist/globe-mods.js';
import { emptyMod, MOD_FILES, modFromText, modToText } from '../dist/mods/modFormat.mjs';
import { copies, copyOf, modules, websiteIsHere, withImports } from '../scripts/copy-mods.mjs';

const storage = process.platform === 'win32' ? 'keyring' : 'file';
const inheritedEnvironment = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.startsWith('MARINEVERSE_')));
// As a whole mod is sent: without what it doesn't have
const sent = mod => Object.fromEntries(Object.entries(mod).filter(([, value]) => value !== ''));
const mine = { ...emptyMod(), name: 'Mine', css: '[data-bar] { color: red; }', script: "mv.command('tack')" };
const text = 'MarineVerse mod 1: Night\n\n=== style.css\n[data-bar] { color: blue; }\n\n=== keys.json\n{ "t": "tack" }\n';

// A pretend server that keeps one mod
let server, directory, work, requests, saved, answer;
before(async () => {
  for (const key of Object.keys(inheritedEnvironment)) delete process.env[key];
  directory = await mkdtemp(join(tmpdir(), 'marineverse-mods-'));
  process.env.MARINEVERSE_CONFIG_DIR = join(directory, 'config');
  server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    requests.push({ method: req.method, path: req.url, body: body && JSON.parse(body), authorization: req.headers.authorization });
    const send = (code, value) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value)); };
    if (answer) return send(...answer);
    if (req.method === 'PUT' && JSON.parse(body).version !== (saved?.version ?? null)) return send(409, { error: 'The mod was changed', mod: saved });
    if (req.method === 'PUT') saved = { ...JSON.parse(body).mod, version: (saved?.version ?? 0) + 1, updatedAt: '2026-12-24T10:00:00Z' };
    if (req.method === 'DELETE') saved = null;
    return send(200, { mod: saved });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  await setEnvironment('test', `http://127.0.0.1:${server.address().port}`, 'https://www.marineverse.com', 'test-client');
});
beforeEach(async () => {
  requests = []; answer = undefined;
  saved = { content: mine, enabled: true, version: 3, updatedAt: '2026-12-24T09:00:00Z' };
  work = await mkdtemp(join(directory, 'work-'));
  await signedIn();
});
after(async () => {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  await rm(directory, { recursive: true, force: true });
  delete process.env.MARINEVERSE_CONFIG_DIR;
  Object.assign(process.env, inheritedEnvironment);
});

async function signedIn(scopes = ['public', 'globe_mods_read', 'globe_mods_write']) {
  const auth = new Auth({ name: 'test', apiUrl: `http://127.0.0.1:${server.address().port}`, webUrl: 'https://www.marineverse.com', clientId: 'test-client' });
  await auth.credentials.lock(() => auth.credentials.write({ userUuid: 'user-key', accessToken: 'access', refreshToken: 'refresh', scopes, expiresAt: Date.now() + 7200_000 }, storage));
}
// yes: what someone at a terminal answers; without it nobody is there
async function mods(args, yes, onScreen = false) {
  let stdout = '', stderr = '';
  const asked = [];
  const code = await run(['node', 'marineverse', 'globe', 'mods', ...args], { client: env => new MarineVerseClient(env), stdout: s => stdout += s, stderr: s => stderr += s,
    onScreen: () => onScreen, isInteractive: () => yes !== undefined, confirm: async question => { asked.push(question); return yes; } });
  return { code, stdout, stderr, asked, json: () => JSON.parse(stdout) };
}
// The program itself, with something piped in
function piped(input, ...args) {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../bin/marineverse.js', import.meta.url)), 'globe', 'mods', ...args], { env: { ...process.env, MARINEVERSE_CONFIG_DIR: join(directory, 'config') } });
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => stdout += chunk);
  child.stderr.on('data', chunk => stderr += chunk);
  child.stdin.on('error', () => {}); // it stops reading what is too long
  child.stdin.end(input);
  return new Promise(resolve => child.on('close', code => resolve({ code, stdout, stderr })));
}
async function file(content, name = 'mod.txt') {
  const path = join(work, name);
  await writeFile(path, content);
  return path;
}
const puts = () => requests.filter(({ method }) => method === 'PUT');

test('src/mods is what the website has now', { skip: !websiteIsHere() && 'marineverse-frontend is not next to this folder' }, async () => {
  assert.deepEqual((await readdir(copies, { recursive: true })).filter(name => name.endsWith('.mjs')).sort(), modules().sort(), 'The website has other files now. Run node scripts/copy-mods.mjs.');
  for (const name of modules()) assert.ok(await readFile(new URL(name, copies), 'utf8') === copyOf(name), `The website changed ${name}. Run node scripts/copy-mods.mjs, and look whether the commands for mods still fit.`);
});

test('export prints the saved mod as its text only, or writes a new file', async () => {
  const printed = await mods(['export']);
  assert.deepEqual([printed.code, printed.stdout, printed.stderr], [0, modToText(mine), '']);
  assert.equal((await mods(['export', '-'])).stdout, modToText(mine));
  assert.deepEqual([requests[0].method, requests[0].path, requests[0].authorization], ['GET', '/api/v3/globe/mod', 'Bearer access']);
  assert.deepEqual((await mods(['export', '--json'])).json().data, { name: 'Mine', enabled: true, version: 3, updatedAt: '2026-12-24T09:00:00Z', text: modToText(mine) });

  const path = join(work, 'mine.txt');
  assert.match((await mods(['export', path])).stdout, /The mod "Mine" is in .*mine\.txt/);
  assert.equal(await readFile(path, 'utf8'), modToText(mine));
  await writeFile(path, 'keep');
  const again = await mods(['export', path]);
  assert.deepEqual([again.code, again.stderr], [2, 'INVALID_USAGE: This file exists already. Choose a new file.\n']);
  assert.equal(await readFile(path, 'utf8'), 'keep');
});

test('without a saved mod export says so, with nothing on stdout', async () => {
  saved = null;
  const result = await mods(['export']);
  assert.deepEqual([result.code, result.stdout], [5, '']);
  assert.match(result.stderr, /You have no saved mod/);
});

test('import shows what it is and asks; a whole mod replaces the saved one', async () => {
  const path = await file(text);
  const no = await mods(['import', path], false);
  assert.deepEqual([no.code, no.stdout, no.asked], [2, '', ['Save it on your account?']]);
  assert.match(no.stderr, /The mod "Night"\. It replaces all[\s\S]*style\.css\s+27\nkeys\.json\s+15\nGood to know:\n- keys\.json: these keys sail your boat: t \(tack\)\.\nCANCELLED: Nothing was changed/);
  assert.equal(puts().length, 0);

  const yes = await mods(['import', path], true);
  assert.equal(yes.code, 0, yes.stderr);
  assert.match(yes.stdout, /^Saved the mod "Night" on your account\. Open website tabs change by themselves, within seconds or when you come back to the tab, unless/);
  assert.deepEqual(puts()[0].body, { mod: { content: sent(modFromText(text).mod), enabled: true }, version: 3 });
  assert.equal('script' in saved.content, false);
});

test('a text with only some files changes only those', async () => {
  const result = await mods(['import', await file('Here you go!\n```\n=== style.css\na { color: green }\n```\n'), '--yes']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stderr, /The other files of the one you have saved stay/);
  assert.deepEqual(saved.content, { ...mine, css: 'a { color: green }' });
  await mods(['import', await file('=== script.js\nmv.command("gybe")'), '--yes']);
  assert.deepEqual(saved.content, { ...mine, css: 'a { color: green }', script: 'mv.command("gybe")' });
});

test('an import of some files keeps all that the server has, also what this version does not know', async () => {
  const theirs = { ...mine, wgsl: 'fn sky() {}', scent: 'salt', layout: { ...mine.layout, desktop: { ...mine.layout.desktop, later: 1 } } };
  saved.content = theirs;
  assert.equal((await mods(['import', await file('=== style.css\nb{}\n\n=== shader.glsl\nvec3 sky() {}'), '--yes'])).code, 0);
  assert.deepEqual(puts()[0].body.mod.content, { ...theirs, css: 'b{}', glsl: 'vec3 sky() {}' });
});

test('shaders are files of a mod', async () => {
  const path = await file('MarineVerse mod 1: Sea\n\n=== shader.glsl\nvec3 sky() {}\n\n=== shader.wgsl\nfn sky() {}\n');
  assert.deepEqual((await mods(['check', path, '--json'])).json().data.mod_check.files, [{ file: 'shader.glsl', bytes: 13 }, { file: 'shader.wgsl', bytes: 11 }]);
  assert.equal((await mods(['import', path, '--yes'])).code, 0);
  assert.equal((await mods(['export'])).stdout, modToText(modFromText(await readFile(path, 'utf8')).mod));
});

test('look and set list what there is, of the saved mod or of an empty one', async () => {
  saved.content = { ...mine, picture: '{ "sea": { "contrast": 30 } }' };
  const looks = await mods(['look']);
  assert.deepEqual([looks.code, looks.stderr], [0, '']);
  assert.match(looks.stdout, /^Now:\n {2}everything: as it is\n[\s\S]*Starry night/);
  assert.match((await mods(['set', 'sea'])).stdout, /For sea[\s\S]*contrast: 30 \(-100 to 100\)/);
  assert.match((await mods(['set', '--json'])).json().data.text, /contrast: 0 \(-100 to 100\)/);
  const range = await mods(['set', 'contrast']);
  assert.deepEqual([range.code, range.stderr], [2, 'INVALID_USAGE: contrast is a number from -100 to 100. It is 0 now.\n']);
  saved = null;
  assert.match((await mods(['look'])).stdout, /everything: as it is/);
  assert.match((await mods(['set'])).stdout, /For everything/);
  assert.equal(puts().length, 0);
});

test('look and set change one thing of the saved mod and keep the rest, also what this version does not know', async () => {
  const theirs = { ...mine, scent: 'salt' };
  saved = { ...saved, content: theirs, enabled: false };
  const look = await mods(['look', 'starry night', 'sky'], true);
  assert.deepEqual([look.code, look.stderr, look.asked], [0, 'sky: Starry night.\n', ['Save it on your account?']]);
  assert.match(look.stdout, /^sky: Starry night\. Saved the mod "Mine" on your account\. Open website tabs change by themselves/);
  const { mod, version } = puts()[0].body;
  assert.deepEqual([version, mod.enabled], [3, true]);
  const { glsl, wgsl, ...rest } = mod.content;
  assert.ok(glsl.startsWith('// == sky') && wgsl.startsWith('// == sky'));
  const { glsl: _g, wgsl: _w, ...same } = theirs;
  assert.deepEqual(rest, same);

  const { data } = (await mods(['set', 'brush size', '1.5', 'sky', '--yes', '--json'])).json();
  assert.deepEqual([data.done, data.mod_saved.version], ['sky: Brush size 1.5 (was 1).', 5]);
  assert.match(saved.content.wgsl, /= 1\.5;/);
  for (const args of [['set', 'temperature', '-20', 'sea', '--yes'], ['--json', 'set', '--yes', 'contrast', '-20.5']]) {
    const result = await mods(args);
    assert.equal(result.code, 0, result.stderr);
  }
  assert.deepEqual(JSON.parse(saved.content.picture), { contrast: -20.5, sea: { temperature: -20 } });
  assert.equal(saved.content.scent, 'salt');
});

test('look and set start a mod when there is none', async () => {
  saved = null;
  assert.equal((await mods(['set', 'contrast', '20', '--yes'])).code, 0);
  assert.equal(puts()[0].body.version, null);
  assert.deepEqual(saved.content, { layout: emptyMod().layout, picture: '{\n  "contrast": 20\n}\n' });
});

test('look and set save nothing when it can not be done, nobody agrees, or it was changed meanwhile', async () => {
  for (const [args, message] of [[['look', 'Nope'], /There is no look "Nope"/], [['look', 'Starry night', 'moon'], /There is no part "moon"/], [['set', 'contrast', '400'], /from -100 to 100/], [['set', 'nope', '1'], /There is no "nope"/]]) {
    const result = await mods([...args, '--yes']);
    assert.equal(result.code, 2);
    assert.match(result.stderr, message);
  }
  assert.equal((await mods(['set', 'contrast', '20'], false)).code, 2);
  requests = [];
  assert.match((await mods(['set', 'contrast', '20'])).stderr, /Add --yes/);
  await signedIn(['public', 'globe_mods_read']);
  assert.match((await mods(['look', 'Starry night'], true)).stderr, /Run marineverse login again/);
  assert.equal(requests.length, 0);
  assert.equal((await mods(['look'])).code, 0, 'listing only reads');
  await signedIn();
  let stderr = '';
  await run(['node', 'marineverse', 'globe', 'mods', 'set', 'contrast', '20'], { client: env => new MarineVerseClient(env), stdout: assert.fail, stderr: s => stderr += s,
    isInteractive: () => true, confirm: async () => { saved = { ...saved, version: 9 }; return true; } });
  assert.match(stderr, /CONFLICT: Your saved mod was changed meanwhile/);
  assert.equal(saved.content, mine);
});

test('check tells what is wrong in the picture and in the shaders, of the files it is given', async () => {
  const problems = async (...args) => (await mods([...args, '--json'])).json().data.mod_check.problems;
  const wrong = await problems('check', await file('=== picture.json\n{ "contrast": 400, "nope": 1 }\n\n=== shader.wgsl\n\nfn sky(s: Sky, n: Now) -> vec3f { return s.ours;\n'));
  assert.equal(wrong.filter(problem => problem.startsWith('picture.json')).length, 2);
  assert.ok(wrong.some(problem => problem.startsWith('shader.wgsl')), wrong.join());
  saved.content = { ...mine, wgsl: 'fn sky(s: Sky, n: Now) -> vec3f { return s.ours;' };
  assert.deepEqual(await problems('import', await file('=== style.css\na{}'), '--yes'), []);
});

test('a first mod is saved too', async () => {
  saved = null;
  assert.equal((await mods(['import', await file(text), '--yes'])).code, 0);
  assert.deepEqual(saved.content, sent(modFromText(text).mod));
  assert.equal(puts()[0].body.version, null);
});

test('where nobody can be asked, import and delete need --yes', async () => {
  const path = await file(text);
  for (const args of [['import', path], ['import', path, '--json'], ['delete'], ['delete', '--json']]) {
    const result = await mods(args);
    assert.equal(result.code, 2);
    assert.match(result.stdout + result.stderr, /Add --yes/);
  }
  assert.equal(requests.length, 0);
  const { data } = (await mods(['import', path, '--yes', '--json'])).json();
  assert.deepEqual(data.mod_saved, { name: 'Night', enabled: true, version: 4, updatedAt: '2026-12-24T10:00:00Z' });
  assert.deepEqual(data.mod_check.files, [{ file: 'style.css', bytes: 27 }, { file: 'keys.json', bytes: 15 }]);
});

test('without --yes, a mod from the keyboard is refused before it is read', async () => {
  for (const args of [['import'], ['import', '-']]) {
    const result = await mods(args, true);
    assert.deepEqual([result.code, result.asked, requests.length], [2, [], 0]);
    assert.match(result.stderr, /Add --yes: with a mod from a pipe or the keyboard you can't be asked\. Or name a file/);
  }
});

test('a mod that was saved elsewhere meanwhile is not overwritten', async () => {
  const elsewhere = { ...saved, version: 4, content: { ...mine, name: 'Elsewhere' } };
  let stderr = '';
  const code = await run(['node', 'marineverse', 'globe', 'mods', 'import', await file(text)], { client: env => new MarineVerseClient(env), stdout: assert.fail, stderr: s => stderr += s,
    isInteractive: () => true, confirm: async () => { saved = elsewhere; return true; } });
  assert.equal(code, 6);
  assert.match(stderr, /CONFLICT: Your saved mod was changed meanwhile, so nothing was saved\. Run the same command again\./);
  assert.equal(saved, elsewhere);
});

test('bytes are those of each file, also when it is emptied or a script has the first line of another', async () => {
  assert.deepEqual(Object.keys(FIELDS), MOD_FILES);
  assert.deepEqual(['name', ...Object.values(FIELDS)].sort(), Object.keys(emptyMod()).sort());
  const files = async content => (await mods(['check', await file(content), '--json'])).json().data.mod_check.files;
  assert.deepEqual(await files('=== style.css\n\n=== script.js\nmv.notice("é")'), [{ file: 'style.css', bytes: 0 }, { file: 'script.js', bytes: 15 }]);
  assert.deepEqual(await files('=== script.js\n1 // \\n === style.css'), [{ file: 'script.js', bytes: 21 }]);
  saved.content = { ...mine, script: 'const same = 1\n=== style.css\n+ 1;' };
  assert.deepEqual((await mods(['import', await file('=== style.css\na{}'), '--yes', '--json'])).json().data.mod_check.files, [{ file: 'style.css', bytes: 3 }]);
});

test('what is far too long for a mod is not read to its end', async () => {
  const long = '=== style.css\n'.padEnd(5_000_000, 'x');
  const results = [await mods(['check', await file(long)]), await piped(long, 'check')];
  if (process.platform !== 'win32') results.push(await mods(['check', '/dev/zero']));
  for (const { code, stderr } of results) assert.deepEqual([code, stderr], [6, 'VALIDATION_ERROR: This is over 300 KB, too much for a mod.\n']);
});

test('what is no mod is refused before the server is asked for anything', async () => {
  for (const [content, message] of [['hello', /This is no mod/], [`=== style.css\n${'x'.repeat(110_000)}`, /too long/]]) {
    for (const command of ['check', 'import']) {
      const result = await mods([command, await file(content)], true);
      assert.equal(result.code, 6);
      assert.match(result.stderr, message);
    }
  }
  assert.match((await mods(['check', join(work, 'missing.txt')])).stderr, /Could not read the file \(ENOENT\)/);
  assert.equal(requests.length, 0);
});

test('check names every problem and what to know of someone else’s mod, without a login', async () => {
  const path = await file(`MarineVerse mod 1: Bad

=== layout.json
{ "desktop": { "bar": ["nope"] } }

=== style.css
/* url( in a comment is fine */
@import "https://x.example.com/a.css";
a { background: URL(https://x.example.com/a.png) }

=== keys.json
{ "t": "rm", "g": "gybe", "a": "" }

=== script.js
fetch('https://x.example.com'); mv.command('tack')

=== images.json
{ "wood": "https://pics.example.com/w.png", "BAD": "x" }

=== widgets.json
{ "a": { "use": "nothing" } }

=== other.txt
hello
`);
  const { code, stdout } = await mods(['check', path]);
  assert.equal(code, 0);
  for (const said of [/"other\.txt" is not a file of a mod/, /unknown readings: nope/, /"rm" is not something a mod can do/, /images\.json: "BAD"/, /widgets\.json: "a" needs/,
    /style\.css uses @import url\(:/, /script\.js uses fetch/, /these keys sail your boat: g \(gybe\)/, /take the place of keys of the view: a\./, /wants to sail your boat/, /You allow a script to sail the boat on the website, in each browser/, /images come from pics\.example\.com\. You allow that site on the website, in each browser/]) assert.match(stdout, said);
  const { mod_check: check } = (await mods(['check', path, '--json'])).json().data;
  assert.deepEqual([check.name, check.whole, check.files.length, check.problems.length, check.warnings.length], ['Bad', true, 6, 5, 7]);
  assert.equal(requests.length, 0);
  assert.deepEqual((await mods(['check', await file('=== style.css\n/* url( */ a { color: red }'), '--json'])).json().data.mod_check.warnings, []);
});

test('a script that hides what it does is told of too', async () => {
  const warnings = async script => (await mods(['check', await file(`=== script.js\n${script}`), '--json'])).json().data.mod_check.warnings.join('\n');
  for (const script of ["mv['command']('tack')", "mv.command('ta' + 'ck')", 'const { command } = mv; command(x)']) assert.match(await warnings(script), /wants to sail your boat[\s\S]*You allow a script to sail/, script);
  assert.match(await warnings("new WebTransport(x); new Worker(x); Function('x')()"), /uses WebTransport, Worker, Function/);
  assert.equal(await warnings("mv.command('hide minimap')"), '');
});

test('a shortcut for a theme that nothing knows is told of, once the whole mod is there', async () => {
  const keys = '=== keys.json\n{ "1": "theme race" }';
  const themes = async (...args) => (await mods([...args, '--json'])).json().data.mod_check.warnings.filter(warning => warning.includes('"theme race"')).length;
  assert.equal(await themes('check', await file(`MarineVerse mod 1: A\n\n${keys}`)), 1);
  assert.equal(await themes('check', await file(`MarineVerse mod 1: A\n\n${keys}\n\n=== style.css\n[data-theme="race"] a { color: red }`)), 0);
  assert.equal(await themes('check', await file(keys)), 0, 'the saved mod may have it');
  assert.equal(await themes('import', await file(keys), '--yes'), 1);
  saved.content = { ...mine, css: '[data-theme="race"] a { color: red }' };
  assert.equal(await themes('import', await file(keys), '--yes'), 0);
});

test('what the server has is read as a mod before it is used', async () => {
  saved.content = { css: 'a{}', keys: 7, layout: { desktop: { bar: ['sog', '<img>'] } }, scent: 'salt' };
  const { code, stdout } = await mods(['export']);
  assert.equal(code, 0);
  assert.match(stdout, /=== style\.css\na\{\}/);
  assert.doesNotMatch(stdout, /img|keys\.json|salt/);
});

test('what the server refuses is said, and an old session has to log in again', async () => {
  const path = await file(text);
  answer = [422, { errors: ['Content is larger than 100 KB'] }];
  const refused = await mods(['delete', '--yes']);
  assert.deepEqual([refused.code, refused.stderr.startsWith('VALIDATION_ERROR: Content is larger than 100 KB')], [6, true]);
  answer = undefined;
  requests = [];
  await signedIn(['public', 'globe_read', 'globe_write']);
  for (const args of [['export'], ['import', join(work, 'missing.txt')], ['delete']]) {
    const old = await mods(args, true);
    assert.deepEqual([old.code, old.asked], [3, []]);
    assert.match(old.stderr, /Run marineverse login again/);
  }
  assert.equal(requests.length, 0);
});

test('delete asks first', async () => {
  assert.equal((await mods(['delete'], false)).code, 2);
  assert.ok(saved);
  const result = await mods(['delete'], true);
  assert.deepEqual([result.code, result.asked], [0, ['Delete the mod saved on your account?']]);
  assert.equal(result.stdout, 'Deleted the mod from your account. Open website tabs go back to the normal view.\n');
  assert.equal(saved, null);
});

test('every example is a mod without problems, and goes in as it is printed', async () => {
  const names = (await mods(['examples', '--json'])).json().data.mod_examples;
  assert.equal((await mods(['examples'])).stdout, `${names.join('\n')}\n`);
  assert.ok(names.includes('Gaming') && names.includes('css/Gaming') && names.includes('widgets/Bridge'));
  for (const name of names) {
    const { code, stdout } = await mods(['examples', name.toUpperCase()]);
    assert.equal(code, 0);
    const { mod_check: check } = (await mods(['check', await file(stdout), '--json'])).json().data;
    assert.deepEqual([name, check.whole, check.problems], [name, !name.includes('/'), []]);
  }
  assert.match((await mods(['examples', 'nope'])).stderr, /Choose one of: .*Gaming, .*css\/Gaming/);
});

test('the guide, whole or one part', async () => {
  const whole = (await mods(['guide'])).stdout;
  assert.match(whole, /=== layout\.json/);
  assert.match(whole, /marineverse globe mods check FILE/);
  const part = (await mods(['guide', 'keys'])).stdout;
  assert.ok(part.includes('Shift+M') && whole.includes(part.trim()));
  assert.match((await mods(['guide', 'nope'])).stderr, /Choose one of: layout, style/);
  assert.equal(requests.length, 0);
});

test('copy-mods follows what the files import, also in folders, and not out of the folder', async () => {
  const folder = pathToFileURL(`${work}/`);
  await mkdir(join(work, 'examples'));
  await file("import { b } from './b.mjs';\nimport {\n  c,\n} from './examples/c.mjs';\nexport const d = './not-imported.mjs';\n", 'a.mjs');
  await file("export * from './a.mjs';\n", 'b.mjs');
  await file("import '../e.mjs';\n", 'examples/c.mjs');
  await file('', 'e.mjs');
  assert.deepEqual(withImports(folder, ['a.mjs']), ['a.mjs', 'b.mjs', 'examples/c.mjs', 'e.mjs']);
  await file("import '../../outside.mjs';\n", 'e.mjs');
  assert.throws(() => withImports(folder, ['a.mjs']), /e\.mjs imports \.\.\/\.\.\/outside\.mjs, which is outside/);
});

const CONTROL = /[\x00-\x09\x0b-\x1f\x7f-\x9f]/;
const nasty = '\x1b]0;title\x07a { color: red }\x1b[2J\n\tb { color: \x9b31m }\r';
test('a mod can do nothing to a terminal, and goes unchanged into a pipe, a file and JSON', async () => {
  saved.content = { ...mine, name: 'Bad\x1b[2J', css: nasty };
  const exact = modToText(saved.content);
  assert.ok(CONTROL.test(exact));
  const screen = await mods(['export'], undefined, true);
  assert.doesNotMatch(screen.stdout, CONTROL);
  assert.match(screen.stdout, /a \{ color: red \}\n b \{ color/);
  assert.equal((await mods(['export'])).stdout, exact);
  assert.equal((await mods(['export', '--json'], undefined, true)).json().data.text, exact);
  const path = join(work, 'exact.txt');
  assert.doesNotMatch((await mods(['export', path], undefined, true)).stdout, CONTROL);
  assert.equal(await readFile(path, 'utf8'), exact);
  if (process.platform !== 'win32') assert.equal((await piped('', 'export')).stdout, exact);
});

test('names, files and problems in the report have no control sequences', async () => {
  const path = await file('MarineVerse mod 1: Bad\x1b[2J\n\n=== images.json\n{ "\\u001b[2Jx": "y", "\\u009b31m": 1 }\n\n=== keys.json\n{ "t": "\\u001b]0;x\\u0007" }\n\n=== style.css\n@import "\x1b[2J";\n');
  for (const args of [['check', path], ['import', path, '--yes']]) {
    const result = await mods(args, undefined, true);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout + result.stderr, /Left out or wrong:/);
    assert.doesNotMatch(result.stdout + result.stderr, CONTROL);
  }
});

test('pipes: export into import, with or without -, and nothing else on stdout', { skip: process.platform === 'win32' }, async () => {
  const printed = await piped('', 'export');
  assert.deepEqual([printed.code, printed.stdout, printed.stderr], [0, modToText(mine), '']);
  const refused = await piped(printed.stdout, 'import');
  assert.equal(refused.code, 2);
  assert.match(refused.stderr, /Add --yes/);
  for (const args of [['import', '--yes'], ['import', '-', '--yes']]) {
    saved = { ...saved, content: { ...mine } };
    const result = await piped(printed.stdout, ...args);
    assert.equal(result.code, 0, result.stderr);
    assert.deepEqual(saved.content, sent(mine));
  }
  assert.equal((await piped('', 'import', '--yes')).code, 6);
});
