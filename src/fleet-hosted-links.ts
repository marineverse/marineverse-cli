import { usage } from './errors.js';

type Kind = 'rooms' | 'replays';
const keyPattern = /^[A-Za-z0-9_-]{1,128}$/;
// Fleet-hosted races keep their /multiplayer/ website links.
export function fleetHostedKey(input: string, kind: Kind): string {
  if (keyPattern.test(input)) return input;
  const match = /^https:\/\/(?:www\.)?marineverse\.com\/multiplayer\/(rooms|replays)\/([A-Za-z0-9_-]{1,128})\/?$/.exec(input);
  if (match && match[1] === kind) return match[2];
  return usage(`Supply a public key or a MarineVerse /multiplayer/${kind}/ link.`);
}

export function fleetHostedUrl(key: string, kind: Kind): string {
  return `https://www.marineverse.com/multiplayer/${kind}/${fleetHostedKey(key, kind)}`;
}
