// Areas of open water for the map editor: finding them in OpenStreetMap (Overpass), simplifying, measuring, and our GeoJSON files.
// Ported from marineverse-frontend/src/utils/mapEditorGeometry.mjs as it was on 2026-12-22 (simplifying: 2026-12-23); a fix there usually belongs here too.
// Shapes are GeoJSON Polygons ([lng, lat]).
import { CliError } from './errors.js';

export type Point = [number, number];
export type Ring = Point[];
export interface Box { west: number; south: number; east: number; north: number }
export interface WaterArea { id: string; name: string | null; kind: string; coordinates: Ring[]; areaKm2: number }

export const METRES_PER_DEGREE = 111320;
export const cos = (lat: number) => Math.cos(lat * Math.PI / 180);
const samePoint = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];

// ---- OpenStreetMap ----

// Lakes, harbour basins, bays, rivers and canals drawn as areas
export function overpassQuery(bbox: string): string {
  const area = ['["natural"="water"]', '["natural"="bay"]', '["water"]'];
  const lines = area.flatMap(tag => [`  relation${tag}["type"="multipolygon"](${bbox});`, `  way${tag}(${bbox});`]);
  return ['[out:json][timeout:60];', '(', ...lines,
    `  relation["waterway"~"river|canal|tidal_channel"]["type"="multipolygon"](${bbox});`,
    `  way["waterway"~"riverbank|dock|canal|tidal_channel"](${bbox});`,
    ');', 'out geom;'].join('\n');
}

export const overpassBbox = ({ west, south, east, north }: Box) => [south, west, north, east].map(v => v.toFixed(5)).join(',');

// Overpass' answer ("out geom") as water areas, largest first, cut to the box: a bay or river can reach far outside it.
// Waterways drawn as a line have no area and are left out.
export function waterAreas(elements: any[], box: Box): WaterArea[] {
  return elements.flatMap((element): WaterArea[] => {
    const polygons = element.type === 'relation' ? relationPolygons(element) : wayPolygons(element);
    const tags = element.tags || {};
    return polygons.flatMap(rings => {
      const clipped = clipPolygon(rings, box);
      if (!clipped) return [];
      const coordinates = roundRings(clipped);
      return [{ id: areaId(element, rings, box), name: tags.name || null, kind: waterKind(tags), coordinates, areaKm2: polygonAreaKm2(coordinates) }];
    });
  }).sort((a, b) => b.areaKm2 - a.areaKm2);
}

// The same in every search: the OSM element and its lowest-left point, as one element can have many parts. An area that the
// box cuts is another one for each box, so two parts of a large bay can both be used.
function areaId({ type, id }: any, [outer]: Ring[], box: Box): string {
  const [lng, lat] = outer!.reduce((a, b) => b[0] < a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a);
  const cut = outer!.some(([x, y]) => x < box.west || x > box.east || y < box.south || y > box.north);
  return `${type}/${id}/${lng},${lat}${cut ? `/${overpassBbox(box)}` : ''}`;
}

function waterKind(tags: Record<string, string>): string {
  if (tags.natural === 'bay') return 'bay';
  return tags.waterway || (tags.water === 'natural' ? undefined : tags.water) || 'water';
}

// Everything uses the same six decimals (about 10 cm), so what is saved, previewed and sent is the same shape.
export const round = (value: number) => Number(value.toFixed(6));
const roundRings = (rings: Ring[]): Ring[] => rings.map(ring => ring.map(([lng, lat]): Point => [round(lng), round(lat)]));
const lineOf = (geometry: { lon: number; lat: number }[]): Ring => geometry.map(({ lon, lat }): Point => [round(lon), round(lat)]);
const closed = (ring: Ring) => ring.length > 3 && samePoint(ring[0]!, ring[ring.length - 1]!);

function wayPolygons({ geometry }: any): Ring[][] {
  const ring = lineOf(geometry || []);
  return closed(ring) ? [[ring]] : [];
}

function relationPolygons({ members }: any): Ring[][] {
  const rings = (role: string) => joinRings(members.filter((m: any) => m.type === 'way' && (role === 'inner') === (m.role === 'inner')).map((m: any) => lineOf(m.geometry)));
  const inner = rings('inner');
  return rings('outer').map(outer => [outer, ...inner.filter(hole => insideRing(hole[0]!, outer))]);
}

