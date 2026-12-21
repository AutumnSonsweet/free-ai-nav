// What a further message makes of the one before it, whether it comes while that one is being
// thought about or after: 那北京呢 puts another word in its place, 要科幻的，不要三体 adds to it,
// 重新算 takes it from the top, 换一个 asks for another, and anything that stands on its own takes
// over. A push, such as 快点 or 在吗, and what says nothing alone, such as 为什么, change nothing.
import { analyze } from './analyze.ts';
import { careOf } from './care.ts';
import { kindOf, soberKind } from './kinds/index.ts';
import { type Check, ck } from './line.ts';
import { LANG_WORD, PLACE_WORD, TIME_WORD } from './says.ts';
import { clip, cpLen, q } from './text.ts';

export interface Follow {
  how: 'swap' | 'add' | 'again' | 'other' | 'new';
  /** The whole request as it now stands. */
  text: string;
  /** The word taken out, if any, and the one put in. */
  from?: string;
  to?: string;
}

const PUSH =
  /^[?？!！.。…\s]+$|别想|不用想|别思考|不要思考|^直接(?:说|回|给|答)|^随便(?:说|回)|^(?:快|能不能快|可以快)|好了没|好了吗|还没|要多久|还要多久|催|^急|赶紧|太慢|这么慢|在吗|在不在|在么|人呢|^喂|^说话|^hello|^hi\b|^你好|^算了|不用了|不用回|没事了|当我没说|不问了|谢谢|辛苦|^感谢|垃圾|傻|笨|废物|什么玩意|有病|无语|服了|离谱|哈哈|笑死|hhh|^(?:嗯|哦|好|好的|行|ok|okay|收到|知道了)[。.！!～~]*$|\b(?:hurry|faster|thanks|thank you|hello)\b/i;
const AGAIN =
  /^(?:不对|错了|算错了|不是这样)[，,。.！! ]*(?:再|重新)?(?:算|想|来|查|看)?(?:一遍|一次|一下|过)?[。.！!]*$|^(?:再|重新)(?:算|想|来|查|看|试|做)(?:一?遍|一?次|一?下|过)?[吧。.！!]*$|^(?:重来|try again|redo|again)[.!。！]*$/i;

/** 为什么、然后呢、举个例子、你想好了没有: asked of what was said before, and of nothing else. */
export const BARE =
  /^(?:那|请|你)?(?:为什么|为啥|为何|凭什么|怎么说|怎么了|什么意思|啥意思|然后呢?|所以呢?|接着呢|还有呢|结果呢|答案呢|真的吗?|真的假的|是吗|是真的吗|确定吗?|哪一?个|哪里|比如呢?|举个例子|说具体点?|说清楚点?|展开说?说|继续|接着(?:说|想|来)?|往下(?:说|想)?|想好了?(?:没有?|吗)|想到哪了?|why|really|and then|so|go on|continue)[？?！!。.~～]*$/i;
/** 换一个、再来一个、还有别的吗: the same asked for, only another. */
const OTHER =
  /^(?:(?:那|请|给我|帮我|麻烦|能不能|可以)*(?:再|换|另外?)(?:给我)?(?:来|给|说|讲|推荐|写|想|换|起|出|找)?[一几两三]?(?:个|首|句|种|条|篇|段|张|部|款|批|本|道)(?:别的|其他的?|新的|不一样的)?|换(?:别的|其他的?|掉)?|(?:还)?有(?:没有)?(?:别的|其他的?|更好的)|还有|another(?: one)?|something else|one more)(?:吧|呗|呢|吗|么|试试|看看|行吗|好吗)?[？?！!。.~～]*$/i;

/** 那怎么办、他生前…、我该怎么说: leans on what was said before it, though it asks something. */
const LEANS = /^(?:那|所以|可是?|但是?|然后|他|她|它|这|不过|还是|我(?:该|能|可以|应该|也|还|就))/;

/** 那北京呢、换成上海、what about Beijing: the word it puts in. */
function swapIn(s: string): string | null {
  const m =
    s.match(
      /^(?:那么|那|如果是|要是|换成|换|改成|改为|换到)\s*(.{1,12}?)\s*(?:呢|的话|的话呢|怎么样|行吗|可以吗|吧)?[？?。.]*$/,
    ) ??
    s.match(/^(.{1,10}?)呢[？?]*$/) ??
    s.match(/^(?:what about|how about)\s+(.{1,24}?)[?.]*$/i);
  const word = m?.[1]?.trim();
  return word && !/^(?:你|我|这|这个|那个|怎么办|然后|结果)$/.test(word) ? word : null;
}

