// What is done to chats: /resume, /rewind and /export.
import { copyText, el } from '../../chat/kit.ts';
import type { SearchHit } from '../../chat/skin.ts';
import type { Session } from '../../chat/store.ts';
import { clip } from '../../engine/text.ts';
import { asText } from './lines.ts';
import { type Dialog, dim, field, gap, menu, panel } from './screen.ts';
import { type Term, tell, unsummed } from './term.ts';
import { T, VERSION } from './text.ts';
import { transcript } from './viewer.ts';

/** just now · 5 minutes ago · 3 days ago */
function ago(ms: number): string {
  const m = Math.floor(ms / 60_000);
  const [n, unit] =
    m < 60
      ? [m, 'minute']
      : m < 1440
        ? [Math.floor(m / 60), 'hour']
        : [Math.floor(m / 1440), 'day'];
  return n < 1 ? 'just now' : `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

const messages = (s: Session) => s.turns.reduce((n, x) => n + 1 + x.nudges.length, 0);

/** Deletes the chat the list is on, at the second press; /resume has no such key of its own. */
export const DELETE = 'ctrl+d';

export function resumeDialog(t: Term): Dialog {
  const find = field(T.resume.search, () => list.draw());
  const name = field(T.resume.naming);
  const naming = el('div', 'cc-naming');
  naming.append(`${T.resume.naming} `, name);
  naming.hidden = true;
  /** Whether what is typed goes to the search; before that, j, k and Space move and preview. */
  let searching = false;
  const at = Date.now();
  /** The chat the next press of DELETE deletes. */
  let doomed: string | undefined;
  let hits: SearchHit[] = [];
  const list = menu<string>({
    // By id, so that a row stays the same one when the list is drawn again.
    rows: () => {
      hits = t.ctl.search(find.value);
      return hits.map((h) => h.id);
    },
    show(id) {
      const hit = hits.find((h) => h.id === id);
      const chat = t.ctl.chats().find((c) => c.id === id);
      if (!hit || !chat) return [];
      const about = [
        ago(at - hit.updatedAt),
        T.resume.messages(messages(chat)),
        ...(hit.current ? [T.resume.current] : []),
      ].join(' · ');
      const { snippet } = hit;
      return [
        hit.title,
        el('span', 'cc-sub', `  ${about}`),
        ...(snippet
          ? [el('span', 'cc-sub', `  ${snippet.before}${snippet.match}${snippet.after}`)]
          : []),
        ...(id === doomed ? [el('span', 'cc-sub cc-sure', `  ${T.resume.sure}`)] : []),
      ];
    },
    pick: resume,
    none: () => (find.value.trim() ? T.resume.noMatch(find.value.trim()) : T.resume.none),
  });
  function resume(id: string) {
    t.screen.clear();
    t.ctl.open(id);
  }
  const rename = () => {
    const hit = hits.find((h) => h.id === list.at);
    if (!hit) return;
    name.value = hit.name;
    naming.hidden = false;
  };
  const remove = () => {
    const id = list.at;
    if (id !== undefined && id === doomed) {
      doomed = undefined;
      // The chat on the page gives way to a new one, and the list opens over that.
      t.state.resuming = t.ctl.chat()?.id === id;
      t.ctl.remove(id);
    } else doomed = id;
    list.draw();
  };
  const preview = () => {
    const chat = t.ctl.chats().find((c) => c.id === list.at);
    if (chat)
      void t.ctl.recall(chat).then(() => t.screen.open(transcript(t, chat, () => resume(chat.id))));
  };
  return {
    node: panel(T.resume.title, find, naming, gap(), list.node),
    field: () => (naming.hidden ? (searching ? find : null) : name),
    again: () => list.draw(),
    tips: () =>
      naming.hidden
        ? [
            ['Enter', T.resume.resume, 'enter'],
            ['Space', T.resume.preview, 'ctrl+v'],
            ['Ctrl+R', T.resume.rename, 'ctrl+r'],
            ...(list.at === undefined
              ? []
              : [['Ctrl+D', doomed ? T.resume.again : T.resume.remove, DELETE] as const]),
            ['/', T.keys.find, '/'],
            ['Esc', T.keys.cancel, 'esc'],
          ]
        : [
            ['Enter', T.keys.save, 'enter'],
            ['Esc', T.keys.cancel, 'esc'],
          ],
    key(key) {
      if (naming.hidden && key === DELETE) {
        remove();
        return true;
      }
      if (doomed) {
        doomed = undefined;
        list.draw();
        // Esc only takes the question back.
        if (key === 'esc') return true;
      }
      if (!naming.hidden) {
        if (key !== 'enter' && key !== 'esc') return false;
        if (key === 'enter' && list.at) t.ctl.rename(list.at, name.value);
        naming.hidden = true;
        list.draw();
        return true;
      }
      if (key === 'esc') {
        if (searching) {
          searching = false;
          find.value = '';
          list.draw();
        } else {
          t.screen.close();
          t.answer(T.resume.cancelled);
        }
        return true;
      }
      if (key === 'ctrl+r') rename();
      else if (key === 'ctrl+v' || (!searching && key === 'space')) preview();
      else if (!searching && (key === 'j' || key === 'k')) list.key(key === 'j' ? 'down' : 'up');
      else if (list.key(key)) return true;
      else if (!searching && key.length === 1) {
        // The first letter starts the search; “/” only opens it.
        searching = true;
        find.focus({ preventScroll: true });
        return key === '/';
      } else return false;
      return true;
    },
  };
}

/** `/resume <name>`: the chat of that name or id, straight away. */
export function resumeNamed(t: Term, word: string) {
  const w = word.trim().toLowerCase();
  const chats = t.ctl.chats();
  const found = chats.filter((c) => c.title.trim().toLowerCase() === w);
  const [hit] = found.length
    ? found
    : chats.filter((c) => c.id === w.replace(/-/g, '')).slice(0, 1);
  if (!hit) t.fail(T.resume.missing(word));
  else if (found.length > 1) t.fail(T.resume.several(word));
  else t.ctl.open(hit.id);
}

export function rewindDialog(t: Term): Dialog {
  const turns = t.ctl.chat()?.turns ?? [];
  const ask = (k: number): Dialog => {
    const text = turns[k]?.text ?? '';
    const last = turns.length;
    const then = (act: () => void) => () => {
      t.screen.clear();
      act();
    };
    const choices: { name: string; act: () => void }[] = [
      {
        name: T.rewind.restore,
        act: then(() => {
          t.state.draft = text;
          t.ctl.rewind(k);
        }),
      },
      { name: T.rewind.from, act: then(() => t.sum(k, last, { type: text })) },
      ...(k > 0 ? [{ name: T.rewind.upTo, act: then(() => t.sum(0, k)) }] : []),
      { name: T.rewind.never, act: () => t.screen.close() },
    ];
    const list = menu({
      rows: () => choices,
      numbered: true,
      show: (c) => [c.name],
      pick: (c) => c.act(),
    });
    const quote = el('div', 'cc-quote', clip(text, 400));
    return {
      node: panel(T.rewind.title, gap(), dim(T.rewind.ask), gap(), quote, gap(), list.node),
      tips: () => [
        ['Enter', T.keys.confirm, 'enter'],
        ['Esc', T.keys.back, 'esc'],
      ],
      key(key) {
        if (key !== 'esc') return list.key(key);
        t.screen.close();
        return true;
      },
    };
  };
  const open = unsummed(t.ctl.chat());
  const list = menu<number>({
    rows: () => open,
    ...(open.length && { on: open.at(-1) as number }),
    show: (k) => [clip((turns[k]?.text ?? '').replace(/\s+/g, ' '), 120)],
    pick: (k) => t.screen.open(ask(k)),
    none: () => T.rewind.none,
  });
  return {
    node: panel(T.rewind.title, gap(), dim(T.rewind.about), gap(), list.node),
    tips: () => [
      ['Enter', T.keys.select, 'enter'],
      ['Esc', T.keys.cancel, 'esc'],
    ],
    key(key) {
      if (key !== 'esc') return list.key(key);
      t.screen.close();
      return true;
    },
  };
}

/** The chat on the page as plain text, whole; empty if there is none. */
function exported(t: Term): string {
  const chat = t.ctl.chat();
  if (!chat) return '';
  const parts = chat.turns.flatMap((_, k) => tell(t, chat, k).told.map((x) => asText(x.nodes)));
  return `Claude Code v${VERSION}\n\n${parts.join('\n\n')}\n`;
}

function download(name: string, text: string) {
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/** Saves the chat to a file; a name already taken is refused, as it is not written over. */
export function exportTo(t: Term, name: string): boolean {
  const text = exported(t);
  if (!text) {
    t.fail(T.export.none);
    return true;
  }
  const file = /\.[^./\\]+$/.test(name) ? name : `${name}.txt`;
  if (t.state.exported.has(file) || t.demo.find(file).kind !== 'none') return false;
  t.state.exported.add(file);
  download(file.split(/[/\\]/).at(-1) ?? file, text);
  t.answer(T.export.saved(file));
  return true;
}

/** 2026-12-16-224501 */
function stamp(d = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
}

export function exportDialog(t: Term): Dialog {
  const name = field(T.export.name);
  const box = el('div', 'cc-naming');
  box.append(`${T.export.name} `, name);
  box.hidden = true;
  const wrong = el('div', 'cc-err');
  const list = menu<'clipboard' | 'file'>({
    rows: () => ['clipboard', 'file'],
    numbered: true,
    show: (how) => [T.export[how]],
    async pick(how) {
      if (how === 'file') {
        name.value = `conversation-${stamp()}.txt`;
        box.hidden = false;
        list.node.hidden = true;
        t.screen.refresh();
        return;
      }
      const ok = await copyText(exported(t));
      t.screen.close();
      if (ok) t.answer(T.export.copied);
      else t.fail(T.copy.failed);
    },
  });
  return {
    node: panel(T.export.title, gap(), dim(T.export.ask), gap(), list.node, box, wrong),
    field: () => (box.hidden ? null : name),
    tips: () => [
      ['Enter', box.hidden ? T.keys.select : T.keys.save, 'enter'],
      ['Esc', box.hidden ? T.keys.cancel : T.keys.back, 'esc'],
    ],
    key(key) {
      if (key === 'esc') {
        wrong.textContent = '';
        if (box.hidden) {
          t.screen.close();
          t.answer(T.export.cancelled);
        } else {
          box.hidden = true;
          list.node.hidden = false;
        }
        return true;
      }
      if (box.hidden) return list.key(key);
      if (key !== 'enter') return false;
      const file = name.value.trim();
      if (!file) return true;
      if (exportTo(t, file)) t.screen.close();
      else wrong.textContent = T.export.exists(file);
      return true;
    },
  };
}
