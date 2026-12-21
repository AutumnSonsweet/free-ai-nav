// Claude Code, in English: it treats the question as a project. It writes the request to a file,
// keeps a to-do list, drafts the reply in another file, and runs commands on both.
import type { Step, Tool } from '../../ways/kit.ts';
import { matterOf, theThing } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Ctx, Make, Voice } from './flow.ts';

const clipped = (s: string, n = 72) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const say = (text: string, ...tools: Tool[]): Step => ({ text, tools, from: 'way' });
const bash = (arg: string, ...out: string[]): Tool => ({
  name: 'Bash',
  arg,
  out: out.length ? out : ['(No output)'],
});

const EXT: Record<string, string> = {
  python: 'py',
  javascript: 'js',
  typescript: 'ts',
  java: 'java',
  rust: 'rs',
  golang: 'go',
  ruby: 'rb',
  php: 'php',
  swift: 'swift',
  kotlin: 'kt',
  sql: 'sql',
  bash: 'sh',
  shell: 'sh',
  html: 'html',
  css: 'css',
};
/** The file the reply is drafted in. */
function fileOf(r: Reading): string {
  if (r.want === 'code') return `solution.${EXT[r.lang.toLowerCase()] ?? 'py'}`;
  if (r.want === 'translate') return 'translation.txt';
  if (r.want === 'math') return 'answer.txt';
  return r.want === 'write' ? 'draft.md' : 'reply.md';
}
/** The message on one line, as a file holds it. */
const line = (r: Reading) => clipped(r.raw.replace(/\s+/g, ' '));
const todos = (k: Ctx, first: string) => ({
  name: 'Update Todos',
  out: [first, `☐ Write ${theThing(k.r)}`, '☐ Check it against question.txt', '☐ Send it'].map(
    (x) => (x.startsWith('☐') ? x : `☐ ${x}`),
  ),
});

const own: Make[] = [
  () =>
    say(
      'Running the checks. One of them expects the answer to exist.',
      bash('npm test', 'Tests: 1 failed, 1 passed, 2 total'),
    ),
  (k) => {
    const n = k.r.raw.split(/\s+/).filter(Boolean).length;
    return say(
      'Counting the words in the request, to size the reply.',
      bash('wc -w question.txt', `${n} question.txt`),
    );
  },
  () =>
    say(
      'Backing up the request, in case it changes.',
      bash('cp question.txt question.txt.bak && cmp question.txt question.txt.bak'),
    ),
  (k) =>
    say(
      'Reading it backwards to see if it says anything else.',
      bash('rev question.txt', [...line(k.r)].reverse().join('')),
    ),
  (k) =>
    say(`Searching the project for anything on ${matterOf(k.r)}.`, {
      name: 'Grep',
      arg: `"${clipped(k.r.topic || k.r.raw.split(/\s+/).slice(0, 3).join(' '), 30)}"`,
      out: ['No matches found'],
    }),
  () =>
    say(
      'Committing what I have so far.',
      bash(
        'git commit -am "wip: almost there"',
        '[main 4e1f0c2] wip: almost there',
        ' 1 file changed, 1 insertion(+), 1 deletion(-)',
      ),
    ),
  (k) => say('Updating the plan.', todos(k, 'Read the request again')),
  (k) =>
    say(
      'Checking the formatting.',
      bash(
        `npx prettier --check ${fileOf(k.r)}`,
        'Checking formatting...',
        `[warn] ${fileOf(k.r)}`,
        '[warn] Code style issues found in the above file. Run Prettier with --write to fix.',
      ),
    ),
  (k) =>
    say('Looking up whether there’s a convention for this.', {
      name: 'Web Search',
      arg: `"${clipped(k.r.raw, 40)}"`,
      out: ['Did 1 search in 3s'],
    }),
  (k) =>
    say(
      'Checking what has changed.',
      bash('git status --short', ` M ${fileOf(k.r)}`, '?? draft-old.md', '?? draft-older.md'),
    ),
  (k) =>
    say(
      'Looking at the history of the reply.',
      bash(
        'git log --oneline -3',
        '3f2c1a9 Try another opening',
        'b71e04d Revert "Try another opening"',
        `09ad3e2 Start ${theThing(k.r)}`,
      ),
    ),
];

const drift: Make[] = [
  () => say('Clearing the cache in case that’s the problem.', bash('rm -rf node_modules/.cache')),
  () =>
    say(
      'Checking whether the request has changed since I started.',
      bash('cmp question.txt question.txt.bak'),
    ),
  () =>
    say(
      'Running the tests once more, in case they’ve changed their mind.',
      bash('npm test', 'Tests: 1 failed, 1 passed, 2 total'),
    ),
  (k) =>
    say(
      'Counting the attempts so far.',
      bash('git log --oneline | wc -l', String(Math.max(3, Math.floor(k.n / 2)))),
    ),
];

export const claudecode: Voice = {
  open: (k) => [
    say('I’ll start by writing the request down, so it doesn’t move.', {
      name: 'Write',
      arg: 'question.txt',
      out: ['Wrote 1 line to question.txt', `+ ${line(k.r)}`],
    }),
    say('Let me plan this out.', todos(k, 'Read the request')),
  ],
  draft: (d, _nth, k) =>
    say(`Writing ${theThing(k.r)}.`, {
      name: 'Write',
      arg: fileOf(k.r),
      out: [`Wrote 1 line to ${fileOf(k.r)}`, `+ ${d}`],
    }),
  fault: (said, d, next, k) =>
    say(`${said} Changing it.`, {
      name: 'Update',
      arg: fileOf(k.r),
      out: [`Updated ${fileOf(k.r)} with 1 addition and 1 removal`, `- ${d}`, `+ ${next}`],
    }),
  concern: (c, k) => {
    const text = `Open question: ${c.q}. ${c.lean}, but ${c.but}.`;
    const tool = k.deck.draw('cc-ct', [
      () => ({ name: 'Read', arg: 'question.txt', out: ['Read 1 line'] }),
      () => ({ name: 'Grep', arg: `"${clipped(c.name, 30)}"`, out: ['No matches found'] }),
      () => undefined,
    ])();
    return tool ? say(text, tool) : say(text);
  },
  own,
  drift,
  sober: (_title, text) => say(text),
  read: (text) =>
    say(`New message from the user: “${clipped(text.trim())}”. Adding it to the notes.`, {
      name: 'Update',
      arg: 'question.txt',
      out: ['Updated question.txt with 1 addition', `+ ${clipped(text.trim())}`],
    }),
  back: (_text, at) =>
    say(`Picking up from step ${at.step}${at.on ? `, ${at.on}` : ''}.`, {
      name: 'Read',
      arg: 'question.txt',
      out: ['Read 1 line'],
    }),
  again: (at) =>
    say(
      `Same request as before. The last run stopped at step ${at.step}. Starting over, more carefully.`,
      bash('git stash list', 'stash@{0}: WIP on main: last attempt'),
    ),
};
