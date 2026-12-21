// Dialogs to read: the full transcript (Ctrl+O, and a chat's preview in /resume), and /help.
import { el } from '../../chat/kit.ts';
import type { Session } from '../../chat/store.ts';
import type { Command } from './complete.ts';
import { under } from './lines.ts';
import { type Dialog, dim, gap, menu, type Tip, tabs } from './screen.ts';
import { type Term, tell } from './term.ts';
import { T, VERSION } from './text.ts';

/** Steps of each turn the transcript shows until asked for all. */
const RECENT = 30;
/** Steps put on the page at a time, so that a long one does not hold it up. */
const BATCH = 200;

/** A scroller moved with the keys a pager has; true if the key was one. */
function scrolled(node: HTMLElement, key: string): boolean {
  const page = node.clientHeight * 0.9;
  const by: Record<string, number> = {
    up: -40,
    k: -40,
    down: 40,
    j: 40,
    pageup: -page,
    b: -page,
    pagedown: page,
    space: page,
    home: -node.scrollHeight,
    g: -node.scrollHeight,
    end: node.scrollHeight,
    G: node.scrollHeight,
  };
  const step = by[key];
  if (step === undefined) return false;
  node.scrollTop += step;
  return true;
}

/**
 * A chat in full: nothing put away, and on each step when it came and the model that wrote it.
 * `resume` is given where it is another chat, shown to be picked.
 */
export function transcript(t: Term, chat: Session | null, resume?: () => void): Dialog {
  const body = el('div', 'cc-body cc-full-text cc-text');
  let all = false;
  let drawing = 0;
  const draw = () => {
    cancelAnimationFrame(drawing);
    body.replaceChildren();
    if (!chat) {
      body.append(dim(T.transcript.empty));
      return;
    }
    const blocks: HTMLElement[] = [];
    chat.turns.forEach((turn, k) => {
      const { told, hidden } = tell(t, chat, k, all ? undefined : RECENT);
      for (const [i, { nodes, at }] of told.entries()) {
        const block = el('div', 'cc-block');
        if (at !== null) {
          const when = new Date(at).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          });
          block.append(el('div', 'cc-when cc-dim', `${when}  ${turn.model}`));
        }
        block.append(...nodes);
        blocks.push(block);
        if (i === 0 && hidden) blocks.push(dim(`  ${T.transcript.earlier(hidden)}`));
      }
      if (turn.stop && !turn.reply) blocks.push(under(T.interrupted, 'cc-err'));
    });
    // The end first, which is where it opens; what came before is put above it, batch by batch.
    let left = blocks.length;
    const more = () => {
      const from = Math.max(0, left - BATCH);
      const below = body.scrollHeight - body.scrollTop;
      body.prepend(...blocks.slice(from, left));
      body.scrollTop = body.scrollHeight - below;
      left = from;
      if (left && body.isConnected) drawing = requestAnimationFrame(more);
    };
    more();
    body.scrollTop = body.scrollHeight;
    if (left) drawing = requestAnimationFrame(more);
  };
  const node = el('div', 'cc-panel');
  node.append(body);
  draw();
  requestAnimationFrame(() => {
    body.scrollTop = body.scrollHeight;
  });
  return {
    node,
    tips(): readonly Tip[] {
      const expand: Tip = ['Ctrl+E', all ? T.transcript.less : T.transcript.all, 'ctrl+e'];
      if (resume) return [['Enter', T.resume.resume, 'enter'], expand, ['Esc', T.keys.back, 'esc']];
      return [[`${T.transcript.showing} · Ctrl+O`, T.transcript.toggle, 'ctrl+o'], expand];
    },
    key(key) {
      if (key === 'ctrl+e') {
        all = !all;
        draw();
      } else if (key === 'enter' && resume) resume();
      else if (key === 'esc' || key === 'q' || (key === 'ctrl+o' && !resume)) {
        cancelAnimationFrame(drawing);
        t.screen.close();
      } else return scrolled(body, key);
      return true;
    },
  };
}

export function helpDialog(t: Term, commands: readonly Command[]): Dialog {
  const body = el('div', 'cc-body');
  const list = menu<Command>({
    rows: () => commands,
    show: (c) => [el('b', null, c.name), el('span', 'cc-sub', `  ${c.about}`)],
    pick: () => {},
  });
  const general = () => {
    const keys = el('div', 'cc-shortcuts');
    keys.append(...T.shortcuts.map((s) => dim(s)));
    return [el('div', null, T.help.general), gap(), el('b', null, T.help.shortcuts), keys];
  };
  const bar = tabs<keyof typeof T.help.tabs>(
    `Claude Code v${VERSION}`,
    T.help.tabs,
    'general',
    (tab) => {
      body.replaceChildren(
        ...(tab === 'general' ? general() : [dim(T.help.commands), gap(), list.node]),
      );
    },
  );
  bar.pick('general');
  const node = el('div', 'cc-panel');
  node.append(bar.node, gap(), body);
  return {
    node,
    tips: () => [
      ...(bar.on === 'commands'
        ? ([
            ['↑', T.help.scroll, 'up'],
            ['↓', T.help.scroll, 'down'],
          ] satisfies Tip[])
        : []),
      ['←/→', T.keys.tabs, 'right'],
      ['Esc', T.keys.cancel, 'esc'],
    ],
    key(key) {
      if (key === 'esc') {
        t.screen.close();
        t.answer(T.help.dismissed);
        return true;
      }
      return bar.key(key) || (bar.on === 'commands' && list.key(key));
    },
  };
}
