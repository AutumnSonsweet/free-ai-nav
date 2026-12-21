// Gemini. Sizes, type, colours and wording of the empty page were measured on
// gemini.google.com/app in 2026-12 (signed out); the chat view follows public screenshots.
import '@fontsource/google-sans-flex/latin-400.css';
import '@fontsource/google-sans-flex/latin-500.css';
import sparkleIcon from '@lobehub/icons-static-svg/icons/gemini-color.svg';
import {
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
  placeholders,
  plainText,
  popMenu,
  retractable,
  sessionRow,
  sidebar,
  turnMarks,
  unsavedBanner,
} from '../../chat/kit.ts';
import type { Cue, Skin } from '../../chat/skin.ts';
import type { GeminiRender } from '../../personas/gemini.ts';
import './style.css';
import { W } from './words.ts';

const S = (d: string, w = 20) =>
  `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  panel: S('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9 4.5v15"/>'),
  edit: S(
    '<path d="M12 5H7.5A2.5 2.5 0 0 0 5 7.5v9A2.5 2.5 0 0 0 7.5 19h9a2.5 2.5 0 0 0 2.500-2.500V12"/><path d="M10 14l.6-3L18.300 3.300a1.400 1.400 0 0 1 2 2L12.600 13z"/>',
  ),
  image: S(
    '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9.5" cy="9.500" r="1.500"/><path d="M4.500 16.500l4-3.500 3.500 3 3-2.500 4.500 4"/>',
  ),
  gear: S(
    '<circle cx="12" cy="12" r="3"/><path d="M12 3.500l1.700 2.300 2.800-.4.700 2.700 2.600 1.100-1 2.700 1 2.700-2.600 1.100-.7 2.700-2.800-.4-1.700 2.300-1.700-2.300-2.800.4-.7-2.700-2.600-1.100 1-2.700-1-2.700 2.600-1.100.7-2.700 2.800.4z"/>',
  ),
  plus: S('<path d="M12 5v14M5 12h14"/>', 22),
  mic: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3z"/><path d="M17.800 11.500a.900.900 0 0 0-1.800 0 4 4 0 0 1-8 0 .900.900 0 0 0-1.800 0 5.800 5.800 0 0 0 4.900 5.700V20a.900.900 0 0 0 1.800 0v-2.800a5.800 5.800 0 0 0 4.900-5.700z"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M4.400 19.500l16-7.500-16-7.500v5.800l10 1.700-10 1.700z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6.500" y="6.500" width="11" height="11" rx="2"/></svg>',
  chev: S('<path d="M7 10l5 5 5-5"/>', 18),
  // A plain four-pointed star, not the gradient logo: whether the real chat view puts the logo
  // beside each reply is not settled.
  star: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 1.500c.500 5.800 4.700 10 10.500 10.500-5.800.500-10 4.700-10.500 10.500C11.500 16.700 7.300 12.500 1.500 12 7.300 11.500 11.500 7.300 12 1.500z"/></svg>',
  redo: S('<path d="M19 12a7 7 0 1 1-2.100-5M19 4v4h-4"/>', 20),
  copy: S(
    '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>',
    20,
  ),
};
export const geminiSkin: Skin<GeminiRender> = (root, p, ctl, options) => {
  root.className = 'app gm gm-home';
  root.innerHTML = '';
  const ac = new AbortController();
  let model = options.model;

  const side = el('aside', 'gm-side');
  const top = el('div', 'gm-top');
  const mark = el('img');
  mark.src = sparkleIcon;
  mark.alt = '';
  const shut = btn('gm-ib', null, I.panel, W.closeSidebar);
  top.append(homeLink('gm-brand', mark, 'Gemini'), shut);
  const nav = el('div', 'gm-navs');
  // Named too, for the rail, where only their icons show.
  const nb = btn('gm-nav', W.newChat, I.edit, W.newChat);
  nb.onclick = () => ctl.fresh();
  nav.append(nb, btn('gm-nav', W.images, I.image, W.images));
  const chats = el('div', 'gm-chats');
  const bottom = el('div', 'gm-bottom');
  const settings = btn('gm-nav', W.settings, I.gear, W.settings);
  settings.onclick = () => popMenu(root, settings, [clearAllItem(ctl)]);
  bottom.append(settings);
  side.append(top, nav, chats, bottom);

  const main = el('main', 'gm-main');
  const bar = el('div', 'gm-bar');
  // Where the sidebar is collapsed or a drawer: open it, or start a new chat.
  const lead = el('div', 'gm-lead');
  const openSide = btn('gm-ib', null, I.panel, W.openSidebar);
  const fresh = btn('gm-ib', null, I.edit, W.newChat);
  fresh.onclick = () => ctl.fresh();
  lead.append(openSide, fresh);
  bar.append(lead);
  const scroll = el('div', 'gm-scroll');
  const col = el('div', 'gm-col');
  scroll.append(col);
  const hello = el('h1', 'gm-hello', W.hello);
  const inputc = el('div', 'gm-inputc');
  const form = el('form', 'gm-input');
  const ta = el('textarea');
  ta.rows = 1;
  placeholders(ta, p.placeholder, W.ask, ac.signal);
  const modelBtn = btn('gm-model', model.label, null);
  modelBtn.append(icon(I.chev));
  const setTitle = () => {
    modelBtn.title = `${model.name} · ${p.effort}`;
  };
  setTitle();
  modelBtn.onclick = () => popMenu(root, modelBtn, modelItems(options.models, model, ctl));
  const send = el('button', 'gm-send');
  send.type = 'submit';
  form.append(named(btn('gm-ib plus', null, I.plus), W.addFiles), ta, modelBtn, send);
  inputc.append(form);
  const foot = el('div', 'gm-foot', p.footer);
  main.append(bar, scroll, hello, inputc, foot);
  root.append(side, main);
  // As on gemini.google.com: below 960 wide it is a 52px rail of icons that opens over the page
  // (below 768, a drawer); wider, collapsing it leaves the same rail.
  const drawer = sidebar(root, side, '(max-width: 959px)', ac.signal);
  // Its button opens the rail, and collapses it again: named for what it will do.
  const railQuery = matchMedia('(min-width: 768px) and (max-width: 959px)');
  const nameShut = () => {
    const railed = railQuery.matches
      ? !root.classList.contains('side-open')
      : root.classList.contains('side-shut');
    const name = railed ? W.openSidebar : W.closeSidebar;
    shut.title = name;
    shut.setAttribute('aria-label', name);
  };
  const classes = new MutationObserver(nameShut);
  classes.observe(root, { attributeFilter: ['class'] });
  railQuery.addEventListener('change', nameShut, { signal: ac.signal });
  nameShut();
  shut.onclick = drawer.toggle;
  openSide.onclick = drawer.toggle;

  const refreshSend = composer({
    form,
    input: ta,
    max: 200,
    ctl,
    paint(mode) {
      send.innerHTML = mode === 'stop' ? I.stop : mode === 'send' ? I.send : I.mic;
      send.className = `gm-send ${mode}`;
      send.setAttribute('aria-label', mode === 'stop' ? W.stop : mode === 'send' ? W.send : W.mic);
    },
    // Text that does not fit on one line beside the buttons gets a row of its own above them.
    layout() {
      form.classList.remove('tall');
      if (!ta.value) return;
      ta.style.height = 'auto';
      if (ta.scrollHeight > 40) form.classList.add('tall');
    },
  });

  const view = pin(scroll);
  const marks = turnMarks(col);
  let turn = 0;
  let resp: HTMLDivElement | null = null;
  let star: HTMLSpanElement | null = null;
  let label: HTMLSpanElement | null = null;
  let body: HTMLDivElement | null = null;
  let planBox: HTMLDivElement | null = null;
  /** The steps the plan has listed so far, by name. */
  let listed = new Set<string>();
  let answer: HTMLDivElement | null = null;
  let draft: ReturnType<typeof retractable> | null = null;
  let shown = '';
  const setLabel = (text: string, active: boolean) => {
    const key = `${text}|${active}`;
    if (key === shown || !label || !star) return;
    shown = key;
    label.textContent = text;
    label.classList.toggle('gm-shimmer', active);
    star.classList.toggle('spin', active);
  };

  return {
    refreshSend,
    user(text) {
      root.classList.remove('gm-home');
      const row = el('div', 'gm-user');
      row.append(el('div', 'gm-bubble', text));
      col.append(row);
      marks.message(row);
      view.jump();
    },
    reply(texts) {
      const r = el('div', 'gm-resp');
      const right = el('div', 'gm-rbody');
      const said = el('div', 'gm-answer reply');
      said.append(...paragraphs(texts));
      right.append(said);
      r.append(icon(I.star, 'gm-star'), right);
      col.append(r);
      view.jump();
    },
    cut: marks.cut,
    begin(k) {
      turn = k;
      marks.begin(k);
      const r = el('div', 'gm-resp open');
      star = icon(I.star, 'gm-star');
      const right = el('div', 'gm-rbody');
      const toggle = el('button', 'gm-toggle');
      toggle.type = 'button';
      label = el('span');
      toggle.append(label, icon(I.chev, 'gm-chev'));
      toggle.onclick = () => r.classList.toggle('open');
      body = el('div', 'gm-thoughts');
      answer = el('div', 'gm-answer');
      draft = retractable(answer, 'gm-answer');
      right.append(toggle, body, answer);
      r.append(star, right);
      col.append(r);
      resp = r;
      planBox = null;
      listed = new Set();
      shown = '';
      setLabel(W.showThinking, true);
      // Only the star until the thinking starts.
      right.hidden = true;
      view.stick();
    },
    think() {
      const right = label?.closest<HTMLElement>('.gm-rbody');
      if (right) right.hidden = false;
    },
    head(_ms, status, running) {
      if (running) setLabel(status || W.showThinking, true);
    },
    step(r, replay) {
      const cues: Cue[] = [];
      if (!body) return cues;
      if (r.plan) {
        if (!planBox) {
          planBox = el('div', 'gm-plan');
          body.append(planBox);
        }
        // A step new to the plan comes in its turn; the others are there already.
        const box = planBox;
        box.innerHTML = '';
        const add = (node: HTMLElement, fresh: boolean) => {
          if (fresh) cues.push(part(box, node));
          else box.append(node);
        };
        const { steps, from, done, total } = r.plan;
        const first = listed.size === 0;
        box.append(el('div', 'gm-plan-h', W.plan(done, total)));
        // Only the steps around the current one are listed; the plan itself keeps growing.
        const at = done - from;
        const rest = total - from - steps.length;
        if (from > 0) box.append(el('div', 'gm-plan-more', W.planDone(from)));
        steps.forEach((t, i) => {
          add(
            el('div', i < at ? 'gm-plan-i done' : i === at ? 'gm-plan-i cur' : 'gm-plan-i', t),
            !listed.has(t),
          );
          listed.add(t);
        });
        if (rest > 0) add(el('div', 'gm-plan-more', W.planRest(rest)), first);
      }
      const st = el('div', 'gm-step');
      if (r.title) st.append(el('div', 'gm-stitle', r.title));
      const para = el('p');
      st.append(para);
      cues.push({ node: para, text: r.text });
      for (const t of r.tools || []) {
        const chip = el('div', 'gm-chip');
        chip.append(el('span', null, t.label));
        if (t.arg) chip.append(el('span', 'q', t.arg));
        cues.push(part(st, chip));
        if (t.out) cues.push(part(chip, el('span', 'o', t.out), 'tool'));
      }
      if (r.glitch) cues.push(part(st, el('div', 'gm-glitch', r.glitch.text)));
      body.append(st);
      if (r.draft != null && draft) cues.push(draft.write(r.draft, replay));
      return cues;
    },
    fold(n) {
      if (!body) return;
      body.innerHTML = '';
      planBox = null;
      body.append(el('div', 'gm-fold', W.folded(n)));
    },
    stopped(answers) {
      if (!resp || !answer || !draft || !body) return;
      draft.reset();
      setLabel(W.showThinking, false);
      answer.className = 'gm-answer stopped';
      answer.textContent = W.stopped;
      const k = turn;
      const thoughts = body;
      const acts = el('div', 'gm-acts');
      const again = btn('gm-ib s', null, I.redo, W.redo);
      again.onclick = () => ctl.retry(k);
      acts.append(
        again,
        copyButton(root, 'gm-ib s', I.copy, () => plainText(thoughts)),
      );
      if (answers) acts.prepend(answerPager('gm-ib s', k, answers, ctl));
      answer.after(acts);
      view.stick();
    },
    stick: view.stick,
    sessions(list) {
      chats.replaceChildren();
      if (list.length) chats.append(el('div', 'gm-sec', W.recent));
      for (const item of list) chats.append(sessionRow(root, 'gm-chat', item, ctl));
    },
    model(next) {
      model = next;
      (modelBtn.querySelector('.lbl') as HTMLElement).textContent = next.label;
      setTitle();
    },
    unsaved() {
      unsavedBanner(scroll, '对话');
    },
    dispose() {
      ac.abort();
      classes.disconnect();
    },
  };
};
