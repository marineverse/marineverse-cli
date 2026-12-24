import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import type { Auth } from './auth.js';
import { CliError, errno, usage } from './errors.js';
import { keyWarnings, scriptSails, scriptWarnings, themeWarnings } from './mods/modCheck.mjs';
import { FILE_EXAMPLES, MOD_EXAMPLES } from './mods/modExamples.mjs';
import { emptyMod, MOD_FILES, modFromText, modToText, readMod } from './mods/modFormat.mjs';
import { forAi, GUIDES } from './mods/modGuide.mjs';
import { hostsOf, readImages } from './mods/modImages.mjs';

// A player's own look of the Globe 3D view. What a mod is and how it is shared as text is the website's: src/mods/ is a copy of its code (scripts/copy-mods.mjs)
const path = '/api/v3/globe/mod';
const reads = 'globe_mods_read', writes = 'globe_mods_write';
// Far over what a mod can be
const maxTextKb = 300;
interface Mod { name: string; layout: unknown; css: string; keys: string; script: string; images: string; widgets: string }
interface Saved { content: Mod; enabled: boolean; version: number; updatedAt: string }
export interface ModCheck { name: string; whole: boolean; files: { file: string; bytes: number }[]; problems: string[]; warnings: string[] }

const about = ({ content, enabled, version, updatedAt }: Saved) => ({ name: content.name, enabled, version, updatedAt });

// The files of the text and what they are in a mod
export const fileTexts = (mod: Mod): Record<string, string> => ({ 'layout.json': JSON.stringify(mod.layout, null, 2), 'style.css': mod.css, 'keys.json': mod.keys,
  'script.js': mod.script, 'images.json': mod.images, 'widgets.json': mod.widgets });

