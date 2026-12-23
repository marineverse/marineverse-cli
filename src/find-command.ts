// Finding commands by what someone wants, and the short forms. The website's console has the same (marineverse-frontend/src/utils/console/find-command.mjs);
// its script console-cli-commands.mjs copies SHORT_FORMS and EVERYDAY into a list that a test there compares.
export interface KnownCommand { command: string; usage: string; description: string; aliases: string[] }

// What is typed for the beginning of a command
export const SHORT_FORMS: Record<string, string> = { 'open boat': 'globe boats open', 'open race': 'globe races open', 'open club': 'groups open', boats: 'globe boats', races: 'globe races', clubs: 'groups' };

// Words that people use for a command and that its name and description don't have
export const EVERYDAY: Record<string, string> = {
  'globe boats list': 'my fleet where',
  'globe boats show': 'wind weather waves current conditions status position where speed battery state',
  'globe boats profile': 'wind weather status position where speed stats look view anyone',
  'globe boats open': 'page go visit',
  'globe boats view-3d': 'watch see picture go',
  'globe boats history': 'track past voyage trips ports',
  'globe boats logbook': 'notes diary',
  'globe boats log': 'write note remark comment diary',
  'globe boats set-heading': 'steer turn change course direction',
  'globe boats raise-sails': 'hoist up go start',
  'globe boats lower-sails': 'down drop stop',
  'globe boats set-sails': 'reef trim hoist',
  'globe boats drop-anchor': 'stop park moor',
  'globe boats retrieve-anchor': 'raise weigh up',
  'globe boats set-rode': 'chain',
  'globe boats start-motor': 'power on',
  'globe boats stop-motor': 'power off',
  'globe boats set-destination': 'navigate route sail to',
  'globe boats follow': 'friend subscribe',
  'globe boats unfollow': 'unsubscribe',
  'globe boats rename': 'name change',
  'globe races list': 'upcoming regatta events',
  'globe races show': 'results standings who winning',
  'globe races leaderboard': 'results standings ranking winner',
  'globe map editor status': 'chart permissions',
  'globe map editor find-water': 'chart marina harbour',
  'groups list': 'my club membership',
  'groups search': 'find near school',
  'groups join': 'member become',
  'groups leave': 'quit cancel membership',
  'groups open': 'page go visit',
  'racing dashboard': 'overview home',
  'racing today': 'now daily',
  'racing multiplayer schedule': 'when next sessions time calendar',
  'racing multiplayer entries list': 'my results past',
  'racing drp entries list': 'my results past',
  'racing multiplayer ratings show': 'my rank score',
  'racing drp ratings show': 'my rank score',
  'racing fleet-hosted rooms list': 'join game play',
  'feedback posts create': 'suggest idea bug report request',
  'feedback roadmap': 'plans future coming',
  'progress show': 'lessons tutorials learn training',
  'stats distance': 'miles how far total',
  'terms search': 'glossary dictionary meaning word',
  'content search': 'faq help question',
  faq: 'help question support',
  history: 'news updates patch notes',
  'sailing-club changelog latest': 'new version update',
  'kb search': 'learn article how to',
  'ai ask': 'chat question assistant',
  'links list': 'website pages',
  login: 'sign account',
};

// words: a command as it was typed. boats, races and clubs alone list them
export function expandShort(words: string[]): string[] {
  if (words[0] === 'help') return ['help', ...begin(words.slice(1))];
  const rest = words.slice(1).filter(word => word !== '--json');
  const alone = ['boats', 'races', 'clubs'].includes(words[0]!) && (!rest.length || (rest[0]!.startsWith('-') && !['--help', '-h'].includes(rest[0]!)));
  return alone ? [...begin(words.slice(0, 1)), 'list', ...words.slice(1)] : begin(words);
}
function begin(words: string[]): string[] {
  const form = [2, 1].map(count => words.slice(0, count).join(' ')).find(start => Object.hasOwn(SHORT_FORMS, start));
  return form ? [...SHORT_FORMS[form]!.split(' '), ...words.slice(form.split(' ').length)] : words;
}
export const shortFormOf = (command: string) => Object.keys(SHORT_FORMS).find(form => SHORT_FORMS[form] === command);
export const SHORT_FORMS_HELP = 'Short forms: open boat <name>, open race <name>, open club <name>, and boats, races and clubs, which list them.';

const LITTLE = new Set(['a', 'an', 'the', 'my', 'me', 'i', 'to', 'of', 'in', 'on', 'for', 'is', 'do', 'how', 'can', 'and', 'what']);
const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const stem = (word: string) => word.length > 3 ? word.replace(/s$/, '') : word;

// How well a word fits one of the others, 0 to 1
const fit = (word: string, others: string[], typos: boolean): number => Math.max(0, ...others.map(other => stem(word) === stem(other) ? 1
  : word.length > 2 && other.startsWith(word) ? 0.6 : typos && word.length > 3 && editDistance(word, other) <= (word.length > 6 ? 2 : 1) ? 0.5 : 0));

// Commands for some words, the best first
export function searchCommands<T extends KnownCommand>(query: string, commands: T[], limit = 8): T[] {
  const all = wordsOf(query);
  const asked = all.some(word => !LITTLE.has(word)) ? all.filter(word => !LITTLE.has(word)) : all;
  const known = commands.map(command => {
    const path = command.command.split(' ');
    const short = shortFormOf(command.command) ?? '';
    return { command, bonus: (short ? 1 : 0) - path.length / 100, texts: [[8, path.at(-1)!], [6, [...path.slice(0, -1), ...command.aliases, short].join(' ')], [5, EVERYDAY[command.command] ?? ''], [2, command.description]]
      .map(([weight, text]) => [weight, wordsOf(text as string)] as [number, string[]]) };
  });
  const score = ({ texts }: typeof known[number], word: string, typos: boolean) => Math.max(...texts.map(([weight, words]) => weight * fit(word, words, typos && weight > 2)));
  // A word that is there as it is has no typo
  const right = new Set(asked.filter(word => known.some(entry => score(entry, word, false))));
  const found = known.map((entry, index) => {
    const scores = asked.map(word => score(entry, word, !right.has(word)));
    const share = scores.filter(Boolean).length / asked.length;
    return { command: entry.command, index, share, score: scores.reduce((sum, value) => sum + value, 0) * share + entry.bonus };
  }).filter(({ share }) => share >= 0.5).sort((x, y) => y.score - x.score || x.index - y.index);
  return found.filter(entry => entry.score >= found[0]!.score * 0.4).slice(0, limit).map(({ command }) => command);
}

// typed: up to the word that isn't known. words: all of them
export const unknownCommand = (typed: string, words: string[], commands: KnownCommand[]) => {
  const near = searchCommands(words.filter(word => /^[a-z]/i.test(word)).join(' '), commands, 3).map(({ command }) => command);
  return `error: unknown command '${typed}'.${near.length ? ` Closest: ${near.join(', ')}.` : ''} search <words> finds commands.`;
};

// Letters to change, add, take away or swap
export function editDistance(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, index) => index)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(rows[i - 1]![j]! + 1, row[j - 1]! + 1, rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j]!, rows[i - 2]![j - 2]! + 1);
    }
    rows.push(row);
  }
  return rows[a.length]![b.length]!;
}
