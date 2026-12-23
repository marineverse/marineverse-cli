import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Auth } from './auth.js';
import { atomicJson, configDir } from './config.js';
import { CliError, authRequired, errno, usage } from './errors.js';
import { cos, countPoints, mapFileText, METRES_PER_DEGREE, overpassBbox, overpassQuery, readMapFile, round, simplifyPolygon, waterAreas, waterFeature, type Box, type MapFile } from './map-editor-geometry.js';
import { safe } from './format.js';
import { errorText, reviewReasonText, stateText, undoErrorText, warningText, type Problem } from './map-editor-output.js';
import { CLIENT_NAME, VERSION } from './version.js';

const api = '/api/v3/globe';
const scope = 'globe_map_write';
// Checked here before anything is asked; the server checks them again, and the other limits.
const maxRangeKm = 12.5;
const maxUploadBytes = 5_000_000;
export const exportKinds = ['marks', 'ports', 'land'];
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export interface Area { near: string; range: string; out: string }
interface Report { note: (message: string) => void; show: (preview: any) => void }
interface SendRecord { submission_uuid: string; digest: string; apply: boolean; pid: number | null }

const toNumber = (value: string) => value.trim() ? Number(value) : NaN;
function areaBox({ near, range }: Area): Box {
  const [lat, lng, ...rest] = near.split(',').map(toNumber) as [number, number];
  if (rest.length || !(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) usage('--near must be a latitude and longitude in degrees, such as 50.80,-0.82.');
  const km = toNumber(range);
  if (!(km > 0 && km <= maxRangeKm)) usage(`--range must be above 0 and at most ${maxRangeKm} km. For a larger area, make several files.`);
  const north = km * 1000 / METRES_PER_DEGREE, east = north / cos(lat);
  const box = { west: round(lng - east), south: round(lat - north), east: round(lng + east), north: round(lat + north) };
  if (box.west < -180 || box.east > 180 || box.south < -90 || box.north > 90) usage('This area crosses the 180° meridian or a pole. Use a smaller range or another location.');
  return box;
}

// Existing files are never overwritten. Checked before asking for anything, and again by saving with "wx".
async function newFile(path: string): Promise<void> {
  if (!path.trim()) usage('Choose an output file with --out.');
  if (await lstat(path).catch(() => undefined)) usage('This file exists already. Choose a new file for --out.');
}
async function save(path: string, text: string): Promise<void> {
  try { await writeFile(path, text, { flag: 'wx' }); }
  catch (error) {
    if (errno(error) !== 'EEXIST') await unlink(path).catch(() => {});
    throw new CliError('FILESYSTEM_ERROR', `Could not save the file (${errno(error)}). Check --out.`, 2);
  }
}

// OpenStreetMap's Overpass service is free and shared: one request, never repeated by itself. No MarineVerse login is involved.
export async function findWater(options: Area & { simplify: string }) {
  const box = areaBox(options);
  const simplify = toNumber(options.simplify);
  if (!(simplify >= 0 && simplify <= 20)) usage('--simplify must be from 0 to 20 metres.');
  await newFile(options.out);
  const busy = () => new CliError('OVERPASS_UNAVAILABLE', "OpenStreetMap's search is busy or can't be reached. Try again in a few minutes, or use a smaller range.", 7);
  let result: any;
  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: overpassQuery(overpassBbox(box)) }),
      headers: { 'User-Agent': `${CLIENT_NAME}/${VERSION}` }, signal: AbortSignal.timeout(90_000) });
    if (!response.ok) throw busy();
    result = await response.json();
  } catch { throw busy(); }
  // Overpass answers 200 with a remark when it ran out of time or memory: what it did find is not everything.
  if (result?.remark || !Array.isArray(result?.elements)) throw busy();
  const areas = waterAreas(result.elements, box).map(area => ({ ...area, coordinates: simplifyPolygon(area.coordinates, simplify) }));
  if (!areas.length) throw new CliError('NOT_FOUND', 'OpenStreetMap has no water areas here. Try another location or a larger range.', 5);
  await save(options.out, mapFileText(areas.map(waterFeature), box));
  return { water_file: { file: options.out, areas: areas.map(({ id, name, kind, coordinates, areaKm2 }) => ({ id, name, kind, area_km2: areaKm2, points: countPoints(coordinates) })) } };
}

function invalid(): never { throw new CliError('INVALID_RESPONSE', 'Unexpected map editor response.'); }
function submission(value: any) {
  if (typeof value?.submission_uuid !== 'string' || typeof value.state !== 'string' || !value.title) invalid();
  return value;
}
// No answer, or one that doesn't tell what happened to the request
const lost = (error: unknown) => error instanceof CliError
  && (['NETWORK_ERROR', 'INVALID_RESPONSE'].includes(error.code) || (error.diagnostics?.http_status ?? 0) >= 500);
