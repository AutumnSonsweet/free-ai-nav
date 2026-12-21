// The search box a sidebar's “搜索” opens: finds this entry's saved chats by name and by what was
// sent in them. Each skin gives the words, the icons and whether to group by day; chat.css lays it
// out in the skin's --menu-* colours.
import { btn, el, icon } from './kit.ts';
import type { Controls, SearchHit } from './skin.ts';
import { CW } from './words.ts';

/** How many chats the list shows at most; more are found by typing more. */
const SHOWN = 100;

interface SearchLook {
  /** The skin's class for the dialog, beside `sd`. */
  cls: string;
  placeholder: string;
  /** What the list says when nothing matches. */
  none: string;
  /** The icons in the box and on each chat. */
  search: string;
  chat?: string;
  close: string;
  /** A first row that starts a new chat, as ChatGPT has. */
  fresh?: { label: string; svg: string };
  /** Groups the chats under 今天、昨天… while nothing is typed, as ChatGPT does. */
  groups?: boolean;
  /** Shows when each chat was last used, on its right, as Claude does. */
  ago?: boolean;
}

/**
 * Opens the search over `root`. Typing filters the list; ↑ ↓ move the mark, Enter or a click
 * opens the marked chat; Esc, the close button or a click outside close it.
 */
export function openSearch(root: HTMLElement, ctl: Controls, look: SearchLook): void {
  root.querySelector('.sd-back')?.remove();
  const back = el('div', 'sd-back');
  const box = el('div', `sd ${look.cls}`);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', look.placeholder);
  const head = el('div', 'sd-head');
  const input = el('input', 'sd-input');
  input.type = 'search';
  input.placeholder = look.placeholder;
  input.setAttribute('aria-label', look.placeholder);
  input.autocomplete = 'off';
  input.spellcheck = false;
  const shut = btn('sd-close', null, look.close, CW.close);
  head.append(icon(look.search, 'sd-glass'), input, shut);
  const list = el('div', 'sd-list');
  list.setAttribute('role', 'listbox');
  box.append(head, list);
  back.append(box);
  root.append(back);

  let rows: HTMLElement[] = [];
  let mark = 0;
  const setMark = (k: number) => {
    rows[mark]?.classList.remove('on');
    mark = Math.max(0, Math.min(k, rows.length - 1));
    rows[mark]?.classList.add('on');
    rows[mark]?.scrollIntoView({ block: 'nearest' });
  };
  const row = (title: string, svg: string | undefined, run: () => void) => {
    const r = el('div', 'sd-row');
    r.setAttribute('role', 'option');
    if (svg) r.append(icon(svg, 'sd-ico'));
    const text = el('div', 'sd-text');
    text.append(el('div', 'sd-title', title));
    r.append(text);
    r.addEventListener('click', run);
    r.addEventListener('pointermove', () => setMark(rows.indexOf(r)));
    rows.push(r);
    return { r, text };
  };
  const pick = (hit: SearchHit) => () => {
    close();
    ctl.open(hit.id);
  };
  const draw = () => {
    const q = input.value;
    const hits = ctl.search(q);
    rows = [];
    list.replaceChildren();
    if (look.fresh && !q.trim()) {
      const { r } = row(look.fresh.label, look.fresh.svg, () => {
        close();
        ctl.fresh();
      });
      list.append(r);
    }
    const now = new Date();
    let group = '';
    for (const hit of hits.slice(0, SHOWN)) {
      if (look.groups && !q.trim()) {
        const g = CW.groupOf(hit.updatedAt, now);
        if (g !== group) list.append(el('div', 'sd-sec', g));
        group = g;
      }
      const { r, text } = row(hit.title, look.chat, pick(hit));
      if (hit.current) r.classList.add('cur');
      if (hit.snippet) {
        const s = el('div', 'sd-snip');
        s.append(hit.snippet.before, el('mark', null, hit.snippet.match), hit.snippet.after);
        text.append(s);
      }
      if (look.ago) r.append(el('span', 'sd-ago', CW.agoOf(hit.updatedAt, now.getTime())));
      list.append(r);
    }
    if (!hits.length && (q.trim() || !look.fresh)) list.append(el('div', 'sd-none', look.none));
    mark = 0;
    rows[0]?.classList.add('on');
  };

  const key = (e: KeyboardEvent) => {
    // The page under it was replaced, as when another chat was opened.
    if (!back.isConnected) return close();
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setMark(mark + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && !e.isComposing && e.target === input) {
      e.preventDefault();
      rows[mark]?.click();
    }
  };
  function close() {
    back.remove();
    document.removeEventListener('keydown', key, true);
  }
  input.addEventListener('input', draw);
  shut.addEventListener('click', close);
  back.addEventListener('pointerdown', (e) => {
    if (e.target === back) close();
  });
  document.addEventListener('keydown', key, true);
  draw();
  input.focus({ preventScroll: true });
}

/** Opens the search on Ctrl+K or ⌘K, as both products do. */
export function searchKey(open: () => void, signal: AbortSignal): void {
  document.addEventListener(
    'keydown',
    (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    },
    { signal },
  );
}
