// Dialogs over the terminal: while one is open every key goes to it and the prompt gets none. What
// a key does can be clicked too: rows, tabs, and the hints at the foot, which are buttons.
import { btn, el } from '../../chat/kit.ts';

/** A key by name, modifiers first: up, enter, esc, space, shift+tab, ctrl+r, alt+p, or a letter. */
export function keyName(e: KeyboardEvent): string {
  const named: Record<string, string> = {
    ' ': 'space',
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    Escape: 'esc',
  };
  const plain = named[e.key];
  const letter = e.key.length === 1 && !plain;
  // Alt and Ctrl change what a key types on some keyboards; the key itself is what counts.
  const code = /^Key([A-Z])$/.exec(e.code)?.[1]?.toLowerCase();
  const key =
    plain ?? (letter ? ((e.ctrlKey || e.altKey) && code ? code : e.key) : e.key.toLowerCase());
  return [
    e.ctrlKey && 'ctrl+',
    e.altKey && 'alt+',
    e.shiftKey && !letter && 'shift+',
    letter && (e.ctrlKey || e.altKey) ? key.toLowerCase() : key,
  ]
    .filter(Boolean)
    .join('');
}

/** A hint at the foot of a dialog: the key as written, what it does, and the key a click presses. */
export type Tip = readonly [shown: string, does: string, key: string];

export interface Dialog {
  node: HTMLElement;
  tips(): readonly Tip[];
  /** Takes a key; false leaves it to the text box it was typed in. */
  key(key: string): boolean;
  /** What takes the typing, if anything does now. */
  field?(): HTMLElement | null;
  /** Runs when a dialog opened over it has closed. */
  again?(): void;
}

export class Screen {
  private readonly main: HTMLElement;
  private readonly under: HTMLElement;
  private readonly left: () => void;
  private stack: { dialog: Dialog; box: HTMLElement; foot: HTMLElement }[] = [];

  /** Dialogs cover `main`; `under` is what they cover, and `left` runs once the last has closed. */
  constructor(main: HTMLElement, under: HTMLElement, left: () => void) {
    this.main = main;
    this.under = under;
    this.left = left;
  }

  get top(): Dialog | null {
    return this.stack.at(-1)?.dialog ?? null;
  }

  open(dialog: Dialog) {
    const box = el('div', 'cc-dialog');
    box.tabIndex = -1;
    box.setAttribute('role', 'dialog');
    const foot = el('div', 'cc-foot');
    // A click leaves the focus where it was, unless it is in a text box.
    box.addEventListener('pointerdown', (e) => {
      if (!(e.target as Element).closest('input, textarea, .cc-text')) e.preventDefault();
    });
    box.append(dialog.node, foot);
    this.hide(true);
    this.stack.push({ dialog, box, foot });
    this.main.append(box);
    this.refresh();
  }

  close() {
    this.stack.pop()?.box.remove();
    this.hide(false);
    if (this.top) {
      this.top.again?.();
      this.refresh();
    } else this.left();
  }

  /** Closes every dialog. */
  clear() {
    while (this.stack.length) this.stack.pop()?.box.remove();
    this.hide(false);
    this.left();
  }

  press(key: string): boolean {
    const top = this.top;
    if (!top) return false;
    const took = top.key(key);
    if (this.top === top) this.refresh();
    return took;
  }

  /** Puts the hints and the focus as the dialog on top now has them. */
  refresh() {
    const top = this.stack.at(-1);
    if (!top) return;
    top.foot.replaceChildren(
      ...top.dialog.tips().map(([shown, does, key]) => {
        const b = btn('cc-tip');
        b.append(el('b', null, shown), ` ${does}`);
        b.onclick = () => this.press(key);
        return b;
      }),
    );
    const to = top.dialog.field?.() ?? top.box;
    if (document.activeElement !== to) to.focus({ preventScroll: true });
  }

  /** What is covered neither shows through nor takes the focus. */
  private hide(on: boolean) {
    const covered = this.stack.at(-1)?.box ?? this.under;
    covered.inert = on;
  }
}

