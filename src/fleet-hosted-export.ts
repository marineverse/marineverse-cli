import { lstat, mkdir, open, readdir, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { MarineVerseClient } from './client.js';
import { CliError, errno, usage } from './errors.js';
import { safe } from './format.js';
import { REQUEST_TIMEOUT_MS } from './http.js';
import { fleetHostedKey } from './fleet-hosted-links.js';

const endpoint = '/api/v3/racing/fleet-hosted/races';
const raceFields = ['public_key', 'name', 'boat_model', 'created_at', 'course_name', 'base_wind_speed_kts', 'bot_skill', 'finished',
  'entries_count', 'bot_count', 'race_seed', 'wind_model_version', 'wind_speed_kn'];
const entryFields = ['public_key', 'name', 'is_bot', 'is_mine', 'race_time_seconds', 'position', 'in_progress', 'dnf', 'country_code', 'sample_count'];
const statFields = ['start_speed', 'start_delay', 'max_speed', 'first_mark_time', 'first_mark_speed', 'finish_line_speed'];

function invalid(): never {
  throw new CliError('INVALID_RESPONSE', 'Unexpected fleet-hosted race from MarineVerse.');
}
function list(value: unknown): any[] {
  return Array.isArray(value) ? value : invalid();
}

// Only project the known race metadata. Track URLs can contain the whole CSV
// or grant private access to it, and must never enter either output format.
function fields(value: any, keys: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  return Object.fromEntries(keys.filter(key => Object.hasOwn(value, key)).map(key => {
    const item = value[key];
    if (item !== null && !['string', 'number', 'boolean'].includes(typeof item)) invalid();
    return [key, item];
  }));
}
function geometry(course: any) {
  const points = (values: unknown) => list(values).map(p => Number.isFinite(p?.x) && Number.isFinite(p?.z) ? { x: p.x, z: p.z } : invalid());
  const markers = points(course?.markers);
  const order = list(course?.order);
  if (!order.every(i => Number.isInteger(i) && i >= 0 && i < markers.length)) invalid();
  return { markers, order, ...(course.start_line && { start_line: points(course.start_line) }) };
}
async function readRace(client: MarineVerseClient, input: string) {
  const key = fleetHostedKey(input, 'replays');
  const race = (await client.auth.get(endpoint + '/' + key, 'sailing_cv'))?.race;
  if (race?.public_key !== key) invalid();
  const entries = list(race.entries);
  const manifest = {
    ...fields(race, raceFields),
    ...(race.course && { course: geometry(race.course) }),
    entries: entries.map(entry => ({
      ...fields(entry, entryFields),
      ...(entry.stats && { stats: fields(entry.stats, statFields) }),
    })),
  };
  return { manifest, urls: entries.map(entry => entry.track_url) };
}

const inlinePrefix = 'data:text/csv;base64,';
const maxTrackBytes = 64 * 1024 * 1024;

async function csv(source: unknown, apiUrl: string): Promise<Buffer> {
  const failure = new CliError('TRACK_UNAVAILABLE', 'Could not read a race track. Try exporting again.');
  if (typeof source !== 'string') throw failure;
  let bytes: Buffer;
  if (source.startsWith(inlinePrefix)) {
    const encoded = source.slice(inlinePrefix.length);
    if (encoded.length > Math.ceil(maxTrackBytes / 3) * 4) throw failure;
    bytes = Buffer.from(encoded, 'base64');
    if (bytes.toString('base64') !== encoded) throw failure;
  } else {
    // Use a separate, unauthenticated request. Neither credentials nor the
    // signed query may follow redirects. Never surface a raw fetch exception.
    try {
      const url = new URL(source);
      const s3 = url.protocol === 'https:' && !url.port && /(^|\.)s3([.-][a-z0-9-]+)?\.amazonaws\.com$/.test(url.hostname);
      const local = url.origin === apiUrl && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.pathname.startsWith('/fakes3/');
      if (url.username || url.password || url.hash || (!s3 && !local)) throw failure;
      const response = await fetch(url, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (response.status !== 200 || !response.body) {
        await response.body?.cancel();
        throw failure;
      }
      const chunks: Uint8Array[] = [];
      let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > maxTrackBytes) throw failure;
        chunks.push(chunk);
      }
      bytes = Buffer.concat(chunks);
    } catch { throw failure; }
  }
  // Recorded samples are numeric. Reject an error document or a truncated
  // header instead of silently publishing it as a downloaded track.
  const headerEnd = bytes.indexOf(10);
  if (bytes.length > maxTrackBytes || headerEnd < 0 || headerEnd > 1024 ||
    !bytes.toString('utf8', 0, headerEnd).startsWith('gameTime,boatPositionX,') ||
    !/^-?\d/.test(bytes.toString('utf8', headerEnd + 1, headerEnd + 3))) throw failure;
  return bytes;
}

export async function exportFleetHostedRace(client: MarineVerseClient, input: string, directory: string) {
  if (!directory.trim()) usage('Choose an output directory with --out.');
  const { manifest, urls } = await readRace(client, input);
  const target = resolve(directory);
  const created: string[] = [];
  async function save(name: string, contents: Buffer | string) {
    const path = join(target, name);
    const file = await open(path, 'wx', 0o600);
    created.push(path);
    try { await file.writeFile(contents); }
    finally { await file.close(); }
  }
  try {
    await mkdir(target, { recursive: true, mode: 0o700 });
    if (!(await lstat(target)).isDirectory() || (await readdir(target)).length) usage('Choose a new or empty directory for --out.');
    // Use local sequence numbers only, never server-supplied names or paths.
    const entries = [];
    for (const [index, entry] of manifest.entries.entries()) {
      const file = 'track-' + String(index + 1).padStart(3, '0') + '.csv';
      await save(file, await csv(urls[index], client.environment.apiUrl));
      entries.push({ ...entry, file });
    }
    await save('race.json', JSON.stringify({ ...manifest, entries }, null, 2) + '\n');
    return { directory, tracks: entries.length, manifest: join(directory, 'race.json') };
  } catch (error) {
    await Promise.allSettled(created.map(file => unlink(file)));
    if (error instanceof CliError) throw error;
    throw new CliError('FILESYSTEM_ERROR', 'Could not save the race (' + errno(error) + '). Check the output directory.', 2);
  }
}

export function exportHuman(data: any): string | undefined {
  if (data.manifest && data.tracks !== undefined) return 'Saved ' + safe(data.tracks) + ' private ' + (data.tracks === 1 ? 'track' : 'tracks') + ' and ' + safe(data.manifest) + '.';
}
