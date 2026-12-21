// Every slash command, in one table: the menu, /help and the prompt all read it. To add one, add
// a row. Names, descriptions and aliases are the docs' (code.claude.com, 2026-12); only commands
// that do here what they do there are listed.
import { copyText, isBlank } from '../../chat/kit.ts';
import { clip } from '../../engine/text.ts';
import { type Command, matchCommands } from './complete.ts';
import {
  effortPicker,
  modelNamed,
  modelPicker,
  setEffort,
  setModel,
  themePicker,
} from './pickers.ts';
import { memoryDialog, permissionsDialog } from './project.ts';
import { exportDialog, exportTo, resumeDialog, resumeNamed, rewindDialog } from './sessions.ts';
import { configure, contextGrid, settingsDialog } from './settings.ts';
import { EFFORTS, USUAL } from './state.ts';
import { type Term, tell, unsummed } from './term.ts';
import { T } from './text.ts';
import { helpDialog } from './viewer.ts';

interface Action extends Command {
  /** Whether it runs at once while a reply is thought out; the rest wait for the turn to end. */
  now?: boolean;
  /** Whether it goes without a line of its own in the conversation. */
  quiet?: boolean;
  /** `arg` is what follows the name; `as` is the name it was called by. */
  run(t: Term, arg: string, as: string): void;
}

/** A name for a chat from how it starts: 把-README-里的-Hello. */
const nameFrom = (text: string) =>
  clip(
    text
      .replace(/[\p{P}\p{S}\s]+/gu, ' ')
      .trim()
      .replace(/ /g, '-'),
    24,
  ).replace(/-?…$/, '') || 'session';

/** The newest `n` messages the assistant wrote in the chat, newest first. */
function written(t: Term, n: number): string[] {
  const chat = t.ctl.chat();
  if (!chat) return [];
  const found: string[] = [];
  for (let k = chat.turns.length - 1; k >= 0 && found.length < n; k--) {
    const texts = tell(t, chat, k, n + 1).told.flatMap(({ nodes }) =>
      nodes
        .filter((x) => x.classList.contains('cc-say'))
        .map((x) => x.lastElementChild?.textContent ?? ''),
    );
    found.push(...texts.filter(Boolean).reverse());
  }
  return found.slice(0, n);
}

async function copy(t: Term, arg: string) {
  const n = arg ? Number(arg) : 1;
  if (!Number.isInteger(n) || n < 1) return t.fail(T.copy.usage);
  const found = written(t, n);
  const text = found[n - 1];
  if (!text) return t.fail(found.length ? T.copy.few(found.length) : T.copy.none);
  if (await copyText(text)) t.answer(T.copy.done([...text].length, text.split('\n').length));
  else t.fail(T.copy.failed);
}

