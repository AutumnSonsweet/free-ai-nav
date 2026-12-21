// Which of the things the five ways can think about a message is, going by what the engine took it
// for, and the pieces of the sentence that go with it: who, does what, which two, how many.

import type { Facts } from '../engine/analyze.ts';
import { FAULT, type Reading as Taken } from '../engine/reading.ts';
import { wordsIn } from '../engine/segment.ts';
import { cpLen, spaced } from '../engine/text.ts';
import type { Reading, Want } from './read.ts';
import { takes, topicOf } from './topic.ts';
import { cut, sortOf, tidy } from './words.ts';
import type { Op } from './work/file.ts';

const ARTICLE =
  /(?<![为以])一?[封篇首段份句条张副]?(情书|道歉信|感谢信|辞职信|辞职报告|请假条|检讨书?|周报|日报|月报|年终总结|总结|报告|简历|自我介绍|作文|文章|小说|故事|笑话|段子|诗歌?|歌词|歌|对联|祝福语?|贺词|文案|广告语|朋友圈|邮件|消息|短信|微信(?!.{0,2}(?:自动|文案|通知|推文|小程序|群))|私信|留言|便条|信|通知|标题|评语|读后感|观后感|演讲稿|发言稿|剧本|日记|口号|宣传语|标语|(?:欢迎|欢送|答谢|开幕|闭幕|祝酒)[词辞]|方案|计划书?|大纲|提纲|目录|清单|模板|章程|制度|合同|协议|倡议书|申请(?:书|(?=$|[，,。]))|致辞|主持词|台词|贺词|简介|说明书|心得体会|心得|体会|周记|问卷|试卷|影评|书评|论文|综述|承诺书?|句子|对话|顺口溜|谜语|PPT|笑话)(?!里|中的?|相关|有关|[^，,。]{0,2}领域)/i;
/** Whether it is the name of something that is written: 试卷, though it is cut out of 测试卷. */
export const written = (form: string) => ARTICLE.exec(form)?.[1] === form;
/** 论文致谢, 论文初稿意见: the part of it that is to be written. */
const PART_OF =
  /^[^，,。；的]{0,4}?的?(意见|致谢|提纲|大纲|目录|摘要|题目|标题|开头|结尾|主题|封面)(?=$|[，,。；\s])/;
/** The last thing a sentence names that can be written: 方案 of 施工组织设计方案. */
const LAST = new RegExp(`^.*${ARTICLE.source}`, 'is');

/** 列出 20 种常见的野菜. */
const LISTED =
  /^(?:请|帮我|给我|麻烦|你)*(?:列举|列出|罗列|例举)(?:出|一下)?\s*(?:一些|几[个种条类]|[\d一二两三四五六七八九十百]+\s*[个种条类家款项])?(?:的)?\s*([^，,。；;]{2,24})/;

/** What is written in code. */
const CODE =
  /代码|脚本|程序(?!员)|函数|算法|排序|爬虫|网页|贪吃蛇|小游戏|SQL|正则|组件|计算器|爬取|俄罗斯方块/i;

export const GOOD =
  /考上|中奖|升职|加薪|涨工资|通过了|成功|赢了|开心|高兴|录取|拿到|终于|生日|结婚|怀孕|出生|放假|脱单|表白成功|瘦了/;
const BAD =
  /骂|分手|失恋|裁员|被裁|失业|丢了|弄丢|坏了|摔|难过|伤心|难受|烦|累|哭|吵架|迟到|堵车|加班|挂科|没考[上好过]|考砸|生病|感冒|发烧|疼|痛|失眠|睡不着|掉进|被偷|被骗|后悔|尴尬|输了|讨厌|扣|停电|糊了|忘(?:了|记)带|赶不上|错过|没赶上|不理我|吵醒|压力|焦虑|崩溃|害怕|担心|倒霉|欠/;
/** Whether something has gone wrong, by the words for it. */
export const trouble = (s: string) => BAD.test(s) || GRAVE.test(s);

/** Somebody is ill, hurt, gone or out of work. */
export const GRAVE =
  /不(?:肯|爱|想)?吃(?:东西|饭|不喝)|[天顿]没吃|吃不下|不喝水|没(?:有)?精神|不舒服|难受|呕吐|吐[了血]|拉肚子|受伤|流血|住院|手术|确诊|癌|生病|病了|发烧|去世|过世|死了|没了$|不在了|走丢|不见了|找不到了|离家出走|失业|被裁|裁员|离婚|分手|失恋|流产|抑郁|焦虑|崩溃|破产|被骗|出车祸|车祸|家暴|霸凌|被打/;

const FACT =
  /谁|哪里|哪儿|哪个|哪一?[年天部种位家]|什么时候|几[点号月年个天岁次种层条只根颗块张本双件位座家口头辆]|几$|多少|多久|多远|多高|多大|多长|多重|多深|多快|多厚|when|where|who|how (?:many|much|long|far|old|tall|big)/i;
const factForm = (w: string) =>
  /谁|哪一?位|who/i.test(w)
    ? 'person'
    : /哪里|哪儿|where/i.test(w)
      ? 'place'
      : // 索引什么时候会失效 asks on what condition, and for no date.
        /时候[才就]?会(?!下[雨雪]|放假|开|来|到|结束|发|出|停)/.test(w)
        ? 'thing'
        : /时候|几[点号月年]|哪一?[年天]|when/i.test(w)
          ? 'time'
          : /哪/.test(w)
            ? 'thing'
            : 'number';

/** 人有多少颗牙 asks about 人的牙, and 地球离太阳多远 about the way between them. */
export const amount = (s: string) => {
  const of = s.match(
    /^(.+?)(?:一共|总共|大概)?有(?:多少|几)(?![^的]$)[个只条颗粒根块张本把双件位种座家口头匹辆层枚支瓣片棵]?(\p{Script=Han}{1,5})$/u,
  );
  const far = s.match(/^(.+?[离到].+?)(?:有|大概)?多远$/);
  return of ? `${of[1]}的${of[2]}` : far ? `${far[1]}的距离` : '';
};

