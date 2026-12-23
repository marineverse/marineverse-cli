import { stripVTControlCharacters } from 'node:util';

export type Column = [string, (row: any) => unknown];

export function safe(value: unknown): string {
  return stripVTControlCharacters(String(value ?? '—')).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
}

// A long cell is not a reason to pad all the others
const WIDEST = 48;
export function table(rows: any[], columns: Column[]): string {
  if (!rows.length) return '(none)';
  const cells = [columns.map(([title]) => title), ...rows.map(row => columns.map(([, get]) => safe(get(row))))];
  const widths = columns.map((_, index) => Math.min(Math.max(...cells.map(row => row[index].length)), WIDEST));
  return cells.map(row => row.map((cell, index) => cell.padEnd(widths[index])).join('  ').trimEnd()).join('\n');
}

// Commands take these, so a list has them whole, and last: names are read at the left, and the line can be copied. The title is only UUID, KEY
// or SLUG where there is one. Not for --columns, which come as they were asked for
const ID = /(^| )(UUID|KEY|SLUG)$/;
export function idLast(columns: Column[]): Column[] {
  const ids = columns.filter(([title]) => ID.test(title));
  return [...columns.filter(([title]) => !ID.test(title)), ...(ids.length === 1 ? [[ids[0]![0].split(' ').at(-1)!, ids[0]![1]] as Column] : ids)];
}

export function selectColumns(names: readonly string[], columns: Column[], requested?: string[]): Column[] {
  return requested ? requested.map(name => columns[names.indexOf(name)]!) : columns;
}