// What the website leaves out of a style, as LOADS in modCss.mjs, which needs the browser to read CSS
const LOADS = /@import|@font-face|url\(|image-set\(|image\(|src\(|\\/gi;
function styleWarnings(css: string): string[] {
  const found = [...new Set(css.replace(/\/\*[\s\S]*?\*\//g, '').match(LOADS)?.map(word => word.toLowerCase()))];
  return found.length ? [`style.css uses ${found.join(' ')}: the website leaves out rules with that, as they can load from the web. Put images in images.json.`] : [];
}

// mine: the mod that a text with only some files changes, when it is known
export function checkMod(text: string, mine?: Mod): { mod: Mod; check: ModCheck } {
  const found = modFromText(text, (mine ?? emptyMod()) as any) as { error?: string; mod: Mod; files: string[]; problems: string[] };
  if (found.error) throw new CliError('VALIDATION_ERROR', found.error === 'tooLong' ? 'This text is too long for a mod.' : 'This is no mod. A mod has lines like "=== style.css". marineverse globe mods guide tells more.', 6);
  const { mod, files, problems } = found;
  // Only a whole mod brings its own name, and no name has a line break
  const whole = (modFromText(text, { ...emptyMod(), name: '\n' }) as { mod: Mod }).mod.name !== '\n';
  const texts = fileTexts(mod);
  const hosts: string[] = files.includes('images.json') ? hostsOf(readImages(mod.images).images) as string[] : [];
  return { mod, check: { name: mod.name, whole, files: files.map(file => ({ file, bytes: Buffer.byteLength(texts[file]!) })), problems, warnings: [
    ...(files.includes('style.css') ? styleWarnings(mod.css) : []), ...(files.includes('keys.json') ? keyWarnings(mod.keys) : []),
    // A theme can be in any file, so all of the mod has to be here
    ...(whole || mine ? themeWarnings(mod) : []),
    ...(files.includes('script.js') ? scriptWarnings(mod.script) : []),
    ...(files.includes('script.js') && scriptSails(mod.script) ? ['You allow a script to sail the boat on the website, in each browser.'] : []),
    ...hosts.map(host => `images.json: images come from ${host}. You allow that site on the website, in each browser, under Images in the mod editor.`)] } };
}

// file: - or none is what is piped in
export async function readModText(file?: string): Promise<string> {
  if (!file && process.stdin.isTTY) usage('Say which file, or pipe a mod in: marineverse globe mods import my-mod.txt.');
  const chunks: Buffer[] = [];
  let bytes = 0;
  try {
    for await (const chunk of !file || file === '-' ? process.stdin : createReadStream(file)) {
      chunks.push(chunk);
      bytes += chunk.length;
      if (bytes > maxTextKb * 1024) throw new CliError('VALIDATION_ERROR', `This is over ${maxTextKb} KB, too much for a mod.`, 6);
    }
  } catch (error) {
    throw error instanceof CliError ? error : new CliError('FILESYSTEM_ERROR', `Could not read the file (${errno(error)}).`, 2);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export const modGuideParts = Object.keys(GUIDES);
export function modGuide(part?: string) {
  if (part === undefined) return { text: `${forAi(emptyMod())}(Here: "My mod now" above is the view without a mod. marineverse globe mods export prints the one that is saved. Write yours to a file, then marineverse globe mods check FILE tells what is wrong with it and marineverse globe mods import FILE saves it: ask the person first. A file can have only the files you change. marineverse globe mods examples lists examples, and marineverse globe mods guide style prints one part of this.)` };
  if (!Object.hasOwn(GUIDES, part)) usage(`Choose one of: ${modGuideParts.join(', ')}.`);
  return { text: GUIDES[part as keyof typeof GUIDES] };
}

// Whole mods by name, and single files as css/Gaming
const examples: { name: string; text: string }[] = [
  ...MOD_EXAMPLES.map(({ mod }) => ({ name: mod!.name as string, text: modToText(mod) })),
  ...Object.entries(FILE_EXAMPLES).flatMap(([kind, all]) => (all as [string, string][]).map(([name, content]) => ({ name: `${kind}/${name}`,
    text: `=== ${MOD_FILES.find(file => file.startsWith(`${kind}.`) || file.endsWith(`.${kind}`))}\n${content}` }))),
];
export function modExamples(name?: string) {
  if (name === undefined) return { mod_examples: examples.map(example => example.name) };
  return examples.find(example => example.name.toLowerCase() === name.toLowerCase()) ?? usage(`Choose one of: ${examples.map(example => example.name).join(', ')}.`);
}

export class GlobeModsClient {
  constructor(private readonly auth: Auth) {}

  private read(result: any): Saved | null {
    if (result?.mod === null) return null;
    if (!result?.mod?.content || typeof result.mod.content !== 'object') throw new CliError('INVALID_RESPONSE', 'Unexpected mod response.');
    return { ...result.mod, content: readMod(result.mod.content) as Mod };
  }
  private async saved() { return this.read(await this.auth.get(path, reads)); }

  // Before anything is read or asked
  mayChange() { return this.auth.requireScopes([reads, writes]); }

  async export(file?: string) {
    const saved = await this.saved();
    if (!saved) throw new CliError('NOT_FOUND', 'You have no saved mod. marineverse globe mods examples lists some to start from.', 5);
    const text = modToText(saved.content);
    if (!file || file === '-') return { ...about(saved), text };
    try { await writeFile(file, text, { flag: 'wx' }); }
    catch (error) {
      if (errno(error) === 'EEXIST') usage('This file exists already. Choose a new file.');
      throw new CliError('FILESYSTEM_ERROR', `Could not save the file (${errno(error)}).`, 2);
    }
    return { mod_file: { file, ...about(saved) } };
  }

  // agree: shows what was found and asks. It throws when the answer is no
  async import(text: string, agree: (check: ModCheck) => Promise<void>) {
    checkMod(text); // no mod at all: nothing to ask the server for
    const saved = await this.saved();
    const { mod, check } = checkMod(text, saved?.content ?? emptyMod());
    await agree(check);
    // As on the website, a mod that is put in is on
    const result = this.read(await this.auth.write('PUT', path, { mod: { content: mod, enabled: true }, version: saved?.version ?? null }, writes).catch(error => {
      if (!(error instanceof CliError) || error.diagnostics?.http_status !== 409) throw error;
      throw new CliError('CONFLICT', 'Your saved mod was changed meanwhile, so nothing was saved. Run import again.', 6);
    }));
    if (!result) throw new CliError('INVALID_RESPONSE', 'Unexpected mod response.');
    return { mod_saved: about(result), mod_check: check };
  }

  async delete() {
    await this.auth.write('DELETE', path, {}, writes);
    return { mod_deleted: true };
  }
}
