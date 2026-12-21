// DeepSeek. Structure, sizes, colours and wording follow deepseek-ai/chat-demo (MIT): Sider,
// SessionView, Welcome, ChatInput, UserMessage, ReplyArea, and on a narrow window MobileHeader
// with the sidebar as a drawer; the sidebar's groups follow its sessionGroups.ts.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import whaleIcon from '@lobehub/icons-static-svg/icons/deepseek-color.svg';
import {
  answerPager,
  btn,
  clearAllItem,
  composer,
  copyButton,
  el,
  homeLink,
  icon,
  named,
  paragraphs,
  pin,
  plainText,
  popMenu,
  retractable,
  sessionRow,
  sidebar,
  turnMarks,
  unsavedBanner,
} from '../../chat/kit.ts';
import type { Cue, Skin } from '../../chat/skin.ts';
import { clip } from '../../engine/text.ts';
import type { DeepSeekRender } from '../../personas/deepseek.ts';
import { DS_ICONS as I } from './icons.ts';
import './style.css';
import { W } from './words.ts';

const DAY = 86_400_000;

/** 今天 / 昨天 / 7 天内 / 30 天内, then by month, as chat-demo groups them. */
function groupOf(updatedAt: number, now: number): string {
  const d = new Date(updatedAt);
  const diff = Math.floor((now - new Date(updatedAt).setHours(0, 0, 0, 0)) / DAY);
  return W.group(diff) || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const deepseekSkin: Skin<DeepSeekRender> = (root, p, ctl) => {
  root.className = 'app ds ds-home';
  root.innerHTML = '';
  const ac = new AbortController();

  // ---- Sidebar ----
  const sider = el('aside', 'ds-sider');
  const top = el('div', 'ds-top');
  const whale = el('img');
  whale.src = whaleIcon;
  whale.alt = '';
  const shut = btn('ds-ib', null, I.panel16, W.closeSidebar);
  top.append(homeLink('ds-app', whale, 'deepseek'), shut);
  const nb = btn('ds-new', W.newChat, I.newChat);
  nb.onclick = () => ctl.fresh();
  const list = el('div', 'ds-list');
  const bottom = el('div', 'ds-bottom');
  const settings = btn('ds-settings', W.settings, I.settings16);
  settings.onclick = () => popMenu(root, settings, [clearAllItem(ctl)]);
  bottom.append(settings);
  sider.append(top, nb, list, bottom);

  // ---- Main ----
  const main = el('main', 'ds-main');
  const header = el('div', 'ds-header');
  const title = el('div', 'ds-title', W.untitled);
  // MobileHeader, and CollapsedSider's two buttons on a wide window.
  const openSide = btn('ds-ib ds-open', null, I.panel16, W.openSidebar);
  const fresh = btn('ds-ib ds-fresh', null, I.newChat, W.newChat);
  fresh.onclick = () => ctl.fresh();
  header.append(openSide, title, fresh);
  const scroll = el('div', 'ds-scroll');
  const col = el('div', 'ds-col');
  scroll.append(col);
  // As on chat.deepseek.com: the whale, then the words.
  const greet = el('div', 'ds-greet');
  const greetWhale = el('img');
  greetWhale.src = whaleIcon;
  greetWhale.alt = '';
  greet.append(greetWhale, el('span', null, W.greet));

  const inputc = el('div', 'ds-inputc');
  const form = el('form', 'ds-input');
  const ta = el('textarea');
  ta.rows = 2;
  ta.placeholder = p.placeholder;
  const row = el('div', 'ds-frow');
  const toggles = el('div', 'ds-toggles');
  const think = btn('ds-toggle on', W.deepThink, I.think14);
  think.title = W.deepThinkTip;
  const search = btn('ds-toggle', W.search, I.globe14);
  search.title = W.searchTip;
  search.onclick = () => search.classList.toggle('on');
  toggles.append(think, search);
  const right = el('div', 'ds-right');
  const send = el('button', 'ds-send');
  send.type = 'submit';
  right.append(named(btn('ds-ib', null, I.clip16), W.attach), send);
  row.append(toggles, right);
  form.append(ta, row);
  inputc.append(form, el('div', 'ds-caveat', p.footer));
  main.append(header, scroll, greet, inputc);
  root.append(sider, main);
  const drawer = sidebar(root, sider, '(max-width: 767px)', ac.signal);
  shut.onclick = drawer.toggle;
  openSide.onclick = drawer.toggle;

  const refreshSend = composer({
    form,
    input: ta,
    max: 336,
    ctl,
    paint(mode) {
      send.innerHTML = mode === 'stop' ? I.stop16 : I.send16;
      send.classList.toggle('off', mode === 'idle');
      send.setAttribute('aria-label', mode === 'stop' ? W.stop : W.send);
    },
  });

  const view = pin(scroll);
  let turn = 0;
  let area: HTMLDivElement | null = null;
  let titleIcon: HTMLSpanElement | null = null;
  let titleText: HTMLSpanElement | null = null;
  let steps: HTMLDivElement | null = null;
  let item: HTMLDivElement | null = null;
  let para: HTMLParagraphElement | null = null;
  let answer: HTMLDivElement | null = null;
  let draft: ReturnType<typeof retractable> | null = null;
  let notice: HTMLDivElement | null = null;
  let elapsed = 0;
  let shown = '';
  let answeredAt: number | null = null;
  let titled = false;
  let noticeT = 0;

  const setTitle = (text: string, active: boolean, stopped: boolean) => {
    const key = `${text}|${active}|${stopped}`;
    if (key === shown || !titleText || !titleIcon) return;
    shown = key;
    titleText.textContent = text;
    titleText.classList.toggle('ds-shimmer', active);
    titleIcon.classList.toggle('stopped', stopped);
  };
  /** The passing error notice goes, text and all, so the page reads as it will after a reload. */
  const hideNotice = () => {
    clearTimeout(noticeT);
    notice?.classList.remove('show');
    notice?.replaceChildren();
  };
  const newItem = (into: HTMLDivElement) => {
    for (const d of into.querySelectorAll('.ds-dot i')) d.classList.add('inactive');
    for (const c of into.querySelectorAll('.ds-content.last')) c.classList.remove('last');
    const next = el('div', 'ds-content last');
    const dot = el('span', 'ds-dot');
    dot.append(el('i'));
    next.append(dot);
    into.append(next);
    para = null;
    return next;
  };

  const marks = turnMarks(col);

  return {
    refreshSend,
    user(text) {
      root.classList.remove('ds-home');
      if (!titled) title.textContent = clip(text, 24);
      titled = true;
      const box = el('div', col.children.length ? 'ds-user' : 'ds-user first');
      box.append(el('div', 'ds-bubble', text));
      col.append(box);
      marks.message(box);
      view.jump();
    },
    reply(texts) {
      const msg = el('div', 'ds-msg');
      const said = el('div', 'ds-answer reply');
      said.append(...paragraphs(texts));
      msg.append(said);
      col.append(msg);
      view.jump();
    },
    cut(k) {
      marks.cut(k);
      hideNotice();
    },
    begin(k) {
      turn = k;
      marks.begin(k);
      const msg = el('div', 'ds-msg');
      const a = el('div', 'ds-area');
      const head = el('div', 'ds-areatitle');
      titleIcon = icon(I.think16, 'ds-ticon');
      titleText = el('span', 'ds-ttext');
      const chev = icon(I.down14, 'ds-chev');
      head.append(titleIcon, titleText, chev);
      steps = el('div', 'ds-steps');
      // Three dots until the first words come, as the site's loading dots.
      const dots = el('div', 'ds-loading');
      dots.append(el('i'), el('i'), el('i'));
      steps.append(dots);
      head.onclick = () => {
        const shut = a.classList.toggle('shut');
        chev.innerHTML = shut ? I.right14 : I.down14;
      };
      a.append(head, steps);
      answer = el('div', 'ds-answer');
      draft = retractable(answer, 'ds-answer', {
        // The real order: thinking ends, the title turns into “已思考（用时 N 秒）”, the answer
        // starts. Here the answer is then taken back.
        came: () => {
          answeredAt = elapsed;
        },
        gone: () => {
          answeredAt = null;
        },
      });
      notice = el('div', 'ds-notice');
      msg.append(a, answer, notice);
      col.append(msg);
      area = a;
      shown = '';
      answeredAt = null;
      item = null;
      setTitle(W.thinking, true, false);
      // Only the three dots until the thinking starts.
      head.hidden = true;
      view.stick();
    },
    think() {
      const head = titleText?.parentElement;
      if (head) head.hidden = false;
    },
    head(ms, _status, running) {
      elapsed = ms;
      if (!running) return;
      if (answeredAt != null) setTitle(W.thoughtFor(Math.round(answeredAt / 1000)), false, false);
      else setTitle(W.thinking, true, false);
    },
    step(r, replay) {
      const cues: Cue[] = [];
      if (!steps) return cues;
      steps.querySelector(':scope > .ds-loading')?.remove();
      if (r.searched) {
        const sr = el('div', 'ds-row');
        sr.append(icon(I.search16, 'ds-rowico'), el('span', null, W.searched(r.searched)));
        steps.append(sr);
        item = null;
      }
      if (!item) item = newItem(steps);
      if (!para || r.para) {
        para = el('p');
        item.append(para);
      }
      const span = el('span');
      para.append(span);
      cues.push({ node: span, text: r.text });
      if (r.draft != null && draft) {
        cues.push(draft.write(r.draft, replay));
        // What it thinks after taking an answer back starts a new item.
        item = null;
      }
      if (r.glitch && notice && !replay) {
        notice.replaceChildren(icon(I.warn14), el('span', null, r.glitch.text));
        notice.classList.add('show');
        clearTimeout(noticeT);
        noticeT = window.setTimeout(hideNotice, 4200);
      }
      return cues;
    },
    fold(n) {
      if (!steps) return;
      steps.innerHTML = '';
      const fr = el('div', 'ds-row');
      fr.append(el('span', null, W.folded(n)));
      steps.append(fr);
      item = null;
    },
    stopped(answers) {
      if (!area || !steps || !draft) return;
      draft.reset();
      hideNotice();
      answeredAt = null;
      setTitle(W.stopped, false, true);
      for (const d of steps.querySelectorAll('.ds-dot i')) d.classList.add('inactive');
      const k = turn;
      const thoughts = steps;
      const acts = el('div', 'ds-actions');
      const again = btn('ds-ib s', null, I.refresh16, W.regenerate);
      again.onclick = () => ctl.retry(k);
      acts.append(
        copyButton(root, 'ds-ib s', I.copy16, () => plainText(thoughts)),
        again,
      );
      if (answers) acts.prepend(answerPager('ds-ib s', k, answers, ctl));
      area.parentNode?.append(acts);
      view.stick();
    },
    stick: view.stick,
    sessions(items) {
      list.replaceChildren();
      const now = Date.now();
      let sec: HTMLDivElement | null = null;
      let label = '';
      for (const it of items) {
        const g = groupOf(it.updatedAt, now);
        if (!sec || g !== label) {
          label = g;
          sec = el('div', 'ds-sec');
          sec.append(el('div', 'ds-sech', g));
          list.append(sec);
        }
        sec.append(sessionRow(root, 'ds-item', it, ctl));
      }
      const current = items.find((it) => it.current);
      if (current && titled) title.textContent = clip(current.title, 24);
    },
    model() {},
    unsaved() {
      unsavedBanner(scroll, '对话', W.unsaved);
    },
    dispose() {
      ac.abort();
    },
  };
};