const hasProblem = (error: unknown, code: string) => error instanceof CliError && !!error.problems?.some(problem => problem.code === code);
function stillGoing(pid: number | null): boolean {
  if (pid === null || pid === process.pid) return false;
  try { process.kill(pid, 0); return true; }
  catch (error) { return errno(error) === 'EPERM'; }
}

export class MapEditorClient {
  constructor(private readonly auth: Auth) {}

  // The server's codes in words. places: where the features that were sent are in the file
  private async ask(answer: Promise<any>, places: number[] = [], text = errorText): Promise<any> {
    try { return await answer; }
    catch (error) {
      if (!(error instanceof CliError) || !error.problems?.length) throw error;
      if (error.problems.some(problem => problem.code === 'missing_scope')) authRequired('Your login needs updated permissions. Run marineverse login again.');
      error.problems = error.problems.map(problem => {
        const index = problem.index === undefined ? undefined : places[problem.index];
        return { ...problem, index, message: `${index === undefined ? '' : `features[${index}]: `}${text(problem)}` };
      });
      error.message = [...new Set(error.problems.map(problem => problem.message))].join(' ');
      if (error.diagnostics?.http_status === 409) { error.code = 'CONFLICT'; error.exitCode = 6; }
      throw error;
    }
  }
  private get(path: string) { return this.ask(this.auth.get(`${api}/${path}`, scope)); }
  private post(path: string, body: unknown, places?: number[], text?: typeof errorText) { return this.ask(this.auth.write('POST', `${api}/${path}`, body, scope), places, text); }

  async status() {
    const result = await this.get('map-editor');
    if (!Array.isArray(result?.permissions) || !Array.isArray(result.mark_types) || !result.limits?.direct_water) invalid();
    return { map_editor: result };
  }

  async export(options: Area & { only: string }) {
    const box = areaBox(options);
    const only = options.only.split(',').map(value => value.trim());
    if (only.some(value => !exportKinds.includes(value))) usage(`Choose --only from: ${exportKinds.join(', ')}.`);
    await newFile(options.out);
    const bbox = [box.west, box.south, box.east, box.north].join(',');
    const read = async (path: string) => {
      const result = await this.get(`map-editor/${path}`);
      return Array.isArray(result?.features) ? result.features as any[] : invalid();
    };
    const kinds = [['marks', 'seamark'], ['ports', 'port']].filter(([kind]) => only.includes(kind!)).map(([, kind]) => kind);
    const items = kinds.length ? await read(`items?bbox=${bbox}&kinds=${kinds.join(',')}`) : [];
    const land = only.includes('land') ? await read(`land?bbox=${bbox}`) : [];
    await save(options.out, mapFileText([...items, ...land], box));
    const count = (layer: string) => items.filter(feature => feature.properties?.layer === layer).length;
    return { map_file: { file: options.out, bbox: [box.west, box.south, box.east, box.north], ...(only.includes('marks') ? { marks: count('mark') } : {}),
      ...(only.includes('ports') ? { ports: count('port') } : {}), ...(only.includes('land') ? { land: land.length } : {}) } };
  }

  private async read(path: string): Promise<MapFile> {
    let text: string;
    try { text = await readFile(path, 'utf8'); }
    catch (error) { throw new CliError('FILESYSTEM_ERROR', `Could not read the file (${errno(error)}).`, 2); }
    const file = readMapFile(text);
    // An export can hold more land than may be sent, and land stays here
    if (Buffer.byteLength(JSON.stringify(file.features)) > maxUploadBytes) {
      throw new CliError('VALIDATION_ERROR', `This file has over ${maxUploadBytes / 1e6} MB to send, not counting land. Split it, or simplify its areas.`, 6);
    }
    return file;
  }

