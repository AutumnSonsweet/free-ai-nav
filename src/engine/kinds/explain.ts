// 什么是量子计算、为什么天空是蓝色的、孩子不写作业怎么办: something to be explained.
import { cpLen } from '../text.ts';
import type { Kind } from './index.ts';

const tidy = (s = '') =>
  s
    .replace(/^[，,。\s]+|[？?。！!，,、\s]+$/g, '')
    .replace(/^(?:你好|您好|嗨|hi|hello)[，,！!。\s]+/i, '')
    .replace(/^(请问|请|帮我|给我)/, '');

/** What is to be explained, or nothing when the message asks for no explanation. */
function matter(head: string): string {
  // 你是谁、你是什么模型 are questions of fact about the model itself.
  if (/^你(是|叫|的)/.test(head)) return '';
  const why = head.match(
    /([^，,。？?\n]{0,20}?)(为什么|為什[么麼麽]|为啥|为何|為何)([^？?。\n]{1,30})/,
  );
  if (why) {
    const lead = tidy(why[1]).replace(/^(?:我想知道|想知道|你知道|那|所以)/, '');
    return lead + tidy(why[3]);
  }
  const told =
    // 证明根号 2 是无理数 asks why it is so.
    head.match(/(?:证明|推导)(?:一下|下)?([^？?。\n]{2,30})/) ??
    head.match(/([^，,。\n]{1,24}?)(?:怎么办|咋办|如何是好)/) ??
    // 半夜总醒怎么回事 asks for the reason.
    head.match(/([^，,。\n]{2,24}?)(?:是|到底)?(?:怎么回事|咋回事|什么原因)/) ??
    // 把大象放进冰箱分几步
    head.match(
      /^([^，,。\n]{2,24}?)(?:一共|总共)?(?:要|需要|得)?(?:分?(?:成|为)?[几多]少?(?:步|个步骤))/,
    );
  if (told) return tidy(told[1]);
  const how = head.match(/(?:怎么样才能|怎样才能|怎[么麼麽]|如何|怎样(?!的)|咋)([^？?。\n]{1,30})/);
  if (how && !/^(样|了|回事)/.test(how[1] as string)) {
    const before = tidy(head.slice(0, how.index)).replace(/^(我想知道|想知道|你知道)/, '');
    // 你怎么看 asks for an opinion.
    return cpLen(tidy(how[1])) <= 2 && /你$/.test(before) ? '' : tidy(how[1]);
  }
  const what =
    head.match(/(?:什么是|啥是|什么叫)([^？?。\n]{1,24})/) ??
    head.match(/(?:解释|讲讲|说说|介绍|科普)(?:一下|下)?([^？?。\n]{1,24})/) ??
    // 总结一下西游记: of a work everybody knows, not of a text that is here.
    head.match(
      /(?:总结|概括)(?:一下|下)?(《[^》\n]{1,20}》|(?!这|那|下面)[^，,。\s]{1,10}(?:记|传|梦|演义|小说|电影|剧))[？?。]*$/,
    );
  // 讲讲你的看法 asks for an opinion, not for an explanation.
  if (what) return /^[你我]/.test(tidy(what[1])) ? '' : tidy(what[1]);
  const en = head.match(
    /^(?:what is|what's|what are|how does|how do|how to|why is|why do|why does|explain)\s+([^?]{2,40})/i,
  );
  if (en) {
    // what is the capital of Australia、what's the weather in Tokyo ask for a fact or for today's.
    return /^(?:what is|what's) the\b/i.test(en[0])
      ? ''
      : tidy(en[1]).replace(/^(?:I|you|we|one|people)\s+/i, '');
  }
  const is = head.match(
    /([^，,。？?\n]{1,24}?)(是什么意思|是啥意思|什么意思|是什么(?!时候|样|人|颜色|季节|日子|年)|是啥|的原理|的区别|有什么区别|有什么用|有啥用|是?(?:干|做|用来干|用来做)(?:什么|嘛|啥)(?:用)?的|有啥区别|有什么不同|区别是什么)/,
  );
  // 最高的山是什么 asks for a fact, not for an explanation.
  return is && !/最|第一|首都|化学式|元素符号|全称|简称|拼音|英文名/.test(is[1] as string)
    ? tidy(is[1])
    : '';
}

export const explain: Kind = { id: 'explain', takes: (f) => matter(f.head) !== '' };
