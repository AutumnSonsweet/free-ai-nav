// 帮我润色一下这段话：…、总结一下这篇文章、fix the grammar: …: work on a piece of text.
import type { Kind } from './index.ts';

const WORKS = [
  /语法|错别字|病句|语病|校对|对吗|对不对|有没有错|有错吗|grammar|proofread|typos?/i,
  /总结|概括|摘要|归纳|提炼|太长不看|summari[sz]e|tl;?dr/i,
  /翻新|改写|换(?:一?种|个)说法|重写|同义|降重|rephrase|rewrite|paraphrase/i,
  /缩写|缩短|精简|扩写|扩充|写长|写短|shorten|expand/i,
  /润色|梳理|优化|改改(?:这|我的|下面)|优化(?:一下)?(?:这|下面|我的)|修改一下(?:这|下面)|改得?(?:更)?(?:好|通顺|自然)|polish|improve/i,
];
/** 正式、礼貌: a tone, which is asked for only with a word for changing it. */
const TONE = /正式|礼貌|客气|委婉|口语|幽默|简洁|温柔|高情商|formal|polite|casual|shorter/i;
const OBJECT =
  /[把将]\s*[「“"『]|这(?:段|句|篇|封|个|些)|接下来|换一?种说法|下面|以下|我的|那段|文章|段落|句子|这话|: ?|：|\b(?:this|the|my|following)\b/i;

export const polish: Kind = {
  id: 'polish',
  takes(f) {
    // What is quoted is the text to be worked on, and no part of the order.
    const order =
      f.head.replace(/[「“"『][^」”"』\n]{4,}[」”"』]?/g, '「」').split(/[：:\n]/)[0] ?? f.head;
    const tone = TONE.test(order) && /改|换|写得|说得|make|more/i.test(order);
    if (!tone && !WORKS.some((re) => re.test(order))) return false;
    if (!OBJECT.test(f.head) || /怎么|如何|为什么|是什么|什么是|\bhow\b/i.test(order)) return false;
    return !/写[一个]?[份篇]/.test(order) || /改写|这/.test(order);
  },
};
