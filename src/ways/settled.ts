// What a message has settled already, and the sentences that would say it has not. Each sort of
// thing a sentence may say was left open stands here once, with how such a sentence is told and how
// the message shows that it was given after all. Whatever is said of a message goes by this list.

interface Open {
  name: string;
  /** A sentence that says, or takes it, that the message leaves this open. */
  says: RegExp;
  /** The message gives it. */
  gives: RegExp;
}

/** 没有写、没说、没有提到, with what is said of it close behind. */
const NOT = '没有?(?:再|先)?(?:写|说|提|讲|给|交代|限制|规定)(?:明|过|到|出|清)?(?:是|要|在)?';
const not = (what: string) => new RegExp(`${NOT}[^，。；！？]{0,4}(?:${what})`);
const or = (...all: RegExp[]) => new RegExp(all.map((x) => x.source).join('|'), 'i');

const N = '(?:\\d+|[一二两三四五六七八九十百千万几]+)';
const WHO =
  '妈|爸|爷爷|奶奶|外公|外婆|老婆|老公|女儿|儿子|女朋友|男朋友|老师|领导|老板|经理|客户|同事|同学|朋友|孩子|学生|大家|各位|家长|员工|房东|邻居|用户|读者|小朋友|老人|新人|顾客|游客|业主|粉丝|评委|面试官|小学生|初中生|高中生|大学生';

