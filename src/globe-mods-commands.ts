import type { Command } from 'commander';
import type { MarineVerseClient } from './client.js';
import { CliError, usage } from './errors.js';
import { checkMod, modExamples, modGuide, modGuideParts, readModText } from './globe-mods.js';
import { modCheckText, screenText } from './globe-mods-output.js';

interface CommandHelpers {
  invoke: (command: Command, action: (client: MarineVerseClient) => Promise<unknown>) => Promise<void>;
  isInteractive: (command: Command) => boolean;
  confirm: (question: string) => Promise<boolean>;
  stderr: (message: string) => void;
  onScreen: () => boolean;
}

export function registerGlobeModCommands(globe: Command, { invoke, isInteractive, confirm, stderr, onScreen }: CommandHelpers): void {
  const mods = globe.command('mods').description('Your own look of the boat’s 3D view: layout, CSS, shortcuts, script, images and widgets, as one text');
  // Before anything is read: whether someone can be asked, and may do it
  const ready = async (command: Command, client: MarineVerseClient, typedIn = false) => {
    if (!command.opts().yes && typedIn) usage('Nothing was changed. Add --yes: with a mod from a pipe or the keyboard you can\'t be asked. Or name a file.');
    if (!command.opts().yes && !isInteractive(command)) usage('Nothing was changed. Add --yes to do this without being asked.');
    await client.globeMods.mayChange();
  };
  const agree = async (command: Command, question: string) => {
    if (!command.opts().yes && !await confirm(question)) throw new CliError('CANCELLED', 'Nothing was changed.', 2);
  };
  // To a pipe and in JSON a text goes exactly as it is
  const shown = (command: Command, data: any) => typeof data.text === 'string' && onScreen() && !command.optsWithGlobals().json ? { ...data, text: screenText(data.text) } : data;
  mods.command('export [file]').description('Print your saved mod as text, or save it in a new file (login required)')
    .action((file, _opts, command) => invoke(command, async client => shown(command, await client.globeMods.export(file))));
  mods.command('import [file]').description('Check a mod from a file or a pipe, then save it on your account (login required)')
    .option('--yes', 'Save it without being asked')
    .action((file, _opts, command) => invoke(command, async client => {
      await ready(command, client, !file || file === '-');
      return client.globeMods.import(await readModText(file), async check => {
        if (!command.optsWithGlobals().json) stderr(`${modCheckText(check)}\n`);
        await agree(command, 'Save it on your account?');
      });
    }));
  mods.command('check [file]').description('Check a mod from a file or a pipe; saves nothing, no login needed')
    .action((file, _opts, command) => invoke(command, async () => ({ mod_check: checkMod(await readModText(file)).check })));
  mods.command('guide [part]').description(`How to write a mod, for people and AI agents: all of it, or one of ${modGuideParts.join(', ')}`)
    .action((part, _opts, command) => invoke(command, async () => shown(command, modGuide(part))));
  mods.command('examples [name]').description('List example mods and files of mods, or print one as text')
    .action((name, _opts, command) => invoke(command, async () => shown(command, modExamples(name))));
  mods.command('delete').description('Delete your saved mod (login required)').option('--yes', 'Delete it without being asked')
    .action((_opts, command) => invoke(command, async client => {
      await ready(command, client);
      await agree(command, 'Delete the mod saved on your account?');
      return client.globeMods.delete();
    }));
  mods.addHelpText('after', `
Examples:
  marineverse globe mods examples Gaming > my-mod.txt
  marineverse globe mods check my-mod.txt
  marineverse globe mods import my-mod.txt
  marineverse globe mods export | marineverse globe mods check`);
  mods.action(() => mods.outputHelp());
  mods.helpCommand(true);
}
