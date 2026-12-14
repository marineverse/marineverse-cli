import { CliError } from './errors.js';
import { fleetHostedKey, fleetHostedUrl } from './fleet-hosted-links.js';
import type { MarineVerseClient } from './client.js';

const endpoint = '/api/v3/racing/fleet-hosted/rooms';

function room(value: any) {
  if (!value || typeof value.public_key !== 'string' || typeof value.joinable !== 'boolean' || typeof value.watchable !== 'boolean') {
    throw new CliError('INVALID_RESPONSE', 'Incomplete fleet-hosted room.');
  }
  const { public_key, boat_model, phase, availability, joinable, watchable, boat_capacity, bot_count, human_capacity,
    human_places_available, course, bot_skill, base_wind_speed_kts, collision } = value;
  return { public_key, boat_model, phase, availability, joinable, watchable, boat_capacity, bot_count, human_capacity,
    human_places_available, course, bot_skill, base_wind_speed_kts, collision, web_url: fleetHostedUrl(public_key, 'rooms') };
}

export async function fleetHostedRooms(client: MarineVerseClient, all: boolean) {
  const result: any = await client.auth.get(endpoint, 'sailing_cv');
  if (!Array.isArray(result?.rooms)) throw new CliError('INVALID_RESPONSE', 'Missing fleet-hosted rooms.');
  return { rooms: result.rooms.map(room).filter((r: ReturnType<typeof room>) => all || r.joinable) };
}

export async function fleetHostedRoom(client: MarineVerseClient, input: string) {
  const key = fleetHostedKey(input, 'rooms');
  const result: any = await client.auth.get(`${endpoint}/${key}`, 'sailing_cv');
  if (result?.room?.public_key !== key) throw new CliError('INVALID_RESPONSE', 'Unexpected fleet-hosted room.');
  return { room: room(result.room) };
}
