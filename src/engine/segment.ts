// The words of a text as people would cut them. The dictionary browsers come with knows 高铁 and not
// 高铁站, and takes 二维码 for three words: what it cuts too short is put together again here.

const cutter = new Intl.Segmenter('zh', { granularity: 'word' });

/** What makes a longer name of the word before it. */
const ENDING = /^[器机车站场员费症节书信证卡码杯锁炉仪露霜奖炎粉肉店馆厂院桩柜宝膜库率感]$/;
/** Words that take no such ending: what comes after them is a thing of its own. */
const APART =
  /^(?:.[在着了的到给把被和与向往于是有坐开骑买修洗租看写读]|驾驶|修理|清洗|乘坐|推荐|介绍|喜欢|购买|学习|需要|选择|使用|找到|没有|哪些|哪个|什么|多少|这个|那个|这些|那些|一个|各个|我们|你们|他们|自己|但是|因为|所以|如果|可以|应该|或者|还是|怎么|怎样|如何|以及|关于|附近|里面|外面|现在|今天|明天|昨天)$/;
/** Where that letter begins a word instead: 工作节奏. */
const OWN =
  /^(?:节[奏约省目]|站[在着起]|车[辆子]|场[景合]|书写|信[任不]|证[明据实]|费[用时力]|员工|感[觉到受谢]|卡[住在通]|率先|库存|带[来着])/;
/** Names that cannot be told by how they end. */
const LONG =
  /(?:物理|心理|经济|社会|生物|地质|天文|营养|统计|管理|语言|人类|热力|动力|材料|伦理|传播|教育)学|[推介][荐绍]信|所有[权者制]|大概要|倒计时|二维码|小程序|公众号|短视频|直播间|朋友圈|公积金|身份证号|新能源|锂电池|太阳能|电动车|电饭煲|路由器|空气炸锅|董事会|监事会|股东会|正则表达式|[析构]构函数|虚函数|线程池|哈希表|红黑树|二叉树|链表|时间复杂度|大模型|提示词|知识图谱|区块链|比特币|元宇宙|云计算|物联网|机器人|光刻机|碳中和|碳达峰|蛋白质|小龙虾|羽绒服|双十一|流浪[猫狗]|思维导图|流程图|甘特图|数据透视表|五险一金|起征点|输入法|洗发水|广场舞|太极拳|普通话|奥运会|运动鞋|实习生|[本专]科生|博士生|幼儿园|自定义|定时|行间距|视图|[差好]评|三好学生|参考答案|觉得|大批量|竞业|一元[一二]次方程|幂等|最小二乘|零基础|三次握手|在位|在线|无线|编程|外企|部编版|[读观]后感|中考|写作业|离线|(?:运动|音乐|联欢|发布|座谈|招聘|拍卖|读书|展览|博览|演唱|研讨|交流|茶话)会|[打点]不着火?|[睡找够]不着|简述|关键词|关键字|华为|处长|转写|即食|盐焗|回事|口传|语料|(?:选择性)?必修[一二三四五上下]?|影响力/g;

const alone = new Map<string, boolean>();
/** Whether the dictionary has `s` for one word. */
export function isWord(s: string): boolean {
  let is = alone.get(s);
  if (is === undefined) {
    if (alone.size > 400) alone.clear();
    is = [...cutter.segment(s)].length === 1;
    alone.set(s, is);
  }
  return is;
}

export interface Word {
  segment: string;
  index: number;
  isWordLike: boolean;
}

/** The words of `s` and what stands between them, with where each begins. */
export function wordsIn(s: string): Word[] {
  const whole = [...s.matchAll(LONG)].map((m) => [m.index, m.index + m[0].length] as const);
  const out: Word[] = [];
  for (const { segment, index, isWordLike = false } of cutter.segment(s)) {
    const last = out.at(-1);
    const inside = whole.some(([from, to]) => index > from && index < to);
    const ends =
      ENDING.test(segment) &&
      !OWN.test(s.slice(index)) &&
      last !== undefined &&
      /^\p{Script=Han}{2,5}$/u.test(last.segment) &&
      !APART.test(last.segment);
    if (last && (inside || ends)) last.segment += segment;
    else out.push({ segment, index, isWordLike });
  }
  return out;
}
