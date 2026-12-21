// An English question, put into Chinese word for word, so that the same patterns can read it and
// the thoughts can be about what it asks. A word not in the list is left as it is.

const WORDS: Record<string, string> = Object.fromEntries(
  `cat 猫|cats 猫|dog 狗|dogs 狗|bird 鸟|birds 鸟|fish 鱼|bee 蜜蜂|bees 蜜蜂|penguin 企鹅|penguins 企鹅|cow 牛|cows 牛|spider 蜘蛛|spiders 蜘蛛|dinosaur 恐龙|dinosaurs 恐龙|pet 宠物|animal 动物|animals 动物|mosquito 蚊子|mosquitoes 蚊子
purr 打呼噜|bark 叫|meow 叫|fly 飞|sleep 睡觉|dream 做梦|dreams 梦|yawn 打哈欠|cry 哭|laugh 笑|sneeze 打喷嚏|snore 打鼾|wake up 起床|get up 起床|wake up early 早起|get up early 早起|fall asleep 睡着|stay up late 熬夜|eat 吃|drink 喝|cook 做|bake 烤|make 做|buy 买|wear 穿|watch 看|read 看|play 玩|learn 学|study 学|give 送|get 买|visit 去|travel 旅行|run 跑步|swim 游泳|drive 开车|walk 走路|work 工作|float 浮|sink 沉|freeze 结冰|boil 煮|taste 尝|smell 闻|grow 长|grow up 长大|get old 变老|age 变老|die 死|move 动|move out 搬出去|quit 辞掉|quit my job 辞职|change jobs 换工作|save money 存钱|lose weight 减肥|apologize 道歉|say no 拒绝别人|say sorry 道歉|make friends 交朋友|turn red 变红|change color 变色|fall 掉下来|shine 发光|exist 存在|lie 说谎|have 有|need 需要|like 喜欢|love 喜欢|hate 讨厌|think 想|get a tattoo 纹身|get a cat 养猫|get a dog 养狗|break up 分手|procrastinate 拖延
sky 天空|sea 海|sea water 海水|seawater 海水|ocean 海洋|sun 太阳|moon 月亮|star 星星|stars 星星|earth 地球|rain 雨|snow 雪|wind 风|cloud 云|clouds 云|water 水|fire 火|ice 冰|rainbow 彩虹|universe 宇宙|space 太空|mars 火星|winter 冬天|summer 夏天|spring 春天|autumn 秋天|fall season 秋天|weather 天气|tree 树|trees 树|leaf 叶子|leaves 叶子|flower 花|flowers 花|grass 草
coffee 咖啡|tea 茶|milk 牛奶|egg 鸡蛋|eggs 鸡蛋|rice 米饭|noodles 面条|bread 面包|cheese 奶酪|chicken 鸡肉|beef 牛肉|pizza 披萨|soup 汤|salt 盐|sugar 糖|onion 洋葱|onions 洋葱|tomato 西红柿|tomatoes 西红柿|potato 土豆|apple 苹果|apples 苹果|banana 香蕉|bananas 香蕉|chocolate 巧克力|honey 蜂蜜|vegetable 蔬菜|vegetables 蔬菜|fruit 水果|fruits 水果|food 吃的|breakfast 早饭|lunch 午饭|dinner 晚饭|supper 晚饭|snack 零食
phone 手机|phones 手机|computer 电脑|laptop 笔记本电脑|keyboard 键盘|internet 网络|website 网站|battery 电池|password 密码|car 车|cars 车|bus 公交车|train 火车|plane 飞机|planes 飞机|airplane 飞机|airplanes 飞机|bike 自行车|manhole cover 井盖|manhole covers 井盖|traffic light 红绿灯|traffic lights 红绿灯|house 房子|home 家|room 房间|book 书|books 书|movie 电影|movies 电影|song 歌|songs 歌|music 音乐|game 游戏|games 游戏|shoes 鞋|clothes 衣服|gift 礼物|present 礼物|money 钱|time 时间|glass 玻璃|mirror 镜子|clock 钟
people 人|humans 人|human 人|person 人|we 人|you 人|i 我|he 他|she 她|they 他们|my mom 我妈|my dad 我爸|my mother 我妈|my father 我爸|my wife 我老婆|my husband 我老公|my girlfriend 女朋友|my boyfriend 男朋友|my friend 朋友|my boss 老板|boss 老板|teacher 老师|friend 朋友|friends 朋友|baby 婴儿|babies 婴儿|kid 孩子|kids 孩子|children 孩子|men 男人|women 女人|a birthday 生日|birthday 生日
blue 蓝色的|red 红色的|green 绿色的|yellow 黄色的|white 白色的|black 黑色的|round 圆的|salty 咸的|sweet 甜的|bitter 苦的|spicy 辣的|hot 热的|cold 冷的|big 大的|small 小的|tall 高的|fast 快|slow 慢|healthy 健康的|good 好的|bad 不好的|bad for you 对身体不好的|good for you 对身体好的|expensive 贵的|cheap 便宜的|safe 安全的|dangerous 危险的|real 真的|true 真的|dead 死的|tired 累|happy 开心|sad 难过|bored 无聊|lonely 孤独|important 重要的|necessary 必要的|smart 聪明的|better 好|best 好的|early 早|late 晚|well 好|wet 湿的|dry 干的|soft 软的|hard 硬的|sticky 黏的|beautiful 好看的|ugly 难看的
python Python|javascript JavaScript|java Java|function 函数|script 脚本|program 程序|string 字符串|a string 字符串|list 列表|array 数组|number 数|numbers 数字|reverse 反转|sort 排序|palindrome 回文|leap year 闰年|prime 质数|prime number 质数|prime numbers 质数|fibonacci 斐波那契|factorial 阶乘|duplicates 重复元素|password generator 随机密码|snake game 贪吃蛇|calculator 计算器|crawler 爬虫|average 平均数|capital 首都|meaning of life 人生的意义|life 人生|happiness 幸福|gravity 重力|black hole 黑洞|black holes 黑洞|inflation 通货膨胀|photosynthesis 光合作用|english 英语|chinese 中文|math 数学|tonight 今晚|today 今天|tomorrow 明天|weekend 周末|christmas 圣诞节|new year 新年|valentine's day 情人节|china 中国|france 法国|japan 日本|america 美国|beijing 北京|paris 巴黎|tokyo 东京`
    .split(/[|\n]/)
    .map((x) => {
      const at = x.search(/ (?=[^ ]*[\u4e00-\u9fff]|Python$|JavaScript$|Java$)/);
      return [x.slice(0, at), x.slice(at + 1)];
    }),
);

