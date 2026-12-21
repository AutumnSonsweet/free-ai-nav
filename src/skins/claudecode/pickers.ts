// The pickers: /model, /effort and /theme.
import { btn, el } from '../../chat/kit.ts';
import { badgeIn, type Model } from '../../data/models.ts';
import { type Dialog, dim, gap, menu, panel } from './screen.ts';
import { EFFORTS, type Effort, THEMES, type Theme, USUAL } from './state.ts';
import type { Term } from './term.ts';
import { T } from './text.ts';

const MARKS: Readonly<Record<Effort, string>> = {
  low: '○',
  medium: '◐',
  high: '●',
  xhigh: '◉',
  max: '◈',
};

/** The level `step` away, kept within the ends. */
const moved = (level: Effort, step: number): Effort =>
  EFFORTS[Math.max(0, Math.min(EFFORTS.length - 1, EFFORTS.indexOf(level) + step))] ?? level;

/**
 * The model a word after /model stands for: a label, an API name, or a family (the newest one out
 * for `opus`, not one still in preview).
 */
export function modelNamed(models: readonly Model[], word: string, usual: Model): Model | null {
  const plain = (s: string) =>
    s
      .toLowerCase()
      .replace(/^claude[ -]/, '')
      .replace(/[ .-]+/g, '-');
  const w = plain(word.trim());
  if (!w) return null;
  if (w === 'default') return usual;
  if (w === 'best') return models[0] ?? null;
  return (
    models.find((m) => plain(m.label) === w) ??
    models.find((m) => !m.badge && plain(m.label).startsWith(`${w}-`)) ??
    null
  );
}

/** Switches the model, for this session or as the default too. */
export function setModel(t: Term, model: Model, keep: boolean) {
  t.ctl.pickModel(model.label);
  if (keep) t.state.set({ model: model.label });
  t.look();
}

export function modelPicker(t: Term): Dialog {
  const was = t.model();
  let effort = t.state.effort;
  const level = el('div', 'cc-level');
  const showLevel = () => {
    level.replaceChildren(
      el('span', 'cc-claude', `${MARKS[effort]} `),
      T.model.effort(effort, effort === USUAL),
      el('span', 'cc-dim', ` ←/→ ${T.keys.adjust}`),
    );
  };
  const adjust = (step: number) => {
    effort = moved(effort, step);
    showLevel();
  };
  const choose = (model: Model, keep: boolean) => {
    const changed = effort !== t.state.effort;
    if (changed) t.state.setEffort(effort, keep);
    if (model !== was || keep) setModel(t, model, keep);
    t.look();
    t.screen.close();
    t.answer(
      model === was && !changed && !keep
        ? T.model.kept(model.label)
        : T.model.set(model.label, changed ? effort : '', keep),
    );
  };
  const wide = Math.max(...t.models.map((m) => m.label.length));
  const list = menu<Model>({
    rows: () => t.models,
    on: was,
    numbered: true,
    show: (m) => [
      m.label.padEnd(wide),
      el('span', 'cc-ok', m === was ? ' ✔ ' : '   '),
      el(
        'span',
        'cc-dim',
        m.badge ? badgeIn(m.badge, 'en') : (T.model.lines[m.label.split(' ')[0] ?? ''] ?? ''),
      ),
    ],
    pick: (m) => choose(m, true),
  });
  showLevel();
  return {
    node: panel(T.model.title, dim(T.model.about), gap(), list.node, gap(), level),
    tips: () => [
      ['Enter', T.model.asDefault, 'enter'],
      ['s', T.model.once, 's'],
      ['←', T.keys.less, 'left'],
      ['→', T.keys.more, 'right'],
      ['Esc', T.keys.cancel, 'esc'],
    ],
    key(key) {
      if (key === 'left' || key === 'right') adjust(key === 'left' ? -1 : 1);
      else if (key === 's' && list.at) choose(list.at, false);
      else if (key === 'esc') {
        t.screen.close();
        t.answer(T.model.kept(was.label));
      } else return list.key(key);
      return true;
    },
  };
}

/** Sets the effort and says so. */
export function setEffort(t: Term, level: Effort, keep: boolean) {
  const kept = t.state.setEffort(level, keep);
  t.look();
  t.answer(T.effort.set(level, T.effort.lines[level], kept));
}

export function effortPicker(t: Term): Dialog {
  const was = t.state.effort;
  let level = was;
  const slider = el('div', 'cc-slider');
  const line = el('div', 'cc-dim');
  const show = () => {
    slider.replaceChildren(
      ...EFFORTS.map((e) => {
        const b = btn(e === level ? 'cc-stop on' : 'cc-stop');
        b.append(el('span', null, e === level ? '▲' : '─'), el('span', null, e));
        b.onclick = () => {
          level = e;
          show();
        };
        return b;
      }),
    );
    line.textContent = T.effort.lines[level];
  };
  const choose = (keep: boolean) => {
    t.screen.close();
    setEffort(t, level, keep);
  };
  show();
  const ends = el('div', 'cc-ends cc-dim');
  ends.append(el('span', null, T.effort.faster), el('span', null, T.effort.smarter));
  return {
    node: panel(T.effort.title, gap(), ends, slider, gap(), line),
    tips: () => [
      ['←', T.keys.less, 'left'],
      ['→', T.keys.more, 'right'],
      ['Enter', T.keys.confirm, 'enter'],
      ['s', T.effort.once, 's'],
      ['Esc', T.keys.cancel, 'esc'],
    ],
    key(key) {
      if (key === 'left' || key === 'right') {
        level = moved(level, key === 'left' ? -1 : 1);
        show();
      } else if (key === 'enter' || key === 's') choose(key === 'enter');
      else if (key === 'esc') {
        t.screen.close();
        t.answer(T.effort.kept(was));
      } else return false;
      return true;
    },
  };
}

export function themePicker(t: Term): Dialog {
  const was = t.state.saved.theme;
  /** Shows the page in a theme, as a look ahead or for good. */
  const wear = (theme: Theme) => {
    t.state.set({ theme });
    t.look();
  };
  const list = menu<Theme>({
    rows: () => THEMES,
    on: was,
    numbered: true,
    show: (theme) => [T.theme.names[theme], el('span', 'cc-ok', theme === was ? ' ✔' : '')],
    moved: wear,
    pick(theme) {
      wear(theme);
      t.screen.close();
      t.answer(T.theme.set(T.theme.names[theme]));
    },
  });
  const sample = el('div', 'cc-sample');
  T.theme.sample.forEach(([mark = '', code = ''], i) => {
    const cls = mark === '-' ? 'cc-minus' : mark === '+' ? 'cc-plus' : '';
    sample.append(el('div', cls, ` ${[1, 2, 2, 3][i]} ${mark}${code}`));
  });
  return {
    node: panel(T.theme.title, gap(), dim(T.theme.ask), gap(), list.node, gap(), sample),
    tips: () => [
      ['Enter', T.keys.select, 'enter'],
      ['Esc', T.keys.cancel, 'esc'],
    ],
    key(key) {
      if (key !== 'esc') return list.key(key);
      wear(was);
      t.screen.close();
      t.answer(T.theme.dismissed);
      return true;
    },
  };
}
