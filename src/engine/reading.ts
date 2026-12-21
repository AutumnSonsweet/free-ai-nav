// What a message was taken to mean, in one place: the kind, the matter it is about, what the user
// has already settled, and the sort of answer it calls for. Whatever words the thinking with,
// for any question at all, can go by this and need not read the message again.
import type { Facts } from './analyze.ts';
import { wishesIn } from './follow.ts';
import { clip, cpLen } from './text.ts';

/**
 * The sort of answer asked for: a reason, a name, a figure, yes or no, one of several, how to do
 * something, an account of something, a text or a picture to make, a change to files, or only a
 * reply to what was said.
 */
export type Answer =
  | 'reason'
  | 'name'
  | 'number'
  | 'yesno'
  | 'pick'
  | 'steps'
  | 'account'
  | 'text'
  | 'picture'
  | 'edit'
  | 'reply';

/** Something the user has said already about what is wanted: 科幻的, not 三体, 300 字以内. */
interface Given {
  how: 'want' | 'not' | 'limit';
  /** In the user's words. */
  text: string;
}

export interface Reading {
  /** One of the ids in ./kinds. */
  kind: string;
  /** The whole request as it now stands, with what later messages did to it. */
  text: string;
  /** What it is about, in the user's words, the asking left out: 天是蓝的, 请假条. */
  topic: string;
  given: Given[];
  answer: Answer;
}

const WHY =
  /怎么(?:引起|来|造成|形成|产生|灭绝|消失|出现|死)的|怎么回事|咋回事|证明|推导|为什么|为啥|怎么会|怎么老|什么原因|\bwhy\b/i;
const ASKS_HOW = /怎么(?!样)|怎样(?!的)|如何|咋/;
const HOW_TO = /怎么|怎样|如何|步骤|方法|教我|\bhow (?:do|to|can|should)\b/i;
const HOW_MUCH =
  /多少|多[高大长远重久深快宽厚](?!程度)|(?<![十好这那哪等过前近后没])几[岁个点度天年月号楼斤公米步次根条只颗粒枚位层集章页站口瓶杯碗块元毛分秒周克升]|第几|等于几|什么时候|哪[天年]|\bhow (?:many|much|tall|long|far|old|big)\b/i;
const YES_NO =
  /(?:(?<!干)[吗嘛]|(?<![什怎多那这])么)\s*[？?。]*$|(.)不\1|(?<!无论)是否|能否|可否|有无|是不是|能不能|会不会|有没有|要不要|该不该|可不可以|^(?:is|are|am|was|were|do|does|did|can|could|will|would|should|has|have)\b/i;
const WHICH =
  /去哪(?:儿|里)?(?:玩|逛|好|比较|合适|吃|旅游)|哪个|哪[款部家种本台]|还是|推荐|\bwhich\b|\bor\b/i;
/** 有哪些、属于什么、在哪: something to be named, or told in a few words. */
const NAMED = /为何\s*[？?]?$|哪些|哪里|哪儿|在哪|哪几|几[块种类个]|什么|啥|干[嘛吗]/;

/** A text by what it is called, where it stands last: 红楼梦读后感 800 字. */
const PIECE =
  /(?:读后感|观后感|心得|体会|致谢|[讲稿话]稿|[^底]稿|主持词?|台词|致辞|标语|口号|文案|简介|大纲|提纲|目录|模板|样例|范文|方案|计划书?|[周日月年]报|周记|日记|总结|小结|报告|论文|作文|文章|综述|清单|课程表|试卷|评论|评语|诗句?|歌词|故事|段子|短语|句子|锦囊|承诺|公文|公告|通告|祝福语?|(?<![电通对神])话|(?<![微短])信|宣传语|广告语|广告词|规章制度|章程|倡议书|申请书?|说明书|问卷|新闻|推文|贺词|[^保]证明|检讨书?|脚本|剧本|(?:英文|中文|精简)版本?)(?:\s*[一二两三四五六七八九十\d]+\s*(?:[个条篇份句段首]|字(?:左右|以上|以内)?|zi))?$/i;
/** Texts nobody asks to have explained: 介绍我们店的宣传语 is to be written. */
const MADE =
  /(?:宣传语|广告[语词]|标语|口号|文案|推文|贺词|祝福语?|致辞|主持词|[^底]稿子?|检讨书?|请假条|情书|顺口溜)$/;
