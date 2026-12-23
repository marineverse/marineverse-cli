import type { MarineVerseClient } from './client.js';
import { CliError, usage } from './errors.js';
import { safe } from './format.js';

// Names instead of uuids and keys, wherever a command takes a boat, race, club, board or series. The server decides what a name means
// (client.names); here is which commands take one, and what is done with the answer. The website's console has the same rules
// (marineverse-frontend/src/utils/console/names.mjs).
export interface Match { id: string; name: string; about: string; mine?: boolean; crew?: boolean; followed?: boolean }
export interface NamesAnswer { exact: Match[]; partial: Match[]; closest: Match[]; more: boolean }
// kind: what the server is asked for. id: what the commands call it. only: which of its answers the command works on, when those are personal;
// scope: what a login needs for that
export interface Nameable { kind: string; only?: (match: Match) => boolean | undefined; scope?: string; one: string; many: string; id: string; among: string; reads: boolean; isKey: (value: string) => boolean; tryFirst: boolean }

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const WORD = /^[A-Za-z0-9_-]+$/;
// The commands that only read or open. Any other one changes something, and takes only a full name
const READS = new Set(['open', 'view-3d', 'show', 'profile', 'history', 'logbook', 'links', 'leaderboard', 'entry', 'summary', 'stats', 'export', 'list', 'feed', 'suggested']);
export const onlyReads = (path: string) => READS.has(path.split(' ').at(-1)!);

// path: a command without marineverse, such as "globe boats open". What its argument can be named as, or undefined
export function nameable(path: string, argument: string): Nameable | undefined {
  const words = path.split(' ');
  const last = words.at(-1)!;
  const as = (kind: string, one: string, many: string, id: string, among: string, more: Partial<Nameable> = {}): Nameable => ({ kind, one, many, id, among, reads: onlyReads(path), isKey: () => false, tryFirst: true, ...more });
  const strict = { isKey: (value: string) => UUID.test(value), tryFirst: false };
  if (argument === 'boat-uuid' && path.startsWith('globe boats ')) {
    const personal = { ...strict, scope: 'globe_read' };
    if (['open', 'view-3d', 'profile', 'follow'].includes(last)) return as('boat', 'boat', 'boats', 'uuid', 'your boats and the public ones', strict);
    if (last === 'unfollow') return as('boat', 'boat', 'boats', 'uuid', 'the boats you follow', { ...personal, only: match => match.followed });
    return as('boat', 'boat', 'boats', 'uuid', 'the boats you own or crew', { ...personal, only: match => match.mine || match.crew });
  }
  if (argument === 'race-key' && path.startsWith('globe races ')) return as('race', 'race', 'races', 'key', 'the Globe races', strict);
  // The other races can only be asked for by key
  if (argument === 'race-key' && path.startsWith('racing globe races ')) return as('race', 'race', 'races', 'key', 'the Globe races');
  if (argument === 'series-key') return as('series', 'series', 'series', 'key', 'the series');
  if (argument === 'league-key') return as('league', 'league', 'leagues', 'key', 'the leagues');
  if (argument === 'club' && words[0] === 'groups') return last === 'leave'
    ? as('club', 'club', 'clubs', 'slug', 'your clubs', { scope: 'clubs_read', only: match => match.mine }) : as('club', 'club', 'clubs', 'slug', 'the clubs on MarineVerse');
  // open asks the server nothing, so nobody would say that a word isn't a board
  if (argument === 'board' && words[0] === 'feedback') return as('board', 'board', 'boards', 'slug', 'the feedback boards', last === 'open' ? { isKey: value => WORD.test(value) && value.includes('-'), tryFirst: false } : {});
  return undefined;
}

const refuse = (code: string, message: string, matches: Match[], more = false): never => { throw Object.assign(new CliError(code, message, code === 'NOT_FOUND' ? 5 : 2), { matches: matches.map(({ id, name, about }) => ({ id, name, about })), more }); };

// The one that is meant by a name, or a CliError with the matches: AMBIGUOUS for several, NOT_FOUND with the closest names for none.
// A command that changes something takes only a full name
export async function findByName(client: MarineVerseClient, { kind, only = () => true, scope, reads, one, many, id, among }: Nameable, value: string): Promise<Match> {
  if (value.trim().length < 2) usage('A name is looked for from two letters on.');
  const answer = await client.names(kind, value, scope);
  const [exact, partial, closest] = [answer.exact, answer.partial, answer.closest].map(list => list.filter(only)) as [Match[], Match[], Match[]];
  const matches = exact.length || !reads ? exact : partial;
  if (matches.length === 1) return matches[0]!;
  if (matches.length) return refuse('AMBIGUOUS', reads ? `Several ${many} match "${value}". Use a full name or the ${id}.`
    : `${matches.length} ${many} are called "${value}". This changes something, so use the ${id}.`, matches, answer.more);
  const near = (partial.length ? partial : closest).slice(0, 3);
  return refuse('NOT_FOUND', `No ${one} called "${value}" among ${among}.${near.length ? ` Closest: ${near.map(({ name }) => `"${name}"`).join(', ')}.` : ''}${reads ? '' : ` This changes something, so it needs the full name or the ${id}.`}`, near);
}

// Whether a value goes to the command as it is: a uuid or key, or something that can't be a name, which the command refuses itself
export const isGiven = (kind: Nameable, value: string) => kind.isKey(value) || !/[\p{L}\p{N}]/u.test(value) || /[/?#]/.test(value) || value.length > 100;
// One word that can be a key: the command tries it first, and a name is looked for when there is no such key
export const mayBeKey = (kind: Nameable, value: string) => kind.tryFirst && WORD.test(value);

// A list of matches as text: what tells them apart, and the id
export function matchLines(matches: Match[], more = false): string[] {
  const width = (texts: string[]) => Math.min(48, Math.max(...texts.map(text => safe(text).length)));
  const [names, abouts] = [width(matches.map(({ name }) => name)), width(matches.map(({ about }) => about))];
  return [...matches.map(({ id, name, about }) => `  ${safe(name).padEnd(names)}  ${safe(about).padEnd(abouts)}  ${id}`), ...(more ? ['  and more: type more of the name.'] : [])];
}
