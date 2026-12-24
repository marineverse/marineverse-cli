import type { ModCheck } from './globe-mods.js';
import { safe, table } from './format.js';

const list = (title: string, lines: string[]) => lines.length ? [`${title}:`, ...lines.map(line => `- ${safe(line)}`)] : [];
const named = (name: string) => name ? `"${safe(name)}"` : 'without a name';

export const modCheckText = ({ name, whole, files, problems, warnings }: ModCheck) => [
  whole ? `The mod ${named(name)}. It replaces all of the one you have saved.` : 'Files of a mod. The other files of the one you have saved stay as they are.',
  table(files, [['FILE', f => f.file], ['BYTES', f => f.bytes]]),
  ...list('Left out or wrong', problems), ...list('Good to know', warnings),
].join('\n');

// A text for the screen, where control sequences could do things
export const screenText = (text: string) => text.split('\n').map(safe).join('\n');

// Texts of a mod, its guide and examples come as they are, so they can be piped
export function modsHuman(data: any): string | undefined {
  if (typeof data.text === 'string') return data.text.replace(/\n$/, '');
  if (data.mod_examples) return data.mod_examples.map(safe).join('\n');
  if (data.mod_file) return `The mod ${named(data.mod_file.name)} is in ${safe(data.mod_file.file)}.`;
  if (data.mod_saved) return `${data.done ? `${safe(data.done)} ` : ''}Saved the mod ${named(data.mod_saved.name)} on your account. Open website tabs change by themselves, within seconds or when you come back to the tab, unless they have changes that are not saved.`;
  if (data.mod_check) return modCheckText(data.mod_check);
  if (data.mod_deleted) return 'Deleted the mod from your account. Open website tabs go back to the normal view.';
  return undefined;
}