/** The sorts of word one message can put in another's place. */
const SORTS: RegExp[] = [
  new RegExp(PLACE_WORD.source, 'i'),
  new RegExp(TIME_WORD.source, 'i'),
  new RegExp(LANG_WORD.source, 'i'),
  /英文|英语|中文|日文|日语|法语|法文|德语|韩语|韩文|西班牙语|俄语|粤语|文言文/,
  /[\d一二三四五六七八九十百千万]+\s*(?:字|个字|句|段|页|元|块|天|岁|度|层|个人|人|分钟|小时|公里|斤|公斤)/,
  /[A-Z][A-Za-z]+(?:[- ]?\d+)?/,
];

/** Something wanted or not wanted of what was asked for already. */
const WISH =
  /^(?:要|想要|只要|不要|不想|别|最好|必须|得|记得|不含|不吃|不看|除了|预算|大概|大约|控制在|用|给|适合|按|短|长|简单|详细|再|更|便宜|贵|越|少|多|加|带|没有|我(?:想要|不要|不想|不吃|喜欢|不喜欢|已经|这边|用的))|(?:以内|以下|以上|左右|之内|一点|一些|些|版|风格|口味)[。.！!]*$|的[。.！!]*$|^(?:no|not|without|only|shorter|longer|under|more|less|in)\b/i;

/** A message that makes sense without the one before it. */
const WHOLE =
  /^(?:帮我|帮忙|请|给我|替我|推荐|写|翻译|把|解释|查|搜|讲|画|生成|总结|什么是|为什么|怎么|如何|谁是|哪里|提醒)|[？?]$|[吗呢]$|怎么|为什么|是什么|多少|哪|谁|^(?:what|how|why|who|when|where|can|could|is|are|do|does|please|write|tell|give|explain)\b/i;

/** Words that make a few characters a sentence of their own: 好累啊、下班了、我到家了. */
const SAYS = /[了啊呀吧啦我你他她是有在不没好]/;

/** Where `a` and `b` join, with a comma unless there is a mark already. */
const joined = (a: string, b: string) =>
  `${a.trim().replace(/[。.？?！!，,；;]+$/, '')}，${b.trim()}`;

/**
 * What `said` makes of `prev`, the request as it stood; null for what leaves it as it was. What is
 * not to be played with is left only for something that has nothing to do with it.
 */
export function followUp(prev: string, said: string, now: Date): Follow | null {
  const s = said.trim();
  if (!s || s === prev.trim()) return null;
  if (careOf(s)) return { how: 'new', text: s };
  if (AGAIN.test(s)) return { how: 'again', text: prev };
  if (BARE.test(s) || (cpLen(s) <= 16 && PUSH.test(s))) return null;
  if (/^(?:ack|hurry|probe)$/.test(kindOf(analyze(s), now))) return null;
  const sober = soberKind(prev, now);
  if (sober) {
    const leaves = !LEANS.test(s) && (sober !== 'grave' || (cpLen(s) >= 6 && WHOLE.test(s)));
    return leaves ? { how: 'new', text: s } : null;
  }
  if (OTHER.test(s)) return { how: 'other', text: prev };
  if (cpLen(s) <= 40 && s.split('\n').length === 1) {
    const to = swapIn(s);
    if (to) {
      for (const sort of SORTS) {
        const put = to.match(sort)?.[0];
        if (!put) continue;
        const from = prev.match(sort)?.[0];
        if (from && from !== put)
          return { how: 'swap', text: prev.replace(from, put), from, to: put };
      }
      if (PLACE_WORD.test(to) || TIME_WORD.test(to))
        return { how: 'add', text: `${to}${prev}`, to };
      return { how: 'add', text: joined(prev, to), to };
    }
    if (WISH.test(s) && !/[？?]$|吗$/.test(s)) return { how: 'add', text: joined(prev, s), to: s };
    // 科幻片 after 推荐一部电影: a word or two that only make sense on top of a request.
    if (cpLen(s) <= 8 && !WHOLE.test(s) && !SAYS.test(s) && WHOLE.test(prev))
      return { how: 'add', text: joined(prev, s), to: s };
  }
  return { how: 'new', text: s };
}

