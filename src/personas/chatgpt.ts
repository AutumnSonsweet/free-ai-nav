// ChatGPT: a summary of the thinking rather than the thinking itself. A short bold title, then
// two or three plain sentences in the first person.
import { saidOf, startModel } from '../data/models.ts';
import type { StepBeat } from '../engine/run.ts';
import { clip, fmtDur } from '../engine/text.ts';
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

export interface ChatGptRender extends BaseRender {
  title: string;
  text: string;
  tools?: ToolShow[];
}

/** What it says for itself: what it weighs, and nothing of how well it does so. */
const SAYS: ((b: StepBeat, t: string) => string)[] = [
  (b, t) => join`我在${t}。${b.why}。${b.find}，但${b.but}。`,
  (b) => join`${b.why}。${b.find}。不过${b.but}。`,
  (b) => join`${b.find}。还没想好的是，${b.but}。`,
  (b) => join`关于${b.o}，${b.find}，可是${b.but}。`,
];

const ALMOST: ((b: { confirmed: number; at: number; retract: string }, d: string) => string)[] = [
  (b, d) =>
    join`已经确认了 ${b.confirmed} 项，我开始写回复，开头是${d}，写到这里发现${b.retract}，所以先停下。`,
  (b, d) => join`我准备给出一个简短的回答，先写${d}，但${b.retract}，这会影响第一句话怎么写。`,
  (b, d) => join`想了 ${fmtDur(b.at)}，我打算直接回复${d}，不过${b.retract}，先不发出去。`,
  (b, d) => join`回复写到${d}就停了：${b.retract}。`,
];

/** Titles that say 再、换、第 2 版 rather than what it is doing read on their own. */
const ALONE = /^(?:再|隔|第|先|试|重新|换|又|把|从|往|和|在)/;

export const chatgpt: Persona<ChatGptRender, { words: Words; drafts: Drafts }> = {
  id: 'chatgpt',
  name: 'ChatGPT',
  model: saidOf(startModel('chatgpt')),
  effort: '持续',
  placeholder: '询问任何问题',
  footer: 'ChatGPT 也可能会犯错。请核查重要信息。',
  engine: { context: 196_000, rate: 60 },
  pace: {
    wait: [0.5, 0.8],
    lead: [0.4, 0.8],
    lag: [0.2, 0.5],
    speed: 200,
    chunk: 12,
    think: 0.085,
    gap: [3, 4],
    stall: { chance: 0.04, by: [0.5, 1.5] },
    react: [0.4, 1.2],
  },
  init: (seed, text) => ({ words: new Words(seed), drafts: new Drafts(text) }),
  render(b, { words: w, drafts }) {
    const wrong = glitch(b.glitch, {
      timeout: '网络连接已中断，正在重新连接',
      busy: '当前请求较多，正在排队',
      limit: '思考时间较长，仍在继续',
    });
    if (b.type === 'thought') {
      const { title = '思考', text } = b.step;
      return {
        status: ALONE.test(title) ? title : `正在${title}`,
        title,
        text,
        tools: toolsOf(b.step),
        draft: drafts.of(b.step),
        glitch: wrong,
      };
    }
    if (b.type === 'compact') {
      const again = b.first ? join`从${b.first}开始` : '从头';
      return {
        status: '正在回顾进度',
        title: '回顾进度',
        text: tidy(
          b.sober
            ? w.pick('compact', [
                join`思考时间较长，我先回顾一下：${b.gist}。前面的过程只留下了结论，依据要重新找，所以${again}再核对，已确认的 ${b.confirmed} 项也包括在内。`,
                join`到这里我先整理一下进度。用户的请求没有变，${b.gist}；变的是前面的依据已经看不到了，我${again}重新核对。`,
                join`我回顾了一下目前的进度：已确认 ${b.confirmed} 项，但支撑这些结论的过程只剩下摘要，${b.first || '第一项'}要重新核对。`,
              ])
            : w.pick('compact', [
                join`思考时间较长，我先回顾一下：${b.gist}。前面的过程只留下了结论，依据已经看不到了。接着往下想。`,
                join`到这里我先整理一下进度。用户的请求没有变，${b.gist}；变的是前面想过的，只剩下一段摘要。`,
                join`我回顾了一下目前的进度：已经想了 ${b.confirmed} 步，留下来的是摘要。${b.gist}，这一句还在。`,
              ]),
        ),
      };
    }
    if (b.type === 'almost') {
      const d = b.draft ? `「${b.draft}」` : '第一句';
      return {
        status: '正在撰写回复',
        title: '撰写回复',
        draft: b.draft,
        text: tidy(w.pick('almost', ALMOST)(b, d)),
      };
    }
    const t = title(b);
    let text: string;
    if (b.open) text = join`${b.open.gist}。回复之前，我先${title(b.open.next)}。`;
    else if (b.nudge)
      text = join`用户又发来一条消息：「${clip(b.nudge, 40)}」。${b.find}。${b.but}。`;
    else text = w.shuffled('says', SAYS)(b, t);
    const back = b.resume ? join`新消息已经考虑进去了，我回到${b.round}。` : '';
    return {
      status: join`正在${t}`,
      title: t,
      text: tidy(back + (b.lead && `${b.lead}。`) + text),
      tools: b.search && [
        { label: '已搜索', arg: b.search.query, out: join`${b.search.n} 个来源` },
      ],
      glitch: wrong,
    };
  },
};
