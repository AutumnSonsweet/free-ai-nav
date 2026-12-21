// Claude (claude.ai), after the 2026 new look: “新建 ›”, recents and four items at the foot of the
// sidebar; the input holds only + and voice, with project and “model effort” on a row below it.
// Since Claude 5 the raw thinking is not shown, only short lines of progress and tool rows; the
// block's head says what it is doing, and when done keeps the last line, with no time.
import sparkIcon from '@lobehub/icons-static-svg/icons/claude-color.svg';
import {
  ACCOUNT,
  answerPager,
  btn,
  clearAllItem,
  composer,
  copyButton,
  el,
  homeLink,
  icon,
  modelItems,
  named,
  paragraphs,
  part,
  pin,
  plainText,
  popMenu,
  resizer,
  retractable,
  sessionRow,
  sidebar,
  turnMarks,
  unsavedBanner,
} from '../../chat/kit.ts';
import { openSearch, searchKey } from '../../chat/search.ts';
import type { Cue, Skin } from '../../chat/skin.ts';
import { clip } from '../../engine/text.ts';
import type { ClaudeRender } from '../../personas/claude.ts';
import { W } from './words.ts';
import './style.css';

const S = (d: string, w = 20) =>
  `<svg viewBox="0 0 20 20" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  panel: S(
    '<rect x="2.500" y="3.500" width="15" height="13" rx="2.500"/><path d="M7.500 3.500v13"/>',
  ),
  plus: S('<path d="M10 4.500v11M4.500 10h11"/>', 16),
  chats: S(
    '<path d="M4.500 4.500h8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H8l-3 2.500V12.500h-.5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"/><path d="M15 8h.5a2 2 0 0 1 2 2v3.500a2 2 0 0 1-2 2v2l-2.500-2H10"/>',
  ),
  proj: S(
    '<path d="M3 6.500a2 2 0 0 1 2-2h3l1.500 2H15a2 2 0 0 1 2 2V14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  ),
  lib: S('<path d="M4 4h3v12H4zM7 4h3v12H7zM11.200 4.800l2.900-.800 3 11.200-2.900.800z"/>'),
  explore: S(
    '<rect x="3.500" y="8.500" width="13" height="8" rx="1.500"/><path d="M6 8.500V6.500M10 8.500V4M14 8.500V6.500"/>',
  ),
  search: S('<circle cx="9" cy="9" r="5.500"/><path d="M13.200 13.200L17 17"/>'),
  right: S('<path d="M8 6l4 4-4 4"/>', 14),
  wave: S('<path d="M4 9v2M7 6.500v7M10 4v12M13 6.500v7M16 9v2"/>', 18),
  codeTab: S(
    '<path d="M7.500 6.500L4 10l3.500 3.500M12.500 6.500L16 10l-3.500 3.500M11 5l-2 10"/>',
    16,
  ),
  clock: S('<circle cx="10" cy="10" r="6.500"/><path d="M10 6.500V10l2.500 1.500"/>', 16),
  edit: S(
    '<path d="M10 4H6.500A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16h7a2.500 2.500 0 0 0 2.500-2.500V10"/><path d="M8.500 11.500l.5-2.500 6.300-6.300a1.200 1.200 0 0 1 1.700 1.700L10.700 10.700z"/>',
  ),
  chev: S('<path d="M6 8l4 4 4-4"/>', 14),
  close: S('<path d="M5.500 5.500l9 9M14.500 5.500l-9 9"/>', 18),
  up: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15.500V4.500M5.500 9L10 4.500 14.500 9"/></svg>',
  stop: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><rect x="4.500" y="4.500" width="11" height="11" rx="2"/></svg>',
  globe: S(
    '<circle cx="10" cy="10" r="6.500"/><path d="M3.500 10h13M10 3.500c2 2 2 11 0 13M10 3.500c-2 2-2 11 0 13"/>',
    16,
  ),
  code: S('<path d="M7.500 6.500L4 10l3.500 3.500M12.500 6.500L16 10l-3.500 3.500"/>', 16),
  file: S('<path d="M6 3.500h5.500L15 7v9.500H6z"/><path d="M11.500 3.500V7H15"/>', 16),
  copy: S(
    '<rect x="7" y="7" width="9.500" height="9.500" rx="2"/><path d="M13 7V5.500a2 2 0 0 0-2-2H5.500a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7"/>',
    16,
  ),
  retry: S(
    '<path d="M4.500 8a6 6 0 0 1 10.800-2M15.500 12a6 6 0 0 1-10.800 2M15.500 3v3h-3M4.500 17v-3h3"/>',
    16,
  ),
};
/** How many saved chats the sidebar lists before “显示全部”. */
const RECENT = 4;
const hello = () => W.hello(new Date().getHours());
/** The brand mark, at the size of the text around it. */
const spark = (cls: string) => {
  const n = el('div', cls);
  const img = el('img');
  img.src = sparkIcon;
  img.alt = '';
  n.append(img);
  return n;
};

export const claudeSkin: Skin<ClaudeRender> = (root, p, ctl, options) => {
  root.className = 'app cl cl-home';
  root.innerHTML = '';
  const ac = new AbortController();
  let model = options.model;

  const side = el('aside', 'cl-side');
  const top = el('div', 'cl-stop');
  const brand = el('div', 'cl-brandrow');
  const shut = btn('cl-ib', null, I.panel, W.closeSidebar);
  brand.append(shut, homeLink('cl-brand', 'Claude'));
  const seg = el('div', 'cl-seg');
  seg.append(
    named(btn('on', null, I.chats), W.chatsTab),
    named(btn('', null, I.codeTab), W.codeTab),
  );
  top.append(brand, seg);
  const navs = el('div', 'cl-navs');
  const nb = btn('cl-new', W.newChat, I.plus);
  nb.append(icon(I.right, 'r'));
  nb.onclick = () => ctl.fresh();
  navs.append(nb);
  const recents = el('div', 'cl-recents');
  const low = el('div', 'cl-low');
  const find = btn('cl-nav', W.search, I.search);
  const search = () =>
    openSearch(root, ctl, {
      cls: 'cl-sd',
      placeholder: W.searchChats,
      none: W.noChats,
      search: I.search,
      close: I.close,
      ago: true,
    });
  find.onclick = search;
  searchKey(search, ac.signal);
  low.append(
    btn('cl-nav', W.projects, I.proj),
    btn('cl-nav', W.library, I.lib),
    btn('cl-nav', W.explore, I.explore),
    find,
  );
  const me = el('div', 'cl-me');
  const who = el('div', 'cl-who');
  who.append(el('span', 'n', ACCOUNT.name), el('span', 's', ` · ${ACCOUNT.plan.claude}`));
  me.append(el('div', 'cl-avatar', ACCOUNT.initial), who);
  me.onclick = () => popMenu(root, me, [clearAllItem(ctl)]);
  side.append(top, navs, recents, low, me);

  const main = el('main', 'cl-main');
  const bar = el('div', 'cl-bar');
  const title = el('div', 'cl-title');
  // Where the sidebar is collapsed or a drawer: open it, or start a new chat.
  const lead = el('div', 'cl-lead');
  const openSide = btn('cl-ib', null, I.panel, W.openSidebar);
  const fresh = btn('cl-ib', null, I.edit, W.newChat);
  fresh.onclick = () => ctl.fresh();
  lead.append(openSide, fresh);
  bar.append(lead, title);
  const scroll = el('div', 'cl-scroll');
  const col = el('div', 'cl-col');
  scroll.append(col);
  const greet = el('h1', 'cl-greet');
  greet.append(spark('cl-spark'), el('span', null, hello()));

  const inputc = el('div', 'cl-inputc');
  const form = el('form', 'cl-input');
  const ta = el('textarea');
  ta.rows = 1;
  ta.placeholder = p.placeholder;
  const row = el('div', 'cl-frow');
  const send = el('button', 'cl-send');
  send.type = 'submit';
  row.append(btn('cl-ib plus', null, I.plus, W.addFiles), el('span', 'cl-gap'), send);
  form.append(ta, row);
  const under = el('div', 'cl-under');
  const proj = btn('cl-proj', W.project, null);
  proj.append(icon(I.chev));
  const modelBtn = btn('cl-model', model.label, null);
  modelBtn.append(el('span', 'e', p.effort));
  modelBtn.onclick = () => popMenu(root, modelBtn, modelItems(options.models, model, ctl));
  // The permission mode, as under claude.ai's input; it stays on 自动 here.
  const perm = btn('cl-proj', W.auto, null, W.permission);
  perm.removeAttribute('title');
  perm.append(icon(I.chev));
  const right = el('div', 'cl-under-r');
  right.append(modelBtn, perm);
  under.append(proj, right);
  inputc.append(form, under);
  const foot = el('div', 'cl-foot', p.footer);
  main.append(bar, scroll, greet, inputc, foot);
  root.append(side, main);
  const drawer = sidebar(root, side, '(max-width: 899px)', ac.signal);
  shut.onclick = drawer.toggle;
  openSide.onclick = drawer.toggle;
  // As on claude.ai: its edge drags it from 232 to 420 wide.
  side.append(
    resizer({
      root,
      panel: side,
      edge: 'right',
      prop: '--cl-side-w',
      span: { min: 232, max: () => 420, start: 288 },
      key: 'free-ai-nav:claude:side',
      label: W.resizeSidebar,
      signal: ac.signal,
    }),
  );
  // Collapsed, it comes out over the page while the mouse is at the window's left edge.
  const peek = el('div', 'cl-peek');
  const unpeek = () => root.classList.remove('cl-peeked');
  peek.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') root.classList.add('cl-peeked');
  });
  // It goes once the mouse is right of it, however it got there (one quick move can skip the
  // sidebar, so it never sees the mouse leave), or out of the window.
  root.addEventListener(
    'pointermove',
    (e) => {
      if (root.classList.contains('cl-peeked') && e.clientX > side.getBoundingClientRect().right)
        unpeek();
    },
    { signal: ac.signal },
  );
  root.addEventListener('pointerleave', unpeek, { signal: ac.signal });
  shut.addEventListener('click', unpeek);
  root.append(peek);

  const refreshSend = composer({
    form,
    input: ta,
    max: 240,
    ctl,
    paint(mode) {
      send.innerHTML = mode === 'stop' ? I.stop : mode === 'send' ? I.up : I.wave + I.chev;
      send.className = `cl-send ${mode}`;
      send.setAttribute(
        'aria-label',
        mode === 'stop' ? W.stop : mode === 'send' ? W.send : W.voice,
      );
    },
  });

  const view = pin(scroll);
  const marks = turnMarks(col);
  let turn = 0;
  let block: HTMLDivElement | null = null;
  let headText: HTMLSpanElement | null = null;
  let body: HTMLDivElement | null = null;
  let bodyView: ReturnType<typeof pin> | null = null;
  let answer: HTMLDivElement | null = null;
  let draft: ReturnType<typeof retractable> | null = null;
  let live: HTMLDivElement | null = null;
  let shown = '';
  let status = '';
  let titled = false;
  const setHead = (text: string, active: boolean) => {
    const key = `${text}|${active}`;
    if (key === shown || !headText) return;
    shown = key;
    headText.textContent = text;
    headText.classList.toggle('cl-shimmer', active);
  };
  const toolRow = (svg: string, a: string, b: string, c: string) => {
    const r = el('div', 'cl-tool');
    r.append(icon(svg, 'cl-tico'), el('span', 'a', a));
    if (b) r.append(el('span', 'b', b));
    if (c) r.append(el('span', 'c', c));
    return r;
  };

  return {
    refreshSend,
    user(text) {
      root.classList.remove('cl-home');
      if (!titled) {
        titled = true;
        title.textContent = clip(text, 24);
        ta.placeholder = W.reply;
      }
      const r = el('div', 'cl-user');
      r.append(el('div', 'cl-bubble', text));
      col.append(r);
      marks.message(r);
      view.jump();
    },
    reply(texts) {
      const msg = el('div', 'cl-msg');
      const said = el('div', 'cl-answer reply');
      said.append(...paragraphs(texts));
      msg.append(said);
      col.append(msg);
      view.jump();
    },
    cut: marks.cut,
    begin(k) {
      turn = k;
      marks.begin(k);
      const msg = el('div', 'cl-msg');
      const b = el('div', 'cl-think open');
      const head = el('button', 'cl-thead');
      head.type = 'button';
      headText = el('span', 'cl-ttext');
      head.append(icon(I.clock, 'cl-tclock'), headText, icon(I.chev, 'cl-tchev'));
      head.onclick = () => b.classList.toggle('open');
      body = el('div', 'cl-tbody');
      bodyView = pin(body);
      b.append(head, body);
      answer = el('div', 'cl-answer');
      draft = retractable(answer, 'cl-answer');
      live = spark('cl-live');
      msg.append(b, answer, live);
      col.append(msg);
      block = b;
      shown = '';
      status = '';
      setHead(W.thinking, true);
      // Only the spark until the thinking starts.
      b.hidden = true;
      view.stick();
    },
    think() {
      if (block) block.hidden = false;
    },
    head(_ms, now, running) {
      if (!running) return;
      if (now) status = now;
      setHead(now || W.thinking, true);
    },
    step(r, replay) {
      const cues: Cue[] = [];
      if (!body) return cues;
      if (r.notice) body.append(el('div', 'cl-notice', r.notice));
      const para = el('p');
      body.append(para);
      cues.push({ node: para, text: r.text });
      for (const t of r.tools || [])
        cues.push(
          part(
            body,
            toolRow(I.globe, t.label, t.arg || '', t.out ? (t.out.split('\n')[0] ?? '') : ''),
            'tool',
          ),
        );
      if (r.glitch) cues.push(part(body, el('div', 'cl-glitch', r.glitch.text)));
      if (r.draft != null && draft) cues.push(draft.write(r.draft, replay));
      return cues;
    },
    fold(n) {
      if (!body) return;
      body.innerHTML = '';
      body.append(el('div', 'cl-notice', W.folded(n)));
    },
    stopped(answers) {
      if (!block || !answer || !draft || !body) return;
      draft.reset();
      setHead(status || W.stopped, false);
      live?.remove();
      answer.className = 'cl-answer stopped';
      answer.textContent = W.interrupted;
      const k = turn;
      const steps = body;
      const a = el('div', 'cl-msgacts');
      const again = btn('cl-ib s', null, I.retry, W.retry);
      again.onclick = () => ctl.retry(k);
      a.append(
        copyButton(root, 'cl-ib s', I.copy, () => plainText(steps)),
        again,
      );
      if (answers) a.append(answerPager('cl-ib s', k, answers, ctl));
      block.parentNode?.append(a);
      view.stick();
    },
    stick() {
      bodyView?.stick();
      view.stick();
    },
    sessions(list) {
      recents.replaceChildren();
      if (!list.length) return;
      recents.append(btn('cl-nav head', W.recents, I.clock));
      const rows = list.map((item) => sessionRow(root, 'cl-chat', item, ctl));
      recents.append(...rows.slice(0, RECENT));
      if (rows.length > RECENT) {
        const all = el('div', 'cl-chat all', W.viewAll);
        all.onclick = () => all.replaceWith(...rows.slice(RECENT));
        recents.append(all);
      }
      const current = list.find((item) => item.current);
      if (current && titled) title.textContent = clip(current.title, 24);
    },
    model(next) {
      model = next;
      (modelBtn.querySelector('.lbl') as HTMLElement).textContent = next.label;
    },
    unsaved() {
      unsavedBanner(scroll, '对话');
    },
    dispose() {
      ac.abort();
    },
  };
};
