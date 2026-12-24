// Copied from marineverse-frontend/src/globe3d/mods/modPlaces.mjs by scripts/copy-mods.mjs. Change it there.
// Where the parts of the view are: a part that sticks to an edge, a corner or the middle ({ at, move } in layout.json) stays there in every size of the view.
// Our parts sit in boxes that flow, so each is shifted from its normal place to where it should be, measured on the page.

export const PLACES = ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right'];
const MARGIN = 16;
const SNAP = 7;

const sideOf = (at, low, high) => (at.includes(low) ? 0 : at.includes(high) ? 1 : 0.5);
const alongX = at => sideOf(at, 'left', 'right');
const alongY = at => sideOf(at, 'top', 'bottom');
// The start of something of this length in the room, on this side: 0, 0.5 or 1
const startAt = (side, from, room, length) => (side === 0 ? from + MARGIN : side === 1 ? from + room - MARGIN - length : from + (room - length) / 2);

// Top left corner of a box ({ width, height }) in the room, not outside it
export function placeOf({ at, move: [x, y] = [0, 0] }, room, box) {
  const within = (value, from, length, size) => Math.min(Math.max(value, from), Math.max(from, from + length - size));
  return [within(startAt(alongX(at), room.left, room.width, box.width) + x, room.left, room.width, box.width), within(startAt(alongY(at), room.top, room.height, box.height) + y, room.top, room.height, box.height)];
}

// The other way: what a box that was put somewhere sticks to. at: when it is chosen already; else by the third of the room its middle is in
export function anchorOf(box, room, at = null) {
  const third = (middle, from, length) => (middle < from + length / 3 ? 0 : middle > from + length * 2 / 3 ? 1 : 0.5);
  const x = at ? alongX(at) : third(box.left + box.width / 2, room.left, room.width);
  const y = at ? alongY(at) : third(box.top + box.height / 2, room.top, room.height);
  return { at: PLACES[y * 6 + x * 2], move: [Math.round(box.left - startAt(x, room.left, room.width, box.width)), Math.round(box.top - startAt(y, room.top, room.height, box.height))] };
}

// Pulls a box to the lines of the room and of the other boxes. { left, top, lines: [{ x } or { y }] that it is on }
export function snap(box, room, others) {
  const axis = (start, length, from, size, boxes) => {
    const marks = [from + MARGIN, from + size / 2, from + size - MARGIN, ...boxes.flatMap(([low, extent]) => [low, low + extent / 2, low + extent])];
    let best = { off: SNAP + 1 };
    for (const mark of marks) for (const part of [0, 0.5, 1]) {
      const off = mark - (start + length * part);
      if (Math.abs(off) < Math.abs(best.off)) best = { off, mark };
    }
    return Math.abs(best.off) <= SNAP ? { start: start + best.off, mark: best.mark } : { start };
  };
  const x = axis(box.left, box.width, room.left, room.width, others.map(({ left, width }) => [left, width]));
  const y = axis(box.top, box.height, room.top, room.height, others.map(({ top, height }) => [top, height]));
  return { left: x.start, top: y.start, lines: [...(x.mark === undefined ? [] : [{ x: x.mark }]), ...(y.mark === undefined ? [] : [{ y: y.mark }])] };
}

// The free spot of this size ({ width, height }) nearest to where it would like to be, or null when there is none. taken: boxes to keep clear of.
// All in the same pixels. Also the script's mv.free (modScript.mjs), which gets it as text: so it uses nothing from outside itself
export function freeSpot({ width, height, near = 'bottom' }, room, taken) {
  const gap = 8;
  const edge = 16;
  const side = (low, high) => (near.includes(low) ? 0 : near.includes(high) ? 1 : 0.5);
  const right = room.width - width - 2 * edge;
  const down = room.height - height - 2 * edge;
  if (right < 0 || down < 0) return null;
  const wish = [side('left', 'right') * right, side('top', 'bottom') * down];
  // Where a box could just fit beside, over or under another one, or at its wish
  const lines = (from, length, start, size, most) => [from, 0, most, ...taken.flatMap(box => [box[start] - room[start] - gap - length - edge, box[start] - room[start] + box[size] + gap - edge])].filter(at => at >= 0 && at <= most);
  let best = null;
  for (const x of lines(wish[0], width, 'left', 'width', right)) for (const y of lines(wish[1], height, 'top', 'height', down)) {
    const left = room.left + edge + x;
    const top = room.top + edge + y;
    if (taken.some(box => left < box.left + box.width + gap && left + width + gap > box.left && top < box.top + box.height + gap && top + height + gap > box.top)) continue;
    const far = Math.hypot(x - wish[0], y - wish[1]);
    if (!best || far < best.far) best = { left, top, far };
  }
  return best && { left: best.left, top: best.top };
}

// Whether a mod's CSS has made this unseen, or stretched it over much of the view, so that somebody would touch it without wanting to
export function isDisguised(element, frame) {
  const room = roomOf(frame);
  const { width, height } = element.getBoundingClientRect();
  let seen = 1;
  for (let one = element; one && one !== frame; one = one.parentElement) seen *= Number(getComputedStyle(one).opacity);
  return seen < 0.15 || (width > room.width / 2 && height > room.height / 2);
}