export const COMMANDS: readonly Action[] = [
  {
    name: '/clear',
    about: 'Start a new conversation with empty context',
    aliases: ['/reset', '/new'],
    args: '[name]',
    quiet: true,
    run(t, arg) {
      const chat = t.ctl.chat();
      if (chat && !isBlank(arg)) t.ctl.rename(chat.id, arg);
      t.ctl.fresh();
    },
  },
  {
    name: '/compact',
    about: 'Free up context by summarizing the conversation so far',
    args: '[instructions]',
    run(t, arg) {
      const chat = t.ctl.chat();
      if (chat && unsummed(chat).length)
        t.sum(0, chat.turns.length, { whole: true, ...(arg && { about: arg }) });
      else t.fail(T.compact.none);
    },
  },
  {
    name: '/config',
    about: 'Open the Settings interface to adjust preferences',
    aliases: ['/settings'],
    args: '[key=value ...]',
    now: true,
    run: (t, arg) => (arg ? configure(t, arg) : t.screen.open(settingsDialog(t, 'config'))),
  },
  {
    name: '/context',
    about: 'Visualize current context usage as a colored grid',
    args: '[all]',
    run: (t, arg) => t.answer(contextGrid(t, arg.trim() === 'all')),
  },
  {
    name: '/copy',
    about: 'Copy the last assistant response to clipboard',
    args: '[N]',
    run: (t, arg) => void copy(t, arg),
  },
  {
    name: '/effort',
    about: 'Set the effort level',
    args: '[low|medium|high|xhigh|max|auto|status]',
    now: true,
    run(t, arg) {
      const level = EFFORTS.find((e) => e === arg.toLowerCase());
      if (!arg) t.screen.open(effortPicker(t));
      else if (level) setEffort(t, level, true);
      else if (arg === 'status') t.answer(T.effort.status(t.state.effort, t.state.auto));
      else if (arg === 'auto') {
        t.state.setEffort(null, true);
        t.look();
        t.answer(T.effort.auto(USUAL));
      } else t.fail(T.effort.invalid(arg));
    },
  },
  {
    name: '/exit',
    about: 'Exit the CLI',
    aliases: ['/quit'],
    now: true,
    quiet: true,
    run: leave,
  },
  {
    name: '/export',
    about: 'Export the current conversation as plain text',
    args: '[filename]',
    run(t, arg) {
      if (!t.ctl.chat()) t.fail(T.export.none);
      else if (!arg) t.screen.open(exportDialog(t));
      else if (!exportTo(t, arg)) t.fail(T.export.exists(arg));
    },
  },
  {
    name: '/help',
    about: 'Show help and available commands',
    now: true,
    run: (t) => t.screen.open(helpDialog(t, COMMANDS)),
  },
  {
    // A prompt of its own: the persona reads it as one (`expand`).
    name: '/init',
    about: 'Initialize project with a CLAUDE.md guide',
    quiet: true,
    run: (t) => t.ctl.submit('/init'),
  },
  {
    name: '/memory',
    about: 'Edit CLAUDE.md files',
    now: true,
    run: (t) => t.screen.open(memoryDialog(t)),
  },
  {
    name: '/model',
    about: 'Switch the AI model and save it as your default for new sessions',
    args: '[model]',
    now: true,
    run(t, arg) {
      if (!arg) return t.screen.open(modelPicker(t));
      const model = modelNamed(t.models, arg, t.usual);
      if (!model) return t.fail(T.model.missing(arg));
      setModel(t, model, true);
      t.answer(T.model.set(model.label, '', true));
    },
  },
  {
    name: '/permissions',
    about: 'Manage allow and deny rules for tool permissions',
    aliases: ['/allowed-tools'],
    now: true,
    run: (t) => t.screen.open(permissionsDialog(t)),
  },
  {
    name: '/rename',
    about: 'Rename the current session and show the name on the prompt bar',
    args: '[name]',
    run(t, arg) {
      const chat = t.ctl.chat();
      if (!chat) return t.fail(T.rename.none);
      if (arg && isBlank(arg)) return t.fail(T.rename.empty);
      const name = [...(arg || nameFrom(chat.turns[0]?.text ?? ''))].slice(0, 200).join('');
      t.ctl.rename(chat.id, name);
      t.answer(T.rename.done(name));
    },
  },
  {
    name: '/resume',
    about: 'Resume a conversation by ID or name, or open the session picker',
    aliases: ['/continue'],
    args: '[session]',
    now: true,
    run: (t, arg) => (arg ? resumeNamed(t, arg) : t.screen.open(resumeDialog(t))),
  },
  {
    name: '/rewind',
    about: 'Rewind the conversation to a previous point, or summarize from one',
    aliases: ['/checkpoint', '/undo'],
    now: true,
    quiet: true,
    run: (t) => t.screen.open(rewindDialog(t)),
  },
  {
    name: '/status',
    about: 'Open the Settings interface on the Status tab, showing version, model and account',
    now: true,
    run: (t) => t.screen.open(settingsDialog(t, 'status')),
  },
  {
    name: '/theme',
    about: 'Change the color theme',
    now: true,
    run: (t) => t.screen.open(themePicker(t)),
  },
  {
    name: '/usage',
    about: 'Show session cost, plan usage limits, and activity stats',
    aliases: ['/cost', '/stats'],
    now: true,
    run: (t, _, as) => t.screen.open(settingsDialog(t, as === '/stats' ? 'stats' : 'usage')),
  },
];

/** Back to the home page, as leaving the CLI is here. */
export function leave() {
  location.href = './';
}

/** The command a line names, if it is one, and what follows the name. */
export function commandOf(line: string) {
  const [, name = '', arg = ''] = /^(\S+)\s*([\s\S]*)$/.exec(line.trim()) ?? [];
  const command = COMMANDS.find((c) => c.name === name || c.aliases?.includes(name));
  return { name, arg: arg.trim(), command };
}

/** What is said of a name that is no command. */
export function unknown(name: string): string[] {
  const near = matchCommands(name.slice(1), COMMANDS).list[0];
  return [T.unknown(name), ...(near ? [T.near(near.name)] : [])];
}
