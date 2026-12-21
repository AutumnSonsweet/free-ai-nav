// What can really be done about a message, done before anyone thinks about it: the sum worked out,
// the function written, the line of the file found, the sentence put another way.
import type { Facts } from '../../engine/analyze.ts';
import type { Compare, Sum } from '../../engine/arith.ts';
import { spaced } from '../../engine/text.ts';
import { fact, more, type Pack, pack } from '../../topics/note.ts';
import type { Reading } from '../read.ts';
import { locate, type Site } from './file.ts';
import { type Goods, lost, piece } from './piece.ts';
import { reword, translated } from './reword.ts';
import type { Snippet } from './snippet.ts';
import { programFor } from './snippets.ts';
import { ofCompare, ofSum, solve } from './solve.ts';
import type { Solved } from './solved.ts';

export type Work =
  | { of: 'sum'; x: Solved }
  | { of: 'code'; x: Snippet }
  | { of: 'file'; x: Site }
  | { of: 'text'; x: Goods };

/** Without a reading, only what its numbers alone settle. */
export function workFor(
  f: Facts,
  sum: Sum | undefined,
  compare: Compare | undefined,
  now: Date,
  r?: Reading,
): Work | undefined {
  if (!r) {
    const x = compare ? ofCompare(compare) : sum ? ofSum(sum) : solve(f.head, now);
    return x && { of: 'sum', x };
  }
  const gone = missing(r);
  if (gone) return { of: 'text', x: lost(...gone) };
  if (r.want === 'code') {
    const x = programFor(r.zh || r.f.head, r.topic);
    return x && { of: 'code', x };
  }
  if (r.want === 'write') return { of: 'text', x: piece(r) };
  if (r.want !== 'edit' || r.form === 'translate') return undefined;
  if (r.form === 'reword')
    return { of: 'text', x: r.text ? reword(r.text, r.to) : lost('要改的那段话') };
  const x = locate(r);
  return x
    ? { of: 'file', x }
    : { of: 'text', x: lost(r.from ? `写着「${r.from}」的那一份` : '要改的那一份') };
}

/** 这段代码, 这首歌: something pointed at, by the measure it is counted in. */
const POINTED =
  /(?<![这那])这([个段篇首句份张道条])(\p{Script=Han}{0,4}?(?:问题|题目?|代码|程序|报错|文章|句子|段落|诗|作文|图片?|截图|表格?|文件|单词|公式|方程式?|歌|视频|链接|网站))/u;
/** 这个到底怎么弄: 这个 standing for all of it. */
const BARE = /^这个(?=到底|究竟|怎么|为什么|是不是|能不能|要不要|该不该|可以|行不行|对不对|好不好)/;
/** Words that only ask for a translation, and are not to be translated. */
const ASKED = /帮我|请|麻烦|给我|一下|这段话?|这句话?|这篇|下面|以下|的|[，,。.！!？?\s]/g;

/** What is done to a text that is to be sent along. */
const EDITS = /润色|修改|改写|改得|改成|改一?改|改|校对|缩写|扩写|压缩|精简|总结|概括|续写/g;
/** How it is to come out, which is no text of its own. */
const HOW =
  /[把将对]|再|更|得|稍微|一点|一些|点儿?|正式|通顺|简洁|简短|专业|好听|漂亮|地道|流畅|自然|口语化|书面|好|吧|呢|啊|文字|文章|内容|段落|句子|话/g;
/** What is written and sent along to be gone over. */
const DOCS =
  /^(?:简历|论文|文章|作文|邮件|报告|稿子|讲稿|发言稿|方案|周报|日报|月报|总结|文案|合同|PPT)$/i;

/**
 * Where the message asks for work on something it does not give: what that is, and what is done
 * with it once it comes. Of a message with more in it than the asking, nothing.
 */
function missing(r: Reading): [what: string, done: string] | undefined {
  const { f } = r;
  const raw = f.raw.trim();
  if (r.grave || r.around || f.quotes.length || /[:：]\s*\S|\n\s*\S|[\w=+*/-]{3}|《/.test(raw))
    return undefined;
  if (r.form === 'translate')
    return r.text.replace(ASKED, '') ? undefined : ['要翻译的原文', '译好'];
  if (/仿写|模仿.{0,6}写|照着.{0,6}写/.test(raw)) return ['要仿照的那段原文', '写好'];
  // 帮我润色一下, 把下面这段话改得正式一点: what is to be changed, and nothing to change.
  // 帮我修改一下简历: the one it is to be done to is named, and did not come either.
  const edit = raw.match(EDITS)?.[0];
  const left = raw
    .replace(ASKED, '')
    .replace(EDITS, '')
    .replace(HOW, '')
    .replace(/^我|^[一这那]份/, '');
  const done = edit && /总结|概括/.test(edit) ? '看完' : '改好';
  if (edit && !left) return [`要${/^改/.test(edit) ? '改' : edit}的那段文字`, done];
  if (edit && DOCS.test(left)) return [`那份${left}`, done];
  // 这个问题我想了很久，还是不明白为什么天是蓝的: what it points at is said further on.
  const rest = raw
    .split(/[，,；;。]/)
    .slice(1)
    .join('，');
  if (/为什么|什么|怎么|如何|哪|多少|吗|是不是/.test(rest)) return undefined;
  const at = raw.match(POINTED);
  if (at) return [`那${at[1]}${at[2]}`, /代码|程序|报错/.test(at[2] ?? '') ? '看完' : '看过'];
  return BARE.test(raw) ? ['「这个」说的东西', '看过'] : undefined;
}

/** What a piece of work comes down to, as the user would be told. */
export function closing(w: Work): string {
  if (w.of === 'sum') return `${w.x.say}。`;
  if (w.of === 'code') {
    const [input, out] = w.x.good[0] ?? ['', ''];
    return `${w.x.fn} 用来${w.x.name}，${w.x.idea}。${input ? spaced(/^\p{Script=Han}/u.test(input) ? `比如传入${input}，得到${out}。` : `比如传入 ${input}，得到 ${out}。`) : ''}`;
  }
  if (w.of === 'text') return '';
  const { file, at, what, was, to, op } = w.x;
  if (!at || op === 'add' || op === 'fix')
    return `${file} 已经看过一遍，关于「${what}」，动手之前想先和你确认改哪一处。`;
  return op === 'drop'
    ? `已删除 ${file} 第 ${at} 行的${what}，其他地方没有动。`
    : `已把 ${file} 第 ${at} 行的${what}从 ${was} 改成 ${to}，其他地方没有动。`;
}

/** What is known of this one message only: how the sentence goes in the other language. */
export function ownPacks(r: Reading): Pack[] {
  const t = r.form === 'translate' && r.text ? translated(r.text, r.to) : undefined;
  if (!t) return [];
  const [a, b] = t;
  const on = new RegExp(r.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const words = (s: string) => s.split(' ').length;
  return [
    pack('own', on, [
      fact(on, a, `「${r.text}」的英文是 ${a}`),
      fact(on, b, `平时也常说 ${b}`),
      more(
        on,
        `${a} 一共 ${words(a)} 个词，${b} 是 ${words(b)} 个`,
        `「${r.text}」有 ${[...r.text].length} 个字，译过去第一个词是 ${a.split(' ')[0]}`,
      ),
    ]),
  ];
}
