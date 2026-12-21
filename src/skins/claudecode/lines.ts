// How messages and steps look as lines of the terminal. The conversation, the full transcript and
// the plain text of an export are all made of these.
import { btn, el } from '../../chat/kit.ts';
import type { Cue } from '../../chat/skin.ts';
import type { Setup } from '../../chat/turn.ts';
import { toolRule } from '../../data/project.ts';
import type { ClaudeCodeRender } from '../../personas/claudecode.ts';
import { T } from './text.ts';

/** Lines of output on the page before the rest is put away. */
const TOOL_LINES = 3;
const SHELL_LINES = 12;

/** A line of a step: when it comes, and the words written into it, if they come bit by bit. */
export interface Line {
  node: HTMLElement;
  wait: Cue['wait'] | null;
  typed?: { into: HTMLElement; text: string; after?: () => void };
}

/** Whether a message is a shell command, sent from shell mode. */
export const isShell = (text: string) => text.startsWith('!');

/**
 * Output under what made it. Past `most` lines the rest is there but hidden, until verbose output
 * is on or in the full transcript.
 */
function output(text: string, most: number): HTMLElement {
  const rows = (text || T.noOutput).split('\n');
  const node = under(rows.slice(0, most).join('\n'));
  const rest = rows.slice(most);
  if (!rest.length) return node;
  const more = btn('cc-expand');
  more.textContent = T.expand(rest.length);
  node.append(el('span', 'cc-rest', `\n${rest.join('\n')}`), more);
  return node;
}

/** The mark before what something gave, five cells wide whatever the font. */
export const hook = () => el('span', 'cc-hook', '  ⎿  ');

/** A line under what it belongs to. */
export function under(text: string | Node, cls = 'cc-res'): HTMLElement {
  const node = el('div', cls);
  node.append(hook(), text);
  return node;
}

/** A message as sent; a shell command with what it printed. */
export function messageLines(text: string, setup?: Setup): HTMLElement[] {
  if (!isShell(text)) return [el('div', 'cc-user', `> ${text}`)];
  const line = el('div', 'cc-user cc-shell');
  line.append(el('span', 'cc-bang', '! '), text.slice(1).trimStart());
  return setup?.out === undefined ? [line] : [line, output(setup.out, SHELL_LINES)];
}

/** The lines of one step. */
export function stepLines(r: ClaudeCodeRender): Line[] {
  const lines: Line[] = [];
  const add = (node: HTMLElement, wait: Line['wait'] = 'moment') => lines.push({ node, wait });
  const row = (cls: string, ...parts: (Node | string)[]) => {
    const d = el('div', cls);
    d.append(...parts);
    return d;
  };
  const dot = () => el('span', 'cc-ok', '● ');
  for (const l of r.lines) {
    if (l.k === 'say') {
      const words = el('span');
      lines.push({
        node: row('cc-say', el('span', 'cc-b', '● '), words),
        wait: 'moment',
        typed: { into: words, text: l.text },
      });
    } else if (l.k === 'tool') {
      const mark = l.denied ? el('span', 'cc-no', '● ') : dot();
      add(row('cc-tool', mark, el('b', null, l.name), `(${l.arg})`));
      if (l.denied) add(under(T.denied(toolRule(l.name), l.arg), 'cc-err'), 'tool');
    } else if (l.k === 'out') add(output(l.text, TOOL_LINES), 'tool');
    else if (l.k === 'diff') {
      add(under(l.text), 'tool');
      for (const x of l.rows) {
        const cls = x[0] === '-' ? 'cc-minus' : x[0] === '+' ? 'cc-plus' : 'cc-res';
        add(el('div', cls, `       ${x}`), null);
      }
    } else if (l.k === 'todos') {
      add(row('cc-tool', dot(), el('b', null, 'Update Todos')));
      l.items.forEach((x, i) => {
        add(row('cc-res', i ? '     ' : hook(), `☐ ${x}`), null);
      });
    } else if (l.k === 'rule') add(el('div', 'cc-rule', `═══ ${l.text} ═══`));
    else {
      const d = el('div', 'cc-draft');
      lines.push({
        node: d,
        wait: 'moment',
        typed: { into: d, text: `  ${l.text || '…'}`, after: () => d.classList.add('retract') },
      });
    }
  }
  if (r.glitch) add(under(r.glitch.text, 'cc-err'));
  return lines;
}

/** Lines as plain text, with nothing put away. */
export const asText = (nodes: readonly HTMLElement[]) =>
  nodes
    .map((n) => {
      const copy = n.cloneNode(true) as HTMLElement;
      for (const b of copy.querySelectorAll('.cc-expand')) b.remove();
      return copy.textContent ?? '';
    })
    .join('\n');
