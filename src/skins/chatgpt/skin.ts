// ChatGPT. The empty page and the 持续 (Persistent) slider follow the 2026-12 screenshots; the
// “思考了 … ›” line and the activity panel on the right follow the 2026 app: no time while it
// thinks, “活动 · 57s” once it has stopped.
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
  shortDur,
  sidebar,
  turnMarks,
  unsavedBanner,
} from '../../chat/kit.ts';
import { openSearch, searchKey } from '../../chat/search.ts';
import type { Cue, Skin } from '../../chat/skin.ts';
import { CW } from '../../chat/words.ts';
import type { ChatGptRender } from '../../personas/chatgpt.ts';
import { W } from './words.ts';
import './style.css';

/** From this width the activity panel opens by itself; narrower, as on a phone, it takes a tap. */
const PANEL_BY_ITSELF = '(min-width: 768px)';

const S = (d: string, w = 20) =>
  `<svg viewBox="0 0 20 20" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  right: S('<path d="M8 5.5l4.5 4.5L8 14.5"/>', 14),
  down: S('<path d="M5.5 7.75l4.5 4.5 4.5-4.5"/>', 16),
  search: S('<circle cx="9" cy="9" r="5.5"/><path d="M13.200 13.200L17 17"/>'),
  panel: S('<rect x="2.500" y="3.500" width="15" height="13" rx="3"/><path d="M7.500 3.500v13"/>'),
  edit: S(
    '<path d="M10 4H6.500A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16h7a2.500 2.500 0 0 0 2.500-2.500V10"/><path d="M8.500 11.500l.5-2.500 6.300-6.300a1.200 1.200 0 0 1 1.700 1.700L10.700 10.700z"/>',
  ),
  lib: S(
    '<rect x="6.500" y="3" width="10" height="11.500" rx="2"/><path d="M13.500 14.500V15a2 2 0 0 1-2 2H5.500a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1"/>',
  ),
  grid: S(
    '<circle cx="6" cy="6" r="2.200"/><circle cx="14" cy="6" r="2.200"/><circle cx="6" cy="14" r="2.200"/><circle cx="14" cy="14" r="2.200"/>',
  ),
  plus: S('<path d="M10 4v12M4 10h12"/>', 22),
  mic: S(
    '<rect x="7.500" y="2.500" width="5" height="9" rx="2.500"/><path d="M4.800 9.500a5.200 5.200 0 0 0 10.400 0M10 14.700V17.500"/>',
  ),
  wave: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8.500v3M7 6v8M10 3.500v13M13 6v8M16 8.500v3"/></svg>',
  up: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16V4.500M5 9l5-5 5 5"/></svg>',
  stop: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor"><rect x="5.500" y="5.500" width="9" height="9" rx="2"/></svg>',
  share: S(
    '<path d="M10 12.500V3.500M6.500 6.500l3.500-3.500 3.500 3.500M4 11v3.500a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V11"/>',
    18,
  ),
  dots: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor"><circle cx="4.500" cy="10" r="1.400"/><circle cx="10" cy="10" r="1.400"/><circle cx="15.500" cy="10" r="1.400"/></svg>',
  close: S('<path d="M5 5l10 10M15 5L5 15"/>', 18),
  bubble: S(
    '<path d="M10 3.500c3.900 0 7 2.700 7 6s-3.100 6-7 6c-.900 0-1.800-.100-2.600-.400L4 16.500l.900-3.100C3.700 12.300 3 10.900 3 9.500c0-3.300 3.100-6 7-6z"/>',
    18,
  ),
  bolt: S('<path d="M11 2.500L4.500 11.500h4.500l-1 6 6.500-9H10z"/>', 16),
  reset: S('<path d="M4 10a6 6 0 1 0 2-4.500M4 4v3.500h3.500"/>', 16),
  think: S(
    '<circle cx="10" cy="10" r="2"/><path d="M10 3.500v2M10 14.500v2M3.500 10h2M14.500 10h2"/>',
    14,
  ),
  globe: S(
    '<circle cx="10" cy="10" r="6.500"/><path d="M3.500 10h13M10 3.500c2 2 2 11 0 13M10 3.500c-2 2-2 11 0 13"/>',
    14,
  ),
  code: S('<path d="M7.500 6.500L4 10l3.500 3.500M12.500 6.500L16 10l-3.500 3.500"/>', 14),
  file: S('<path d="M6 3.500h5.500L15 7v9.500H6z"/><path d="M11.500 3.500V7H15"/>', 14),
  copy: S(
    '<rect x="7" y="7" width="9.500" height="9.500" rx="2.500"/><path d="M13 7V5.500a2 2 0 0 0-2-2H5.500a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7"/>',
    18,
  ),
  retry: S(
    '<path d="M4.500 8a6 6 0 0 1 10.800-2M15.500 12a6 6 0 0 1-10.800 2M15.500 3v3h-3M4.500 17v-3h3"/>',
    18,
  ),
  thumb: S(
    '<path d="M6.500 9.500L9.500 3.500a1.800 1.800 0 0 1 1.800 2.100L10.900 8h3.900a1.600 1.600 0 0 1 1.600 1.900l-1 5.200a1.800 1.800 0 0 1-1.800 1.400H6.500zM6.500 9.500H4.500a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h2"/>',
    18,
  ),
  speaker: S(
    '<path d="M4 8v4h3l4 3.500v-11L7 8zM13.500 7.500a3.500 3.500 0 0 1 0 5M15.500 5.500a6.500 6.500 0 0 1 0 9"/>',
    18,
  ),
};
const TOOL_ICON: Record<string, string> = { 已搜索: I.globe, 已编写: I.file };
interface Turn {
  /** Its steps, shown in the panel while this turn is picked. */
  steps: HTMLDivElement;
  title: string;
}

export const chatgptSkin: Skin<ChatGptRender> = (root, p, ctl, options) => {
  // 聊天 or 工作, as it was before a new chat on the same page.
  let work = root.classList.contains('gpt-work');
  root.className = 'app gpt gpt-home';
  root.innerHTML = '';
  const ac = new AbortController();
  let model = options.model;

  // ---- Sidebar ----
  const side = el('aside', 'gpt-side');
  const top = el('div', 'gpt-stop');
  const tools = el('div', 'gpt-stools');
  // Named as on chatgpt.com.
  const shut = btn('gpt-ib', null, I.panel, W.closeSidebar);
  const find = btn('gpt-ib', null, I.search, W.search);
  const search = () =>
    openSearch(root, ctl, {
      cls: 'gpt-sd',
      placeholder: W.searchChats,
      none: W.noResults,
      search: I.search,
      chat: I.bubble,
      close: I.close,
      fresh: { label: W.newChat, svg: I.edit },
      groups: true,
    });
  find.onclick = search;
  tools.append(find, shut);
  // The name and a down arrow at the top left of the sidebar, as on chatgpt.com, where it opens a
  // menu of modes; here it goes home, as the other pages' names do.
  top.append(
    homeLink('gpt-brand', el('span', 'gpt-name', 'ChatGPT'), icon(I.down, 'gpt-caret')),
    tools,
  );
  const navs = el('div', 'gpt-navs');
  const nb = btn('gpt-nav cur', W.newChat, I.edit);
  nb.onclick = () => ctl.fresh();
  navs.append(nb, btn('gpt-nav', W.library, I.lib), btn('gpt-nav', W.more, I.grid));
  const recents = el('div', 'gpt-recents');
  const me = el('div', 'gpt-me');
  const who = el('div', 'gpt-who');
  who.append(el('div', 'n', ACCOUNT.name), el('div', 's', ACCOUNT.plan.chatgpt));
  me.append(el('div', 'gpt-avatar', ACCOUNT.initial), who);
  me.onclick = () => popMenu(root, me, [clearAllItem(ctl, W.deleteAll)]);
  side.append(top, navs, recents, me);

  // ---- Main ----
  const main = el('main', 'gpt-main');
  const bar = el('div', 'gpt-bar');
  // Where the sidebar is collapsed or a drawer: open it, or start a new chat.
  const lead = el('div', 'gpt-lead');
  const openSide = btn('gpt-ib', null, I.panel, W.openSidebar);
  const fresh = btn('gpt-ib', null, I.edit, W.newChat);
  fresh.onclick = () => ctl.fresh();
  lead.append(openSide, fresh);
  const tabs = el('div', 'gpt-tabs');
  const tChat = btn('on', W.chat, null);
  const tWork = btn('', W.work, null);
  tabs.append(tChat, tWork);
  const acts = el('div', 'gpt-acts');
  acts.append(btn('gpt-ib share', null, I.share, W.share), btn('gpt-ib', null, I.dots, W.options));
  bar.append(lead, tabs, acts);
  const body = el('div', 'gpt-body');
  const center = el('div', 'gpt-center');
  const scroll = el('div', 'gpt-scroll');
  const col = el('div', 'gpt-col');
  scroll.append(col);
  const hero = el('h1', 'gpt-hero', W.hero);

  const inputc = el('div', 'gpt-inputc');
  const form = el('form', 'gpt-input');
  const ta = el('textarea');
  ta.rows = 1;
  ta.placeholder = p.placeholder;
  const row = el('div', 'gpt-frow');
  // The model and its level, as chatgpt.com writes them on this button: “GPT-6.2 Sol 中”.
  const effort = btn('gpt-effort', null, null, W.pickModel);
  effort.removeAttribute('title');
  const effortName = el('span', null, model.label);
  effort.append(effortName, el('span', 'lv', p.effort));
  const mic = btn('gpt-ib', null, I.mic, W.dictate);
  const send = el('button', 'gpt-send');
  send.type = 'submit';
  row.append(
    btn('gpt-ib plus', null, I.plus, W.addFiles),
    el('span', 'gpt-gap'),
    effort,
    mic,
    send,
  );
  form.append(ta, row);
  // The effort popover: the slider is locked on its last stop.
  const pop = el('div', 'gpt-pop');
  const ph = el('div', 'gpt-poph');
  const pt = el('div', 'gpt-popt');
  const pm = btn('m', null, null);
  pm.append(model.label, icon(I.right));
  pm.onclick = () => popMenu(root, pm, modelItems(options.models, model, ctl));
  pt.append(el('div', 'e', p.effort), pm);
  ph.append(icon(I.bolt), pt, icon(I.reset));
  const track = el('div', 'gpt-track');
  track.append(el('i', null, '∞'));
  const locked = el('div', 'gpt-locked', W.locked);
  pop.append(ph, track, locked);
  track.onclick = () => {
    track.classList.remove('nudge');
    void track.offsetWidth;
    track.classList.add('nudge');
    pop.classList.add('told');
  };
  effort.onclick = (e) => {
    e.stopPropagation();
    pop.classList.toggle('open');
  };
  root.addEventListener(
    'click',
    (e) => {
      if (!pop.contains(e.target as Node)) pop.classList.remove('open');
    },
    { signal: ac.signal },
  );
  inputc.append(form, pop);
  const foot = el('div', 'gpt-foot', p.footer);
  center.append(scroll, hero, inputc, foot);

  // ---- The activity panel on the right ----
  const panel = el('aside', 'gpt-panel');
  const phd = el('div', 'gpt-phd');
  const ptitle = el('span', 'gpt-ptitle');
  const pclose = named(btn('gpt-ib', null, I.close), W.close);
  phd.append(ptitle, pclose);
  const pscroll = el('div', 'gpt-pscroll');
  panel.append(phd, pscroll);
  body.append(center, panel);
  main.append(bar, body);
  root.append(side, main);
  // As on chatgpt.com: the sidebar is a drawer below 768 wide; wider, its edge drags it from 240 to
  // 520 wide, leaving the page at least 320. The panel's bounds are this site's own.
  const drawer = sidebar(root, side, '(max-width: 767px)', ac.signal);
  side.append(
    resizer({
      root,
      panel: side,
      edge: 'right',
      prop: '--gpt-side-w',
      span: { min: 240, max: () => Math.min(520, innerWidth - 320), start: 340 },
      key: 'free-ai-nav:chatgpt:side',
      label: W.resizeSidebar,
      signal: ac.signal,
    }),
  );
  panel.append(
    resizer({
      root,
      panel,
      edge: 'left',
      prop: '--gpt-panel-w',
      span: { min: 280, max: () => Math.min(560, body.clientWidth - 320), start: 322 },
      key: 'free-ai-nav:chatgpt:panel',
      label: W.resizePanel,
      signal: ac.signal,
    }),
  );
  searchKey(search, ac.signal);
  shut.onclick = drawer.toggle;
  openSide.onclick = drawer.toggle;
  // Over a narrow window the panel lies over the conversation, down to the top of the input.
  const under = () => {
    const below = body.getBoundingClientRect().bottom - inputc.getBoundingClientRect().top;
    body.style.setProperty('--gpt-under', `${Math.max(0, Math.round(below) + 8)}px`);
  };
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(under);
  ro?.observe(body);
  ro?.observe(inputc);

  // 聊天 and 工作 offer the same models; only the page's looks and its prompt differ.
  const showMode = () => {
    tChat.classList.toggle('on', !work);
    tWork.classList.toggle('on', work);
    root.classList.toggle('gpt-work', work);
    hero.textContent = work ? W.heroWork : W.hero;
    ta.placeholder = work ? W.placeholderWork : p.placeholder;
  };
  const setMode = (on: boolean) => {
    work = on;
    showMode();
  };
  tChat.onclick = () => setMode(false);
  tWork.onclick = () => setMode(true);
  showMode();

  const refreshSend = composer({
    form,
    input: ta,
    max: 200,
    ctl,
    paint(mode) {
      send.innerHTML = mode === 'stop' ? I.stop : mode === 'send' ? I.up : I.wave;
      send.setAttribute(
        'aria-label',
        mode === 'stop' ? W.stop : mode === 'send' ? W.send : W.voice,
      );
    },
  });

  const view = pin(scroll);
  const pview = pin(pscroll);
  const openPanel = (on: boolean) => {
    root.classList.toggle('gpt-panel-open', on);
    if (on) {
      under();
      pview.jump();
    }
  };
  pclose.onclick = () => openPanel(false);

  // Each turn keeps its own steps; the panel shows the one whose line was clicked last.
  const turns: Turn[] = [];
  let shown = -1;
  const showTurn = (k: number) => {
    const t = turns[k];
    if (!t) return;
    shown = k;
    pscroll.replaceChildren(t.steps);
    ptitle.textContent = t.title;
    pview.jump();
  };

  const marks = turnMarks(col);
  let turn = 0;
  let line: HTMLButtonElement | null = null;
  let lineText: HTMLSpanElement | null = null;
  let dot: HTMLDivElement | null = null;
  /** Whether this turn has shown no step yet. */
  let blank = true;
  let draft: ReturnType<typeof retractable> | null = null;
  let elapsed = 0;
  let shownLine = '';
  let answeredAt: number | null = null;
  const setLine = (text: string, active: boolean) => {
    const key = `${text}|${active}`;
    if (key === shownLine || !lineText) return;
    shownLine = key;
    lineText.textContent = text;
    lineText.classList.toggle('gpt-shimmer', active);
  };

  return {
    refreshSend,
    user(text) {
      root.classList.remove('gpt-home');
      const r = el('div', 'gpt-user');
      r.append(el('div', 'gpt-bubble', text));
      const ua = el('div', 'gpt-uacts');
      ua.append(copyButton(root, 'gpt-ib s', I.copy, () => text, W.copyMessage));
      col.append(r, ua);
      marks.message(r);
      view.jump();
    },
    reply(texts) {
      const msg = el('div', 'gpt-msg');
      const said = el('div', 'gpt-answer reply');
      said.append(...paragraphs(texts));
      msg.append(said);
      col.append(msg);
      view.jump();
    },
    cut(k) {
      marks.cut(k);
      turns.length = Math.min(turns.length, k);
      if (shown < k) return;
      shown = -1;
      pscroll.replaceChildren();
    },
    begin(k) {
      turn = k;
      marks.begin(k);
      const msg = el('div', 'gpt-msg');
      line = el('button', 'gpt-line');
      line.type = 'button';
      lineText = el('span');
      line.append(lineText, icon(I.right, 'gpt-linechev'));
      line.onclick = () => {
        const open = root.classList.contains('gpt-panel-open');
        if (open && shown === k) openPanel(false);
        else {
          showTurn(k);
          openPanel(true);
        }
      };
      const answer = el('div', 'gpt-answer');
      msg.append(line, answer);
      col.append(msg);
      draft = retractable(answer, 'gpt-answer', {
        came: () => {
          answeredAt = elapsed;
        },
        gone: () => {
          answeredAt = null;
        },
      });
      turns[k] = { steps: el('div', 'gpt-turn'), title: W.activity };
      shownLine = '';
      answeredAt = null;
      setLine(W.thinking, true);
      // The site's pulsing dot, until the thinking starts.
      line.hidden = true;
      dot = el('div', 'gpt-dot');
      msg.prepend(dot);
      blank = true;
      view.stick();
    },
    think() {
      if (!line || !dot) return;
      dot.remove();
      line.hidden = false;
    },
    head(ms, status, running) {
      elapsed = ms;
      if (!running) return;
      if (answeredAt != null) setLine(W.thoughtFor(shortDur(answeredAt)), false);
      else setLine(status || W.thinking, true);
    },
    step(r, replay) {
      const cues: Cue[] = [];
      const steps = turns[turn]?.steps;
      if (!steps) return cues;
      if (blank) {
        blank = false;
        showTurn(turn);
        // The real page opens the panel on a click; here a window wider than a phone opens it,
        // or the page would show one line and nothing else.
        if (matchMedia(PANEL_BY_ITSELF).matches) openPanel(true);
      }
      const st = el('div', 'gpt-step');
      st.append(icon(I.think, 'gpt-sico'));
      const sb = el('div', 'gpt-sbody');
      if (r.title) sb.append(el('div', 'gpt-stitle', r.title));
      const para = el('p');
      sb.append(para);
      cues.push({ node: para, text: r.text });
      st.append(sb);
      steps.append(st);
      for (const t of r.tools || []) {
        const tr = el('div', 'gpt-step tool');
        tr.append(icon(TOOL_ICON[t.label] || I.code, 'gpt-sico'));
        const tb = el('div', 'gpt-sbody');
        tb.append(el('div', 'gpt-ttitle', t.arg ? `${t.label} ${t.arg}` : t.label));
        cues.push(part(steps, tr));
        if (t.out) {
          const card = el('div', 'gpt-card');
          tb.append(card);
          cues.push(part(card, el('code', 'o', t.out), 'tool'));
        }
        tr.append(tb);
      }
      if (r.glitch) {
        const g = el('div', 'gpt-step glitch');
        g.append(el('span', 'gpt-sico'), el('div', 'gpt-sbody', r.glitch.text));
        cues.push(part(steps, g));
      }
      if (r.draft != null && draft) cues.push(draft.write(r.draft, replay));
      return cues;
    },
    fold(n, ms) {
      turns[turn]?.steps.replaceChildren(el('div', 'gpt-fold', W.folded(n, CW.dur(ms))));
    },
    stopped(answers) {
      const t = turns[turn];
      if (!line || !draft || !t) return;
      draft.reset();
      answeredAt = null;
      setLine(W.stopped, false);
      t.title = `${W.activity} · ${shortDur(elapsed)}`;
      if (shown === turn) ptitle.textContent = t.title;
      const k = turn;
      const a = el('div', 'gpt-msgacts');
      const again = btn('gpt-ib s', null, I.retry, W.retry);
      again.onclick = () => ctl.retry(k);
      // As under a reply on chatgpt.com: copy, feedback, read aloud, more; the last three do nothing here.
      a.append(
        copyButton(root, 'gpt-ib s', I.copy, () => plainText(t.steps)),
        btn('gpt-ib s', null, I.thumb, W.feedback),
        btn('gpt-ib s', null, I.speaker, W.readAloud),
        again,
        btn('gpt-ib s', null, I.dots, W.moreActions),
      );
      if (answers) a.prepend(answerPager('gpt-ib s', k, answers, ctl));
      line.parentNode?.append(a);
      view.stick();
    },
    stick() {
      view.stick();
      pview.stick();
    },
    sessions(list) {
      // “新聊天” is marked while the page holds a new chat, as on the real page.
      nb.classList.toggle('cur', !list.some((item) => item.current));
      recents.replaceChildren();
      if (list.length) recents.append(el('div', 'gpt-sec', W.recents));
      for (const item of list) recents.append(sessionRow(root, 'gpt-chat', item, ctl));
    },
    model(next) {
      model = next;
      (pm.firstChild as Text).data = next.label;
      effortName.textContent = next.label;
    },
    unsaved() {
      unsavedBanner(body, '聊天');
    },
    dispose() {
      ac.abort();
      ro?.disconnect();
    },
  };
};