/** A text asked for by what is to be done: 描写一个……、给我一篇……、出一份……. */
const TO_WRITE =
  /^(?:请|帮我|给我)*(?:赞美|歌颂|夸夸|夸一夸|夸|赞扬|表扬)(?:一下|下)?(?=.{2})|(?:^|[，,。；;：:\s])(?:请|你|帮我?|给我?|替我?|需要|想要?|要|我|现在|QA){0,5}\s*(?:描写|撰写|创作|编写|作(?=一)|起草|草拟|列举|列出|罗列|策划|写|寫|(?:来|提供|给出|产出|制作|制定|整理|出|做|要|需要|给我?|给出)\s*(?:一[个份篇段张些条首套]|[两二三四五六七八九十几\d]+\s*[个份篇段条首]))|(?:需要|想做|想写)\s*一[篇份]|给[他她]写的|(?:围绕|结合|根据|基于|关于|针对|以|为|就)[^，,。]{1,24}(?:写|[做作出列])\s*一[个份篇]|[一二两三四五六七八九十\d]+\s*个论点/;
/** What is told of a matter: 交换机的作用, 火山的成因. */
const MATTER =
  /(?:作用|意义|影响|区别|差别|不同|异同|联系|关系|原理|机[制理]|定义|概念|含义|概况|现状|趋势|发展|历程|历史|背景|目的|原因|成因|因素|动因|优势|[优缺]点|好处|坏处|弊端|特[点征性]|分类|类型|种类|组成|成分|结构|流程|过程|途径|方[法式]|策略|措施|规范|标准|要求|制度|问题|风险|重?难点|内容|知识|参数|算法|协议|理解|认[识知]|看法|应用|前景|规划|目标|功能|用途|性质|条件|教程|攻略|介绍|说明|解[析读]|案例|例子|答案|名称|排名|时间|电话|网址)$/;
const TELL =
  /(?:^|[，,。；;：:\s])(?:请|并|你|帮我|给我|可以|帮助我?|用中文|使用中文|详细|具体|深入|从.{1,12}角度?)*(?:分析|阐述|论述|试述|简述|叙述|描述|谈谈|谈|聊聊|讲讲|说说|介绍|科普|解释|说明|研究|探讨|讨论|评价|检索|证明|何谓|看)(?!起来)/;
/** 我、了、不、很: words of a sentence that says something, and is no mere heading. */
const SAID =
  /[我你您他她它咱]|[了吧啊呀哦嘛]$|不|没|太|很|好[^处的]|真|请|被|已经|正在|终于|[！!]|\p{Extended_Pictographic}/u;

/** 施工现场监督管理风险: a matter named, with nothing said of it and nothing asked. */
const heading = (s: string) =>
  !SAID.test(s) &&
  !/^那?[好行嗯哦对]/.test(s) &&
  !/[。？?；;]./.test(s) &&
  cpLen(s) >= 2 &&
  cpLen(s) <= 48 &&
  /\p{L}/u.test(s);

/** Something does not work, and nobody is named: it is to be put right. */
export const FAULT = /无法|错乱|失败|异常|报错|[打连开登用]不[开上了]|不(?:生效|影响|显示|起作用)/;

/** Where nothing is asked in so many words: by what is to be done, or by what is named last. */
function wanted(kind: string, text: string): Answer {
  const s = text.replace(/[\s，,。.！!]+$/u, '');
  if (TO_WRITE.test(s) || MADE.test(s)) return 'text';
  if (TELL.test(s)) return 'account';
  if (PIECE.test(s)) return 'text';
  if (MATTER.test(s)) return 'account';
  // 我打不开门 is told to somebody; SSL 无法建立链接 is typed to have it mended.
  if (kind === 'report') return 'reply';
  if (FAULT.test(s) && !/我/.test(s)) return 'steps';
  if (/\d{2,}\s*(?:字|左右)/.test(s) && !/我/.test(s)) return 'text';
  if (/(?:^|[，,])\s*(?:计算|求(?!助|推荐|职))/.test(s) && /\d|坐标|长|面积/.test(s))
    return 'number';
  return heading(s) ? 'account' : 'reply';
}

/** A long quotation is what is spoken of; the words in it ask nothing. */
const unquoted = (s: string) =>
  s.replace(/「[^」\n]{5,}」|『[^』\n]{5,}』|“[^”\n]{5,}”|"[^"\n]{5,}"|《[^》\n]{3,}》/g, '「」');

/** What each kind calls for where the wording does not say otherwise. */
const USUAL: Readonly<Record<string, Answer>> = {
  edit: 'edit',
  project: 'edit',
  debug: 'reason',
  error: 'reason',
  code: 'text',
  write: 'text',
  polish: 'text',
  translate: 'text',
  limit: 'text',
  draw: 'picture',
  math: 'number',
  time: 'number',
  live: 'account',
  news: 'account',
  fact: 'name',
  explain: 'account',
  choice: 'pick',
  advice: 'steps',
  health: 'steps',
  yesno: 'yesno',
};
/** Kinds whose answer is not told by the words of the question: the rest go by those first. */
const FIXED = new Set(
  'edit debug error code write polish translate limit draw choice yesno refuse greeting hurry ack mood probe self remind'.split(
    ' ',
  ),
);