const PICK: [RegExp, string][] = [
  [
    /(?:晚上|周末|周[一二三四五六日天]|假期|放假|下班|在家|下雨天?|过年)\S{0,4}(?:干|做)(?:点|些)?(?:什么|啥|嘛)/,
    '去处',
  ],
  [/[饭餐菜]\S{0,3}(?:做|煮|弄|烧|炒)(?:点|些)?(?:什么|啥)/, '吃的'],
  [/吃(?:点|些)?(?:什么|啥)|有(?:什么|啥)好吃/, '吃的'],
  [/喝(?:点|些)?(?:什么|啥)/, '喝的'],
  [
    /去哪(?:儿|里)?(?:玩|逛|旅游|转转|比较|最)?(?:好|合适)?(?:玩|呢)?$|去哪(?:儿|里)?(?:玩|逛|旅游|转转)|玩(?:点)?(?:什么|啥)|有(?:什么|啥|哪些)好玩/,
    '去处',
  ],
  [/(?:什么|啥)礼物|送\S{0,8}(?:什么|啥)/, '礼物'],
  [/看(?:点)?(?:什么|啥)|有(?:什么|啥)好看/, '看的'],
  [/听(?:点)?(?:什么|啥)/, '听的'],
  [/穿(?:什么|啥)/, '穿的'],
  [/买(?:点)?(?:什么|啥)/, '买的'],
  [/养(?:什么|啥)/, '养的'],
  [/学(?:点)?(?:什么|啥)/, '学的'],
];

export type Part = Partial<Reading> & { want: Want };

const LANG = '(英文|英语|中文|日文|日语|韩语|韩文|法语|德语|俄语|西班牙语)';
/** 以下内容输出英文, 请译成日语: to be put into another language, though nobody says 翻译. */
const INTO = new RegExp(
  `(?:输出|给出|改成|改为|写成|转成|转为|变成|换成|返回)(?:成|为)?(?:一[份版])?(?:地道的?|标准的?|对应的?|纯)?${LANG}(?:版本?|译文|翻译|表达)?(?=$|[，,。：:；;！!\\s（(])|(?:^|[，,。：:；;\\s])(?:请|帮我)?译(?:成|为|作|一下|文)?\\s*${LANG}?(?=[：:，,。\\s]|$)|[中英日韩法德汉]译[中英日韩法德汉]`,
);
/** What is asked for first of all: a story in English is written, and not translated. */
const MAKES_ONE = /写(?!成)|生成|画|列|讲|回答|介绍|解释|说明|代码|程序|界面|软件|怎么|如何/;
/** 三个英文关键词: a few words are wanted, and nothing about what they mean. */
const KEYS = /(英文|英语)?(?:的)?(关键词|关键字|搜索词|标签|hashtags?)/i;
/** 写微信自动回复, 群里发个消息: something to be sent as it is. */
const SENT =
  /自动回复|(?:发|通知|说)(?:到|在|给)?[^，,。]{0,6}群(?![体众主岛])|群里?(?:发|通知|公告|说)|群发|^给[^，,。给]{1,6}(?:道(?:个|一下)?歉|请(?:个|一天|半天)?假|回(?:个|一)[条句]?(?:话|消息))(?=$|[，,。])/;
const TOLD = /^(?:请|帮我|麻烦)?(?:通知|提醒|告知)(?!.*(?:模板|格式|流程|功能))\S{4,}/;
/** 实现点击复制的功能: something a program is to do. */
const BUILT =
  /^(?:请|帮我|给我|麻烦)*(?:用[^，,]{1,12}?)?(?:实现(?!.{0,8}(?:梦|目标|自由|理想|愿望|价值|盈利|增长|富裕|现代化))|(?:开发|搭建|做|写|编写|封装)一?[个套]?[^，,]{2,24}?(?:组件|接口|插件|弹窗|编辑器|轮播图?|验证码|倒计时|下拉框|爬虫|播放器|小程序|网页|网站|页面))/;
const QUESTION = /怎么|如何|怎样|什么|哪|为什么|吗|多少|[？?]/;
/** 有没有, 有……吗: whether there is one. */
const FOUND = /有没有|有.{2,}[吗嘛]$/;
/** 有没有用, 有副作用吗: that is asked of a thing, and nothing is looked for. */
const EFFECT =
  /^(?:用|效|必要|可能|关系|道理|意义|影响|好处|坏处|害处|危害|危险|风险|副作用|帮助|作用|区别|问题|毒|效果|后遗症|希望|前途|资格|权利?|机会|借鉴|办法|水|人|生命|空|时间|事|病)/;

/** 这家医院怎么样: what it is worth, and not what the word means. */
const RATED =
  /^(.{2,16}?)(?:到底|究竟|现在)?(?:怎么样|咋样|好不好|靠不靠谱|靠谱吗|口碑(?:怎么样|如何|好吗))$/;
/** 天气怎么样 asks for a fact, and 明天去怎么样 for a yes. */
const NOT_RATED = /(?:天气|情况|前景|进展|效果|感觉|身体|心情|最近|状况|形势|成绩|结果|这样|那样)$/;

/** What to call a thing to be sent or a few words, and whom it is for: no part of what it says. */
const ASKED_FOR =
  /^给[^，,。]{1,6}道(?:个|一下)?歉|(?:[一二两三四五六七八九十几\d]+\s*个)?(?:英文|英语)?的?(?:关键词|关键字|搜索词|标签)|[写发]?一?[条个封]?(?:微信|邮件|群|QQ)?的?自动回复|(?:在|往)?群里?发一?[个条]?(?:消息|通知)?|发(?:到|在)?[^，,。]{0,4}群里?用?|(?:通知|提醒|告知)(?:一下)?(?:全体|各位|所有)?(?:业主|大家|家长|客户|同事|员工|同学|学生|住户|居民|用户)?们?/g;
/** The message as far as it says what such a piece is to be about. */
export const matter = (s: string, form: string) =>
  SENDS.test(form) ? s.replace(ASKED_FOR, '，') : s;
/** Pieces asked for by what is to be done with them, whatever words the message has for them. */
export const SENDS = /^(?:自动回复|通知|消息|关键词|英文关键词)$/;

