// Areas of open water for the map editor: finding them in OpenStreetMap (Overpass), simplifying, measuring, and our GeoJSON files.
// Ported from marineverse-frontend/src/utils/mapEditorGeometry.mjs as it was on 2026-12-22; a fix there usually belongs here too.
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

// Fewer points, moving the edge by at most metres (Douglas-Peucker). A ring too small for that keeps its points.
export function simplifyPolygon(coordinates: Ring[], metres: number): Ring[] {
  return metres ? coordinates.map(ring => simplifyRing(ring, metres)) : coordinates;
}

function simplifyRing(ring: Ring, metres: number): Ring {
  const [originLng, originLat] = ring[0]!;
  const flat = ring.map(([lng, lat]): Point => [(lng - originLng) * METRES_PER_DEGREE * cos(originLat), (lat - originLat) * METRES_PER_DEGREE]);
  // Split at the point farthest from the start, as a closed ring has no two ends
  const far = flat.reduce((best, p, i) => Math.hypot(...p) > Math.hypot(...flat[best]!) ? i : best, 0);
  const keep = new Set([0, far, ring.length - 1]);
  const spans: [number, number][] = [[0, far], [far, ring.length - 1]];
  while (spans.length) {
    const [from, to] = spans.pop()!;
    let worst = 0;
    let index = from;
    for (let i = from + 1; i < to; i++) {
      const distance = distanceToSegment(flat[i]!, flat[from]!, flat[to]!);
      if (distance > worst) { worst = distance; index = i; }
    }
    if (worst > metres) {
      keep.add(index);
      spans.push([from, index], [index, to]);
    }
  }
  const simplified = ring.filter((_, i) => keep.has(i));
  return simplified.length > 3 ? simplified : ring;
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