/** Small words that Chinese does without. */
const SMALL =
  /^(?:the|a|an|some|any|my|your|our|their|his|her|its|to|of|for|in|on|at|from|with|so|really|very|always|actually|still|do|does|did|is|are|be|it|that|this|and|please|just|more|when)$/;

/** The longest run of words there is Chinese for, again and again. */
function gloss(s: string): string {
  const ws = s
    .toLowerCase()
    .replace(/[^\w'\s.-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < ws.length; ) {
    let n = Math.min(4, ws.length - i);
    while (n && !WORDS[ws.slice(i, i + n).join(' ')]) n--;
    const w = ws[i] as string;
    if (n) out.push(WORDS[ws.slice(i, i + n).join(' ')] as string);
    else if (!SMALL.test(w)) out.push(/^(?:not|don't|can't|doesn't|never)$/.test(w) ? '不' : w);
    i += n || 1;
  }
  return out
    .join('')
    .replace(/(?<=[\u4e00-\u9fff])(?=[A-Za-z])|(?<=[A-Za-z])(?=[\u4e00-\u9fff])/g, ' ')
    .trim();
}

const noun = (s: string) => gloss(s) || s;

/** The first noun phrase of a clause and what is said of it: cats | purr. */
function clause(s: string): [string, string] {
  const ws = s
    .replace(
      /^(?:the|a|an|my|your|our)\s+(?!mom|dad|boss|wife|husband|friend|girlfriend|boyfriend|mother|father)/i,
      '',
    )
    .split(/\s+/);
  let n = Math.min(3, ws.length - 1);
  while (n > 1 && !WORDS[ws.slice(0, n).join(' ').toLowerCase()]) n--;
  return [noun(ws.slice(0, n).join(' ')), gloss(ws.slice(n).join(' '))];
}

const PICKS: Record<string, string> = {
  eat: '吃',
  cook: '做',
  make: '做',
  drink: '喝',
  watch: '看',
  read: '看',
  wear: '穿',
  play: '玩',
  buy: '买',
  get: '买',
  give: '送',
  learn: '学',
  do: '做',
  listen: '听',
  name: '起',
};
const FORMS: Record<string, string> = {
  movie: '电影',
  book: '书',
  song: '歌',
  game: '游戏',
  gift: '礼物',
  present: '礼物',
  restaurant: '餐厅',
  keyboard: '键盘',
  laptop: '笔记本电脑',
  phone: '手机',
  podcast: '播客',
  hobby: '爱好',
};

type Rule = [RegExp, (m: RegExpMatchArray) => string];
const g = (m: RegExpMatchArray, i: number) => m[i] ?? '';

const RULES: Rule[] = [
  [
    /^why\s+(is|are|was|were|do|does|did|can|can't|don't|doesn't|isn't|aren't)\s+(.+)$/i,
    (m) => {
      const [s, p] = clause(g(m, 2));
      const not = /n't/i.test(g(m, 1))
        ? /can/i.test(g(m, 1))
          ? '不能'
          : /is|are/i.test(g(m, 1))
            ? '不'
            : '不'
        : '';
      const be = /^(?:is|are|was|were|isn't|aren't)$/i.test(g(m, 1)) && /的$/.test(p) ? '是' : '';
      return `${s}为什么${not}${be}${p}`;
    },
  ],
  [
    /^what\s+(?:should|can|do|could)\s+(?:i|we)\s+(\w+)(?:\s+(?:my|for|to))?(?:\s+(.+))?$/i,
    (m) => {
      const v = PICKS[g(m, 1).toLowerCase()];
      if (!v) return '';
      const when = gloss(g(m, 2).replace(/\b(?:for|on|at|this)\b/gi, ' '));
      if (v === '做' && /饭|吃/.test(when)) return `${when.replace('吃的', '晚饭')}做什么`;
      return v === '送' ? `送${when || '朋友'}什么礼物` : `${when}${v}什么`;
    },
  ],
  [
    /^(?:can you\s+)?(?:please\s+)?(?:recommend|suggest)\s+(?:me\s+)?(?:a|an|some)?\s*(?:good\s+)?(\w+?)s?(?:\s+.*)?$/i,
    (m) => (FORMS[g(m, 1).toLowerCase()] ? `推荐${FORMS[g(m, 1).toLowerCase()]}` : ''),
  ],
  [
    /^(?:how\s+(?:do|can|should|to|would|could)\s*(?:i|you|we)?)\s+(.+)$/i,
    (m) =>
      `怎么${gloss(g(m, 1))
        .replace(/^(睡觉)好$/, '睡得更好')
        .replace(/^不(?=.)/, '才能不')}`,
  ],
  [/^should\s+(?:i|we)\s+(.+?)(?:\s+or\s+.+)?$/i, (m) => `要不要${gloss(g(m, 1))}`],
  [
    /^(?:which is better[,:]?\s*|which\s+\w+\s+is\s+better[,:]?\s*)?(.{2,24}?)\s+(?:or|vs\.?|versus)\s+(.{2,24})$/i,
    (m) => `${noun(g(m, 1))}和${noun(g(m, 2))}哪个好`,
  ],
  [
    /^what(?:'s| is)\s+the\s+difference\s+between\s+(.+?)\s+and\s+(.+)$/i,
    (m) => `${noun(g(m, 1))}和${noun(g(m, 2))}的区别`,
  ],
  [/^what(?:'s| is)\s+the\s+capital\s+of\s+(.+)$/i, (m) => `${noun(g(m, 1))}的首都是哪里`],
  [
    /^(?:what(?:'s| is| are)|explain)\s+(?:the\s+)?(?!.*\b(?:time|date|weather)\b)(.+)$/i,
    (m) => `什么是${noun(g(m, 1))}`,
  ],
  [
    /^(?:is|are|do|does|can|will)\s+(?!you\b)(.+)$/i,
    (m) => {
      const [s, p] = clause(g(m, 1));
      return p
        ? `${s}${/的$/.test(p) ? '是' : /^(?:can|will)/i.test(m[0]) ? '会' : /^(?:do|does)/i.test(m[0]) ? '会' : ''}${p}吗`
        : '';
    },
  ],
  [
    /^(?:please\s+)?(?:write|make|create|implement|build)\s+(?:me\s+)?(?:a|an)?\s*(?:python|javascript|java|simple|small)?\s*(function|script|program|game|snake game|calculator|crawler)\b(?:\s+(?:to|that|which|for)\s+(.+))?$/i,
    (m) => {
      const kind =
        { function: '函数', script: '脚本', program: '程序', game: '小游戏' }[
          g(m, 1).toLowerCase()
        ] ?? gloss(g(m, 1));
      return `写一个${m[2] ? `${gloss(g(m, 2).replace(/\b(?:checks?|if|whether|calculates?|finds?|returns?)\b/gi, ' '))}的` : ''}${kind}`;
    },
  ],
  [
    /^(?:change|rename|update|set)\s+(?:the\s+)?(.+?)\s+in\s+([\w./-]+\.\w+)\s+(?:to|into)\s+(.+)$/i,
    (m) =>
      `把 ${g(m, 2)} 里的${{ port: '端口', name: '名字', title: '标题', font: '字体' }[g(m, 1).toLowerCase()] ?? g(m, 1)}改成 ${g(m, 3)}`,
  ],
];

/** Whether a word was left as it was, that is no name: then the sentence is better left whole. */
const half = (zh: string, s: string) =>
  (zh.match(/[A-Za-z][\w./-]*/g) ?? []).some(
    (w) =>
      /^[a-z]+$/.test(w) &&
      !/^(?:json|css|html|sql|port)$/.test(w) &&
      !/ in [\w./-]+\.\w+ /.test(s),
  );

/** The question in Chinese, or nothing when no pattern here takes it. */
export function inEnglish(s: string): string {
  const t = s
    .trim()
    .replace(/[?？!.\s]+$/, '')
    .replace(/^(?:hey|hi|hello|so|well|ok)[,\s]+/i, '');
  for (const [re, to] of RULES) {
    const m = t.match(re);
    const zh = m ? to(m) : '';
    if (zh && /[\u4e00-\u9fff]{2}/.test(zh) && !half(zh, s)) return zh;
  }
  return '';
}