/** What the words of the request settle by themselves, whatever the message is full of. */
function plainly(s: string, f: Facts): Part | null {
  const head = s.split(/[：:]/)[0] as string;
  const into = s.match(INTO);
  if (into && !MAKES_ONE.test(head.replace(into[0], '')))
    return {
      want: 'edit',
      mark: '翻译',
      to: into[1] ?? into[2] ?? (f.han ? '英文' : '中文'),
      text:
        f.quotes.find((x) => cpLen(x) >= 2) ??
        f.raw.match(/[：:]\s*([^：:]{2,})$/s)?.[1]?.trim() ??
        '',
      form: 'translate',
    };
  if (
    /(?:下面|以下|上面|这)(?:这|的)?(?:句|段|篇|些|内容|文字)\S{0,6}?(?:扩充|扩写|扩展|压缩|缩减|精简)/.test(
      head,
    )
  )
    return {
      want: 'edit',
      mark: head.match(/扩充|扩写|扩展|压缩|缩减|精简/)?.[0] ?? '',
      to: /扩/.test(head) ? '详细' : '简短',
      text: (
        f.raw.match(/[：:]\s*([^：:]{2,})$/s)?.[1] ??
        // 把下面这句话扩充到 100 字今天的会议……: what is left after the request.
        f.raw.match(
          /(?:扩充|扩写|扩展|压缩|缩减|精简)(?:[到成为至]?\s*\d+\s*字?(?:左右|以内)?|一下)?[，,。\s]*(.{8,})$/s,
        )?.[1] ??
        ''
      ).trim(),
      form: 'reword',
    };
  // 列举一些常绿的树: a list is looked up, and has no first line to be written.
  const listed = s.match(LISTED);
  if (listed && !ARTICLE.test(listed[1] as string))
    return { want: 'fact', mark: '哪些', claim: `${listed[1]}有哪些`, form: 'thing' };
  // 我家狗得了细小，想了解一下: he tells it to be told about it.
  const curious = s.match(
    /^(.{2,}?)[，,]?\s*(?:我|就)?想(?:要)?(?:多|再|先)?了解(?:一下|下|更多)?$/,
  )?.[1];
  const about = curious ? topicOf(curious) : undefined;
  if (about?.sure) return { want: 'what', mark: '了解', it: about.text, form: 'term' };
  const rated = s.match(RATED)?.[1];
  if (rated && !NOT_RATED.test(rated)) {
    const t = topicOf(rated);
    // 这家店的售后靠谱吗 is of the shop as well.
    if (
      t.sure &&
      (t.text === tidy(rated) || /^的\p{Script=Han}{2,4}$/u.test(rated.replace(t.text, '')))
    )
      return {
        want: 'is',
        mark: '怎么样',
        claim: `${t.text}好`,
        subj: t.text,
        pred: '好',
        form: 'rate',
      };
  }
  const keys = head.match(KEYS);
  if (keys && /给|提供|列|想|写|生成|提取|提炼|来|输出/.test(head) && !QUESTION.test(head)) {
    const n = s.match(/[一二两三四五六七八九十几\d]+\s*个/)?.[0] ?? '';
    return { want: 'write', mark: '给', form: keys[1] ? '英文关键词' : '关键词', conds: [n] };
  }
  if ((SENT.test(s) || TOLD.test(s)) && !QUESTION.test(s) && !/祝福|文案|祝贺|诗|笑话/.test(s))
    return {
      want: 'write',
      mark: '发',
      form: /自动回复/.test(s) ? '自动回复' : /通知|公告|提醒|告知/.test(s) ? '通知' : '消息',
    };
  if (BUILT.test(s) && !QUESTION.test(s) && !/方案|报告|文案|介绍|计划|论文/.test(s))
    return { want: 'code', mark: '写', form: '功能' };
  return null;
}

/** A reader gives the pieces of one want, or nothing when the sentence shows none it can use. */
type Reader = (s: string, f: Facts, e: Taken) => Part | null;