export const OPEN: readonly Open[] = [
  {
    // Into English, of a message written in English or wanted in another language.
    name: '哪种外语',
    says: /[译翻](?:成|过去成?)英文|把英文放进去/,
    gives:
      /[译翻](?:成|为)?(?:日语|日文|韩语|韩文|法语|法文|德语|德文|俄语|俄文|西班牙语|意大利语|粤语|文言文)|^[\x20-\x7E\s]+$/,
  },
  {
    name: '多长',
    says: or(
      not('多长|长度|字数|多少字|篇幅'),
      /(?:写多长|得多长才合适)|要不要写长/,
      /缺「给谁看、多少字/,
    ),
    gives: new RegExp(
      `${N}\\s*个?(?:多|余|来)?(?:字(?!母|符串|段|节|典|体)|词(?!嵌|法|语)|页|句话?|行(?!业|政|程|为|动)|段(?!时间)|分钟|words?\\b)|字数|篇幅|简[短要洁]|精简|简单[点些]|一句话|[长短][一]?[点些]|详细|越[长短]越好`,
      'i',
    ),
  },
  {
    name: '几个',
    says: or(not('几个|多少个|几条'), /没说几个/),
    gives: new RegExp(`${N}\\s*[个条篇份种款句首段件道名]|[个条]数`),
  },
  {
    name: '给谁',
    says: or(
      not('给谁|对方是谁|谁[看听用]'),
      /给谁[看用]、|给谁用，|当作什么都不知道|这话是跟谁说的啊，他没提|没有说明关系/,
    ),
    gives: new RegExp(
      `(?:给|对|跟|向|请|让|催|陪|送|问|教|帮|和|适合|面向|针对)\\S{0,4}?(?:${WHO})|${WHO.split('|')
        .map((x) => `我${x}`)
        .join('|')}|受众|读者是`,
    ),
  },
  {
    name: '时间',
    says: or(
      not('什么时候|时间|哪天|日子|几月|今天|最晚|截稿'),
      /没有给截稿的时间|什么时候、在哪里|什么时候看，没有写|没有说下多久/,
    ),
    gives:
      /今天|明天|后天|昨天|今晚|明早|今年|明年|去年|现在|本[周月季年]|[这上下]个?[周月]|[周星][一二三四五六日天期末]|\d+\s*[月日号点]|[上下中]午|早上|晚上|凌晨|元旦|春节|中秋|国庆|暑假|寒假|\d{4}\s*年|\d+:\d\d|截止|之前[要交发给]/,
  },
  {
    name: '地点',
    says: or(not('哪里用|哪里[，。]|哪个城市|店在哪|哪儿'), /在哪里、给谁用/),
    gives:
      /[在去到从回往]\s*(?:\p{Script=Han}{1,6}|[A-Za-z]{2,})(?:里|上|中|内|下|外|边|旁|市|省|县|区|镇|村|路|街|站|店|馆|楼|校|公司|家)|[市省县区镇村]的?|家里|公司|学校|办公室|小区/u,
  },
  {
    name: '出处',
    says: not('哪里(?:看|遇|听|想|来)|(?:是)?从哪里'),
    gives:
      /[书课网本闻文频材章影说剧册号][里上中]|上课|老师[说讲]|看[到见]|听[说到人见]|遇到|刷到|面试/,
  },
  {
    name: '原文',
    says: /没有随消息提供|没有发过来|没有给具体内容|没有给内容|没有提供要素|没有附件|没有贴报错|没有看到要改|别的没说|没有看到\S{0,6}(?:那段话|原文)/,
    gives:
      /[：:]\s*\S{5,}|[「“"『][^」”"』]{5,}[」”"』]|\n\s*\S{6,}|(?:Error|Exception)\b|[\w-]\.(?:py|js|ts|java|c|cpp|md|txt|docx?|xlsx?|csv|json|html|css|pdf)\b/,
  },
  {
    name: '语言',
    says: /没有?(?:说|写)(?:用|明)?(?:什么|哪种)?语言|没有写语言/,
    gives:
      /python|java|script|\b[jt]s\b|php|c\+\+|c#|[cr]\s?语言|golang|\bgo\b|rust|ruby|kotlin|swift|matlab|\bsql\b|html|css|vba|vue|react|shell|bash|\blua\b|perl|scala|verilog|stata/i,
  },
  {
    name: '另一种语言',
    says: /\bpython3\b|写给 Python|用 Python/,
    gives:
      /^(?!.*python).*(?:java|script|\b[jt]s\b|php|c\+\+|c#|[cr]\s?语言|golang|\bgo\b|rust|ruby|kotlin|swift|matlab|\bsql\b|html|css|vba|vue|react|shell|bash)/is,
  },
  {
    name: '客气',
    says: /没有写?「(?:请|谢谢|您|麻烦|请问)」|没有客气|没有称呼|没说谢谢/,
    gives: /请|您|谢|麻烦|拜托|劳驾|辛苦|你好|大家好/,
  },
  {
    name: '着急',
    says: /没有「急」字|没有催|没催我|没有说急|没说急/,
    gives: /急|尽快|马上|赶紧|赶快|快点|快一点|立刻|在线等|[!！]|来不及/,
  },
  {
    name: '感叹号',
    says: /没有感叹号/,
    gives: /[!！]/,
  },
  {
    name: '提问',
    says: /没有打?问号|没有问的字眼|后面没有问号/,
    gives:
      /[？?]|怎么|怎样|如何|为什么|为何|什么|啥|谁|哪|多少|几[个天年岁点次]|吗|呢|是否|能否|还是|请问/,
  },
  {
    name: '要求',
    says: /没有要求我?做什么|没有问什么|也没有要求|没提别的要求|没有要求也是|没有提问/,
    gives:
      /帮|给我|请|写|做|改|翻译|生成|设计|分析|列|推荐|介绍|解释|要求?|画|讲|查|算|教|[？?]|怎么|如何|什么|为什么|吗/,
  },
  {
    name: '条件',
    says: /没有说不要什么|没有限制(?![^，。]*长)|「必须」「不要」「只能」一个都没有|什么条件都没说|别的都?没[提说]|他什么都没说|没有写的条件|没有说要什么样|没有?说(?:喜欢|想要)什么样|只有这一条|别的他?都?没有提|没说别的/,
    gives:
      /\d\s*(?:字|条|个|篇|句|份|词)|要求|必须|需要|其中|不要|别[用写放提]|不能|不许|禁止|只[能要用改写]|至少|至多|不超过|不少于|以内|以上|包含|包括|突出|注意|语气|风格|预算|适合|最好|尽量|尽可能|要有|要用/,
  },
  {
    name: '钱',
    says: or(not('预算|多少钱|价')),
    gives: /\d+\s*(?:块|元|万|k|w)|[百千万]块?[以左上下]|预算|便宜|免费|贵|性价比|价位/i,
  },
  {
    name: '用途',
    says: or(not('用在哪里|用途|用来|做什么用|干什么用'), /没有说准备给/),
    gives:
      /用来|用于|用在|为了|准备|打算|参加|比赛|面试|汇报|发言|发朋友圈|发群|开会|婚礼|生日|毕业|考试/,
  },
  {
    name: '本人',
    says: /里没有「我」|没提自己|没有写自己|没说是自己|没说自己/,
    gives: /我|咱|本人/,
  },
  {
    name: '姓名',
    says: /没有说自己叫什么/,
    gives: /我(?:是|叫|的?名字)|署名|落款/,
  },
  {
    name: '原因',
    says: /没有写为什么|用户没有说为什么|他没有说为什么|没说为什么|没有写原因|不写原因/,
    gives: /因为|由于|为了|所以|原因是/,
  },
  {
    name: '心情',
    says: /没有说(?:自己)?(?:心情|担心|着急|难过)|没有说自己最近心情/,
    gives: /担心|害怕|怕|难过|难受|焦虑|烦|累|开心|高兴|着急|心情|生气|紧张|慌/,
  },
  {
    name: '字面',
    says: /原话只有 1 行|就这一行/,
    gives: /\n/,
  },
];

/** How much of a message is looked through: what is asked for is said by then. */
const READ = 4000;
/** What each message gives, once read: a page asks for every sentence. */
let last: { raw: string; given: readonly Open[] } = { raw: '', given: [] };
function givenBy(raw: string): readonly Open[] {
  if (last.raw !== raw) last = { raw, given: OPEN.filter((x) => x.gives.test(raw.slice(0, READ))) };
  return last.given;
}

/** The sort of thing `text` says was left open though the message gives it, or nothing. */
export const clashes = (text: string, raw: string): string | undefined =>
  givenBy(raw).find((x) => x.says.test(text))?.name;
