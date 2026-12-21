// Words: what sort of thing a name names, and where a sentence comes apart.
import { wordsIn } from '../engine/segment.ts';
import { cpLen } from '../engine/text.ts';
import type { Sort } from './read.ts';

const PERSON =
  /(?<!机器|无|成|法|情)人$|人们|女生|男生|孩子|小孩|老板|领导|同事|老师|同学|学生|妈|爸|爷爷|奶奶|朋友(?!圈)|对象|老公|老婆|医生|客户(?!端)|程序员|^[我你他她]们?$|邻居|房东|家长/;
const ANIMAL =
  /[猫狗鸟鱼虫蛇鸡鸭鹅牛羊猪马兔鼠虎狮熊猴蛙蚊蝇蜂蚁龟]$|猫|狗|恐龙|大象|长颈鹿|企鹅|熊猫|蜘蛛|章鱼|蝴蝶|动物|宠物/;
const PLANT =
  /(?:[树草叶竹藤]|(?<![烟火眼爆棉雪泪浪])花)$|植物|多肉|绿萝|仙人掌|玫瑰|月季|盆栽|蘑菇/;
const FOOD =
  /(?<!肌)肉$|(?<![血])糖$|(?<![结效后成因如])果$|(?<!傻)瓜$|(?<![坏笨])蛋$|(?<![页界方表地桌对全片里外封书])面$|(?<!花)粉$|[饭菜汤茶酒糕饼豆酱醋盐]$|火锅|咖啡|奶茶|可乐|牛奶|辣椒|西红柿|番茄|土豆|香菜|榴莲|米饭|饺子|包子|面包|零食|水果|蔬菜|外卖|早餐|午餐|晚饭|巧克力|薯片|冰淇淋/;
/** What is far off and over everybody: to be looked at, and never to be gone to. */
const SKY =
  /(?<!元)宇宙|太阳(?!能|镜|伞)|月亮|月球|星空|[行恒流卫彗繁火木土金水]星$|星星|银河|黑洞|天空|彩虹|极光|[日月]食/;
const WEATHER =
  /天气|气温|(?<![作校文画痛中抽通歪威])风$|^[云雨雪雷雾霜冰]$|[大小暴雷梅下]雨$|[大下暴]雪$|(?<![阿里华为百度私公])云$|闪电|冰雹|寒潮|[春夏秋冬]天|[春夏秋冬]季|^[春夏秋冬]$|潮汐|地震|雾霾|沙尘暴/;
/** Cities whose names end like a hill or a lake. */
const CITY =
  /^(?:北京|上海|天津|重庆|长[沙春]|[佛中唐鞍舟]山|[威珠北青]海|九江|镇江|湛江|芜湖|漯河|广州|深圳|杭州|南京|武汉|成都|西安|[香澳][港门]|中国|美国|日本)$/;
const LAND =
  /[河湖江山岛海]$|(?<!混凝)土$|^[沙石]$|石头|沙漠|海洋|海水|大海|草原|森林|冰川|火山|瀑布|峡谷|地球|[高雪主]峰|玛峰|盆地|平原/;
/** Where people go, or work, and what is run by many of them. */
const PLACE =
  /(?<![住出])院$|(?<![主网])站$|[馆厂]$|(?<!结|布|饭|骗)局$|(?<![误])区$|(?<![上股])市$|(?<!门)店$|银行|机场|商场|市场|广场|农场|便利店|餐厅|酒店|长城|故宫|医院|学校|大学|[中小]学|幼儿园|公司|超市|公园|厕所|车站|[省县镇村楼桥寺庙塔]$|(?<![网思套])路$|协会|学会|机构|单位|企业|集团/;
const SOFT =
  /网站|网页|软件|程序|app$|平台|密码|微信|支付宝|淘宝|抖音|公众号|朋友圈|游戏|浏览器|(?:操作|管理|办公|订单)系统|插件|数据库|wifi|无线网|客户端/i;
