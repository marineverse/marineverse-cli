import type { Command } from 'commander';
import type { MarineVerseClient } from './client.js';
import type { GlobalOptions } from './config.js';
import { exportKinds, findWater } from './map-editor.js';
import { human } from './output.js';

interface CommandHelpers {
  invoke: (command: Command, action: (client: MarineVerseClient) => Promise<unknown>) => Promise<void>;
  browserCommand: (group: Command, signature: string, description: string, path: () => string) => void;
  stdout: (message: string) => void;
  stderr: (message: string) => void;
}

export function registerMapEditorCommands(globe: Command, { invoke, browserCommand, stdout, stderr }: CommandHelpers): void {
  const map = globe.command('map').description('The Globe map');
  const editor = map.command('editor').description('Correct seamarks, ports, water and land, where you are allowed to (login required)');
  const area = (command: Command) => command
    .requiredOption('--near <lat,lng>', 'Location in degrees, such as 50.80,-0.82 or -36.84,174.76')
    .requiredOption('--range <km>', 'Distance from there to each side, at most 12.5 km')
    .requiredOption('--out <file>', 'New GeoJSON file');
  editor.command('status').description('What you may edit, where, and the limits')
    .action((_opts, command) => invoke(command, client => client.mapEditor.status()));
  browserCommand(editor, 'open', 'Open the map editor on the website', () => '/globe/map/editor');
  area(editor.command('export')).description('Save what is on the map now as GeoJSON')
    .option('--only <kinds>', `Comma-separated ${exportKinds.join(', ')}`, exportKinds.join(','))
    .action((opts, command) => invoke(command, client => client.mapEditor.export(opts)));
  area(editor.command('find-water')).description('Save water areas from OpenStreetMap as GeoJSON (no login needed; can take a minute)')
    .option('--simplify <metres>', 'Fewer points, moving outlines by at most 0–20 m', '0')
    .action((opts, command) => invoke(command, () => findWater(opts)));
  // JSON output is one object, so there the preview comes with the result or the error
  const report = (command: Command, sending: boolean) => ({ note: stderr,
    show: (preview: unknown) => { if (!(command.optsWithGlobals() as GlobalOptions).json) stdout(`${human({ preview, sending })}\n`); } });
  editor.command('preview <file>').description('Check a GeoJSON file and show what would change; changes nothing')
    .action((file, _opts, command) => invoke(command, async client => {
      const result = await client.mapEditor.preview(file, report(command, false).show);
      return (command.optsWithGlobals() as GlobalOptions).json ? result : undefined;
    }));
  for (const [name, apply, description] of [
    ['apply', true, 'Preview a file, then change the map (needs permission to apply)'],
    ['submit', false, 'Preview a file, then send it to an admin for review'],
  ] as const) {
    editor.command(`${name} <file>`).description(description)
      .requiredOption('--reason <text>', 'How do you know? Your source, up to 1000 characters')
      .action((file, opts, command) => invoke(command, client => client.mapEditor.send(file, opts.reason, apply, report(command, true))));
  }
  const edits = editor.command('edits').description('Follow up, withdraw or undo your edits');
  edits.command('list').description('List your edits, newest first').option('--page <number>', 'Results page', '1')
    .action((opts, command) => invoke(command, client => client.mapEditor.edits(Number(opts.page))));
  edits.command('show <edit>').description('How an edit went, item by item')
    .action((edit, _opts, command) => invoke(command, client => client.mapEditor.show(edit)));
  edits.command('withdraw <edit>').description('Take back an edit that is still in review')
    .action((edit, _opts, command) => invoke(command, client => client.mapEditor.withdraw(edit)));
  edits.command('undo <edit>').description('Put back what an applied edit changed')
    .action((edit, _opts, command) => invoke(command, client => client.mapEditor.undo(edit)));
  for (const group of [map, editor, edits]) { group.action(() => group.outputHelp()); group.helpCommand(true); }
}