/** 要科幻的 → 科幻, 不要三体 → 三体: what is wanted and what is not, as said. */
export function wishesIn(s: string): { want: string[]; not: string[] } {
  const want: string[] = [];
  const not: string[] = [];
  for (const part of s.split(/[，,。；;、\n]|(?:但|但是|不过|而且|并且)/)) {
    const p = part.trim().replace(/[！!.~～]+$/, '');
    const no = p.match(
      /^(?:我)?(?:不要|别(?:要|用|写|推荐|放|加)?|不想(?:要|看|吃)?|不含|不吃|不看|不喜欢|除了|no|not|without)\s*(.{1,14})$/i,
    )?.[1];
    const yes = p.match(
      /^(?:我)?(?:想要|只要|最好是?|必须|得是?|要|喜欢|only|in)?\s*(.{1,14}?)的?$/i,
    )?.[1];
    if (no) not.push(no.replace(/(?:以外|之外)?的?$/, ''));
    else if (yes) want.push(yes);
  }
  return { want: want.filter(Boolean).slice(0, 3), not: not.filter(Boolean).slice(0, 3) };
}

/** The checks that take what was just said into what was asked: the first reads it. */
export function followChecks(fo: Follow, prev: string, said: string): Check[] {
  const s = q(clip(said.trim(), 16));
  const was = q(clip(prev, 18));
  const now = q(clip(fo.text, 26));
  if (fo.how === 'swap')
    return [
      () =>
        ck(
          '阅读',
          '用户的新消息',
          `用户又发来${s}`,
          `这句没有说要做什么，是接着上一条${was}说的`,
          `${q(fo.to ?? '')}要放进上一条的哪个位置，得先找出来`,
        ),
      () =>
        ck(
          '替换',
          q(fo.from ?? ''),
          '上一条里和它同一类的词，就是要换掉的那个',
          `${q(fo.from ?? '')}换成${q(fo.to ?? '')}，现在要答的是${now}`,
          `前面按${q(fo.from ?? '')}想过的都不算数了，哪几项能留，要一项一项看`,
        ),
    ];
  if (fo.how === 'again')
    return [
      () =>
        ck(
          '阅读',
          '用户的新消息',
          `用户说${s}`,
          `他觉得上一次不对，问的还是${was}`,
          '我还没有给出过答案，不对的只能是想的过程',
        ),
      () =>
        ck(
          '决定',
          '从哪一步重来',
          '不知道错在哪一步，就不能只改一步',
          '从第一步重新来最稳妥',
          '照原来的办法再走一遍，走到同一个地方还会停下',
        ),
    ];
  if (fo.how === 'other')
    return [
      () =>
        ck(
          '阅读',
          '用户的新消息',
          `用户又发来${s}`,
          `还是上一条${was}的事，他想要另一个`,
          '上一次想到的，他是不喜欢，还是没有看到，这句话里没有说',
        ),
      () =>
        ck(
          '决定',
          '换成什么样的',
          '只说了换，没有说往哪边换',
          '上一次想过的先不用，另外想一个',
          '另外想的要是还不如上一次的，他会说还是刚才那个好',
        ),
    ];
  if (fo.how === 'add') {
    const { want, not } = wishesIn(fo.to ?? said);
    const list = [...want.map((x) => `要${q(x)}`), ...not.map((x) => `不要${q(x)}`)].join('，');
    return [
      () =>
        ck(
          '阅读',
          '用户的新消息',
          `用户又补了一句${s}`,
          list && cpLen(list) <= 40
            ? `是接着上一条说的，加上的是：${list}`
            : `是接着上一条${was}说的`,
          '前面想过的几项，是在不知道这一句的时候定的',
        ),
      () =>
        ck(
          '合并',
          '前后两句话',
          '两句要放在一起读',
          `合起来是${now}`,
          '前面的要照新的要求重来，原来排好的顺序也要跟着变',
        ),
      ...want.slice(0, 2).map(
        (x): Check =>
          () =>
            ck(
              '核对',
              `${q(x)}这个要求`,
              '新加的要求要排在最前面',
              `先按${q(x)}筛一遍，不合适的划掉`,
              `怎样才算${q(x)}，用户和我的标准未必一样`,
            ),
      ),
      ...not.slice(0, 2).map(
        (x): Check =>
          () =>
            ck(
              '排除',
              q(x),
              `用户点名不要${q(x)}`,
              `${q(x)}已经划掉`,
              `和${q(x)}差不多的要不要一起划掉，用户没有说；差多少才算差不多，也没有说`,
            ),
      ),
    ];
  }
  return [
    () =>
      ck(
        '阅读',
        '用户的新消息',
        `用户又发来${s}`,
        '这一句单独就能看懂，和上一条不是一件事',
        `上一条${was}还没有答完，先答哪一条，用户没有说`,
      ),
    () =>
      ck(
        '决定',
        '先答哪一条',
        '两条不能同时想',
        `后发的这一条更急，先想${now}`,
        '先答了这一条，上一条是接着想，还是当作不用答了，还要再问',
      ),
  ];
}
