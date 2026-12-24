import type { Environment } from './config.js';
import { Auth } from './auth.js';
import { CliError, usage } from './errors.js';
import { request } from './http.js';
import { FeedbackClient } from './feedback.js';
import { ContentClient } from './content.js';
import { ClubsClient } from './clubs.js';
import { RacingClient } from './racing.js';
import { MapEditorClient } from './map-editor.js';
import { GlobeModsClient } from './globe-mods.js';

function object(value: any): Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CliError('INVALID_RESPONSE', 'Unexpected API response structure.');
  return value;
}
function array(value: any): any[] {
  if (!Array.isArray(value)) throw new CliError('INVALID_RESPONSE', 'Expected an API result list.');
  return value;
}
function pick(value: any, keys: string[]) {
  object(value);
  return Object.fromEntries(keys.filter(key => value[key] !== undefined).map(key => [key, value[key]]));
}
function identifier(value: string): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(value)) usage('Use the public race key or boat UUID, without a URL or path.');
  return encodeURIComponent(value);
}
export function boat(value: any) {
  const data = pick(value, ['uuid', 'name', 'heading', 'location_name', 'latitude', 'longitude', 'p_lat', 'p_lng', 'last_speed_kts', 'last_speed_in_kts', 'mainsail_hoist', 'jib_hoist', 'is_anchored', 'is_drifting', 'is_owner', 'is_crew',
    'time_since_last_update_seconds', 'in_port', 'crew_role', 'weather_now', 'anchor', 'battery_capacity_wh', 'battery_energy_wh', 'steering_mode']);
  // The server's flat readings: signed awa/twa, null when unavailable.
  for (const field of ['awa', 'twa', 'aws', 'tws', 'course_over_ground', 'speed_over_ground_in_kts',
    'true_wind_direction', 'current_direction', 'current_speed_in_kts', 'readings_sampled_at', 'readings_source']) {
    data[field] = value[field] ?? null;
  }
  if (typeof data.uuid !== 'string') throw new CliError('INVALID_RESPONSE', 'Boat response is missing its UUID.');
  data.latitude = data.latitude ?? data.p_lat ?? null;
  data.longitude = data.longitude ?? data.p_lng ?? null;
  data.mainsail_hoist = data.mainsail_hoist ?? value.mainsail_hoist_level ?? null;
  data.jib_hoist = data.jib_hoist ?? value.jib_hoist_level ?? null;
  // The destination point without its encoded sea route; null when none is set.
  data.destination = value.destination && pick(value.destination, ['lat', 'lng', 'name', 'remaining_nm']);
  data.motor_on = value.motor_on ?? value.engine_on;
  data.motor_throttle = value.motor_throttle ?? value.engine_throttle;
  // engine_* kept in output for scripts written against earlier releases.
  data.engine_on = data.motor_on;
  data.engine_throttle = data.motor_throttle;
  return data;
}
function logbookEntry(value: any) {
  return { ...pick(value, ['id', 'recorded_at', 'source', 'comment']), author: value.author && pick(value.author, ['name', 'profile_uuid']), readings: object(value.readings) };
}
function raceSummary(value: any) {
  const data = pick(value, ['publicKey', 'name', 'destinationName', 'state', 'entriesCount', 'startTime', 'endTime', 'courseFeatureCount']);
  if (typeof data.publicKey !== 'string') throw new CliError('INVALID_RESPONSE', 'Race response is missing its public key.');
  return data;
}
function entry(value: any) {
  return { ...pick(value, ['publicKey', 'position', 'finishTime', 'penaltySeconds', 'raceTimeSeconds', 'distanceToDestination', 'passedFeatureCount', 'nextFeatureDistanceNm', 'state', 'lastUpdate']),
    nextFeature: value.nextFeature == null ? null : pick(value.nextFeature, ['id', 'kind', 'name', 'sequence']),
    boat: boat(value.boat), owner: pick(value.owner, ['uuid', 'name', 'countryCode', 'sailNumber']) };
}
// Course geometry is public race data; features keep their server order (by sequence).
function raceCourse(value: any) {
  return {
    origin: value.origin == null ? null : pick(value.origin, ['lat', 'lng']),
    destination: value.destination == null ? null : pick(value.destination, ['name', 'lat', 'lng']),
    course: value.course == null ? null : { ...pick(value.course, ['version', 'strict_order', 'waypoint_radius_nm_default']), features: array(value.course.features) },
  };
}