  // The server's preview with words for its codes. Places are those in the file, and the outline of the land that changes is left out.
  private async check(file: MapFile, show: Report['show']) {
    const result = await this.post('map-edits/preview', { features: file.features }, file.places).catch(error => {
      if (lost(error)) error.message = 'The preview got no answer. Nothing was changed. Try again.';
      throw error;
    });
    if (typeof result?.can_apply !== 'boolean' || ![result.items, result.errors, result.review_reasons].every(Array.isArray)) invalid();
    const worded = (list: Problem[], text: (problem: Problem) => string) => list.map(problem => ({ ...problem,
      ...(problem.index === undefined ? {} : { index: file.places[problem.index] }), message: text(problem) }));
    const items = result.items.map((item: any) => ({ ...item, index: file.places[item.index], errors: worded(item.errors, errorText), warnings: worded(item.warnings, warningText) }));
    const told = items.filter((item: any) => item.changes.length || item.errors.length || item.warnings.length);
    const { removed, ...size } = result.water ?? {};
    const { added, ...landSize } = result.new_land ?? {};
    const unconnected = result.water?.warnings.some((warning: Problem) => warning.code === 'not_connected');
    const preview = { can_apply: result.can_apply, review_reasons: worded(result.review_reasons, reviewReasonText), items: told, unchanged: items.length - told.length,
      water: result.water && { ...size, connected: unconnected ? false : removed ? true : null, errors: worded(result.water.errors, errorText), warnings: worded(result.water.warnings, warningText) },
      new_land: result.new_land && { ...landSize, errors: worded(result.new_land.errors, errorText), warnings: worded(result.new_land.warnings, warningText) },
      errors: worded(result.errors, errorText), not_used: file.notUsed };
    show(preview);
    const problems = [...items.flatMap(({ index, layer, id, title, errors }: any) => errors.map((error: any) => ({ ...error, index, layer, id, title }))),
      ...(preview.water?.errors ?? []).map((error: any) => ({ ...error, layer: 'open-water' })), ...(preview.new_land?.errors ?? []).map((error: any) => ({ ...error, layer: 'new-land' })), ...preview.errors];
    if (problems.length) {
      throw Object.assign(new CliError('VALIDATION_ERROR', `This file has ${problems.length === 1 ? 'a problem' : `${problems.length} problems`}, so it can't be sent.`, 6), { problems });
    }
    return { preview, token: result.preview_token };
  }

  async preview(path: string, show: Report['show']) {
    return { preview: (await this.check(await this.read(path), show)).preview };
  }

  // What this computer remembers of a run that is sending a file: written before anything is sent, removed after a clear answer.
  // A record that is there belongs to a run that lost its answer, crashed or is still going. The next run can't tell which, and
  // needn't: "cancel" says whether that edit arrived, and if not, the server refuses it for good. Only then may another run send.
  // Reading and writing take the login's lock for a moment, so two runs never both think that the file is theirs.
  private async record(path: string, own: SendRecord) {
    const user = await this.auth.credentials.read();
    if (!user) return authRequired();
    const directory = join(configDir(), 'map-edits');
    const name = join(directory, `${createHash('sha256').update(JSON.stringify([this.auth.environment.apiUrl, user.userUuid, await realpath(path)])).digest('hex')}.json`);
    const read = async (): Promise<SendRecord | undefined> => {
      let text: string, value: any;
      try { text = await readFile(name, 'utf8'); }
      catch (error) { if (errno(error) === 'ENOENT') return undefined; throw error; }
      try { value = JSON.parse(text); } catch { /* reported below */ }
      if (!uuidPattern.test(value?.submission_uuid) || typeof value.digest !== 'string' || typeof value.apply !== 'boolean' || !(value.pid === null || Number.isInteger(value.pid))) {
        throw new CliError('MAP_EDIT_RECORD_INVALID', `The record of an earlier try to send this file is broken (${name}). Look for that edit with marineverse globe map editor edits list, then delete the record and run this command again.`, 2);
      }
      return value;
    };
    return {
      // Takes the file for this run, in place of the settled record. Otherwise answers with what is there now.
      claim: (settled?: string) => this.auth.credentials.lock(async () => {
        const current = await read();
        if (current?.submission_uuid !== settled) return { claimed: false, current };
        if (current) await unlink(name);
        await mkdir(directory, { recursive: true, mode: 0o700 });
        try { await writeFile(name, JSON.stringify(own), { flag: 'wx', mode: 0o600 }); }
        catch (error) { if (errno(error) !== 'EEXIST') await unlink(name).catch(() => {}); throw error; }
        return { claimed: true, current };
      }),
      // A record that stays behind only makes the next run ask first, so it never hides how sending went
      release: (uuid: string) => this.auth.credentials.lock(async () => {
        if ((await read())?.submission_uuid === uuid) await unlink(name);
      }).catch(() => {}),
      // This run ends without an answer. Its process id is given to another program one day, so only a killed run leaves one behind
      leave: () => this.auth.credentials.lock(async () => {
        const current = await read();
        if (current?.submission_uuid === own.submission_uuid) await atomicJson(name, { ...current, pid: null });
      }).catch(() => {}),
    };
  }