// A multipolygon's edge comes as separate lines, in any order and direction: joined end to end into closed rings
export function joinRings(lines: Ring[]): Ring[] {
  const rest = lines.filter(line => line.length > 1);
  const rings: Ring[] = [];
  while (rest.length) {
    let ring = rest.pop()!;
    while (!closed(ring)) {
      const end = ring[ring.length - 1]!;
      const next = rest.findIndex(line => samePoint(line[0]!, end) || samePoint(line[line.length - 1]!, end));
      if (next < 0) break;
      const line = rest.splice(next, 1)[0]!;
      ring = ring.concat((samePoint(line[0]!, end) ? line : line.slice().reverse()).slice(1));
    }
    if (closed(ring)) rings.push(ring);
  }
  return rings;
}

export function insideRing([x, y]: Point, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Cut to the box, one side at a time (Sutherland-Hodgman). null when nothing is left
function clipPolygon(rings: Ring[], { west, south, east, north }: Box): Ring[] | null {
  const sides: [0 | 1, number, number][] = [[0, west, 1], [0, east, -1], [1, south, 1], [1, north, -1]];
  const clip = (ring: Ring) => sides.reduce((points, [axis, limit, sign]) => {
    const inside = (p: Point) => (p[axis] - limit) * sign >= 0;
    return points.flatMap((point, i): Ring => {
      const previous = points[(i || points.length) - 1]!;
      const crossing = (): Point => {
        const t = (limit - previous[axis]) / (point[axis] - previous[axis]);
        const cut: Point = [previous[0] + t * (point[0] - previous[0]), previous[1] + t * (point[1] - previous[1])];
        cut[axis] = limit;
        return cut;
      };
      if (inside(point)) return inside(previous) ? [point] : [crossing(), point];
      return inside(previous) ? [crossing()] : [];
    });
  }, ring.slice(0, -1));
  const clipped = rings.map(clip).map(points => points.length > 2 ? [...points, points[0]!] : null);
  return clipped[0] ? clipped.filter(ring => ring !== null) : null;
}

// ---- Our GeoJSON files ----

const LAYERS = ['mark', 'port', 'open-water', 'new-land', 'land'];
const ORIGINS = ['drawn', 'found', 'file'];
const listOf = (value: unknown): any[] => Array.isArray(value) ? value : [];
const isPosition = (point: any) => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90;
const invalidFile = (message: string) => new CliError('VALIDATION_ERROR', message, 6);

export interface MapFile {
  features: any[]; // what is sent
  places: number[]; // where each of them is in the file, counted from 0
  notUsed: { land: number; other: number };
}

// The marks, ports and open water in a file. Land is for reference and left out; any other layer is a mistake, never ignored.
// In files from other tools, without any layer, every polygon is taken as water.
export function readMapFile(text: string): MapFile {
  let json: any;
  try { json = JSON.parse(text); } catch { throw invalidFile("This isn't valid GeoJSON. It should be complete, from the first { to the last }."); }
  const file: MapFile = { features: [], places: [], notUsed: { land: 0, other: 0 } };
  const add = (feature: any, place: number) => { file.features.push(feature); file.places.push(place); };
  const ours = listOf(json?.features).some(feature => feature?.properties?.layer !== undefined);
  const collect = (shape: any, place: number, about: { layer?: unknown; name?: unknown; origin?: unknown } = {}): void => {
    if (shape?.type === 'Feature') {
      const { layer, name, origin } = shape.properties || {};
      if ((ours || layer !== undefined) && !LAYERS.includes(layer)) {
        throw invalidFile(`features[${place}] (${name || shape.id || 'no name'}): "layer" should be one of ${LAYERS.join(', ')}.`);
      }
      if (layer === 'mark' || layer === 'port') add({ type: 'Feature', id: shape.id ?? undefined, properties: shape.properties, geometry: shape.geometry ?? undefined }, place);
      // Other tools can drop the properties but keep the id. A layer that is given counts: land can be relabelled as open water
      else if (layer === 'land' || (layer === undefined && String(shape.id ?? '').startsWith('land/'))) file.notUsed.land += 1;
      else collect(shape.geometry, place, { layer, name, origin });
    } else if (shape?.type === 'FeatureCollection') listOf(shape.features).forEach(feature => collect(feature, place));
    else if (shape?.type === 'GeometryCollection') listOf(shape.geometries).forEach(geometry => collect(geometry, place, about));
    else if (shape?.type === 'MultiPolygon') listOf(shape.coordinates).forEach(coordinates => collect({ type: 'Polygon', coordinates }, place, about));
    else if (shape?.type === 'Polygon') {
      const { coordinates } = shape;
      if (!Array.isArray(coordinates) || !coordinates.length || !coordinates.every(ring => Array.isArray(ring) && ring.every(isPosition) && closed(ring as Ring))) {
        throw invalidFile(`features[${place}] (${about.name || 'no name'}): coordinates should be longitude and latitude (WGS 84), with every outline closed.`);
      }
      add({ type: 'Feature', properties: { layer: about.layer ?? 'open-water', origin: ORIGINS.includes(about.origin as string) ? about.origin : 'file', ...(about.name ? { name: String(about.name) } : {}) },
        geometry: { type: 'Polygon', coordinates: roundRings(coordinates) } }, place);
    } else file.notUsed.other += 1;
  };
  if (json?.type === 'FeatureCollection') listOf(json.features).forEach((feature, place) => collect(feature, place));
  else collect(json, 0);
  if (!file.features.length) throw invalidFile('There are no marks, ports, open water or new land in this file. The layer "land" is only for reference, and lines and points can\'t become water or land.');
  return file;
}

// One point per line, so it can be read, edited and compared by hand. Only the geometry is broken up: a name can hold any text.
export function mapFileText(features: any[], box: Box): string {
  const lines = features.map(({ geometry, ...feature }) => `${JSON.stringify(feature).slice(0, -1)},"geometry":${JSON.stringify(geometry)
    .replaceAll('],[', '],\n[').replaceAll('[[[', '[[\n[')}}`);
  return `{"type":"FeatureCollection","bbox":${JSON.stringify([box.west, box.south, box.east, box.north])},"features":[\n${lines.join(',\n')}\n]}\n`;
}

export const waterFeature = ({ id, name, kind, coordinates }: WaterArea) => (
  { type: 'Feature', id, properties: { layer: 'open-water', name, kind, origin: 'found' }, geometry: { type: 'Polygon', coordinates } });

// ---- Simplify and measure ----

// A ring's points know their neighbours. at: in metres. passed: the points that went between this one and the next
interface RingPoint { position: Point; at: Point; previous: RingPoint; next: RingPoint; passed: RingPoint[]; gone: boolean }

// Fewer points, moving the edge by at most metres. Visvalingam's method with weighted areas, as mapshaper does it by default: the
// points that matter least go first, sharp ones sooner than flat ones. A point stays when the outline would cross itself without it.
// A ring keeps at least 4 points, so that a small pond doesn't become a triangle. The website also keeps points where the edge meets our water, which isn't known here.
export function simplifyPolygon(coordinates: Ring[], metres: number): Ring[] {
  if (!metres) return coordinates;
  const [originLng, originLat] = coordinates[0]![0]!;
  const rings = coordinates.map(ring => {
    const points = ring.slice(0, -1).map(position => ({ position, passed: [], gone: false,
      at: [(position[0] - originLng) * METRES_PER_DEGREE * cos(originLat), (position[1] - originLat) * METRES_PER_DEGREE] }) as unknown as RingPoint);
    points.forEach((point, i) => { point.next = points[(i + 1) % points.length]!; point.next.previous = point; });
    return { points, left: points.length };
  });
  const cells = cellsOf(rings.flatMap(({ points }) => points));
  const canGo = (point: RingPoint) => {
    const { previous, next } = point;
    return [...previous.passed, point, ...point.passed].every(({ at }) => distanceToSegment(at, previous.at, next.at) <= metres)
      && !cells.around([previous.at, point.at, next.at]).some(other => !other.gone && ![previous, point, next].includes(other)
        && !samePoint(other.at, previous.at) && !samePoint(other.at, next.at) && inTriangle(other.at, previous.at, point.at, next.at));
  };
  for (let goneNow = 1; goneNow;) {
    goneNow = 0;
    const touched = new Set<RingPoint>(); // their size has changed: for the next round
    rings.flatMap(ring => ring.points.filter(point => !point.gone).map(point => ({ ring, point, size: weightedSize(point) })))
      .filter(({ size }) => size <= metres).sort((one, other) => one.size - other.size).forEach(({ ring, point }) => {
        if (ring.left <= 4 || touched.has(point) || !canGo(point)) return;
        const { previous, next } = point;
        previous.passed = [...previous.passed, point, ...point.passed];
        previous.next = next;
        next.previous = previous;
        point.gone = true;
        ring.left -= 1;
        goneNow += 1;
        touched.add(previous).add(next);
      });
  }
  return rings.map(({ points }) => {
    const kept = points.filter(point => !point.gone).map(({ position }) => position);
    return [...kept, kept[0]!];
  });
}

// How much a point matters, in metres to compare with a distance: from the triangle with its neighbours (mapshaper's numbers)
function weightedSize({ at: [x, y], previous: { at: [ax, ay] }, next: { at: [bx, by] } }: RingPoint): number {
  const [dax, day, dbx, dby] = [ax - x, ay - y, bx - x, by - y];
  const lengths = Math.hypot(dax, day) * Math.hypot(dbx, dby);
  return lengths && Math.sqrt(Math.abs(dax * dby - day * dbx) / 2 * (1 - 0.7 * (dax * dbx + day * dby) / lengths)) * 0.65;
}

function inTriangle(point: Point, a: Point, b: Point, c: Point): boolean {
  const side = ([px, py]: Point, [qx, qy]: Point) => (qx - px) * (point[1] - py) - (qy - py) * (point[0] - px);
  const sides = [side(a, b), side(b, c), side(c, a)];
  return sides.every(v => v >= 0) || sides.every(v => v <= 0);
}

// The points by square of the map. around(corners): those in the squares that a shape with these corners can touch
function cellsOf(points: RingPoint[]) {
  const corner = (pick: (...values: number[]) => number) => points.map(({ at }) => at).reduce((a, b): Point => [pick(a[0], b[0]), pick(a[1], b[1])]);
  const [least, most] = [corner(Math.min), corner(Math.max)];
  const size = Math.max(most[0] - least[0], most[1] - least[1]) / Math.sqrt(points.length) || 1;
  const cell = (value: number) => Math.floor(value / size);
  const cells = new Map<string, RingPoint[]>();
  points.forEach(point => {
    const key = `${cell(point.at[0])},${cell(point.at[1])}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key)!.push(point);
  });
  return { around: (corners: Point[]): RingPoint[] => {
    const from = (axis: 0 | 1) => cell(Math.max(least[axis], Math.min(...corners.map(corner => corner[axis]))));
    const to = (axis: 0 | 1) => cell(Math.min(most[axis], Math.max(...corners.map(corner => corner[axis]))));
    const found: RingPoint[] = [];
    for (let x = from(0); x <= to(0); x += 1) for (let y = from(1); y <= to(1); y += 1) found.push(...(cells.get(`${x},${y}`) || []));
    return found;
  } };
}

function distanceToSegment([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

function ringAreaKm2(ring: Ring): number {
  const [originLng, originLat] = ring[0]!;
  const scale = METRES_PER_DEGREE ** 2 * cos(originLat) / 1e6;
  let twice = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    twice += (ring[i]![0] - originLng) * (ring[i + 1]![1] - originLat) - (ring[i + 1]![0] - originLng) * (ring[i]![1] - originLat);
  }
  return Math.abs(twice / 2) * scale;
}

export const polygonAreaKm2 = ([outer, ...holes]: Ring[]) => holes.reduce((area, hole) => area - ringAreaKm2(hole), ringAreaKm2(outer!));
export const countPoints = (rings: Ring[]) => rings.reduce((sum, ring) => sum + ring.length - 1, 0);