const tutorialNames = [
  'yacht_tutorial_basics', 'yacht_tutorial_steering', 'yacht_tutorial_wind_direction', 'yacht_tutorial_sailing_terms',
  'yacht_tutorial_upwind', 'yacht_tutorial_pos_speed', 'yacht_tutorial_starting_race', 'yacht_tutorial_spinnaker',
  'hansa303_tutorial_basics', 'dinghy_tutorial_basics', 'dinghy_tutorial_sailing_terms', 'dinghy_tutorial_going_fast',
  'sailing_ed_self_mastery', 'navigation_rules', 'maneuvering_monohull_sail', 'maneuvering_monohull_power', 'maneuvering_catamaran',
];

function identity(value: any) {
  const data = pick(value, ['uuid', 'display_name']);
  if (typeof data.uuid !== 'string') throw new CliError('INVALID_RESPONSE', 'Profile response is missing its UUID.');
  return data;
}

function metric(value: unknown): number | null {
  if (value == null) return null;
  // Rails serializes decimal columns as strings, including scientific notation.
  if (typeof value === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) value = Number(value);
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new CliError('INVALID_RESPONSE', 'Unexpected sailing statistics.');
  return value;
}

export class MarineVerseClient {
  readonly auth: Auth;
  readonly feedback: FeedbackClient;
  readonly content: ContentClient;
  readonly clubs: ClubsClient;
  readonly racing: RacingClient;
  readonly mapEditor: MapEditorClient;
  readonly globeMods: GlobeModsClient;
  constructor(readonly environment: Environment) {
    this.auth = new Auth(environment);
    this.feedback = new FeedbackClient(this.auth);
    this.content = new ContentClient(environment.apiUrl);
    this.clubs = new ClubsClient(environment.apiUrl, this.auth);
    this.racing = new RacingClient(environment, this.auth);
    this.mapEditor = new MapEditorClient(this.auth);
    this.globeMods = new GlobeModsClient(this.auth);
  }
  private publicGet(path: string) { return request(`${this.environment.apiUrl}/api/v2/globe${path}`); }

  async knowledgeSearch(query: string, limit = 5) {
    if (!query.trim() || query.length > 2000) usage('Search must contain 1–2000 characters.');
    if (!Number.isInteger(limit) || limit < 1 || limit > 10) usage('--limit must be an integer from 1 to 10.');
    const result = object(await this.auth.post('/api/v3/knowledge_base/search', { query: query.trim(), limit }, 'kb_read'));
    return { articles: array(result.articles).map(article => pick(article, ['uuid', 'title', 'excerpt', 'relevance'])), tokens: pick(result.tokens, ['consumed', 'remaining']) };
  }