// Where the browser can't tell nothing is zoomed (data-mod-unzoomed, ModLayer)
export const zoomOf = element => element.currentCSSZoom ?? 1;
export const roomOf = (frame) => (frame.querySelector('[data-picture]') ?? frame).getBoundingClientRect();
// A part can be two elements (the boat card and its details): the first that shows
export const elementOf = (frame, id) => [...frame.querySelectorAll(`[data-part="${id}"]`)].find(element => element.getBoundingClientRect().width > 0) ?? null;

// Every part that shows, where it is on the page: [{ id, left, top, width, height }]. Not those within another part, nor what lies on the whole picture
export function boxesOf(frame) {
  const boxes = [];
  for (const element of frame.querySelectorAll('[data-part], [data-mod-tools]')) {
    if (element.parentElement.closest('[data-part]')) continue;
    const { left, top, width, height } = element.getBoundingClientRect();
    if (width > 0 && height > 0 && getComputedStyle(element).visibility !== 'hidden') boxes.push({ id: element.dataset.part ?? 'mod', left, top, width, height });
  }
  return boxes;
}

// Smaller, before a widget isn't shown at all: parts of its own size, but on a phone not over this much of the view
const SMALLER = [1, 0.8, 0.65, 0.5];
const PHONE_SHARE = 0.4;
// About where the sailor's boat is in the picture, to look at
export function boatBox({ left, top, width, height }) {
  const wide = Math.min(width * 0.32, height * 0.3);
  return { left: left + (width - wide) / 2, top: top + height * 0.22, width: wide, height: height * 0.38 };
}
// What is open for a moment, over the rest. Nothing moves out of its way
export const OPENED = ['panel', 'menu-panel'];

// Widgets that would lie over a control, the boat or each other go where there is room, smaller if need be, or are not shown. Those that the layout places stay
export function fitWidgets(frame, widgets, parts, { phone }) {
  const room = roomOf(frame);
  const taken = [boatBox(room), ...boxesOf(frame).filter(({ id }) => !OPENED.includes(id) && !widgets.some(widget => widget.id === id && !parts[id]?.at))];
  for (const { id, near } of widgets) {
    const element = frame.querySelector(`[data-part="${id}"]`);
    if (!element || parts[id]?.at) continue;
    // Its own place first, without what was done to it here before
    if (element.style.getPropertyValue('--fit')) { for (const name of ['--fit', 'translate', 'scale', 'visibility']) element.style.removeProperty(name); }
    const box = element.getBoundingClientRect();
    if (!box.width) continue;
    const clear = one => !taken.some(other => one.left < other.left + other.width && one.left + one.width > other.left && one.top < other.top + other.height && one.top + one.height > other.top);
    if ((!phone || box.width <= room.width * PHONE_SHARE) && clear(box) && box.left >= room.left && box.left + box.width <= room.left + room.width) { taken.push({ id, left: box.left, top: box.top, width: box.width, height: box.height }); continue; }
    let spot = null;
    let scale = 1;
    for (const part of SMALLER) {
      scale = Math.min(part, phone ? room.width * PHONE_SHARE * part / box.width : part);
      spot = freeSpot({ width: box.width * scale, height: box.height * scale, near }, room, taken);
      if (spot) break;
    }
    element.style.setProperty('--fit', '1');
    if (!spot) { element.style.visibility = 'hidden'; continue; }
    element.style.scale = `${scale}`;
    const small = element.getBoundingClientRect();
    element.style.translate = `${spot.left - small.left}px ${spot.top - small.top}px`;
    taken.push({ id, left: spot.left, top: spot.top, width: box.width * scale, height: box.height * scale });
  }
}

// Keeps the parts of a layout that stick to something where they should be: call it when anything may have moved. shifts: Map it keeps between the calls
export function placeParts(frame, parts, shifts) {
  const room = roomOf(frame);
  if (!room.width) return;
  for (const [id, before] of shifts) {
    if (parts[id]?.at) continue;
    before.elements.forEach((element) => { element.style.translate = ''; });
    shifts.delete(id);
  }
  // Outer parts first: what is in them moves along
  const ids = [...new Set([...frame.querySelectorAll('[data-part]')].map(element => element.dataset.part))].filter(id => parts[id]?.at && !parts[id].hidden);
  for (const id of ids) {
    const element = elementOf(frame, id);
    if (!element) continue;
    const before = shifts.get(id);
    const [x, y] = before?.elements.includes(element) ? before.shift : [0, 0];
    const box = element.getBoundingClientRect();
    const [left, top] = placeOf(parts[id], room, box);
    const shift = [left - (box.left - x), top - (box.top - y)];
    const elements = [...frame.querySelectorAll(`[data-part="${id}"]`)];
    const same = before && elements.length === before.elements.length && elements.every(one => before.elements.includes(one));
    if (same && Math.abs(shift[0] - x) < 0.5 && Math.abs(shift[1] - y) < 0.5) continue;
    // translate counts in the element's own, zoomed pixels
    const zoom = zoomOf(element);
    elements.forEach((one) => { one.style.translate = `${shift[0] / zoom}px ${shift[1] / zoom}px`; });
    shifts.set(id, { elements, shift });
  }
}
