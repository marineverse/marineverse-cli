import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Mods of the Globe 3D view are the website's: src/mods/ is a copy of its code for them. After a change there: node scripts/copy-mods.mjs
export const website = new URL('../../marineverse-frontend/src/globe3d/mods/', import.meta.url);
export const copies = new URL('../src/mods/', import.meta.url);
// What the CLI uses: the format, its checks, the guide, the examples, and changing one thing by its name
const entries = ['modFormat.mjs', 'modImages.mjs', 'modCheck.mjs', 'modGuide.mjs', 'modExamples.mjs', 'modLooks.mjs'];
const IMPORT = /^(?:import\s+|(?:import|export)\s[^'"=]*?from\s+)['"](\.[^'"]+)['"]/gm;

// These files of a folder and all that they import, as paths in it
export function withImports(folder, names) {
  const found = new Set(names);
  // A set also goes on to what is added on the way
  for (const name of found) {
    const file = new URL(name, folder);
    for (const [, path] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      const { href } = new URL(path, file);
      if (!href.startsWith(folder.href)) throw new Error(`${name} imports ${path}, which is outside the folder of the mods, so the CLI can't have a copy.`);
      found.add(href.slice(folder.href.length));
    }
  }
  return [...found];
}

export const websiteIsHere = () => existsSync(website);
export const modules = () => withImports(website, entries);
export const copyOf = name => `// Copied from marineverse-frontend/src/globe3d/mods/${name} by scripts/copy-mods.mjs. Change it there.\n${readFileSync(new URL(name, website), 'utf8')}`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const texts = modules().map(name => [new URL(name, copies), copyOf(name)]);
  // Also what was built from them, so a file that is gone is not published
  for (const folder of [copies, new URL('../dist/mods/', import.meta.url)]) rmSync(folder, { recursive: true, force: true });
  for (const [file, text] of texts) {
    mkdirSync(new URL('./', file), { recursive: true });
    writeFileSync(file, text);
  }
  console.log(`Copied ${texts.length} files to ${fileURLToPath(copies)}`);
}