const MADE =
  /(?<![时危司动投有生])机$|[^武]器$|(?<![堵停开坐打乘倒])车$|(?<![代])表$|(?<![读])书$|(?<![打])包$|(?<![起临])床$|(?<![复楼])盘$|(?<![部热专])门$|(?<![录全])屏$|(?<![连解封])锁$|(?<![世界])杯$|(?<![分])钟$|(?<![买租])房$|[盖灯笔衣裤鞋帽碗桌椅窗盒瓶船伞尺锅刀]$|手机|电脑|键盘|鼠标|地铁|飞机|电梯|电池|空调|冰箱|洗衣机|马桶|硬币|纸币|红绿灯/;

const SORTS = (
  [
    [/^(?:人|人们|人类|大家|我们|成年人|现代人)$/, 'folk'],
    [CITY, 'place'],
    [PERSON, 'person'],
    [SOFT, 'soft'],
    [PLACE, 'place'],
    [ANIMAL, 'animal'],
    [PLANT, 'plant'],
    [FOOD, 'food'],
    [SKY, 'sky'],
    [WEATHER, 'weather'],
    [LAND, 'land'],
    [MADE, 'made'],
  ] as [RegExp, Sort][]
).map(([re, sort]) => [new RegExp(`(?:${re.source})$`, re.flags), sort] as const);
/**
 * What sort of thing a name names, by how it ends: 猫绝育 is no animal. `other` where the name does
 * not show it.
 */
export const sortOf = (w: string): Sort => SORTS.find(([re]) => re.test(w))?.[1] ?? 'other';

/** Sorts of what has a use, and is known again once seen. */
export const USEFUL = /^(?:made|soft|idea|food|plant)$/;

