// Copied from marineverse-frontend/src/globe3d/mods/modCss.mjs by scripts/copy-mods.mjs. Change it there.
import { MOD_PARTS, MOD_READINGS, PHONE_MAX_HEIGHT, PHONE_MAX_WIDTH } from './modFormat.mjs';

// A mod's CSS reaches the parts of the view ([data-part]) and what is in them, and of the 3D picture ([data-picture]) only its colours. Nothing else: not the page,
// the map credits or the Mod button, which also stay above whatever it does (MAX_Z). The browser's parser reads it, so a stray } ends nothing, and every selector gets a condition on what it finds.
// (@scope would do that, but in it [data-part="helm"] button finds nothing, as the part itself is not in its own scope.) :root rules set the colours
// (--globe-ui-*, --hud-*) of the view

const VIEW = '[data-mod]';
// Not a script's button that sails the boat (ModButtons): nobody can hide it or stretch it over the view
const PART = `${VIEW} [data-part]:not([data-sails])`;
const IN_PART = `:where(${PART}, ${PART} *)`;
// Loads from elsewhere, which could tell another site who is looking. A backslash can spell url( in a custom property, so it goes too
const LOADS = /url\(|image-set\(|image\(|src\(|\\/i;
const WIDTHS = /^(?:(?:only )?(?:screen|all) and )?((?:\([^()]*\bwidth\b[^()]*\)(?: (?:and|or) )?)+)$/i;

// The Mod button and the credits are at 1000 and more (Mods.module.scss)
const MAX_Z = 500;
const layer = value => (/^-?\d+$/.test(value.trim()) ? String(Math.min(MAX_Z, parseInt(value, 10))) : 'auto');
// The picture's colours: these functions with plain numbers
const STATE = '\\[data-(?:palette|screen|theme|live-[a-z]+)[~|^$*]?="[^"\\[\\]\\\\]{1,40}"\\]';
const PICTURE = new RegExp(`^(?:(?:${STATE})+ )?\\[data-picture\\]$`);
const ROOT = new RegExp(`^:root(?:${STATE})*$`);
const OURS = new RegExp(`^\\[data-mod\\](?:\\[data-mod\\]\\[data-mod\\])?(?:${STATE})*(?: \\[data-picture\\])?$`);
const FILTER = /^(none|(\s*(brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia|blur)\(\s*-?[\d.]+(%|deg|rad|turn|px)?\s*\))+)$/;
// The colours of the view, and what a mod names itself
const COLOUR = /^--(globe-ui|hud|mod)-[\w-]+$/;

const kindOf = rule => rule.constructor.name;
const label = rule => (rule.selectorText || rule.cssText).slice(0, 60);

// Cuts a selector as the browser writes it at its own commas, or at what comes before its ::pseudo-element: not in brackets or texts
function cut(selector, mark) {
  const pieces = [''];
  let depth = 0;
  let quote = null;
  for (let at = 0; at < selector.length; at += 1) {
    const sign = selector[at];
    if (quote) { if (sign === quote) quote = null; } else if (sign === '"' || sign === "'") quote = sign;
    else if ('(['.includes(sign)) depth += 1;
    else if (')]'.includes(sign)) depth -= 1;
    else if (!depth && selector.startsWith(mark, at)) { pieces.push(''); at += mark.length - 1; continue; }
    pieces[pieces.length - 1] += sign;
  }
  return pieces;
}
const limit = selector => cut(selector, ',').map((one) => {
  const [element, ...pseudo] = cut(one.trim(), '::');
  return `${element}${IN_PART}${pseudo.map(name => `::${name}`).join('')}`;
}).join(', ');

// rules: what the browser parsed. { css, count: rules in use, skipped: [{ rule, reason: 'loads' | 'notAllowed' }], selectors: what they look for }
export function scopeRules(rules) {
  const skipped = [];
  const selectors = [];
  let count = 0;
  // The start of a group, from what the browser understood of it, never from its text: a bracket in a string there could end the rule early.
  // null: it has more in it than a plain condition
  const startOf = (rule) => {
    const condition = kindOf(rule) === 'CSSMediaRule' ? rule.media?.mediaText ?? rule.conditionText : rule.conditionText;
    if (!condition || !/^[\w\s().,:%<>=/#+*-]+$/.test(condition) || LOADS.test(condition)) return null;
    // Widths are those of the view, so a phone layout also shows in a narrow view on a big screen
    const width = kindOf(rule) === 'CSSMediaRule' && WIDTHS.exec(condition)?.[1];
    return width ? `@container view ${width}` : `${{ CSSMediaRule: '@media', CSSSupportsRule: '@supports', CSSContainerRule: '@container' }[kindOf(rule)]} ${condition}`;
  };
  // Animations have names for the whole page: a mod's get their own
  const moves = [];
  (function find(list) { for (const rule of list) { if (kindOf(rule) === 'CSSKeyframesRule') moves.push(rule.name); else if (isGroup(rule)) find(rule.cssRules); } })(rules);
  // Changed by property, never in the text: a text can hold anything, also in quotes
  const change = (style, name, to) => { const value = style.getPropertyValue(name); if (value) style.setProperty(name, to(value), style.getPropertyPriority(name)); };
  const cleaned = (style) => {
    change(style, 'z-index', layer);
    change(style, 'animation-name', names => names.split(',').map(name => (moves.includes(name.trim()) ? `mod-${name.trim()}` : name.trim())).join(', '));
    return style.cssText;
  };
  function isGroup(rule) { return ['CSSMediaRule', 'CSSContainerRule', 'CSSSupportsRule'].includes(kindOf(rule)); }
  // A rule with the rules nested in it, which could look elsewhere: each gets the condition
  const styled = rule => `${limit(rule.selectorText)} { ${cleaned(rule.style)} ${[...(rule.cssRules || [])].map(nested).join(' ')} }`;
  const nested = (rule) => {
    if (kindOf(rule) === 'CSSStyleRule') return styled(rule);
    if (kindOf(rule) === 'CSSNestedDeclarations') return cleaned(rule.style);
    const start = isGroup(rule) && startOf(rule);
    return start ? `${start} { ${[...rule.cssRules].map(nested).join(' ')} }` : '';
  };
  const read = (list) => {
    let parts = '';
    let view = '';
    let free = '';
    for (const rule of list) {
      if (isGroup(rule)) {
        const start = startOf(rule);
        if (!start) { skipped.push({ rule: label(rule), reason: 'notAllowed' }); continue; }
        const inner = read(rule.cssRules);
        if (inner.parts) parts += `${start} {\n${inner.parts}}\n`;
        if (inner.view) view += `${start} {\n${inner.view}}\n`;
        free += inner.free;
      } else if (!['CSSStyleRule', 'CSSKeyframesRule'].includes(kindOf(rule))) skipped.push({ rule: label(rule), reason: 'notAllowed' });
      else if (LOADS.test(rule.cssText)) skipped.push({ rule: label(rule), reason: 'loads' });
      else {
        count += 1;
        if (kindOf(rule) === 'CSSKeyframesRule') free += /^[\w-]+$/.test(rule.name) ? `@keyframes mod-${rule.name} { ${[...rule.cssRules].map(frame => `${frame.keyText} { ${cleaned(frame.style)} }`).join(' ')} }\n` : '';
        // Also :root[data-palette="night"]: the view has these attributes, not the page
        else if (cut(rule.selectorText, ',').every(one => ROOT.test(one.trim()))) {
          const colours = [...rule.style].filter(name => COLOUR.test(name)).map(name => `${name}: ${rule.style.getPropertyValue(name)};`).join(' ');
          view += `${cut(rule.selectorText, ',').map(one => `${VIEW}${VIEW}${VIEW}${one.trim().slice(5)}`).join(', ')} { ${colours} }\n`; // over the palettes' own rules
        } else {
          if (rule.selectorText.includes('data-picture')) {
            const filter = rule.style.getPropertyValue('filter');
            if (!cut(rule.selectorText, ',').every(one => PICTURE.test(one.trim())) || !FILTER.test(filter)) { count -= 1; skipped.push({ rule: label(rule), reason: 'notAllowed' }); continue; }
            view += `${cut(rule.selectorText, ',').map(one => `${VIEW}${one.trim().startsWith('[data-picture]') ? ' ' : ''}${one.trim()}`).join(', ')} { filter: ${filter}; }\n`;
            continue;
          }
          selectors.push(...cut(rule.selectorText, ',').map(one => one.trim()));
          parts += `${styled(rule)}\n`;
        }
      }
    }
    return { parts, view, free };
  };
  const { parts, view, free } = read(rules);
  return { css: `${free}${view}${parts}`, count, skipped, selectors };
}

// Selectors that find nothing in the view that is open. What an element is only for a while (:hover, opened) doesn't count, nor parts and readings that
// are not there now: a watcher has no sails button, and the menu is closed
export function selectorsWithoutUse(selectors) {
  return [...new Set(selectors)].filter((selector) => {
    const [element] = cut(selector, '::');
    const named = [...element.matchAll(/\[data-(part|reading)="([^"]*)"\]/g)];
    if (named.some(([found, , name]) => ([...MOD_PARTS, 'menu-panel', 'panel', ...MOD_READINGS].includes(name) || /^(x|widget|button)-/.test(name)) && !document.querySelector(found))) return false;
    try { return !document.querySelector(`${element.replace(/:(hover|focus|focus-visible|focus-within|active)\b|\[(data-open|data-state|data-palette|data-screen|data-theme|data-live-[a-z]+|aria-expanded)[^\]]*\]/g, '') || '*'}${IN_PART}`); } catch { return false; }
  });
}

// The other way round, from the finished text: every rule in it has our condition. Whatever we overlooked, nothing gets out
function isLimited(css) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  // Of our own selectors, for the view, only colours, and for the picture only its filter
  const ours = ({ style, cssRules }, selector) => OURS.test(selector) && !cssRules?.length && [...style].every(name => (selector.endsWith('[data-picture]') ? name === 'filter' : COLOUR.test(name)));
  const ok = rule => cut(rule.selectorText, ',').every(one => one.replace(/::[\w-]+(\([^)]*\))?$/, '').trim().endsWith(IN_PART_READ) || ours(rule, one.trim()));
  // A kind of rule that isn't here is none of ours
  const LIMITED = {
    CSSStyleRule: rule => ok(rule) && all(rule.cssRules || []), CSSNestedDeclarations: () => true, CSSKeyframesRule: rule => rule.name.startsWith('mod-'),
    CSSMediaRule: rule => all(rule.cssRules), CSSSupportsRule: rule => all(rule.cssRules), CSSContainerRule: rule => all(rule.cssRules),
  };
  const all = rules => [...rules].every(rule => LIMITED[kindOf(rule)]?.(rule) ?? false);
  return all(sheet.cssRules);
}
// As the browser writes our condition
let IN_PART_READ = null;

export function compileModCss(text) {
  const none = { css: '', count: 0, skipped: [], selectors: [] };
  if (!text.trim() || typeof CSSStyleSheet === 'undefined') return none;
  const sheet = new CSSStyleSheet();
  if (!IN_PART_READ) { sheet.replaceSync(`a${IN_PART} {}`); IN_PART_READ = sheet.cssRules[0].selectorText.slice(1); }
  sheet.replaceSync(text); // leaves out @import
  const compiled = scopeRules(sheet.cssRules);
  if (/@import/i.test(text.replace(/\/\*[\s\S]*?\*\//g, ''))) compiled.skipped.push({ rule: '@import', reason: 'loads' });
  return isLimited(compiled.css) ? compiled : { ...none, skipped: [{ rule: 'style.css', reason: 'notAllowed' }] };
}

// The layout of one screen. :where keeps it as weak as one [data-part] selector, so the mod's own CSS, which comes after it, wins
// shown: parts a shortcut or script shows or hides for now: { minimap: false }
export function layoutCss({ sizes, parts }, shown = {}) {
  const rules = [];
  for (const id of new Set([...Object.keys(parts), ...Object.keys(shown)])) {
    const { hidden = false, size = 1, move, at, minWidth, maxWidth } = parts[id] ?? {};
    const part = `:where(${VIEW}) [data-part="${id}"]`;
    if (shown[id] === undefined ? hidden : !shown[id]) { rules.push(`${part} { display: none !important; }`); continue; }
    if (shown[id] === undefined) for (const width of [minWidth && `width < ${minWidth}px`, maxWidth && `width > ${maxWidth}px`].filter(Boolean)) rules.push(`@container view (${width}) { ${part} { display: none !important; } }`);
    // The map gets more room rather than bigger letters
    if (size !== 1 && id === 'minimap') rules.push(`${part}[data-state="expanded"] { width: min(${Math.round(280 * size)}px, 100% - 32px) !important; height: min(${Math.round(200 * size)}px, 100% - 32px) !important; }`);
    else if (size !== 1) rules.push(`${part} { zoom: ${size}; }`);
    if (at) continue; // modPlaces.mjs
    // translate counts in the part's own, zoomed pixels
    const zoom = id === 'minimap' ? 1 : size;
    if (move) rules.push(`${part}${id === 'minimap' ? ':not([data-state="enlarged"])' : ''} { translate: ${move.map(value => `${Math.round(value / zoom)}px`).join(' ')}; }`);
  }
  for (const [id, size] of Object.entries(sizes)) rules.push(`:where(${VIEW}) [data-bar] [data-reading="${id}"] { zoom: ${size}; }`);
  return rules.join('\n');
}

export const screenOf = ({ width, height }) => (width <= PHONE_MAX_WIDTH || height <= PHONE_MAX_HEIGHT ? 'phone' : 'desktop');