  // Sends exactly what was previewed, once: see record()
  async send(path: string, reason: string, apply: boolean, { note, show }: Report) {
    if (!reason.trim() || reason.trim().length > 1000) usage('--reason must contain 1–1000 characters.');
    const file = await this.read(path);
    const own: SendRecord = { submission_uuid: randomUUID(), digest: createHash('sha256').update(JSON.stringify(file.features)).digest('hex'), apply, pid: process.pid };
    const noAnswer = (cause: unknown) => new CliError('NO_ANSWER', "There was no clear answer, so we don't know whether this edit arrived. Run exactly the same command again: it finds out first, and never sends it twice.",
      7, undefined, undefined, cause instanceof CliError ? cause.diagnostics : undefined);
    const record = await this.record(path, own);

    const { claimed, current: earlier } = await record.claim();
    if (!claimed) {
      const uuid = earlier!.submission_uuid;
      const settled = await this.post(`map-edits/${uuid}/cancel`, {}).catch(error => { throw lost(error) ? noAnswer(error) : error; });
      if (typeof settled?.arrived !== 'boolean') invalid();
      const arrived = settled.arrived && submission(settled.submission);
      if (arrived && earlier!.digest === own.digest) {
        // A run that is still going removes its own record; without it a third run would send again
        if (!stillGoing(earlier!.pid)) await record.release(uuid);
        if (earlier!.apply === apply) return { submission: arrived, already_sent: true };
        throw new CliError('CONFLICT', `This file had arrived already, sent with ${earlier!.apply ? 'apply' : 'submit'}: edit ${uuid}, ${stateText(arrived.state)}. Nothing was ${apply ? 'applied' : 'sent for review'} now. Look at it first: marineverse globe map editor edits show ${uuid}`, 6);
      }
      if (!(await record.claim(uuid)).claimed) {
        throw new CliError('CONFLICT', 'Another run for the same file just finished or took over, so this one sent nothing. Look at marineverse globe map editor edits list, and run this again if your change is missing.', 6);
      }
      note(arrived ? `An earlier version of this file did arrive, as edit ${safe(uuid)}.\n` : "The earlier try didn't arrive, and can't any more.\n");
    }

    try {
      const { preview, token } = await this.check(file, show);
      if (apply && !preview.can_apply) {
        throw new CliError('FORBIDDEN', `You can't apply this yourself, so nothing was sent. ${preview.review_reasons.map(reason => reason.message).join(' ')} To send it for review, use marineverse globe map editor submit.`, 4);
      }
      const body = { submission_uuid: own.submission_uuid, apply, reason: reason.trim(), features: file.features, preview_token: token };
      const post = async () => submission(await this.post('map-edits', body, file.places));
      const sent = await post().catch(error => {
        if (!lost(error)) throw error;
        // The same uuid and content: if the first one did arrive, this gets its answer
        return post().catch(again => { throw hasProblem(again, 'cancelled') ? again : noAnswer(again); });
      });
      await record.release(own.submission_uuid);
      return { submission: sent, preview };
    } catch (error) {
      if (hasProblem(error, 'changed_since') && error instanceof CliError && error.code === 'CONFLICT') error.message = 'Something changed on the map since the preview, so nothing was sent. Preview it again.';
      // After "cancelled" the record belongs to the run that stopped this one
      if (error instanceof CliError && error.code === 'NO_ANSWER') await record.leave();
      else if (!hasProblem(error, 'cancelled')) await record.release(own.submission_uuid);
      throw error;
    }
  }

  async edits(page: number) {
    if (!Number.isInteger(page) || page < 1 || page > 10000) usage('--page must be an integer from 1 to 10000.');
    const result = await this.get(`map-edits?page=${page}`);
    if (!Array.isArray(result?.submissions)) invalid();
    return { submissions: result.submissions.map(submission), page: result.page, pages: result.pages };
  }
  private edit(uuid: string): string {
    if (!uuidPattern.test(uuid)) usage('Use an edit from marineverse globe map editor edits list.');
    return `map-edits/${uuid}`;
  }
  async show(uuid: string) { return { submission: submission(await this.get(this.edit(uuid))) }; }
  private async settle(uuid: string, action: string, body: unknown, text?: typeof errorText) {
    const path = `${this.edit(uuid)}/${action}`;
    return this.post(path, body, undefined, text).then(submission).catch(error => {
      if (lost(error)) error.message = `There was no clear answer. Check the edit first: marineverse globe map editor edits show ${uuid}`;
      throw error;
    }).then(value => ({ submission: value }));
  }
  withdraw(uuid: string) { return this.settle(uuid, 'withdraw', {}); }
  // While an undo is going on another one is refused, so running this again after a lost answer is safe
  undo(uuid: string) { return this.settle(uuid, 'undo', { undo_uuid: randomUUID() }, undoErrorText); }
}