/** Kinds that take what no word of asking marks. */
const LOOSE = new Set(['other', 'report', 'task', 'grave', 'politics']);

function answerOf(kind: string, whole: string): Answer {
  const text = unquoted(whole);
  const usual = LOOSE.has(kind) ? wanted(kind, text) : (USUAL[kind] ?? 'reply');
  // x 是什么意思 is put to a dictionary, and wants to be told.
  if (kind === 'translate' && /什么意思|啥意思/.test(text) && !/翻译|译成/.test(text))
    return 'account';
  if (kind === 'code' && WHY.test(text)) return 'reason';
  if (kind === 'code')
    return /改|重构|优化|修|\b(?:fix|refactor|review|debug)\b/i.test(text) ? 'edit' : usual;
  if (FIXED.has(kind)) return usual;
  if (kind === 'project')
    return ASKS_HOW.test(text)
      ? 'steps'
      : /改|修|加|删|写|重构|升级|迁移|fix|add|remove/i.test(text)
        ? 'edit'
        : 'account';
  if (LOOSE.has(kind) && TO_WRITE.test(text)) return 'text';
  if (LOOSE.has(kind) && /什么意思|啥意思|是?指[什啥]|怎样的/.test(text)) return 'account';
  // 可以帮我写几句歌词吗 asks for the words, and not whether I could.
  if (kind === 'yesno' && /[帮给替]我.{0,4}(?:写|创作|[编列做找]|推荐)/.test(text)) return 'text';
  if (kind === 'advice' && TELL.test(text)) return 'account';
  // 不知道怎么办，是先去，还是再等等: two ways out are given with it.
  if (kind === 'advice' && /[是先要].{1,14}还是.{1,14}/.test(text)) return 'pick';
  if (kind === 'advice' && /建议[。\s]*$/.test(text) && heading(text)) return 'text';
  if (WHY.test(text)) return 'reason';
  if (kind === 'explain' && ASKS_HOW.test(text)) return 'steps';
  if (YES_NO.test(text)) return 'yesno';
  if (kind === 'math') return /哪|谁/.test(text) ? 'pick' : 'number';
  if (HOW_MUCH.test(text)) return 'number';
  if (/谁|\bwho\b/i.test(text)) return 'name';
  if ((LOOSE.has(kind) ? ASKS_HOW : HOW_TO).test(text) && !/怎么样/.test(text)) return 'steps';
  if (WHICH.test(text) && kind !== 'fact') return 'pick';
  if (NAMED.test(text) && !/^(?:explain|advice|project)$/.test(kind))
    return /是一?[家种个]什么/.test(text) ? 'account' : 'name';
  if (kind === 'fact' && text !== whole)
    return wanted(kind, text) === 'reply' ? usual : wanted(kind, text);
  return usual;
}

const LEAD =
  /^(?:请问|请(?!假|客|教|柬|求)|麻烦你?|[帮给替]我(?!的)|帮忙|我想(?:知道|问|要|让你)|想问|问一?下|告诉我|能不能|可不可以|可以|能|你(?:能|会|知道|帮我|觉得)|用[^，,]{1,12}?(?=写|画|解释|介绍|翻译)|(?:详细|具体|深入|举例)(?:地|的)?(?=[说描介分解阐])|解释|讲讲|讲一?个?|[谈聊](?:[谈聊]|一谈|一聊)|阐述|论述|描述|分析(?!师|报告|仪)|何谓|列一?个?|说说|介绍|推荐|翻译|总结|查(?:一?查)?|搜(?:一?搜)?|写[首篇封段份个]?|画|做|生成|起草|想|为什么|为啥|怎么(?:才能)?|怎样(?:才能)?|如何(?:才能)?|什么是|谁(?:写|画|拍|唱|演|发明|建|修|提出)的|谁|一下|下|一[个条首篇段张份封只部句]|几[个部本条句]|个|些|关于|please|can you|could you|help me|tell me|give me|write|draw|explain|what(?:'s| is| are)|who(?:'s| is)|why (?:is|are|do|does)|how (?:do|does|to)(?: i)?|the|an?|me)(?:\s+|(?=\P{L})|(?=\p{Script=Han}))/iu;
const TAIL =
  /(?:是?怎么回事|是什么意思|什么意思|是什么|是谁|是哪[里个]?.*|在哪[里儿]?|是多少|等于[几多]少?|有多[高大长远重久]|要?多[高大长远重久]|多少钱?|几[岁点度号]|有什么区别|怎么(?:办|样|写|做|用|分|回事)?|为什么|好不好|行不行|好吗|对吗|吗|呢|吧|了没)[啊呀]?$/u;

