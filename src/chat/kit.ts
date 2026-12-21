// Small DOM helpers the skins share. Each skin still draws its own structure, styles and icons.
import { badgeIn, type Model } from '../data/models.ts';
import { LANG } from './lang.ts';
import type { Answers, Controls, Cue, SessionItem } from './skin.ts';
import { CW } from './words.ts';

/**
 * Who the sidebar's account row says is signed in: a guest on the maker's highest plan, the one
 * whose picker offers every model in models.ts.
 */
export const ACCOUNT = { name: '访客', initial: '访', plan: { chatgpt: 'Pro', claude: 'Ultra' } };

/**
 * Whether a message has nothing to read: white space, and marks that show nothing (zero-width
 * spaces and joiners, direction marks, a byte-order mark, variation selectors).
 */
export const isBlank = (text: string) => /^[\s\p{Cf}\p{Variation_Selector}]*$/u.test(text);

/** 29s · 1m 41s · 13h 26m, as the English interfaces write a duration; `secs` adds 13h 26m 5s. */
export function shortDur(ms: number, secs = false): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  const hm = `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return secs ? `${hm} ${s % 60}s` : hm;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | null,
  text?: string | null,
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/** An icon. `svg` must be markup written in this project, never anything the user typed. */
export function icon(svg: string, cls?: string): HTMLSpanElement {
  const n = el('span', cls ? `ico ${cls}` : 'ico');
  n.innerHTML = svg;
  return n;
}

/** A button; with an icon and no label, `name` is what it says to a screen reader and on hover. */
/** A name for a screen reader to read out, with no tooltip: for buttons whose real tooltip is unknown. */
export function named<E extends HTMLElement>(e: E, name: string): E {
  e.setAttribute('aria-label', name);
  return e;
}

export function btn(
  cls: string | null,
  label?: string | null,
  svg?: string | null,
  name?: string,
): HTMLButtonElement {
  const b = el('button', cls);
  b.type = 'button';
  if (svg) b.append(icon(svg));
  if (label) b.append(el('span', 'lbl', label));
  if (name) {
    b.title = name;
    b.setAttribute('aria-label', name);
  }
  return b;
}

/** What an empty box says: `short` in a narrow window, where the whole of it would be cut off. */
export function placeholders(
  box: HTMLTextAreaElement,
  long: string,
  short: string,
  signal: AbortSignal,
) {
  const narrow = matchMedia('(max-width: 600px)');
  const set = () => {
    box.placeholder = narrow.matches ? short : long;
  };
  set();
  narrow.addEventListener('change', set, { signal });
}

/** Remembers where each turn starts among the children of `into`, so that it can be taken off. */
export function turnMarks(into: HTMLElement) {
  const starts: ChildNode[] = [];
  let asked: ChildNode | null = null;
  return {
    /** A message was put on the page; its first node. */
    message(node: ChildNode) {
      asked = node;
    },
    begin(turn: number) {
      if (asked) starts[turn] = asked;
    },
    cut(turn: number) {
      const from = starts[turn];
      if (!from || from.parentNode !== into) return;
      while (from.nextSibling) from.nextSibling.remove();
      from.remove();
      starts.length = turn;
    },
  };
}

/** Paragraphs of a plain reply; the numbers to call in them can be tapped to call. */
export function paragraphs(texts: readonly string[]): HTMLElement[] {
  return texts.map((text) => {
    const p = el('p');
    for (const part of text.split(/(?<!\d)(12356|120|110|988|911)(?!\d)/)) {
      if (!/^\d{3,5}$/.test(part)) {
        p.append(part);
        continue;
      }
      const a = el('a', 'tel', part);
      a.href = `tel:${part}`;
      p.append(a);
    }
    return p;
  });
}

const PREV =
  '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5l-5 5 5 5"/></svg>';
const NEXT =
  '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5l5 5-5 5"/></svg>';

/** ‹ 1/2 ›: turns from one answer to a question to another. */
export function answerPager(cls: string, turn: number, { at, of }: Answers, ctl: Controls) {
  const box = el('span', 'pager');
  const go = (svg: string, name: string, to: number) => {
    const b = btn(cls, null, svg, name);
    b.disabled = to < 0 || to >= of;
    b.onclick = () => ctl.answer(turn, to);
    return b;
  };
  box.append(
    go(PREV, CW.prevAnswer, at - 1),
    el('span', 'pager-n', `${at + 1}/${of}`),
    go(NEXT, CW.nextAnswer, at + 1),
  );
  return box;
}

/** The product's name as a link back to the home page. */
export function homeLink(cls: string, ...content: (Node | string)[]): HTMLAnchorElement {
  const a = el('a', cls);
  a.href = './';
  a.append(...content);
  return a;
}

/** Follows the end of a scroller, until the user scrolls up; back at the end, it follows again. */
export function pin(scroller: HTMLElement) {
  let pinned = true;
  scroller.addEventListener('scroll', () => {
    pinned = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48;
  });
  return {
    stick() {
      if (pinned) scroller.scrollTop = scroller.scrollHeight;
    },
    jump() {
      pinned = true;
      scroller.scrollTop = scroller.scrollHeight;
    },
  };
}

export type SendMode = 'send' | 'stop' | 'idle';

/**
 * The input's behaviour: grows with its text, Enter sends, and while thinking an empty input turns
 * the send button into a stop button. `paint` draws the button; idle is empty and not thinking.
 * Enter on an input with nothing to read empties it and does nothing else.
 */
export function composer(opts: {
  form: HTMLFormElement;
  input: HTMLTextAreaElement | HTMLInputElement;
  max?: number;
  ctl: Controls;
  paint(mode: SendMode): void;
  /** Lays the box out for its text before the text is measured. */
  layout?(): void;
}): () => void {
  const { form, input, max = 200, ctl, paint, layout } = opts;
  const grow = () => {
    if (!(input instanceof HTMLTextAreaElement)) return;
    layout?.();
    // Empty, it is one line high whatever the placeholder (which some browsers measure).
    if (!input.value) {
      input.style.height = '';
      return;
    }
    input.style.height = 'auto';
    // scrollHeight counts the padding; a content-box height must not, or the box grows by it.
    const cs = getComputedStyle(input);
    const pad =
      cs.boxSizing === 'border-box'
        ? -(Number.parseFloat(cs.borderTopWidth) || 0) -
          (Number.parseFloat(cs.borderBottomWidth) || 0)
        : (Number.parseFloat(cs.paddingTop) || 0) + (Number.parseFloat(cs.paddingBottom) || 0);
    input.style.height = `${Math.min(input.scrollHeight - pad, max)}px`;
  };
  const refresh = () => paint(!isBlank(input.value) ? 'send' : ctl.running() ? 'stop' : 'idle');
  let byEnter = false;
  input.addEventListener('input', () => {
    grow();
    refresh();
  });
  input.addEventListener('keydown', (e) => {
    if (e instanceof KeyboardEvent && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      byEnter = true;
      form.requestSubmit();
      byEnter = false;
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim();
    input.value = '';
    if (isBlank(v)) {
      if (!byEnter && ctl.running()) ctl.stop();
    } else ctl.submit(v);
    // Measured after the page has changed to show a chat, where the input is shorter.
    grow();
    refresh();
  });
  refresh();
  setTimeout(() => input.focus({ preventScroll: true }), 0);
  return refresh;
}

/**
 * A reply typed into `node` and then taken back. `base` is its class at rest; `came` runs as it
 * starts, `gone` once it has faded out.
 */
export function retractable(
  node: HTMLElement,
  base: string,
  { came, gone }: { came?: () => void; gone?: () => void } = {},
) {
  let timer = 0;
  const reset = () => {
    clearTimeout(timer);
    node.textContent = '';
    node.className = base;
  };
  return {
    /** The reply as a part of a step; on a replay it only takes its time. */
    write(text: string, replay: boolean): Cue {
      if (replay) return { text: text || '…', wait: 'moment' };
      return {
        node,
        text: text || '…',
        wait: 'moment',
        show: () => {
          reset();
          node.className = `${base} typing`;
          came?.();
        },
        after: () => {
          node.classList.add('retract');
          timer = window.setTimeout(() => {
            reset();
            gone?.();
          }, 900);
        },
      };
    },
    reset,
  };
}

/** A part added to the end of `parent` when its turn comes; what is added meanwhile goes after it. */
export function part(parent: Node, node: Node, wait: Cue['wait'] | null = 'moment'): Cue {
  const place = document.createComment('');
  parent.appendChild(place);
  return { show: () => place.replaceWith(node), ...(wait && { wait }) };
}

/** The text of `node` as one would copy it: one line per paragraph. */
export function plainText(node: Element): string {
  const copy = node.cloneNode(true) as Element;
  for (const b of copy.querySelectorAll('p, div, li')) b.append('\n');
  return (copy.textContent ?? '').replace(/[ \t]*\n\s*/g, '\n').trim();
}

/** Puts text on the clipboard; false if the browser would not. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Without HTTPS there is no clipboard API; a selected text box still copies in most browsers.
    const back = document.activeElement as HTMLElement | null;
    const box = el('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.append(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    box.remove();
    back?.focus({ preventScroll: true });
    return ok;
  }
}

const CHECK =
  '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>';

/**
 * A copy button: copies `text()`, shows a tick for a moment, and says so where the browser would
 * not. Wording as deepseek-ai/chat-demo's.
 */
export function copyButton(
  root: HTMLElement,
  cls: string,
  svg: string,
  text: () => string,
  name = CW.copy,
) {
  const b = btn(cls, null, svg, name);
  const ico = b.firstChild as HTMLElement;
  let timer = 0;
  b.addEventListener('click', async () => {
    if (!(await copyText(text()))) {
      toast(root, CW.copyFailed);
      return;
    }
    clearTimeout(timer);
    ico.innerHTML = CHECK;
    b.title = CW.copied;
    timer = window.setTimeout(() => {
      ico.innerHTML = svg;
      b.title = name;
    }, 2000);
  });
  return b;
}

/** A short notice at the foot of the page, gone after a few seconds. */
function toast(root: HTMLElement, text: string) {
  root.querySelector('.toast')?.remove();
  const t = el('div', 'toast', text);
  t.setAttribute('role', 'status');
  root.append(t);
  setTimeout(() => t.remove(), 3000);
}

/** What the page says when chats cannot be kept: a line at the top of the conversation. */
export function unsavedBanner(before: Element, noun: '对话' | '聊天', text?: string) {
  if (before.parentElement?.querySelector(':scope > .unsaved')) return;
  const b = el('div', 'unsaved', text ?? CW.unsaved(noun));
  b.setAttribute('role', 'status');
  before.before(b);
}

/** Whether the sidebar was collapsed on a wide window; it stays so across chats. */
let collapsed = false;

/**
 * The sidebar `side`. On a wide window it is shown or collapsed (`side-shut` on `root`); where
 * `narrow` (a media query) holds, it is a drawer over the page (`side-open`), closed by a tap on
 * the page behind it, Esc, or opening a chat. The skin's CSS draws both.
 */
export function sidebar(root: HTMLElement, side: HTMLElement, narrow: string, signal: AbortSignal) {
  const mq = matchMedia(narrow);
  root.classList.toggle('side-shut', collapsed);
  const scrim = el('div', 'scrim');
  root.append(scrim);
  const isOpen = () =>
    mq.matches ? root.classList.contains('side-open') : !root.classList.contains('side-shut');
  const set = (open: boolean) => {
    if (mq.matches) root.classList.toggle('side-open', open);
    else {
      collapsed = !open;
      root.classList.toggle('side-shut', collapsed);
    }
  };
  scrim.addEventListener('click', () => set(false));
  side.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (mq.matches && t.closest('.sl-row') && !t.closest('.sl-more, .sl-edit')) set(false);
  });
  mq.addEventListener('change', () => root.classList.remove('side-open'), { signal });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && mq.matches && isOpen()) set(false);
    },
    { signal },
  );
  return { toggle: () => set(!isOpen()) };
}

/** How wide a panel one can drag may be, in px; `max` may follow the window. */
export interface Span {
  min: number;
  max: () => number;
  start: number;
}

/** A width kept to its span, whole pixels; the start for anything that is not a number. */
export function clampWidth(w: number, span: Span): number {
  const max = Math.max(span.min, span.max());
  return Number.isFinite(w) ? Math.round(Math.min(max, Math.max(span.min, w))) : span.start;
}

/** A width saved in this browser, where it may be read; storage refused means none. */
function savedWidth(key: string): number {
  try {
    return Number(localStorage.getItem(key) ?? Number.NaN);
  } catch {
    return Number.NaN;
  }
}

/**
 * A handle on the `edge` of `panel` that drags its width, as the real sidebars' do: it sets the
 * CSS variable `prop` on `root`, which the skin's CSS uses (and clamps again, as the window
 * narrows). Arrow keys move it too. The width is kept in this browser under `key`. While dragging,
 * `root` has the class `resizing`.
 */
export function resizer(opts: {
  root: HTMLElement;
  panel: HTMLElement;
  edge: 'left' | 'right';
  prop: string;
  span: Span;
  key: string;
  label: string;
  signal: AbortSignal;
}): HTMLElement {
  const { root, panel, edge, prop, span, key, label, signal } = opts;
  const h = el('div', 'rs');
  h.setAttribute('role', 'separator');
  h.setAttribute('aria-orientation', 'vertical');
  h.setAttribute('aria-label', label);
  h.setAttribute('aria-valuemin', String(span.min));
  h.tabIndex = 0;
  // The width asked for; a narrow window shows less of it, and all of it again once wider.
  let width = clampWidth(savedWidth(key), span);
  const show = () => {
    const w = clampWidth(width, span);
    root.style.setProperty(prop, `${w}px`);
    h.setAttribute('aria-valuenow', String(w));
    h.setAttribute('aria-valuemax', String(Math.max(span.min, span.max())));
  };
  const set = (w: number, keep: boolean) => {
    width = clampWidth(w, span);
    show();
    if (keep)
      try {
        localStorage.setItem(key, String(width));
      } catch {}
  };
  show();
  h.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const id = e.pointerId;
    h.setPointerCapture(id);
    root.classList.add('resizing');
    const r = panel.getBoundingClientRect();
    const drag = new AbortController();
    const on = { signal: drag.signal };
    const up = () => {
      drag.abort();
      if (h.hasPointerCapture(id)) h.releasePointerCapture(id);
      root.classList.remove('resizing');
      set(width, true);
    };
    h.addEventListener(
      'pointermove',
      (m) => {
        // The button came up where no pointerup reached us (outside the window, in Firefox):
        // the drag is over, or the handle would keep the capture and swallow the next click.
        if (!(m.buttons & 1)) return up();
        set(edge === 'right' ? m.clientX - r.left : r.right - m.clientX, false);
      },
      on,
    );
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      h.addEventListener(end, up, on);
  });
  h.addEventListener('keydown', (e) => {
    const grow = edge === 'right' ? 'ArrowRight' : 'ArrowLeft';
    const shrink = edge === 'right' ? 'ArrowLeft' : 'ArrowRight';
    if (e.key !== grow && e.key !== shrink) return;
    e.preventDefault();
    set(clampWidth(width, span) + (e.key === grow ? 16 : -16), true);
  });
  addEventListener('resize', show, { signal });
  return h;
}

export interface MenuItem {
  label: string;
  /** A grey word after the label, such as a model's 预览. */
  tag?: string;
  /** Marks the current choice. */
  on?: boolean;
  danger?: boolean;
  /** Asks again with this label before it runs. */
  confirm?: string;
  run(): void;
}

let closeOpen: (() => void) | null = null;

/**
 * A small menu by `anchor`, drawn inside the skin's `root` so it takes the skin's colours
 * (`--menu-*`). It opens below the anchor, or above where there is more room, and stays inside
 * the window.
 */
export function popMenu(root: HTMLElement, anchor: HTMLElement, items: MenuItem[]): void {
  closeOpen?.();
  const menu = el('div', 'menu');
  menu.setAttribute('role', 'menu');
  for (const item of items) {
    const b = btn(item.on ? 'on' : item.danger ? 'danger' : null, item.label);
    if (item.tag) b.append(el('span', 'tag', item.tag));
    b.setAttribute('role', 'menuitem');
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (item.confirm && !b.classList.contains('asked')) {
        b.classList.add('asked');
        (b.firstChild as HTMLElement).textContent = item.confirm;
        return;
      }
      close();
      item.run();
    });
    menu.append(b);
  }
  root.append(menu);
  const a = anchor.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  const below = innerHeight - a.bottom;
  const top = below >= m.height + 8 || below >= a.top ? a.bottom + 4 : a.top - m.height - 4;
  menu.style.top = `${Math.max(8, Math.min(top, innerHeight - m.height - 8))}px`;
  menu.style.left = `${Math.max(8, Math.min(a.left, innerWidth - m.width - 8))}px`;
  (menu.firstChild as HTMLElement | null)?.focus({ preventScroll: true });

  const outside = (e: Event) => {
    if (!menu.contains(e.target as Node)) close();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  function close() {
    menu.remove();
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', key, true);
    removeEventListener('resize', close);
    if (closeOpen === close) closeOpen = null;
  }
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', key, true);
  addEventListener('resize', close);
  closeOpen = close;
}

const DOTS =
  '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor"><circle cx="4.5" cy="10" r="1.4"/><circle cx="10" cy="10" r="1.4"/><circle cx="15.5" cy="10" r="1.4"/></svg>';

/**
 * One saved chat in a sidebar: opens on click; its … menu renames it in place or deletes it.
 * `cls` is the skin's own class for an item.
 */
export function sessionRow(
  root: HTMLElement,
  cls: string,
  item: SessionItem,
  ctl: Controls,
): HTMLElement {
  const row = el('div', `${cls} sl-row${item.current ? ' cur' : ''}`);
  row.tabIndex = 0;
  const title = el('span', 'sl-t', item.title);
  const more = btn('sl-more', null, DOTS, CW.more);
  more.removeAttribute('title');
  row.append(title, more);
  row.addEventListener('click', () => ctl.open(item.id));
  row.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target === row) ctl.open(item.id);
  });
  more.addEventListener('click', (e) => {
    e.stopPropagation();
    popMenu(root, more, [
      { label: CW.rename, run: () => rename(row, title, item, ctl) },
      { label: CW.remove, danger: true, confirm: CW.confirmRemove, run: () => ctl.remove(item.id) },
    ]);
  });
  return row;
}

/** Renames in place; the box holds the whole name, not the shortened one shown in the list. */
function rename(row: HTMLElement, title: HTMLElement, item: SessionItem, ctl: Controls) {
  const input = el('input', 'sl-edit');
  input.value = item.name;
  input.setAttribute('aria-label', CW.chatName);
  let finished = false;
  const finish = (save: boolean) => {
    if (finished) return;
    finished = true;
    const v = input.value.trim();
    input.replaceWith(title);
    row.classList.remove('editing');
    if (save && !isBlank(v) && v !== item.name) ctl.rename(item.id, v);
  };
  input.addEventListener('click', (e) => e.stopPropagation());
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) finish(true);
    else if (e.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));
  title.replaceWith(input);
  row.classList.add('editing');
  input.focus();
  input.select();
}

/** A model picker's items: each model by its label, marked if not out yet, the current one ticked. */
export const modelItems = (models: readonly Model[], current: Model, ctl: Controls): MenuItem[] =>
  models.map((m) => ({
    label: m.label,
    tag: m.badge && badgeIn(m.badge, LANG),
    on: m.label === current.label,
    run: () => ctl.pickModel(m.label),
  }));

/** A menu item that deletes all of this entry's chats, after asking once more. */
export const clearAllItem = (ctl: Controls, label = CW.clearAll): MenuItem => ({
  label,
  danger: true,
  confirm: CW.confirmClearAll,
  run: () => ctl.clearAll(),
});
