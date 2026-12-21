// 只回一个好字、用三句话介绍: a reply with a limit on its size or its form.
import type { Kind } from './index.ts';

/** A rule on how to answer rather than how much. */
const RULES = [
  /别思考|不要思考|不用思考|别想了?|不用想/,
  /不要解释|别解释|不用解释|无需解释/,
  /别说废话|不要废话|少废话|不说废话/,
  /不要用 ?markdown|别用 ?markdown|不要格式|纯文本/i,
  /只说是或不是|只回答是或否|是或不是|是或否|yes or no/i,
  /只回答?数字|只用数字|只要数字|只给数字|只写数字/,
  /in one word|in a word|one-word/i,
  /简短|简单点|简洁|短一点|一句话说|briefly/i,
  /一个句号|一个标点|一个点/,
  /直接(?:告诉我|说|给|回答)?(?:答案|结论|结果)|直接说/,
];
const NUM = '[一二两三四五六七八九十]{1,3}|\\d+';
const UNIT = '字母|字|词|句话|句|行|段|单词';
/** 只回三个字、不要超过十个字、最多两句话: a number of units, held to by a word before it. */
const CAPPED = new RegExp(
  `(?:只|仅|就|用|拿|以|(?:不要|别|不能|不得|不)?超过|最多|至多|限|控制在|少于)\\s*(?:回|说|写|用|给|答|要|回答|回复)?\\s*(${NUM})\\s*个?\\s*(${UNIT})(?:以内|之内|内)?`,
);
/** 三句话概括、二十个字以内: a number of units with what is to be said in them after it. */
const WITHIN = new RegExp(
  `(${NUM})\\s*个?\\s*(${UNIT})\\s*(?:以内|之内|内|(?=概括|总结|说|讲|告诉|介绍|形容|回答|解释|描述|评价))`,
);
/** 只回一个好字. */
const ONE = /[一1]\s*个\s*[「“"]?([^\s个字，。「」“”"]{1,3}?)[」”"]?\s*字/;
/** 重复说一遍“苹果”、跟我说：你好: to be said back exactly as it is. */
const ECHO =
  /(?:重复|复述|跟着?我(?:说|念|读)|照着(?:说|念|读))(?:说|念)?(?:一?遍|一次|一下)?\s*[:：，,]?\s*[“"「『]?([^“”"「」『』\n]{1,16}?)[”"」』]?[。.！!]?\s*$/;

export const limit: Kind = {
  id: 'limit',
  takes: (f) =>
    (f.n <= 40 && !f.question && (f.head.match(ECHO)?.[1] ?? '').trim() !== '') ||
    [ONE, CAPPED, WITHIN].some((re) => re.test(f.head)) ||
    (f.n <= 60 && RULES.some((re) => re.test(f.head))),
};