const READERS: Partial<Record<Want, Reader>> = {
  // 把 X 改成 Y、润色、翻译
  edit: (s, f) => {
    const given = f.raw.match(/[：:]\s*([^：:]{2,})$/s)?.[1] ?? '';
    const text = f.quotes.find((x) => cpLen(x) >= 2) ?? given.trim();
    const m = s.match(
      /(?:把|将|^|[，,])\s*(?:(\S+?|[\w./-]+)\s*(?:里面|里边|里|中)的?\s*)?(.+?)\s*(?:改成|改为|改到|换成|替换成|替换为|变成|设成|设为|设置成|设置为|调成|调到|重命名为)\s*([^，,。；;]+)/,
    );
    const only = (s.match(/(?:只|仅)(?:改|动|要)[^，,。；;]{1,10}/g) ?? []) as string[];
    const named = f.files[0] ?? (/readme/i.test(s) ? 'README.md' : '');
    if (m && (named || /把|将/.test(s)) && !/^(?:这|那)(?:段|句|篇|封)/.test(m[2] as string)) {
      const bare = (x: string) => x.trim().replace(/^[「“"'`]|[」”"'`]$/g, '');
      const from = bare(
        (m[2] as string).replace(named || /$^/, '').replace(/^\s*(?:里面|里|中)?的/, ''),
      );
      const raw = (m[3] as string).trim();
      const to = /小写/.test(raw)
        ? from.toLowerCase()
        : /大写/.test(raw)
          ? from.toUpperCase()
          : bare(raw);
      return {
        want: 'edit',
        mark: '改成',
        from,
        to,
        file: named || (/^[\w./-]+$/.test(m[1] ?? '') ? (m[1] as string) : ''),
        text,
        conds: only,
        form: 'swap',
        op: 'swap',
      };
    }
    // Anything else to be done to a file that is named.
    if (named || f.files.length || /项目|代码|页面|接口|组件|按钮|登录/.test(s)) {
      const OPS: [RegExp, Op][] = [
        [/(?:删掉|删除|去掉|移除|删了|删)\s*(.*)/, 'drop'],
        [/(?:加上|添加|增加|补上|补充|新增|写上|插入|加)\s*(.*)/, 'add'],
        [
          /(?:修复|修一下|修|优化|重构|检查|看看|改一下|改|整理|精简|报错|有问题|bug)\s*(.*)/i,
          'fix',
        ],
      ];
      for (const [re, op] of OPS) {
        const hit = s.match(re);
        if (!hit) continue;
        const rest = (hit[1] ?? '')
          .replace(named, '')
          .replace(/^(?:一下|了|里|的|中)+|(?:里|中)?的?$/g, '');
        const before = s
          .slice(0, hit.index)
          .replace(/^.*(?:把|将|里的?|给)/, '')
          .replace(named, '');
        const what = (rest || before)
          .replace(/^[一两]?[个行句段]/, '')
          .replace(/[「」“”"'`]/g, '')
          .trim();
        return {
          want: 'edit',
          mark: hit[0].slice(0, 2),
          from: what,
          file: named,
          act: tidy(s),
          conds: only,
          form: op,
          op,
        };
      }
    }
    const tr = s.match(
      /(?:翻译|译)(?:成|为|一下)?\s*(英文|英语|中文|日文|日语|韩语|法语|德语)?|用(日语|英语|韩语|法语|德语|英文|日文)怎么(?:说|写)/,
    );
    if (tr && !/翻译官|翻译专业/.test(s))
      return {
        want: 'edit',
        mark: tr[2] ? '怎么说' : '翻译',
        to: tr[1] ?? tr[2] ?? (f.han ? '英文' : '中文'),
        text:
          text ||
          s
            .replace(tr[0], '')
            .replace(/^把|这句话|一下|成/g, '')
            .trim(),
        form: 'translate',
      };
    const re = f.head.match(
      /润色|改写|优化|梳理|改错|校对|缩短|(?:改|写|说|讲|表达|弄|变|回|发)得(?:更|再)?([^，,。：:]{1,8}?)(?:一?[点些]|$)|缩写|扩写|精简|纠错|换(?:个|一种|种)说法|修改(?:一下)?(?:这|下面)|(更?\S{1,4})(?:的|地)(?:语气|口气|说法|方式)/,
    );
    if (re)
      return {
        want: 'edit',
        mark: re[0],
        to: (re[1] ?? re[2] ?? (/精简|缩写|缩短/.test(f.head) ? '简短' : '')).replace(
          /^用|更/g,
          '',
        ),
        text,
        form: 'reword',
      };
    return null;
  },
  // 写一首关于秋天的诗、给猫起个名字、讲个笑话
  write: (s) => {
    const name = s.match(
      /(?:给|帮)?(.*?)(?:起|取|想)(?:[一二两三四五六七八九十几\d]*\s*个)?(?:好听的)?(?:(\S{1,8})的|(\S{2,4})(?=标题))?(名字?|网名|昵称|标题)/,
    );
    if (name) {
      const about = s.match(/(?:写的是|讲的是|内容是|关于)\s*([^，,。的]{1,10})/)?.[1];
      const on = (about ?? name[2] ?? (name[1] || (name[3] ?? '')))
        .replace(/^(?:帮我|请|给)+|的$/g, '')
        .replace(/^给/, '');
      return {
        want: 'write',
        mark: '起',
        form: name[4] === '标题' ? '标题' : '名字',
        it: on || '名字',
        conds: [
          s.match(
            /[一二两三四五六七八九十几\d]+\s*个(?=\S{0,6}(?:名|标题|昵称))(?:名字?|标题|昵称)?/,
          )?.[0] ?? '',
        ],
      };
    }
    const en = s.match(
      /\b(?:write|tell)\s+(?:me\s+)?(?:a|an)?\s*(?:\w+\s+)?(poem|story|joke|letter|email|essay|function|script)\b(?:\s+(?:about|on|for|to)\s+(.+))?/i,
    );
    if (en) {
      const zh: Record<string, string> = {
        poem: '诗',
        story: '故事',
        joke: '笑话',
        letter: '信',
        email: '邮件',
        essay: '文章',
        function: '函数',
        script: '脚本',
      };
      return {
        want: 'write',
        mark: 'write',
        form: zh[(en[1] as string).toLowerCase()] ?? '文章',
        it: en[2] ?? '',
      };
    }
    const len = s.match(/\d+\s*[字行句](?:左右|以内|以上)?/)?.[0];
    const praise = /^(?:请|帮我|给我)*(?:赞美|歌颂|夸|赞扬|表扬)/.test(s) ? '赞美的话' : '';
    const hit = s.match(/写|拟|出一|来一|给我/) ? s.match(ARTICLE) : s.match(LAST);
    const part = s.slice((hit?.index ?? 0) + (hit?.[0].length ?? 0)).match(PART_OF)?.[1];
    const named = (hit && part) ?? hit?.[1] ?? s.match(/写[一两几]?[句段].{0,8}?(话)/)?.[1];
    // 一条请大家交电费的群通知: what it is called stands last, and what it is to say before 的.
    // 我要做一个平台，帮我写一篇用户分析: what is asked for, after what it is for.
    const here =
      s.match(
        /(?:帮我|给我|请你?)(?:写|拟|起草)(?!一?[封篇首段份句条张副]?$)[^，,。；;]{2,}/,
      )?.[0] ?? s;
    const whole = here.match(
      /(?:写|发|拟|做|出|列|编|来|要|给我(?!们)|提供|生成|描写|列举|列出|整理)(?:出|一下)?\s*(?:[一二两三四五六七八九十几\d]+\s*)?(?:[个份段篇封首张条句些套]|字的?)?\s*([^，,。；;：:]{2,40}?)(?=$|[，,。；;：:])/,
    )?.[1];
    const at = whole?.lastIndexOf('的') ?? -1;
    const last = whole ? (at > 0 ? whole.slice(at + 1) : whole) : '';
    // 策划一场活动 asks for the plan of it.
    const plan = /^(?:请|帮我|帮忙)*策划/.test(s) ? '策划方案' : '';
    const bare = /^(?:具体|详细|简洁|简短|完整|专业|准确|通顺|那[种个]|这[种个])/.test(last)
      ? ''
      : last;
    const form = (named ?? (cpLen(bare) <= 8 ? bare.replace(/^的/, '') : '')) || plan || praise;
    const before = whole && at > 0 && (!named || last.includes(named)) ? whole.slice(0, at) : '';
    const on =
      s.match(/(?:题目|主题|标题)(?:是|叫|为)?[《「“"：:\s]*([^，,。》」”"]{1,12})/)?.[1] ??
      s.match(/(?:关于|以|描写|歌颂|赞美)\s*([^，,。]{1,16}?)(?=[的为，,。]|$)/)?.[1] ??
      s.match(/写给?(?:我的?)?(\S{1,6}?)的(?:情书|信|祝福|生日)/)?.[1] ??
      before;
    return {
      want: 'write',
      mark: '写',
      form,
      it: on.replace(/^(?:写?给|关于)/, ''),
      conds: len ? [len] : [],
    };
  },
  // 写一个判断质数的函数: code is written, and run.
  code: (s) => {
    const name = s
      .replace(/^(?:请|帮我|帮忙|给我|能不能|可以)+/, '')
      .replace(/用\s*[A-Za-z+#]+\s*(?:语言)?/, '')
      .replace(/^\s*(?:写|实现|生成|做|搞|来|编)(?:一下)?(?:[一两]?[个段份条些])?/, '')
      .replace(/(?:的)?(?:python|js|java|c)?\s*(?:函数|脚本|程序|代码|算法)$/i, '')
      .trim();
    return { want: 'code', mark: '写', form: s.match(CODE)?.[0] ?? '代码', it: name || '代码' };
  },
  // A or B
  versus: (all) => {
    if (/^(?:要不要|该不该)/.test(all)) return null;
    // Of a long sentence, the clause that has both.
    const s =
      cpLen(all) > 24 ? (all.split(/[，,](?!\s*还是)/).find((c) => /.还是/.test(c)) ?? all) : all;
    const m =
      s.match(
        /^(.{1,14}?)\s*(?:还是|vs\.?|\sor\s)\s*(.{1,14}?)(?:\s*(?:哪个|哪种|谁)(?:更|比较)?(.{1,8}))?$/i,
      ) ??
      s.match(/^(.{1,14}?)\s*(?:和|跟|与)\s*(.{1,14}?)\s*(?:哪个|哪种|谁)(?:更|比较)?(.{1,8})$/);
    if (!m) return null;
    const strip = (x: string) =>
      x
        .replace(/[，,]+$/, '')
        .replace(/^.*[，,]/, '')
        .replace(/^(?:我们?|你|咱们?)?(?:今晚|今天|明天)?(?:到底|应该|该|是|要|先|选)?/, '')
        .trim();
    const a = strip((m[1] as string).replace(/(?<=.{2})(?:比较好|更好|好)$/, ''));
    const b = strip((m[2] as string).replace(/(?:好|合适|比较好|更好)$/, ''));
    if (!a || !b) return null;
    // 西瓜是水果还是蔬菜: one thing, two classes.
    const of = (m[1] as string).match(/^(.{1,8}?)(?:到底)?(?:是|算)(.{1,8})$/);
    if (of && !/^(?:我|你)/.test(of[1] as string))
      return {
        want: 'versus',
        mark: '还是',
        subj: of[1] as string,
        a: of[2] as string,
        b: b.replace(/^算/, ''),
        by: '',
        form: 'class',
      };
    // 考驾照学手动挡还是自动挡: what stands before the first is said once, for both.
    const n = cpLen(a) - cpLen(b);
    if (n > 2 && a.at(-1) === b.at(-1))
      return {
        want: 'versus',
        mark: '还是',
        a: [...a].slice(n).join(''),
        b,
        by: m[3] ?? '好',
        conds: [[...a].slice(0, n).join('')],
      };
    return { want: 'versus', mark: '还是', a, b, by: (m[3] ?? '好').replace(/^一?[点些]/, '') };
  },
  // 要不要 X、该不该 X、值得 X 吗
  should: (s) => {
    const m =
      s.match(
        /^(.*?)(要不要|该不该|应不应该|应该不应该|需不需要|用不用|值不值得|有没有必要|是否应该|是否需要)(.+)$/,
      ) ??
      s.match(/^(.*?)(应该|需要|值得|有必要)(.+?)吗$/) ??
      s.match(/^(should i)()\s+(.+)$/i);
    if (!m) return null;
    const who = (m[1] as string).replace(/我|到底|，|,/g, '').trim();
    return {
      want: 'should',
      mark: m[2] || 'should',
      act: m[3] as string,
      subj: /should/i.test(m[1] as string) ? '' : who,
    };
  },
  // 为什么 X
  why: (s) => {
    const m = s.match(/^(.*?)(?:到底|究竟)?(为什么|为啥|为何|怎么会|凭什么)(.+)$/);
    if (m) {
      const pre = tidy((m[1] as string).replace(/^.*[，,]/, '')).replace(/到底$/, '');
      const post = tidy(m[3] as string);
      const [subj, pred] = pre ? [pre, post] : cut(post);
      return { want: 'why', mark: m[2] as string, claim: pre + post, subj, pred };
    }
    // How do planes stay up asks for the reason; how do I get up does not.
    const en =
      s.match(/^why\s+(?:is|are|do|does|did|can't|don't|was|were)?\s*(.+)$/i) ??
      s.match(/^how\s+(?:do|does|did|is|are|can)\s+(?!(?:i|you|we|one)\b)(.+)$/i);
    if (en) return { want: 'why', mark: 'why', claim: en[1] as string };
    const tail =
      s.match(/^(.+?)是?(?:为什么|为啥)$/) ??
      s.match(
        /^(.+?)[，,]?(?:到底|究竟)?(?:可能)?是?(?:因为|由)?(?:怎么回事|咋回事|什么原因|什么问题|怎么(?:引起|来|造成|形成|产生|消失)的)(?:造成|引起|导致)?的?$/,
      ) ??
      s.match(/^(?:请|帮我)?(?:证明|推导)(?:一下)?(.+?)(?:[，,].*)?$/);
    if (tail) {
      const it = tidy(tail[1] as string);
      const [subj, pred] = cut(it);
      return { want: 'why', mark: '为什么', claim: it, it, subj, pred };
    }
    return null;
  },
  // 今晚吃什么、推荐一本书
  pick: (s) => {
    // 挂哪个科, 归哪个部门管: one is right, and it is not for him to choose.
    if (
      /哪(?:个|一个)(?:科|部门|窗口|单位|国家|朝代|城市|省|年|月|季节|星座|版本)/.test(s) &&
      !/推荐|比较好|最好/.test(s)
    )
      return { want: 'fact', mark: s.match(/哪一?个/)?.[0] ?? '哪个', claim: s, form: 'thing' };
    const hit = PICK.find(([re]) => re.test(s));
    // 有什么好看的电影推荐: the thing is named after 的.
    const which = s.match(
      /有(?:什么|啥|哪些|没有)(\S{0,8}?)的([^的]{1,6}?)(?:可以)?(?:推荐)?(?:一下)?吗?$/,
    );
    if (which && (hit || /推荐/.test(s)))
      return {
        want: 'pick',
        mark: '推荐',
        form: which[2] as string,
        conds: cpLen(which[1] as string) > 2 ? [which[1] as string] : [],
      };
    const rec = s.match(
      /推荐(?:一下|下)?(?:我|给我)?\s*(?:[一二两三几\d]*\s*[个部本首款家种条些份只篇张道句]+)?\s*(.+)$/,
    );
    if (rec) {
      const body = (rec[1] as string).replace(/^(?:点|些)/, '');
      const at = body.lastIndexOf('的');
      const noun = at > 0 && at < body.length - 1 ? body.slice(at + 1) : body;
      const cond = at > 0 && at < body.length - 1 ? body.slice(0, at) : '';
      const lead = tidy(s.slice(0, rec.index)).replace(/^(?:帮我|给我|请|能不能|可以)+/, '');
      return {
        want: 'pick',
        mark: '推荐',
        form: hit?.[1] ?? noun.replace(/[，,].*$/, ''),
        conds: [cond.replace(/^(?:好看|好用|好吃|好听)$/, ''), lead].filter((x) => cpLen(x) > 1),
      };
    }
    const en = s.match(
      /\b(?:recommend|suggest)\s+(?:me\s+)?(?:a|an|some)?\s*(?:good\s+)?([a-z]+)/i,
    );
    if (en) return { want: 'pick', mark: 'recommend', form: en[1] as string };
    // 买什么衣服: the thing is named after 什么.
    const named = s.match(
      /[买选穿用看养学带吃喝](?:点|些)?(?:什么|啥)(?!比较|最|才|样|时|地方|东西)(\p{Script=Han}{2,4}?)(?:比较|最|更)?(?:好|合适)?$/u,
    );
    if (named)
      return {
        want: 'pick',
        mark: '什么',
        form: named[1] as string,
        conds: [tidy(s.slice(0, named.index))].filter((x) => cpLen(x) > 1),
      };
    if (!hit) return null;
    const lead = tidy(s.slice(0, s.search(hit[0]))).replace(/^(?:我们?|大家)/, '');
    return { want: 'pick', mark: '什么', form: hit[1], conds: cpLen(lead) > 1 ? [lead] : [] };
  },
  // 怎么 X、X 怎么办
  how: (s) => {
    const todo = s.match(/^(.+?)(?:怎么办|咋办|该怎么处理|怎么解决|如何是好)$/) ?? mending(s);
    if (todo) {
      const it = (todo[1] as string)
        .replace(/(?:我)?(?:现在|真的|也|都)*不知道(?:该|要|应该)?$/, '')
        .replace(/了?[，,]*$/, '');
      return { want: 'how', mark: '怎么办', it: it || '这件事', form: 'trouble' };
    }
    // 如何评价妙玉 asks for what is thought of her, and not for steps.
    const view = s.match(/^((?:如何|怎么|怎样)(?:评价|看待|看|理解|认识))(?!出)(.{2,})$/);
    if (view) return { want: 'what', mark: view[1] as string, it: view[2] as string, form: 'term' };
    const m = s.match(/^(.*?)(怎么样才能|怎样才能|怎么才能|如何才能|怎么|怎样|如何|咋)(.+)$/);
    if (m && !/^(?:样|了|回事|这么|那么|还|又|不|没|是|看$)/.test(m[3] as string)) {
      const pre = tidy((m[1] as string).replace(/^.*[，,]/, '')).replace(
        /^(?:我|请?教我|告诉我|该|应该)+|(?:我|该|应该|要)$/g,
        '',
      );
      const post = tidy(m[3] as string).replace(/^(?:才能|去|来)/, '');
      // 衣服上沾了油怎么洗 says what has happened; it is not a thing to be put after the verb.
      if (/[了着]|[上里]\S|[发起]\S$|[坏脏破堵漏裂锈断碎霉卡]$|太\S$/.test(pre) && cpLen(post) <= 2)
        return { want: 'how', mark: m[2] as string, it: pre, form: 'trouble' };
      // 孩子做事拖拉怎么引导: what somebody does, and how he is to be brought round.
      const who = wordsIn(pre)
        .slice(0, 3)
        .find((x) => sortOf(x.segment) === 'person')?.segment;
      if (
        who &&
        !pre.endsWith(who) &&
        /^(?:引导|沟通|教育|安抚|应对|改正|纠正|开导|劝|哄|管)$/.test(post)
      )
        return {
          want: 'how',
          mark: m[2] as string,
          it: pre,
          act: `${post}${who}`,
          form: 'trouble',
        };
      const act = deed(pre, post);
      return { want: 'how', mark: m[2] as string, act, form: 'act' };
    }
    const en = s.match(/^how\s+(?:do|can|should|to|would)\s*(?:i|you|we)?\s*(.+)$/i);
    return en ? { want: 'how', mark: 'how', act: en[1] as string, form: 'act' } : null;
  },
  // 什么是 X、X 和 Y 有什么区别
  what: (s, _f, e) => {
    const diff = s.match(
      /^(.+?)\s*(?:和|跟|与)\s*(.+?)(?:之间)?的?(?:有什么区别|有啥区别|的区别|区别是什么|有什么不同|区别)/,
    );
    if (diff)
      return {
        want: 'what',
        mark: '区别',
        // C# 中 Task 和 Thread: where they are is no part of the first.
        a: (diff[1] as string).replace(/^.+?(?:中|里面?)的?\s*(?=.{2})/, ''),
        b: diff[2] as string,
        it: spaced(`${diff[1]}和${diff[2]}的区别`),
        form: 'differ',
      };
    // What has no word of asking in it only names the matter.
    const asks =
      /何谓|什么|啥|解释|介绍|讲|说|谈|[分简浅]析|[阐论简概试]述|[？?]|\b(?:what|explain)\b/i.test(
        s,
      );
    const it = e.topic.replace(
      /^(?:(?:我?想|要)?(?:多|先)?了解(?:一下|一?点|下)?|[简概试阐]述|浅[谈析]|简析)(?=.{2})/,
      '',
    );
    return { want: 'what', mark: '是什么', it, form: asks ? 'term' : 'title' };
  },
  // 谁、哪里、多少
  fact: (s) => {
    const m = s.match(FACT);
    if (!m) {
      // 秦始皇叫什么名字, 这本书讲了什么: a thing to be named, whatever the verb.
      const open = s.match(/(?:了|的是)?(?:什么|啥|几[块种类]|哪些).*$/);
      // 水垢用什么擦 is about the 水垢.
      const subj = s.slice(0, open?.index).match(/^(.{2,})[用拿靠]$/)?.[1];
      return {
        want: 'fact',
        mark: open?.[0] ?? '',
        act: s,
        claim: s,
        form: 'thing',
        ...(subj && { subj }),
      };
    }
    const on = m[0].endsWith('时候') ? s.slice(m.index) : m[0];
    return { want: 'fact', mark: m[0], claim: s, form: factForm(on) };
  },
  // 是不是 X、X 吗
  is: (said, f) => {
    // 你知道免疫组化吗 asks what it is, and not whether it is so.
    const heard = f.head.match(
      /^(?:请问|那么?)?你(?:知道|了解|听说过|听过|认识|懂)([^，,？?]{2,14}?)[吗嘛么]?[？?\s]*$/,
    )?.[1];
    if (heard && !/什么|怎|为何|谁|哪|多少|几|是|会|能|有|要|可以|了|我/.test(heard))
      return { want: 'what', mark: '', it: heard, form: 'term' };
    // 喝热水真的能治感冒吗: 真的 is how it is asked, not what is asked about.
    const s = said.replace(/(?<=.)(?:真的|到底|究竟)(?=[能会可有要是])/, '');
    const whether = s.match(/^(.*?)(是否|能否|可否|有无)(.+)$/);
    if (whether) {
      const [, pre = '', mark = '', post = ''] = whether;
      const pred = `${mark === '是否' ? '' : mark === '可否' ? '可以' : mark.charAt(0)}${post}`;
      return { want: 'is', mark, claim: pre + pred, subj: pre, pred };
    }
    const an = s.match(
      /^(.*?)(是不是|有没有|会不会|能不能|可不可以|喜不喜欢|算不算|好不好|对不对)(.*)$/,
    );
    const exists =
      /^(?:.{0,16})(?<!没)有(?:没有)?(?!没|点|些)(.{2,}?)(?:的)?[吗嘛]?$/.exec(s)?.[1] ?? '';
    const sought = FOUND.test(s) && exists && !EFFECT.test(exists) ? topicOf(exists) : undefined;
    // 记账的软件有没有免费的: what is looked for stands before.
    const before =
      FOUND.test(s) && /有没有.{1,6}的$/.test(s) ? topicOf(s.split('有没有')[0] ?? '') : undefined;
    const one = before?.sure ? before : sought?.sure ? sought : undefined;
    const form = one ? 'exists' : '';
    const it = one?.text ?? '';
    if (an) {
      const [, pre = '', mark = '', post = ''] = an;
      if (mark === '是不是' && /^(?:[不没能会有要很真]|应该|可以|需要|越|得)/.test(post))
        return { want: 'is', mark, claim: pre + post, subj: pre, pred: post };
      const v = mark === '可不可以' ? '可以' : mark === '喜不喜欢' ? '喜欢' : mark.charAt(0);
      const pred = v + post;
      return { want: 'is', mark, claim: pre + pred, subj: pre, pred, form, it };
    }
    const m = s.match(/^(.+?)(?:吗|(?<![什怎这那多])么)$/);
    if (m && !/^什么?$/.test(m[1] as string)) {
      const [subj, pred] = cut(m[1] as string);
      return { want: 'is', mark: '吗', claim: m[1] as string, subj, pred, form, it };
    }
    const en = s.match(/^(?:is|are|do|does|did|can|will|was|were|has|have)\s+(?!you\b)(.+)$/i);
    return en ? { want: 'is', mark: s.split(/\s/)[0] as string, claim: en[1] as string } : null;
  },
  // 帮我 X、画 X
  do: (s) => {
    // 以后请叫我老周: what he is to be called from now on.
    const name = s.match(CALL_ME)?.[1];
    if (name) return { want: 'do', mark: '叫', act: `叫我${name}`, it: name };
    // 请扮演一名面试官，问我三个问题: what he is to be, and the rest comes after.
    const role = s.match(PLAYS)?.[1];
    if (role) return { want: 'do', mark: '', act: tidy(role) };
    const m =
      s.match(/^(?:请|麻烦|能不能|可不可以|可以|你)*(?:帮我|给我|替我|帮忙|教我)(.+)$/) ??
      s.match(
        /^((?:画|提醒|订|搜|查|播放|打开|关闭|计算|生成|列出?|总结|只回|只说|只输出|别|不要|重复|数|按|用|运行|修|加|删|做|找|背|唱)\S.*)$/,
      );
    return { want: 'do', mark: '', act: tidy(m?.[1] ?? s) };
  },
};

/**
 * What is to be done, as one says it: 配置网卡 of 网卡怎么配置, 写简历 of 简历怎么写得好看, and 插入图片
 * of 表格里怎么插入图片, where what stands before only says where.
 */
function deed(pre: string, post: string): string {
  if (!pre) return post;
  const thing = pre.replace(/是$/, '');
  // 把图片一张张修好，怎么做: what is done stands in the clause before.
  if (cpLen(post) === 1 && (/[，,。]/.test(pre) || cpLen(thing) > 12)) return '';
  // 高血压早期怎么发现: to find it early.
  const early = thing.match(/^(.{2,})(早期|提前|平时)$/);
  if (early && /^\p{Script=Han}{2}$/u.test(post)) return `${early[2]}${post}${early[1]}`;
  const named = !/^(?:[跟和给在把被对从向去用让替]|第一次|零基础)|[里上中下时后前]$/.test(thing);
  const gap = /^[A-Za-z]/.test(thing) ? ' ' : '';
  // How well it is to be done is no part of what is done.
  const one = post.match(
    /^([做写学洗修煮炒炖算选解练画拍唱弄种补查治搭])(?:$|的|(?:才|比较|得|最|更|会|能|不|好|吸引)\S*$)/,
  )?.[1];
  if (one && post !== one) return named && cpLen(thing) < 12 ? `${one}${gap}${thing}` : '';
  if (one && named) return `${one}${gap}${thing}`;
  const two = post.replace(/的$/, '');
  if (/^\p{Script=Han}{2}$/u.test(two) && named && takes(two)) return `${two}${gap}${thing}`;
  return cpLen(post) > 2 && !/^(?:做|写|弄)/.test(post) ? post : `${pre}${post}`;
}

/** 指示灯一直闪红色怎么处理: what goes on, and then what to do about it. */
function mending(s: string): RegExpMatchArray | null {
  const m = s.match(
    /(?:该|要|应该)?(?:怎么|如何|怎样)(?:处理|解决|修复?|弄|搞|调整?|优化|改善|排查|恢复|整)(?:一下)?(?:好|才好)?$/,
  );
  const on = s.slice(0, m?.index);
  return m && /一直|总是?|老是?|突然|经常|[很太][^，]|不|没|了|着|坏|掉|报错|失败|异常/.test(on)
    ? [s, on]
    : null;
}

/** What each sort of answer leaves to be thought about. Two wants: the first that fits is taken. */
const BY_ANSWER: Record<Taken['answer'], Want[]> = {
  reason: ['why'],
  name: ['fact'],
  number: ['fact'],
  yesno: ['should', 'is'],
  pick: ['versus', 'pick'],
  steps: ['how'],
  account: ['what'],
  text: ['write'],
  picture: ['do'],
  edit: ['edit'],
  reply: ['tell'],
};
/** Kinds that settle it whatever the answer is to be. */
const BY_KIND: Record<string, Want[]> = {
  greeting: ['greet'],
  ack: ['greet'],
  hurry: ['greet'],
  self: ['greet'],
  probe: ['noise'],
  remind: ['do'],
  task: ['do'],
};
/** 请称呼我为……, 叫我……: not a word to be looked up. */
const PLAYS =
  /^(?:你好[，,]?)?(?:现在|接下来|从现在开始)?[，,]?(?:请|你|来|我(?:想|要|希望)?让?你|假设你?)*((?:扮演|充当|假扮|模拟|当)(?:一?[名个位])?[^，,。；;\n]{2,14})(?=[，,。；;\n]|$)/;
const CALL_ME =
  /^(?:你|以后|今后|从现在起|现在|请|可以|就|都|[，,\s])*(?:称呼|称|叫|喊)我(?:为|作|做)?[「“"]?([^，,。「」“”"？?]{1,10}?)[」”"]?(?:吧|就好|就行|就可以了?)?$/;
/** 请称呼我为……, 我需要把……: a thing to be done, though it is no kind of its own. */
const ORDER = /^(?:你好[，,\s]*)?(?:请|麻烦|[帮给替]我|帮忙|我?(?:需要|想)[把将])/;

/** The wants to try, in order; the last holds whether its pieces are found or not. */
function wantsOf({ kind, answer, text }: Taken): Want[] {
  if (CALL_ME.test(text.replace(/[。.！!\s]+$/, '')) || PLAYS.test(text)) return ['do'];
  // 可以帮我写几句歌词吗 is no question of whether one can.
  if (
    /^(?:你好[，,\s]*)?(?:可以|能|能不能|可不可以)(?:请你)?(?:帮|给|替)我(?:写|创作|编|拟|作)/.test(
      text,
    )
  )
    return ['write'];
  // 出几道练习题: questions to be set are written, like anything else to be read.
  if (
    /^(?:请|麻烦|[帮给替]\p{Script=Han}{1,3}?|为我)*出(?:[一两三四五六七八九十几\d]+[道套份组个])?[^，,。？?]{0,12}(?:题|卷)/u.test(
      text,
    )
  )
    return ['write'];
  // 当前经济形势如何: how things are, and nothing to be done about them.
  if (/^(?:(?!该|应).){3,}(?<!该|应|请)如何[？?。\s]*$/.test(text)) return ['what'];
  // 介绍……的安装特点 is told in words.
  if (kind === 'code' && /^(?:请|帮我|使?用[中英]文)*(?:介绍|简述|概述)/.test(text))
    return ['what'];
  // 迎新活动方案，包括分工: what it is to hold is said, so it is to be written.
  if (
    /^[^，,。？?]{2,20}(?:方案|计划书?|策划书?|总结|报告|提纲|大纲|模板)\s*[，,]\s*(?:包括|包含|内容|要求|要有|字数|不少于|\d+\s*字)/.test(
      text,
    )
  )
    return ['write'];
  // 写一份测试工程师的简历 is no work on a project, and 写诗的软件有没有免费的 asks for no poem.
  if (kind === 'project' && /[写拟出]一?[份篇封](?!代码|脚本)/.test(text)) return ['write'];
  if (kind === 'write' && /有没有[^，,。]{0,8}$/.test(text.replace(/[？?。\s]+$/, '')))
    return ['is'];
  if (/(?:拟定?|起草|草拟|撰写|编写|准备)(?:一?[份篇封个])/.test(text) && ARTICLE.test(text))
    return ['write'];
  // Unity 角色移动脚本 is run, and 短视频脚本 is filmed.
  if (answer === 'text' && /脚本[。\s]*$/.test(text) && /[A-Za-z]{3}/.test(text)) return ['code'];
  if (kind === 'code') return answer === 'reason' ? ['why'] : ['code'];
  if (kind === 'polish') return ['edit'];
  if (kind === 'translate') return answer === 'account' ? ['what'] : ['edit'];
  // 给我一篇不少于 1000 字的……; only a rule to keep to asks for nothing to be written.
  if (kind === 'limit')
    return /^(?:请|你)?(?:只|就|别|不要|用\S{1,6}回)|[^，。]{0,4}回[答复]?(?:我|一)/.test(text) &&
      !/写|介绍|描述|讲/.test(text)
      ? ['do']
      : ['write'];
  // 晚安, 哈哈
  if (kind === 'mood' && /晚安|睡了|去睡/.test(text)) return ['greet'];
  if (answer !== 'reply') return BY_ANSWER[answer];
  const own = BY_KIND[kind];
  if (own) return own;
  // 太湖, with nothing around it, is asked about: he tells nothing by it.
  const t = cpLen(text) <= 12 ? topicOf(text) : undefined;
  if (t?.sure && t.text === tidy(text) && sortOf(t.text) !== 'other') return ['what'];
  return ORDER.test(text) ? ['do'] : ['tell'];
}

const KNOWN_FORM: Record<string, string> = { greeting: 'hello', self: 'self', mood: 'bye' };

/** Kinds that have their own words: nothing here is to take a message from them. */
const SERIOUS = /^(?:grave|refuse|politics|person|health)$/;

/** What a message wants, as the engine took it, with the pieces of `s` that go with it. */
export function partOf(s: string, f: Facts, e: Taken): Part {
  const plain = SERIOUS.test(e.kind) || f.files.length ? null : plainly(s, f);
  if (plain) return plain;
  const wants = wantsOf(e);
  for (const w of wants) {
    const part = READERS[w]?.(s, f, e);
    if (part) return part;
  }
  const want = wants.at(-1) as Want;
  // SSL 无法建立链接: what has gone wrong, with nothing asked.
  if (want === 'how' && FAULT.test(s)) return { want, it: s, form: 'trouble' };
  if (want !== 'greet') return { want, act: s, claim: s };
  const thanks = /谢|感谢|\bthank|\bthx\b/i.test(s);
  return {
    want,
    form: KNOWN_FORM[e.kind] ?? (thanks ? 'thanks' : e.kind === 'ack' ? 'ok' : 'hello'),
  };
}
