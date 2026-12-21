// Gemini: a research plan first, a heading on every step, and a short report in the first person.
// The plan only ever gets longer.
import { saidOf, startModel } from '../data/models.ts';
import type { Beat, StepBeat } from '../engine/run.ts';
import { clip } from '../engine/text.ts';
import type { Step } from '../ways/kit.ts';
import {
  type BaseRender,
  Drafts,
  glitch,
  join,
  type Persona,
  type ToolShow,
  tidy,
  title,
  toolsOf,
  Words,
} from './common.ts';

/** The part of the research plan around the current step. */
interface PlanShow {
  steps: string[];
  /** How many steps come before these, how many are done in all, and how many there are. */
  from: number;
  done: number;
  total: number;
}

export interface GeminiRender extends BaseRender {
  title: string;
  text: string;
  plan?: PlanShow;
  tools?: ToolShow[];
}

interface Store {
  /** The headings of the last steps. */
  last: string[];
  words: Words;
  drafts: Drafts;
}

/** The plain verbs, as a research report would put them. */
const GRAND: Record<string, string> = {
  理解: '解析',
  核对: '审视',
  检查: '排查',
  确认: '厘清',
  推测: '研判',
  判断: '研判',
  斟酌: '权衡',
  列出: '梳理',
  重读: '回溯',
  查阅: '调研',
  比较: '对照',
  解读: '解析',
  阅读: '解析',
  验算: '验证',
  合并: '整合',
  决定: '统筹',
};

/** What it says for itself: what it weighs, and nothing of how well it does so. */
const SAYS: ((b: StepBeat, t: string) => string)[] = [
  (b, t) => join`我正在${t}。${b.why}。${b.find}，但${b.but}。`,
  (b) => join`${b.why}。${b.find}。还要想清楚的是，${b.but}。`,
  (b) => join`关于${b.o}，${b.find}。不过${b.but}。`,
];

/** The plan as it stands: at first what it sets out to do, then the steps just made and this one. */
function planAt({ last }: Store, step: Step): PlanShow | undefined {
  if (!step.plan) return undefined;
  const { done, total, steps } = step.plan;
  if (steps) return { steps, from: 0, done, total };
  const before = last.slice(-Math.min(2, done));
  return { steps: [...before, step.title ?? ''], from: done - before.length, done, total };
}

function plain(b: Exclude<Beat, { type: 'thought' }>, w: Words): GeminiRender {
  const show = (title: string, text: string, more?: Partial<GeminiRender>): GeminiRender => ({
    status: title,
    title,
    text: tidy(text),
    ...more,
  });
  if (b.type === 'compact')
    return b.sober
      ? show('回顾', join`${b.gist}。前面想过的只留下了大意，我再从头想一遍。`)
      : show(
          '更新研究计划',
          join`较早的研究记录已归纳为摘要，摘要里保留的是：${b.gist}。依据没有保留，研究按原来的计划继续。`,
        );
  if (b.type === 'almost')
    return show(
      '试写回答',
      join`${b.draft ? `我写下了「${b.draft}」` : '我写了一个开头'}，又停住了：${b.retract}。`,
      { draft: b.draft },
    );
  const t = title({ v: GRAND[b.v] ?? b.v, o: b.o });
  if (b.open)
    return show(t, join`${b.open.gist}。用户可能${b.open.guess[0]}，也可能${b.open.guess[1]}。`);
  if (b.nudge)
    return show(t, join`用户又发来一条消息：「${clip(b.nudge, 40)}」。${b.find}。${b.but}。`);
  const back = b.resume ? join`新消息我看过了，回到${b.round}。` : '';
  return show(t, back + (b.lead && `${b.lead}。`) + w.shuffled('says', SAYS)(b, t), {
    tools: b.search && [{ label: join`正在研究 ${b.search.n * 3} 个网站`, arg: b.search.query }],
  });
}

export const gemini: Persona<GeminiRender, Store> = {
  id: 'gemini',
  name: 'Gemini',
  model: saidOf(startModel('gemini')),
  effort: '思考级别：高',
  placeholder: '输入 @ 可使用关联应用、skill 等更多功能',
  footer: 'Gemini 是一款 AI 工具，其回答未必正确无误。',
  engine: { context: 1_000_000, rate: 90 },
  pace: {
    wait: [0.4, 0.7],
    lead: [0.5, 0.9],
    lag: [0.2, 0.5],
    speed: 900,
    chunk: 14,
    think: 0.08,
    gap: [3, 4],
    stall: { chance: 0.04, by: [0.5, 1.5] },
    react: [0.5, 1.3],
  },
  init: (seed, text) => ({ last: [], words: new Words(seed), drafts: new Drafts(text) }),
  render(b, s) {
    const wrong = glitch(b.glitch, {
      timeout: '出了点问题，正在重试',
      busy: '正在等待可用的计算资源',
      limit: '研究范围较大，仍在进行',
    });
    if (b.type !== 'thought') return { ...plain(b, s.words), glitch: wrong };
    const { title = '研究', text } = b.step;
    const plan = planAt(s, b.step);
    s.last = [...s.last.slice(-1), title];
    return {
      status: title,
      title,
      text,
      plan,
      tools: toolsOf(b.step),
      draft: s.drafts.of(b.step),
      glitch: wrong,
    };
  },
};
