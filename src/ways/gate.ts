// The one gate a piece of the message goes through before it is put into a sentence of ours. A piece
// that was cut badly is worse than none: what does not pass is left out, and the sentence falls back
// on the message as a whole.
import { namesIn } from '../engine/names.ts';
import { wordsIn } from '../engine/segment.ts';
import { clip, cpLen, spaced } from '../engine/text.ts';

/** Where the piece is to stand: as a thing, as something done or said of one, or as a whole clause. */
export type Place = 'noun' | 'verb' | 'claim';

/** Words that join, mark or close; nothing begins or ends with one of them alone. */
const JOINT =
  /^(?:[的地得了着过吗呢吧啊呀嘛哦把被将和与跟及或在是对从向由给让使就也都还又再才而但并以为于则之其所等很太更最较比有没不会能要请想如若即且]|以及|或者|并且|但是|因为|所以|如果|没有|可以|应该|需要|什么|怎么|怎样|如何|为什么|哪些?|哪个|哪里|多少|几|为了|关于|对于|通过|根据|按照|使用|进行|能够|是否|请问|的话|时候|主要|有些|一些|分别|越来越|出来|起来|以下|一下|一个|[一两几][个种份篇条段张]|这|那|这个|那个|是在|是的|都是|也是|有的|不是|存在|属于|等于|适合|达到|位于|来自|称为|叫做|表示|好的|其中|通常|包括|包含|关于|至于|[中里上下内外时后前间]的|上有|中有|里有)$/;
/** Where something is or when, and not the thing: pcb 中, 服务器上. */
const WHERE = /^[中里上下内外前后时间]$/;
/** Whether a word only holds others together, and is none to look at by itself. */
export const joins = (w: string) => JOINT.test(w) || WHERE.test(w);
/** Those of them something said of a thing may well begin with. */
const VERBAL =
  /^(?:[是会能要有没不很太更最被把将在给让使对从跟和比就也都还又再才想请向以由为于等]|没有|可以|应该|需要|使用|通过|进行|根据|是在|都是|也是|不是|什么)$/;
/** Words that make a clause of what they stand in: 做了报价的客户 is no name for anything. */
const INNER =
  /^(?:[了着过把被将想要会能是有也都就还让给]|可以|应该|没有|不能|不会|不要|已经|正在|如果|因为|所以|但是|怎样|如何|为了)$/;
/** Openings of an order or a remark, none of them a thing. */
const DOES =
  /^(?:帮|帮我|请|给我|替我|麻烦|我想|我要|我|你|您|他|她|写|画|讲|告诉|介绍|解释|推荐|翻译|列出|列举|描述|描写|分析|阐述|谈谈|结合|围绕|基于|针对|假如|假设|具体|详细)$/;
const ASKING = /怎么|怎样|如何|为什么|为何|什么|哪[个些里儿]|多少|吗|呢|是否|能否/;

const seams = new Map<string, Set<number>>();
/** Where one word of a text ends and the next begins. */
function seamsOf(text: string): Set<number> {
  let at = seams.get(text);
  if (!at) {
    if (seams.size > 40) seams.clear();
    at = new Set(wordsIn(text).map((x) => x.index)).add(text.length);
    // Somebody's name the dictionary does not have is cut to pieces by it.
    for (const name of namesIn(text))
      for (let i = text.indexOf(name) + 1; i < text.indexOf(name) + name.length; i++) at.delete(i);
    seams.set(text, at);
  }
  return at;
}

/** Whether a piece of `whole` can be put in this place of a sentence without breaking it. */
export function stands(piece: string, whole: string, place: Place = 'noun', max = 16): boolean {
  const n = cpLen(piece);
  if (n < 1 || n > max || !/[\p{L}\p{N}]/u.test(piece)) return false;
  if (/[「」『』“”‘’"'`，,。；;：:？?！!…\n]|[（(][^）)]*$|^[^（(]*[）)]/.test(piece)) return false;
  if (/《[^》]*$|^[^《]*》/.test(piece)) return false;
  const at = whole.indexOf(piece);
  if (at >= 0) {
    if (!onSeams(piece, whole)) return false;
    // 方 of 方方面面 is half of a word said twice.
    if (n === 1 && (whole[at - 1] === piece || whole[at + 1] === piece)) return false;
  }
  const words = wordsIn(piece)
    .filter((x) => x.isWordLike)
    .map((x) => x.segment);
  const [first = '', last = ''] = [words[0], words.at(-1)];
  const said = /是.+的$/.test(piece) && place !== 'noun';
  if (JOINT.test(last) && !said) return false;
  if (place === 'noun')
    return (
      !words.some((w) => INNER.test(w)) &&
      !WHERE.test(last) &&
      !/^[^存所现实内潜自]在$/.test(last) &&
      !/^[\d一二两三四五六七八九十几]+\s*[个种份篇条段张行句只次件]$/.test(piece) &&
      !JOINT.test(first) &&
      !DOES.test(first) &&
      !ASKING.test(piece) &&
      !/(?<!自)我|[你您]/.test(piece)
    );
  if (JOINT.test(first) && !VERBAL.test(first)) return false;
  return place === 'verb' ? !ASKING.test(piece) : !/吗|呢|如何|怎么/.test(piece);
}

/** The user's 我 becomes 他, and 你 becomes 我, so the phrase can be said about the user. */
const turn = (s: string) =>
  s
    .replace(/我们/g, '他们')
    .replace(/我(?=妈)/g, '他的妈')
    .replace(/(?<!自)我/g, '他')
    .replace(/你们?|您/g, '我')
    .replace(/他的妈(?!妈)/g, '他的妈妈');

/** Whether a piece starts and ends where words of the text do. */
export function onSeams(piece: string, whole: string): boolean {
  const at = whole.indexOf(piece);
  const ends = seamsOf(whole);
  return at < 0 || (ends.has(at) && ends.has(at + piece.length));
}

/** The piece as it goes into a sentence, or nothing. */
export function through(piece: string, whole: string, place: Place = 'noun', max = 16): string {
  // 天黑了: what has come about is said without the 了 that closes it.
  const p = piece.trim().replace(/(?<=.{2})(?:[了呢吗吧啊]|\s\.)$/, '');
  return stands(p, whole, place, max) ? spaced(turn(p)) : '';
}

/** In marks of its own, with the marks it came with made the inner ones. */
const quote = (s: string) =>
  `「${s
    .replace(/["＂]([^"＂]*)["＂]/g, '『$1』')
    .replace(/[「“"]/g, '『')
    .replace(/[」”"]/g, '』')
    .replace(/^『([^『』]*)』$/, '$1')}」`;

/** The first words of a text, about so many letters of them, with no mark left open. */
export function opening(s: string, max: number): string {
  let out = '';
  for (const { segment } of wordsIn(s.replace(/[「」『』“”"]/g, ''))) {
    if (out && cpLen(out + segment) > max) break;
    out += segment;
  }
  return out.replace(/[，,。；;：:、\s]+$/, '');
}

/** The message itself, in marks: whole when short, else its beginning. */
export function verbatim(s: string, max = 26): string {
  const t = clip(s.trim().replace(/\s+/g, ' '), max);
  // A mark that was opened before the cut is closed again.
  return quote(/[「『“][^」』”]*$/.test(t) ? t.replace(/[「『“]/g, '') : t);
}