/** Said of programs: 对象, 线程 and 树 are things of theirs there. */
export const TECHNICAL =
  /(?<![a-z])(?:java|javascript|typescript|js|ts|python|php|c\+\+|c#|golang|rust|kotlin|swift|ruby|scala|lua|perl|sql|mysql|redis|linux|docker|git|vue|react|spring|jvm|html|css|api|http|nginx|qt|matlab|opencv|pytorch)(?![a-z])|C语言|编程|代码|源码|编译|线程|进程|指针|数据库|数据结构|算法|前端|后端|接口|报错|异常处理|变量|函数|数组|链表|二叉树|构造器?函数|析构|面向对象|单例|中间件|框架源|虚拟机|服务器/i;

export const DOING =
  /^(?:[坐骑开喝吃学买租看听用玩养送换修考去住穿走跑写做找回留等]|打车)(?=.)|^打(?:喷嚏|哈欠|呼噜|嗝|瞌睡|篮球|羽毛球|乒乓球|牌|麻将|字|工|针)/;

/** 喝咖啡会长不高 is of growing, not of the head of anything. */
const GROWS = /^会长[不高胖大出满]/;

/** What is asked of a thing, and not the thing: volatile 作用, 大模型的能力. */
const HEAD =
  /^(?:问题|作用|能力|原因|情况|方法|办法|方式|意思|含义|区别|评价|理解|看法|影响|好处|坏处|特点|关系|联系|应用|类型|种类|趋势|排名|存在|贡献|意义|处理|过程|步骤|流程|策略|措施|建议|设计|研究|分析|现状|目的|背景|原理|机制|优势|[优缺]点|内容|介绍|说明|多[大高长远久重小]|failed|error|exception)$/i;

/** 键盘 in 适合办公室用的键盘: the last word that names something, for a search. */
export function lastNoun(s: string): string {
  const words = wordsIn(s)
    .filter((x) => x.isWordLike && !GROWS.test(s.slice(x.index)))
    // 页面 and 界面 are cut in two, and there are no noodles in them.
    .filter((x) => x.segment !== '面' || !/[页界方表路桌地平封]$/.test(s.slice(0, x.index)))
    .map((x) => x.segment)
    .filter(
      (w) => !EMPTY.test(w) && !POINTING.test(w) && !/^[\d一两几不没很太更]|.[的是在]$/.test(w),
    )
    .filter((w) => cpLen(w) > 1 || /person|animal|food/.test(sortOf(w)));
  const own = words.filter((w) => !HEAD.test(w));
  return (
    words.filter((w) => /person|animal|food/.test(sortOf(w))).at(-1) ??
    own.at(-1) ??
    words.at(-1) ??
    ''
  );
}

export const EMPTY =
  /^(?:回事|容易|漂亮|好看|好吃|好用|好玩|开心|难过|厉害|可爱|真的|什么|怎么|怎样|如何|为什么|哪里|哪儿|哪个|多少|多久|是不是|有没有|要不要|能不能|应该|可以|觉得|知道|总是|一直|突然|忽然|老是|推荐|适合|喜欢|没有|不能|不会|有点|一个|一下|一点|看起|讲起|说起|这个|那个|我们|你们|他们|的话|主要|有些|一些|分别|一般|大概要?|通常|经常|已经|现在|目前|越来越|出来|起来|以下|以上|如下|以及|或者|进行|引起|造成|the|is|are|do|does|did|how|why|what|should|can|you|and|for|this|that|it|me|my|to|in|of|a|an|about)$/i;

/** Words that stand for a thing or a place without naming it. */
export const POINTING =
  /^(?:(?:我|你|您|他|她|它|咱)们?|自己|大家|[外里上下前后旁][面边]|附近|这里|那里|[这那]边|[这那]个?)$/;

export const CLEAN = /^[\p{Script=Han}A-Za-z0-9 %.、+#-]+$/u;

export const tidy = (s: string) =>
  s
    // How long the answer is to be, put after the question, is no part of it.
    .replace(
      /(?<=\S{3})[\s，,]+(?:请)?(?:分点(?:作|回)?答|(?:越)?详细(?:说明|回答|解答|一?点|些)?|简[要短](?:回答|一?点|些)?|在线等|急)[。！!\s]*$/,
      '',
    )
    .replace(/^[\s，,。、；;：:]+|[\s，,。、；;：:？?！!~～…]+$/gu, '')
    .replace(/^(?:亲|你好|您好|哈喽|[Hh]ello|[Hh]i)[，,！!\s]+(?=\S)/, '')
    .replace(
      /^(?:请问一下|请问|请教一下|请教|麻烦你?|问一下|问个问题|你说说?|你觉得|你看|我想知道|我想问一下|我想问|想问一下|想知道|想问|你知道|谁知道|话说|所以|那么?|诶|哎|嗯)[，,：:\s]*(?=\S)/,
      '',
    )
    .replace(/(?:呢|啊|呀|吖|哦|嘛|来着|谢谢)$/, '')
    .trim();

const PREDICATE =
  /^(?:是|会|能|要|有|总|总是|老|老是|都|也|还|就|喜欢|爱|想|怕|比|越|可以|应该|需要|叫|被|把|适合|一直|经常|很|这么|那么|最|只|必须|得|觉得|用|变|变得|看起来|更|容易|特别|算|长|属于|等于|在)$/;

/** 井盖是圆的 → 井盖, 是圆的. Either is empty when the sentence shows no seam. */
export function cut(claim: string): [string, string] {
  const segs = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(claim)];
  for (const s of segs.slice(1)) {
    if (GROWS.test(claim.slice(s.index)) || PREDICATE.test(s.segment) || /^[不没]/.test(s.segment))
      return [claim.slice(0, s.index).trim(), claim.slice(s.index).trim()];
  }
  const m = claim.match(/^(.{1,4}?)([能会是有要不没].+)$/u);
  return m ? [m[1] as string, m[2] as string] : ['', ''];
}

/** 是圆的 → 不是圆的. Only for openings whose opposite is certain. */
export function negate(pred: string): string {
  if (/^不是/.test(pred)) return pred.slice(1);
  if (/^(?:可以|应该|能|会长?|要)[不没]/.test(pred)) return '';
  if (/^(?:不会|不能|不要|不喜欢|不爱|不想|不怕|不可以|不应该|不需要|不用)/.test(pred))
    return pred.slice(1);
  if (/^没有?(?=\p{Script=Han})/u.test(pred)) return pred.replace(/^没有?/, '有');
  if (/^有/.test(pred)) return `没${pred}`;
  if (/^(?:是|会|能|要|喜欢|爱|想|怕|可以|应该|需要|适合|容易|属于|等于)/.test(pred))
    return `不${pred}`;
  return '';
}
