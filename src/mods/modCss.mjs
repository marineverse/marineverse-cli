// Copied from marineverse-frontend/src/globe3d/mods/modCss.mjs by scripts/copy-mods.mjs. Change it there.
import { MOD_PARTS, MOD_READINGS, PHONE_MAX_WIDTH } from './modFormat.mjs';

// A mod's CSS reaches the parts of the view ([data-part]) and what is in them, and the 3D picture ([data-picture]), for its colours. Nothing else: not the page,
// the map credits or the Mod button. The browser's parser reads it, so a stray } ends nothing, and every selector gets a condition on what it finds.
// (@scope would do that, but in it [data-part="helm"] button finds nothing, as the part itself is not in its own scope.) :root rules set the colours
// (--globe-ui-*, --hud-*) of the view

const VIEW = '[data-mod]';
const PART = `${VIEW} :is([data-part], [data-picture])`;
const IN_PART = `:where(${PART}, ${PART} *)`;
// Loads from elsewhere, which could tell another site who is looking. A backslash can spell url( in a custom property, so it goes too
const LOADS = /url\(|image-set\(|image\(|src\(|\\/i;
const WIDTHS = /^(?:(?:only )?(?:screen|all) and )?((?:\([^()]*\bwidth\b[^()]*\)(?: (?:and|or) )?)+)$/i;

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
  const startOf = (rule) => {
    // Widths are those of the view, so a phone layout also shows in a narrow view on a big screen
    const width = kindOf(rule) === 'CSSMediaRule' && WIDTHS.exec(rule.conditionText ?? rule.media.mediaText)?.[1];
    return width ? `@container view ${width}` : rule.cssText.slice(0, rule.cssText.indexOf('{')).trim();
  };
  const isGroup = rule => ['CSSMediaRule', 'CSSContainerRule', 'CSSSupportsRule'].includes(kindOf(rule));
  // A rule with the rules nested in it, which could look elsewhere: each gets the condition
  const styled = rule => `${limit(rule.selectorText)} { ${rule.style.cssText} ${[...(rule.cssRules || [])].map(nested).join(' ')} }`;
  const nested = (rule) => {
    if (kindOf(rule) === 'CSSStyleRule') return styled(rule);
    if (kindOf(rule) === 'CSSNestedDeclarations') return rule.style.cssText;
    return isGroup(rule) ? `${startOf(rule)} { ${[...rule.cssRules].map(nested).join(' ')} }` : '';
  };
  const read = (list) => {
    let parts = '';
    let view = '';
    let free = '';
    for (const rule of list) {
      if (isGroup(rule)) {
        const start = startOf(rule);
        if (LOADS.test(start)) { skipped.push({ rule: label(rule), reason: 'notAllowed' }); continue; }
        const inner = read(rule.cssRules);
        if (inner.parts) parts += `${start} {\n${inner.parts}}\n`;
        if (inner.view) view += `${start} {\n${inner.view}}\n`;
        free += inner.free;
      } else if (!['CSSStyleRule', 'CSSKeyframesRule'].includes(kindOf(rule))) skipped.push({ rule: label(rule), reason: 'notAllowed' });
      else if (LOADS.test(rule.cssText)) skipped.push({ rule: label(rule), reason: 'loads' });
      else {
        count += 1;
        if (kindOf(rule) === 'CSSKeyframesRule') free += `${rule.cssText}\n`;
        else if (rule.selectorText === ':root') {
          const colours = [...rule.style].filter(name => name.startsWith('--')).map(name => `${name}: ${rule.style.getPropertyValue(name)};`).join(' ');
          view += `${VIEW}${VIEW}${VIEW} { ${colours} }\n`; // over the palettes' own rules
        } else {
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
// are not there now: a watcher has no sails button
export function selectorsWithoutUse(selectors) {
  return [...new Set(selectors)].filter((selector) => {
    const [element] = cut(selector, '::');
    const named = [...element.matchAll(/\[data-(part|reading)="([^"]*)"\]/g)];
    if (named.some(([found, , name]) => ([...MOD_PARTS, ...MOD_READINGS].includes(name) || /^(x|widget)-/.test(name)) && !document.querySelector(found))) return false;
    try { return !document.querySelector(`${element.replace(/:(hover|focus|focus-visible|focus-within|active)\b|\[(data-open|data-state|aria-expanded)[^\]]*\]/g, '') || '*'}${IN_PART}`); } catch { return false; }
  });
}

export function compileModCss(text) {
  if (!text.trim()) return { css: '', count: 0, skipped: [], selectors: [] };
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(text); // leaves out @import
  const compiled = scopeRules(sheet.cssRules);
  if (/@import/i.test(text)) compiled.skipped.push({ rule: '@import', reason: 'loads' });
  return compiled;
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

export const screenOf = width => (width <= PHONE_MAX_WIDTH ? 'phone' : 'desktop');
