// Copied from marineverse-frontend/src/globe3d/mods/modCheck.mjs by scripts/copy-mods.mjs. Change it there.
import { compileModCss, selectorsWithoutUse } from './modCss.mjs';
import { readCommand, readKeys } from './modFormat.mjs';
import { hostsOf, readImages } from './modImages.mjs';
import { readWidgets } from './modWidgets.mjs';

// Looks a mod over before it is used: what of it is left out, and what someone should know who got it from another person. In English, as the console's texts

// Not there for a script. It can do no harm by trying, but who does so wanted something else than a look
const MISSING = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|importScripts|localStorage|sessionStorage|indexedDB|document|window|parent|cookie|navigator|eval|postMessage)\b/g;
const withoutTexts = code => code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, ' ');

// Whether a script asks for a command that sails the boat, as far as its text tells
export const scriptSails = code => [...code.matchAll(/\bcommand\(\s*['"`]([^'"`]*)/g)].some(([, line]) => readCommand(line.replace(/\$\{[^}]*\}/g, '1'))?.kind === 'sail');

export function scriptWarnings(code) {
  const missing = [...new Set([...withoutTexts(code).matchAll(MISSING)].map(([word]) => word))];
  return [
    ...(missing.length ? [`script.js uses ${missing.join(', ')}, which a mod doesn't have: it can't reach the page, the internet or your login. If someone sent you this mod, ask why.`] : []),
    ...(scriptSails(code) ? ['script.js wants to sail your boat. It can only do so if you allow it.'] : []),
  ];
}

export function checkMod(mod) {
  const { skipped, selectors } = compileModCss(mod.css);
  const { images, problems } = readImages(mod.images);
  const waiting = hostsOf(images).filter(host => !mod.imageHosts.includes(host));
  return [
    ...skipped.map(({ rule, reason }) => `style.css: left out "${rule}", ${reason === 'loads' ? 'because it loads from the web by itself. Put images in images.json.' : 'which is not allowed in a mod.'}`),
    ...selectorsWithoutUse(selectors).map(selector => `style.css: "${selector.slice(0, 80)}" finds nothing in the view as it is now.`),
    ...readKeys(mod.keys).problems, ...problems, ...readWidgets(mod.widgets).problems, ...scriptWarnings(mod.script),
    ...waiting.map(host => `images.json: images from ${host} load once the person allows that site, under Images in the mod editor.`),
  ];
}