/** Kinds told what to work on after a colon: 翻译成英文：… */
const ON_TEXT = new Set('polish translate draw limit write'.split(' '));

const HELLO = /^(?:你好|您好|嗨|在吗|hi|hello)$/i;
const MAKES =
  /[帮给替]我|写|画|列|拟|起|取|讲|翻译|润色|改|总结|\b(?:write|draw|translate|tell)\b/i;

/** The matter itself: the request with the asking taken off both ends. */
function topicOf(kind: string, f: Facts, text: string): string {
  const named =
    f.files[0] ??
    /\b(?:def|function|class|func|fn)\s+(\w{1,40})/.exec(text)?.[1] ??
    /(?:题目|主题|标题)(?:是|为|叫)\s*([^，,。；;\n]{1,24})/.exec(text)?.[1];
  if (named) return named;
  if (kind === 'translate' && f.quotes[0]) return clip(f.quotes[0], 24);
  const given =
    ON_TEXT.has(kind) || /^explain like/i.test(text)
      ? /^[^：:\n]{1,24}[：:]\s*(\S.*)/.exec(text)?.[1]
      : undefined;
  if (given) return clip(given, 24);
  // Where nothing is asked, what was said is the matter, as it is.
  if (!(kind in USUAL) && answerOf(kind, text) === 'reply')
    return clip(text.replace(/[？?。.！!~～\s]+$/u, '') || text, 24);
  const parts = text.split(/[，,。；;！\n：]|:\s/).filter((t) => t.trim() && !HELLO.test(t.trim()));
  // 明天考试，帮我列个复习计划: what is to be made is named where it is asked for.
  const asking = ON_TEXT.has(kind) ? parts.find((t) => MAKES.test(t)) : undefined;
  let s = (asking ?? parts[0] ?? text).trim();
  const bare = (t: string) => t.replace(/[？?。.！!~～\s]+$/u, '').trim();
  s = bare(s);
  for (let k = 0; k < 6; k++) {
    const cut = s.replace(LEAD, '').trim();
    if (cut === s || cpLen(cut) < 1) break;
    s = cut;
  }
  const cut = bare(s.replace(TAIL, ''));
  return clip((cpLen(cut) >= 1 ? cut : s) || f.topic, 24);
}

const LIMIT =
  /(?:不超过|不多于|不少于|最多|最少|至少|大概|大约|控制在|预算)?\s*(?:\d+(?:\.\d+)?|[一二两三四五六七八九十百千万]+)\s*(?:个?字|句话?|段|页|元|块钱?|万|分钟|小时|个人|岁)(?:以内|以下|以上|左右|之内)?/g;
const LIMITED = new Set(
  'write polish translate choice advice limit code draw task explain'.split(' '),
);

function givenIn(kind: string, text: string): Given[] {
  const out: Given[] = [];
  const add = (how: Given['how'], text: string) => {
    const t = text.trim();
    if (t && !out.some((g) => g.text.includes(t))) out.push({ how, text: t });
  };
  if (LIMITED.has(kind))
    for (const m of text.matchAll(LIMIT))
      if (!/^一\s*(?:个人|段)$/.test(m[0].trim())) add('limit', m[0]);
  // The first clause is the request itself; what is wanted of it comes after.
  const [first = '', ...rest] = text.split(/[，,。；;\n]/);
  // 一只猫 counts; 只改这一处 limits.
  for (const m of text.matchAll(
    /(?<![\d一二两三四五六七八九十几这那每半]\s?)(?:只要|只需|只|仅)([^，。,.!！?？\n]{1,14})/g,
  ))
    add('want', m[0]);
  for (const m of first.matchAll(
    /(?:(?<![特区分级性类辨鉴识个])别(?![人的墅名称处致])|(?<!要)不要|不用|不许|禁止|无需)([^，。,.!！?？\n]{1,14})/g,
  ))
    add('not', m[1] ?? '');
  for (const part of rest) {
    const { want, not } = wishesIn(part.replace(/^\s*要求(?=.)/, '要'));
    for (const w of not) add('not', w);
    if (/^(?:要不要|能不能|会不会|该不该)|[吗呢？?]$/.test(part.trim())) continue;
    if (/^(?:我)?(?:要|想要|只要|最好|必须|得|喜欢|适合|用|带|加)|的$/.test(part.trim()))
      for (const w of want) add('want', w);
  }
  return out.slice(0, 6);
}

/** Reads a message already taken for `kind`; `text` is the whole request as it stands. */
export function readingOf(kind: string, f: Facts, text: string): Reading {
  const head = text
    .slice(0, 500)
    .replace(/怎麽/g, '怎么')
    .replace(/為什麼/g, '为什么');
  return {
    kind,
    text,
    topic: topicOf(kind, f, head),
    given: givenIn(kind, head),
    answer: answerOf(kind, head),
  };
}