/** The title line of a dialog and what follows it. */
export function panel(title: string, ...rest: (Node | string)[]): HTMLDivElement {
  const node = el('div', 'cc-panel');
  node.append(el('div', 'cc-title', title), ...rest);
  return node;
}

export const dim = (text: string) => el('div', 'cc-dim', text);
export const gap = () => el('div', null, '\n');

export interface Menu<X> {
  node: HTMLDivElement;
  /** The row the keys are on. */
  readonly at: X | undefined;
  /** Draws the rows again; the row the keys are on stays the same one where it is still there. */
  draw(): void;
  key(key: string): boolean;
}

/** Rows to choose one of: ↑ ↓ move, Enter or a click picks, and so do digits where numbered. */
export function menu<X>(opts: {
  rows: () => readonly X[];
  show: (row: X, on: boolean) => (Node | string)[];
  pick: (row: X) => void;
  /** The row to start on. */
  on?: X;
  numbered?: boolean;
  moved?: (row: X) => void;
  /** Shown where there are no rows. */
  none?: () => string;
}): Menu<X> {
  const node = el('div', 'cc-list');
  let rows = opts.rows();
  let at = Math.max(0, opts.on === undefined ? 0 : rows.indexOf(opts.on));
  const draw = () => {
    const was = rows[at];
    rows = opts.rows();
    const still = was === undefined ? -1 : rows.indexOf(was);
    at = still >= 0 ? still : Math.max(0, Math.min(at, rows.length - 1));
    const none = rows.length ? undefined : opts.none?.();
    node.replaceChildren(
      ...(none ? [dim(none)] : []),
      ...rows.map((row, i) => {
        const b = btn(i === at ? 'cc-row on' : 'cc-row');
        b.append(
          el('span', 'cc-point', i === at ? '❯ ' : '  '),
          ...(opts.numbered ? [el('span', 'cc-dim', `${i + 1}. `)] : []),
          ...opts.show(row, i === at),
        );
        b.onclick = () => {
          at = i;
          opts.pick(row);
        };
        return b;
      }),
    );
    node.children[at]?.scrollIntoView?.({ block: 'nearest' });
  };
  const go = (to: number) => {
    if (!rows.length) return;
    at = (to + rows.length) % rows.length;
    draw();
    opts.moved?.(rows[at] as X);
  };
  draw();
  return {
    node,
    get at() {
      return rows[at];
    },
    draw,
    key(key) {
      const digit = opts.numbered && /^[1-9]$/.test(key) ? rows[Number(key) - 1] : undefined;
      if (key === 'up' || key === 'ctrl+p') go(at - 1);
      else if (key === 'down' || key === 'ctrl+n') go(at + 1);
      else if (key === 'enter' && rows.length) opts.pick(rows[at] as X);
      else if (digit !== undefined) opts.pick(digit);
      else return false;
      return true;
    },
  };
}

/** A row of tabs: ← → and Tab go round them, a click picks one. */
export function tabs<X extends string>(
  title: string,
  names: Readonly<Record<X, string>>,
  start: X,
  shown: (tab: X) => void,
) {
  const all = Object.keys(names) as X[];
  let on = start;
  const node = el('div', 'cc-tabs');
  const pick = (tab: X) => {
    on = tab;
    node.replaceChildren(
      el('b', 'cc-title', title),
      ...all.map((t) => {
        const b = btn(t === on ? 'cc-tab on' : 'cc-tab');
        b.textContent = names[t];
        b.onclick = () => pick(t);
        return b;
      }),
    );
    shown(on);
  };
  return {
    node,
    get on() {
      return on;
    },
    pick,
    key(key: string): boolean {
      const step =
        key === 'right' || key === 'tab' ? 1 : key === 'left' || key === 'shift+tab' ? -1 : 0;
      if (step) pick(all[(all.indexOf(on) + step + all.length) % all.length] as X);
      return step !== 0;
    },
  };
}

/** A one-line text box in a dialog. */
export function field(label: string, changed?: (text: string) => void): HTMLInputElement {
  const input = el('input', 'cc-field-box');
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = label;
  input.setAttribute('aria-label', label);
  if (changed) input.addEventListener('input', () => changed(input.value));
  return input;
}