  async knowledgeArticle(uuid: string) {
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(uuid)) usage('Use the article UUID from kb search.');
    const result = object(await this.auth.get(`/api/v3/knowledge_base/${uuid}`, 'kb_read'));
    return { article: pick(result.article, ['uuid', 'title', 'content']) };
  }

  async ask(question: string) {
    if (!question.trim() || question.length > 8000) usage('Question must contain 1–8000 characters.');
    const result = object(await this.auth.post('/api/v3/ai/ask', { question: question.trim() }, 'ai_ask'));
    if (typeof result.answer !== 'string') throw new CliError('INVALID_RESPONSE', 'AI response is missing its answer.');
    return { ...pick(result, ['answer', 'interaction_uuid']), tokens: pick(result.tokens, ['consumed', 'remaining']) };
  }

  async myProfile() {
    const result = object(await this.auth.get('/api/v3/users/me'));
    return { profile: { ...identity(result), ...pick(result, ['sailing_experience', 'marineverse_interests', 'time_zone',
      'country_code', 'main_use_case', 'sailing_experience_level']) } };
  }

  private async sailingProgress() { return object(await this.auth.get('/api/v3/sailing_progress', 'sailing_cv')); }

  async progress() {
    const result = await this.sailingProgress();
    const tutorial = object(result.tutorial);
    return { progress: { ...identity(result), ...pick(result, ['next_step', 'yacht_onboarding_progress', 'dinghy_onboarding_progress', 'finished_race']),
      tutorials: tutorialNames.filter(name => `${name}_started_at` in tutorial || `${name}_finished_at` in tutorial).map(name => {
        const started = tutorial[`${name}_started_at`] ?? null;
        const finished = tutorial[`${name}_finished_at`] ?? null;
        if ([started, finished].some(value => value !== null && (typeof value !== 'string' || !Number.isFinite(Date.parse(value))))) {
          throw new CliError('INVALID_RESPONSE', 'Unexpected tutorial timestamps.');
        }
        return { name, status: finished ? 'completed' : started ? 'in_progress' : 'not_started', started_at: started, finished_at: finished };
      }) } };
  }

  async distance(boatType?: string) {
    const result = await this.sailingProgress();
    const stats = object(result.boat_stats);
    if (boatType !== undefined && !Object.hasOwn(stats, boatType)) usage(`Unknown boat type. Choose from: ${Object.keys(stats).join(', ')}.`);
    return { ...identity(result), period: 'overall', distance_stats: Object.entries(stats)
      .filter(([name]) => boatType === undefined || name === boatType)
      .map(([name, value]) => {
        const row = object(value);
        return { boat_type: name, total_distance_nm: metric(row.total_distance_nm), total_time_minutes: metric(row.total_time_minutes) };
      }) };
  }

  async races() {
    const result = object(await this.publicGet('/races'));
    return { registration_open: array(result.registration_open_races).map(raceSummary), active: array(result.active_races).map(raceSummary),
      finished: array(result.finished_races).map(raceSummary), finished_limit: 10 };
  }
  // One leaderboard page of 25 entries; each entry keeps its absolute position in the race.
  async race(key: string, page?: number): Promise<Record<string, any>> {
    if (page !== undefined && (!Number.isInteger(page) || page < 1 || page > 10000)) usage('--page must be an integer from 1 to 10000.');
    const result = object(await this.publicGet(`/races/${identifier(key)}${page === undefined ? '' : `?page=${page}`}`));
    const race = object(result.race);
    return { ...raceSummary(race), ...pick(race, ['description', 'publishedAt']), ...raceCourse(race), entries: array(race.entries).map(entry),
      entries_pagination: pick(race.entriesPagination, ['current_page', 'per_page', 'total_entries', 'total_pages']) };
  }
  // One public race entry with the controls it passed, its key points and the boat's race logbook; its map tracks are left out.
  async raceEntry(raceKey: string, entryKey: string) {
    const result = object(await this.publicGet(`/races/${identifier(raceKey)}/entries/${identifier(entryKey)}`));
    const value = object(result.entry);
    return { entry: { ...entry(value), earlyStartAt: value.earlyStartAt ?? null,
      passages: array(value.passages).map(passage => pick(passage, ['featureId', 'kind', 'name', 'passedAt', 'crossingPoint', 'manual'])),
      keyPoints: array(value.keyPoints).map(point => pick(point, ['kind', 'name', 'at', 'lat', 'lng'])),
      logbook: array(value.logbook).map(log => pick(log, ['id', 'recordedAt', 'comment', 'readings'])) } };
  }
  // Deliberate allowlist of public profile sections. Logs, tracks, crew members and owner-only
  // controls (applications, invite links) are never passed through.
  async profile(uuid: string) {
    const result = object(await this.publicGet(`/boats/${identifier(uuid)}/profile`));
    const port = (value: any) => value == null ? null : pick(value, ['uuid', 'name', 'p_lat', 'p_lng', 'typeName']);
    const latest = result.port_calls ? array(result.port_calls)[0] : undefined; // newest first
    return { boat: boat(result.boat),
      weather: result.weather && Object.keys(result.weather).length ? object(result.weather) : null,
      last_port_call: latest ? { port: pick(latest.port, ['name', 'uuid']), ...pick(latest, ['event_type', 'event_timestamp']) } : null,
      boat_stats: result.boat_stats ? pick(result.boat_stats, ['overall', 'yearly', 'monthly', 'daily']) : undefined,
      passages: result.passages ? array(result.passages).map(passage => ({ ...pick(passage, ['uuid', 'departedAt', 'arrivedAt', 'durationSeconds', 'rhumbDistanceNm']),
        startPort: port(passage.startPort), endPort: port(passage.endPort) })) : undefined,
      seas_visited: result.seas_visited ? array(result.seas_visited).map(visit => ({ sea: pick(visit.sea, ['name']), ...pick(visit, ['first_visited_at', 'latest_visited_at', 'visit_count']) })) : undefined,
      races: result.races ? Object.fromEntries(['active', 'past'].map(group => [group,
        array(result.races[group]).map(item => pick(item, ['publicKey', 'entryPublicKey', 'name', 'state', 'finishTime']))])) : undefined };
  }
  // What a name can mean: the server decides, among what you may see, your own first. Without a login that is what is public.
  // scope: what the login needs when the answer has to tell what is yours
  async names(kind: string, name: string, scope?: string) {
    const path = `/api/v3/names?${new URLSearchParams({ kind, q: name })}`;
    const signedIn = this.environment.clientId && await this.auth.credentials.read();
    const result = object(scope || signedIn ? await this.auth.get(path, scope) : await request(`${this.environment.apiUrl}${path}`));
    const matches = (list: any) => array(list).map(match => {
      if (typeof match?.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(match.id) || typeof match.name !== 'string') throw new CliError('INVALID_RESPONSE', 'Expected names with their ids.');
      return { id: match.id as string, name: match.name as string, about: String(match.about ?? ''), mine: match.mine === true, crew: match.crew === true, followed: match.followed === true };
    });
    return { exact: matches(result.exact), partial: matches(result.partial), closest: matches(result.closest), more: result.more === true };
  }
  // Weather is opt-in: the server adds each boat's `weather_now` estimate within one bounded request.
  async boats(weather = false) {
    const result = object(await this.auth.get(`/api/v3/globe_boats${weather ? '?include=weather' : ''}`));
    return { boats: array(result.boats).map(boat), ...pick(result, ['weather_units']) };
  }
  // Your active followed boats, newest activity first (at most 100).
  async followedBoats() {
    const result = object(await this.auth.get('/api/v3/globe_boats/followed', 'globe_read'));
    return { boats: array(result.boats).map(value => ({ ...boat(value), owner: pick(value.owner, ['name', 'country_code']), ...pick(value, ['country_code', 'approved', 'profile_url']) })) };
  }
  // The server refuses your own boats and boats of private owners (followed through the owner's invite link on the website).
  async followBoat(uuid: string, remove: boolean) {
    const result = object(await this.auth.write(remove ? 'DELETE' : 'POST', `/api/v3/globe_boats/${identifier(uuid)}/follow`, {}, 'globe_write'));
    return { boat: pick(result.boat, ['uuid', 'name', 'is_followed']) };
  }
  // One read returns current state, forecast arrays, an interpolated "now" estimate, units and the latest port call.
  async showBoat(uuid: string) {
    const result = object(await this.auth.get(`/api/v3/globe_boats/${identifier(uuid)}`));
    return { boat: boat(result.boat), ...pick(result, ['weather', 'weather_now', 'weather_units', 'last_port_call']) };
  }
  // One bounded, newest-first page of one history type, fetched only on request.
  async boatHistory(uuid: string, options: { type: string; limit: number; since?: string; cursor?: string }) {
    if (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > 200) usage('--limit must be an integer from 1 to 200.');
    const query = new URLSearchParams({ type: options.type, limit: String(options.limit),
      ...(options.since ? { since: options.since } : {}), ...(options.cursor ? { cursor: options.cursor } : {}) });
    const result = object(await this.auth.get(`/api/v3/globe_boats/${identifier(uuid)}/history?${query}`));
    const port = (value: any) => value == null ? null : pick(value, ['uuid', 'name', 'p_lat', 'p_lng', 'typeName']);
    const item: (value: any) => Record<string, unknown> = ({
      logs: (entry: any) => ({ ...pick(entry, ['timestamp', 'heading', 'last_speed_in_kts', 'sog', 'wind_speed', 'current_speed', 'twa', 'awa', 'readings_source', 'offline', 'event']),
        latitude: entry.p_lat ?? null, longitude: entry.p_lng ?? null }),
      'port-calls': (call: any) => ({ port: pick(call.port, ['name', 'uuid']), ...pick(call, ['event_type', 'event_timestamp']) }),
      passages: (passage: any) => ({ ...pick(passage, ['uuid', 'departedAt', 'arrivedAt', 'durationSeconds', 'rhumbDistanceNm']),
        startPort: port(passage.startPort), endPort: port(passage.endPort) }),
    } as Record<string, (value: any) => Record<string, unknown>>)[options.type] ?? usage('Choose --type logs, port-calls or passages.');
    return { uuid: result.uuid, type: options.type, items: array(result.items).map(item), next_cursor: result.next_cursor ?? null,
      ...pick(result, ['oldest_available_at']) };
  }
  // Owner and crew read the logbook, newest first, 100 entries per page; readings stay as the server captured them.
  async logbook(uuid: string, page = 1) {
    if (!Number.isInteger(page) || page < 1 || page > 10000) usage('--page must be an integer from 1 to 10000.');
    const result = object(await this.auth.get(`/api/v3/globe_boats/${identifier(uuid)}/logbook?page=${page}`, 'globe_read'));
    return { uuid, logbook: array(result.entries).map(logbookEntry), pagination: pick(result.pagination, ['current_page', 'per_page', 'total_pages', 'total_entries']) };
  }
  // One write that the server captures with the boat's readings at this moment; never retried.
  async logEntry(uuid: string, comment?: string) {
    if (comment !== undefined && comment.length > 1000) usage('--comment must be at most 1000 characters.');
    const result = object(await this.auth.write('POST', `/api/v3/globe_boats/${identifier(uuid)}/logbook`, comment === undefined ? {} : { comment }, 'globe_write')
      .catch(error => {
        if (error instanceof CliError && error.limit !== undefined) error.message = `Logbook entry limit reached (${error.limit} entries in the last 24 hours)`;
        throw error;
      }));
    return { entry: logbookEntry(result.entry) };
  }
  async updateBoat(uuid: string, change: { heading?: number; name?: string; mainsail_hoist?: number; jib_hoist?: number; motor_on?: boolean; motor_throttle?: number;
    destination?: { lat: number; lng: number } | null; steering_mode?: string }) {
    const path = `/api/v3/globe_boats/${identifier(uuid)}`;
    const accepted = boat((await request(`${this.environment.apiUrl}${path}`, { method: 'PATCH',
      headers: { Authorization: `Bearer ${await this.auth.accessToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ boat: change }) })).boat);
    try {
      const verified = await this.showBoat(uuid);
      // A destination point is read back from a geography column, so compare it within floating-point precision.
      const { destination } = change;
      const matches = Object.entries(change).every(([key, value]) => key === 'destination' && destination
        ? Math.abs(verified.boat.destination?.lat - destination.lat) < 1e-6 && Math.abs(verified.boat.destination?.lng - destination.lng) < 1e-6
        : verified.boat[key] === value);
      return { ...verified, requested_change: change, update_accepted: true, verified: matches,
        ...(!matches ? { warning: 'The saved state differs from the request. Simulation or another controller may have adjusted it; anchored or drifting boats turn with the wind.' } : {}) };
    } catch {
      return { boat: accepted, requested_change: change, update_accepted: true, verified: false, warning: 'Update accepted, but readback failed. Check boat state before retrying.' };
    }
  }
  // Chain out in meters: above 0 drops an anchor if none is down, 0 lifts it.
  async anchorBoat(uuid: string, rodeM: number) {
    const result = object(await this.auth.write('POST', `/api/v3/globe_boats/${identifier(uuid)}/anchor`, { rode_m: rodeM }, 'globe_write'));
    return { boat: boat(result.boat) };
  }
}
