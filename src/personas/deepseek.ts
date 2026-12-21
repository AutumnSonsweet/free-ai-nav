// DeepSeek: the thinking as it comes, one long monologue with no titles.
import { saidOf, startModel } from '../data/models.ts';
import type { StepBeat } from '../engine/run.ts';
import { clip, fmtDur } from '../engine/text.ts';
import { type BaseRender, Drafts, glitch, join, type Persona, tidy, Words } from './common.ts';

export interface DeepSeekRender extends BaseRender {
  text: string;
  /** Starts a new paragraph. */
  para: boolean;
  /** How many pages it searched, when it did. */
  searched?: number;
}

/** What it says for itself: what it weighs, and nothing of how well it does so. */
const SAYS: ((b: StepBeat) => string)[] = [
  (b) => join`${b.why}。${b.find}。可是${b.but}。`,
  (b) => join`再想想${b.o}。${b.find}，不过${b.but}。`,
  (b) => join`${b.find}。但${b.but}。`,
  (b) => join`然后是${b.o}。${b.why}，${b.find}。只是${b.but}。`,
];

const ALMOST: ((b: { confirmed: number; at: number; retract: string }, d: string) => string)[] = [
  (b, d) => join`好，确认了 ${b.confirmed} 件事，应该可以回答了，就回${d}……等等，${b.retract}。`,
  (b, d) => join`想了 ${fmtDur(b.at)}，差不多了吧，直接回${d}吧，不对，${b.retract}。`,
  (b, d) => join`那就先写${d}……嗯，${b.retract}，还是不行。`,
  (b, d) => join`要不就回${d}，可是${b.retract}，用户看了会怎么想？`,
];

export const deepseek: Persona<DeepSeekRender, { words: Words; drafts: Drafts }> = {
  id: 'deepseek',
  name: 'DeepSeek',
  model: saidOf(startModel('deepseek')),
  // The page names no model and has no picker, as on chat.deepseek.com.
  placeholder: '给 DeepSeek 发送消息',
  footer: '内容由 AI 生成，请仔细甄别',
  engine: { context: 128_000, rate: 30 },
  pace: {
    wait: [0.4, 0.8],
    lead: [0.1, 0.3],
    lag: [0, 0.08],
    speed: 230,
    chunk: 4,
    think: 0.08,
    gap: [2.8, 4],
    stall: { chance: 0.04, by: [0.5, 1.5] },
    react: [0.3, 1],
  },
  init: (seed, text) => ({ words: new Words(seed), drafts: new Drafts(text) }),
  render(b, { words: w, drafts }) {
    const status = '思考中';
    const wrong = glitch(b.glitch, {
      timeout: '网络异常，请检查你的网络状况',
      busy: '服务器繁忙，请稍后再试',
      limit: '服务器繁忙，请稍后再试',
    });
    if (b.type === 'thought') {
      const { step } = b;
      return { status, text: step.text, para: true, draft: drafts.of(step), glitch: wrong };
    }
    if (b.type === 'compact')
      return {
        status,
        text: tidy(
          join`想得有点多了，先理一下。用户的意思我还记得，${b.gist}，这个没变。可前面每一步是怎么想的，记不太清了，${
            b.sober
              ? join`还是从${b.first ? join`${b.first}开始` : '头'}再过一遍吧`
              : '那就接着往下想吧'
          }。`,
        ),
        para: true,
      };
    if (b.type === 'almost') {
      const d = b.draft ? `「${b.draft}」` : '第一句';
      return { status, draft: b.draft, text: tidy(w.pick('almost', ALMOST)(b, d)), para: true };
    }
    let text: string;
    if (b.open)
      text = join`${b.open.gist}。可能${b.open.guess[0]}，也可能${b.open.guess[1]}。我得好好想想怎么说。`;
    else if (b.nudge)
      text = join`咦，用户又发来一条：「${clip(b.nudge, 40)}」。${b.find}。${b.but}。`;
    else if (b.search) text = join`${b.why}。搜了一下，${b.find}。不过${b.but}。`;
    else text = w.shuffled('says', SAYS)(b);
    const lead = b.lead ? join`对了，${b.lead}。` : '';
    const back = b.resume ? join`好，新消息记下了，回到刚才的${b.round}。` : '';
    return {
      status,
      text: tidy(back + lead + text),
      para: Boolean(b.open) || b.enter || Boolean(b.nudge) || w.chance(0.3),
      searched: b.search?.n,
      glitch: wrong,
    };
  },
};
