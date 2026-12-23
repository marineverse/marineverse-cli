// What makes sense after a command: up to three that only read or open, filled in with uuids and keys. Never with a name, as that is someone else's text.
// The website's console has the same table (marineverse-frontend/src/utils/console/next.mjs, compared by a test there).
// {boat} any boat, {own} a boat one owns or crews, {race}, {club}, {board}, {post}, {series}. *: the racing mode
export const NEXT: Record<string, string[]> = {
  'globe boats list': ['globe boats show {own}', 'globe boats history {own}', 'globe boats view-3d {boat}', 'globe races list'],
  'globe boats show': ['globe boats history {boat}', 'globe boats logbook {boat}', 'globe boats view-3d {boat}'],
  'globe boats profile': ['globe boats open {boat}', 'globe boats view-3d {boat}'],
  'globe boats open': ['globe boats profile {boat}', 'globe boats view-3d {boat}'],
  'globe boats view-3d': ['globe boats profile {boat}', 'globe boats open {boat}'],
  'globe boats history': ['globe boats show {boat}', 'globe boats logbook {boat}'],
  'globe boats logbook': ['globe boats show {boat}', 'globe boats history {boat}'],
  'globe boats log': ['globe boats logbook {boat}'],
  'globe boats follow': ['globe boats profile {boat}', 'globe boats list --followed'],
  'globe boats unfollow': ['globe boats list --followed'],
  'globe races list': ['globe races show {race}', 'globe races open {race}'],
  'globe races show': ['globe races open {race}', 'globe races list'],
  'globe races leaderboard': ['globe races show {race}', 'globe races open {race}'],
  'globe races open': ['globe races show {race}', 'globe races list'],
  'groups list': ['groups show {club}', 'groups open {club}', 'groups search'],
  'groups search': ['groups show {club}', 'groups open {club}'],
  'groups show': ['groups open {club}', 'groups list'],
  'groups open': ['groups show {club}'],
  'groups join': ['groups list', 'groups open {club}'],
  'groups leave': ['groups list'],
  'racing * races list': ['racing * races show {race}', 'racing * races open {race}'],
  'racing * races show': ['racing * races open {race}', 'racing * races list'],
  'racing drp series list': ['racing drp series show {series}', 'racing drp series open {series}'],
  'feedback boards list': ['feedback posts list {board}', 'feedback boards open {board}'],
  'feedback posts list': ['feedback posts show {board} {post}', 'feedback posts open {board} {post}'],
};
// Every other command that changes a boat
const CHANGED_BOAT = ['globe boats show {boat}'];

function idsIn(data: any, given: Record<string, string | undefined>): Record<string, string | undefined> {
  const boat = data?.boat ?? data?.boats?.[0];
  const race = data?.race ?? data?.races?.[0] ?? [data?.active, data?.registration_open, data?.finished].find(list => list?.length)?.[0] ?? data;
  const club = data?.club ?? data?.clubs?.[0] ?? data?.memberships?.[0]?.club;
  const series = Array.isArray(data?.series) ? data.series[0] : data?.series;
  return { boat: given['boat-uuid'] ?? boat?.uuid, own: boat?.is_owner || boat?.is_crew ? boat.uuid : undefined, race: given['race-key'] ?? race?.publicKey ?? race?.public_key, club: given.club ?? club?.slug ?? club?.uuid,
    series: given['series-key'] ?? series?.public_key, board: given.board ?? data?.boards?.[0]?.slug, post: data?.posts?.[0]?.slug };
}

// given: the command's arguments by name, with uuids or keys
export function nextCommands(path: string, data: unknown, given: Record<string, string | undefined> = {}): string[] {
  const [, mode] = /^racing (multiplayer|drp|globe|fleet-hosted) races /.exec(path) ?? [];
  const lines = NEXT[mode ? path.replace(mode, '*') : path] ?? (path.startsWith('globe boats ') ? CHANGED_BOAT : []);
  const ids = idsIn(data, given);
  return lines.map(line => {
    const words = line.replace('*', mode ?? '*').split(' ').map(word => /^\{\w+\}$/.test(word) ? ids[word.slice(1, -1)] : word);
    if (!words.every(word => word && /^[A-Za-z0-9_-]+$/.test(word))) return '';
    // A key can begin with a minus
    const at = words.findIndex((word, index) => index > 1 && word!.startsWith('-') && !line.includes(word!));
    return (at < 0 ? words : [...words.slice(0, at), '--', ...words.slice(at)]).join(' ');
  }).filter(Boolean).slice(0, 3);
}
