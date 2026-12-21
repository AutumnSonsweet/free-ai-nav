// What is said of some sorts of things, or of some questions, only.
import type { Reading } from './read.ts';

/** 太湖, 李白, 彩虹: a name of somebody or somewhere, which has no use and is no kind of thing. */
export const named = (r: Reading): boolean =>
  /^(?:what|fact)$/.test(r.want) &&
  r.form !== 'differ' &&
  /^(?:person|place|land|sky|weather)$/.test(r.sort);

/** 有哪些, 列举一些: several are asked for, and not the one. */
export const listing = (r: Reading): boolean =>
  r.want === 'fact' && /哪些|列举|例举|列出|罗列/.test(r.f.head);

/** 渐冻症, 肺结节: what people are ill with. */
export const ill = (r: Reading): boolean =>
  /(?:(?<!毛|通)病|症(?!状)|癌|瘤|梗|炎|结节|狼疮|硬化|疏松|血[糖压脂]高|高血[糖压脂]|综合[征症]|中风|艾滋|帕金森|阿尔茨海默|抑郁)(?:[早中晚]期|病人|患者)?$/.test(
    r.topic,
  );

/** 关键词: words and no sentences. */
const words = (r: Reading) => /关键词$/.test(r.form);

/** 有没有, 怎么样: no 是 answers these. */
const noYes = (r: Reading) => /^(?:exists|rate)$/.test(r.form);

const ONLY: [said: RegExp, not: (r: Reading) => boolean][] = [
  // Nobody took it for so, and it has no size.
  [/信了很久|推翻|标准尺寸|发明|的寿命/, noYes],
  [/「(?:是|不是|也是也不是)」|一般来说可以|辟谣|「偶尔|直觉|安不安全/, noYes],
  [
    /说明书|能干嘛|有什么用|定义|水果|就是那种|差不多的东西|[这一]个词|有的词|生词|词典/,
    (r) => named(r) || r.form === 'rate',
  ],
  // Of two words or of one line nobody asks how long it is to be.
  [
    /多长|题目|一屏|字数/,
    (r) => /^(?:自动回复|通知|消息|名字|标题|口号|标语|广告语)$/.test(r.form) || words(r),
  ],
  [
    /开头|第一句|结尾|最后一句|三部分|问候|郑重|坐直|谨以此|署名|署他的名|口气|一份|这一段|念出来|大声读|升华|往高处/,
    words,
  ],
  // What it is about was said, so it was not all left to whoever writes.
  [
    /没有提供要素|要素一栏|别的都?没有?说|没有给(?:具体)?内容|没有交代细节/,
    (r) => r.want === 'write' && !!r.topic,
  ],
  // 有哪些, 什么时候会: no number answers these.
  [
    /「准确」的位数|答案的单位|确认单位|四舍五入|小数|准数|这一?个数|是个数|要不要写单位/,
    (r) => r.want === 'fact' && r.form !== 'number',
  ],
  // A pinch of it goes into a dish.
  [
    /适量|少许/,
    (r) => r.want === 'how' && r.sort !== 'food' && !/[煮炒炖蒸烤腌泡煎炸拌]/.test(r.act),
  ],
  [/躺着就能做/, (r) => !/[疼痛酸痒晕吐烧咳困累]|失眠|睡不着|感冒|难受/.test(r.ask)],
  // Nothing light is said of what somebody may have.
  [
    /例子|小明|水果|用得多|笑|很近|平常|简单|不复杂|三句话|打赌|用处|东西|见过一次|科普节目|考试|[夸逗]|麻将|啤酒|瓜子|最容易的|有什么用|课本|饭桌|名字里|念三遍|单拎|撒娇|录下来|限时|停电|倒着执行|语音助手|发呆|决定|难度|教程|算不算完成|成功率/,
    ill,
  ],
];

/** Whether `text` may be said of what is asked about. */
export const suits = (text: string, r: Reading): boolean =>
  !ONLY.some(([said, not]) => said.test(text) && not(r));
