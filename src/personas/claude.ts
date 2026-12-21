// Claude: plain first-person reasoning, one short paragraph a step.
import { saidOf, startModel } from '../data/models.ts';
import type { StepBeat } from '../engine/run.ts';
import { clip } from '../engine/text.ts';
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

export interface ClaudeRender extends BaseRender {
  title: string;
  text: string;
  /** A note set apart, as after a compaction. */
  notice?: string;
  tools?: ToolShow[];
}

/** What it says for itself: what it weighs, and nothing of how well it does so. */
const SAYS: ((b: StepBeat) => string)[] = [
  (b) => join`${b.why}。${b.find}，但${b.but}。`,
  (b) => join`我在想${b.o}。${b.find}。不过${b.but}。`,
  (b) => join`${b.find}。${b.but}。`,
  (b) => join`关于${b.o}，${b.why}。${b.find}，只是${b.but}。`,
];

const ALMOST: ((b: { confirmed: number; retract: string }, d: string) => string)[] = [
  (b, d) => join`我想我可以开始写回复了，开头是${d}，但${b.retract}，所以先停一下。`,
  (b, d) => join`写下${d}之后我停住了：${b.retract}。`,
  (b, d) =>
    join`已经确认了 ${b.confirmed} 件事，回复可以从${d}开始，只是${b.retract}，这一点得先处理。`,
];

export const claude: Persona<ClaudeRender, { words: Words; drafts: Drafts }> = {
  id: 'claude',
  name: 'Claude',
  model: saidOf(startModel('claude')),
  effort: 'Max',
  placeholder: '今天我能为您做些什么？',
  footer: 'Claude 可能会出错。请仔细核查回复内容。',
  engine: { context: 200_000, rate: 55 },
  pace: {
    wait: [0.5, 0.9],
    lead: [0.2, 0.5],
    lag: [0.05, 0.2],
    speed: 260,
    chunk: 6,
    think: 0.075,
    gap: [3, 4],
    stall: { chance: 0.04, by: [0.5, 1.5] },
    react: [0.4, 1.1],
  },
  init: (seed, text) => ({ words: new Words(seed), drafts: new Drafts(text) }),
  render(b, { words: w, drafts }) {
    const wrong = glitch(b.glitch, {
      timeout: '连接中断，正在重试',
      busy: '由于容量限制，Claude 暂时无法回复，稍后自动重试',
      limit: '思考时间较长，Claude 仍在继续',
    });
    if (b.type === 'thought') {
      const { title = '思考', text } = b.step;
      return {
        status: title,
        title,
        text,
        tools: toolsOf(b.step),
        draft: drafts.of(b.step),
        glitch: wrong,
      };
    }
    if (b.type === 'compact')
      return {
        status: '正在压缩对话',
        title: '压缩对话',
        notice: '对话较长，已压缩之前的内容以便继续。',
        text: tidy(
          b.sober
            ? join`压缩后留下的是这件事本身：${b.gist}。之前每一步的依据没有留下来，我${b.first ? join`从${b.first}开始` : '从头'}重新核对。`
            : join`压缩后留下的是这件事本身：${b.gist}。之前每一步是怎么想的没有留下来，我接着往下想。`,
        ),
      };
    if (b.type === 'almost') {
      const d = b.draft ? `「${b.draft}」` : '第一句';
      return {
        status: '正在组织回复',
        title: '组织回复',
        draft: b.draft,
        text: tidy(w.pick('almost', ALMOST)(b, d)),
      };
    }
    const t = title(b);
    let text: string;
    if (b.open) text = join`${b.open.gist}。用户可能${b.open.guess[0]}，也可能${b.open.guess[1]}。`;
    else if (b.nudge) text = join`用户又发来「${clip(b.nudge, 40)}」。${b.find}。${b.but}。`;
    else text = w.pick('says', SAYS)(b);
    const back = b.resume ? join`新消息看过了，回到${b.round}。` : '';
    return {
      status: t,
      title: t,
      text: tidy(back + (b.lead && `${b.lead}。`) + text),
      tools: b.search && [
        { label: '搜索网络', arg: b.search.query, out: join`${b.search.n} 条结果` },
      ],
      glitch: wrong,
    };
  },
};
