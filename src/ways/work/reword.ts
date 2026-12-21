// A sentence put another way. What it was said for comes first (a complaint, a request, a notice,
// a refusal, a greeting), then which way it is to go; the versions really say it differently.
import { fill, rowsOf } from './genres.ts';
import type { Goods } from './piece.ts';

type Act = 'complain' | 'ask' | 'tell' | 'refuse' | 'greet' | 'thank' | 'sorry' | 'say';
type Way = 'formal' | 'soft' | 'short' | 'warm' | 'funny' | 'casual' | 'plain';
/** Blunt words, and what people say instead. */
const BLUNT: [RegExp, string][] = [
  [
    /(?:真是|真|实在|简直)?(?:太|很|好|非常)?(?:差劲?|烂|垃圾|糟糕|糟)(?:了|透了)?/,
    '还有提升的空间',
  ],
  [/(?:真|实在)?(?:太|很|好|非常)?贵(?:了|死了)?/, '比我预想的高一些'],
  [/(?:真|实在)?(?:太|很|好|非常)?慢(?:了|死了)?/, '比预想的久一点'],
  [/(?:真|实在)?(?:太|很|好|非常)?难吃(?:了|死了)?/, '不太合我的口味'],
  [/(?:真|实在)?(?:太|很|好|非常)?(?:难看|丑)(?:了|死了)?/, '风格不太适合我'],
  [/(?:真|实在)?(?:太|很|好|非常)?吵(?:了|死了)?/, '有一点热闹'],
  [/(?:真|实在)?(?:太|很|好|非常)?(?:无聊|没意思)(?:了|死了)?/, '节奏比较平缓'],
  [/(?:真|实在)?(?:太|很|好|非常)?(?:笨|蠢|傻)(?:了|死了)?/, '还需要一点时间'],
  [/(?:真|实在)?(?:太|很)(?:长|啰唆|啰嗦)了/, '内容很充实'],
  [/(?:真|实在)?太\S{1,3}了/, '和我想的不太一样'],
  [/(?:真|很)?讨厌|不喜欢/, '还没有习惯'],
  [/(?:搞|弄|写|做)?错了/, '和我了解的不太一样'],
  [/没(?:有)?用/, '暂时还看不出效果'],
  [/胖/, '富态'],
];

const WRITTEN: [RegExp, string][] = [
  [/能不能|可不可以/g, '能否'],
  [/快点|快一点|赶紧/g, '尽快'],
  [/你们(?=公司|学校|单位|部门|店)/g, '贵'],
  [/你们/g, '贵方'],
  [/我们/g, '我方'],
  [/你/g, '您'],
  [/想要|我想/g, '希望'],
  [/但是|可是/g, '但'],
  [/谢谢/g, '感谢'],
  [/不行/g, '不妥'],
  [/东西/g, '物品'],
  [/现在/g, '目前'],
  [/不去了?/g, '无法前往'],
  [/不来了?/g, '无法到场'],
  [/没空|没时间/g, '另有安排'],
  [/不想/g, '暂不考虑'],
  [/看(?:一下|看|一看|一眼)/g, '查阅'],
  [/发(?:一下|我|给我)/g, '发送'],
  [/改(?:一下|一改|改)/g, '修改'],
  [/回(?:一下|我|个话)/g, '回复'],
  [/给我/g, '提供'],
  [/改到/g, '调整至'],
  [/帮忙|帮我/g, '协助'],
  [/一下/g, ''],
  [/很/g, '较为'],
  [/[吧啊呀呢嘛哦哈]/g, ''],
];

const HELLO =
  /^(?:你好|您好|哈喽|嗨|hi|hello|早上好|早|上午好|中午好|下午好|晚上好)[呀啊]?[，,！!。\s]*/i;
const THING = /附件|文件|文档|资料|方案|合同|表格|简历|报告|邮件|图片|照片|链接|稿子?|作业/;
const POLITE = /麻烦|请|劳驾|拜托|你们?|您|能不能|可不可以|能否|可以|帮忙|帮我|吗$|一下$/g;

const ACTS: [Act, RegExp][] = [
  ['thank', /谢谢|感谢|多谢|辛苦了/],
  ['sorry', /对不起|抱歉|不好意思/],
  [
    'refuse',
    /^我?(?:们)?(?:不(?:去|来|干|做|参加|同意|想|要|行|可以|用|需要|借|买)|没空|没时间|去不了|来不了|算了)/,
  ],
  ['complain', /投诉|怎么(?:还|又|这么|老|总)|你们?(?:总|老|天天|每次都)|凭什么|受不了/],
  ['ask', /麻烦|请(?!假)|帮|能不能|可不可以|快点|赶紧|一下|记得|别忘|给我|发我|回我/],
  [
    'tell',
    /今天|明天|后天|周[一二三四五六日天]|\d+\s*点|[一二三四五六七八九十]点|改到|取消|延期|推迟|放假|开会|会议/,
  ],
];

/** What each is called, how it was written, and what comes back. */
const ABOUT: Record<Act, [name: string, feel: string, reply: string]> = {
  complain: ['抱怨', '写的时候是真的有气，写完冷静下来了', '感谢您的反馈'],
  ask: ['请求', '想让对方快点动手，又不想显得在催', '好的，收到'],
  tell: ['通知', '事情已经定了，只想让大家知道', '收到'],
  refuse: ['拒绝', '早就想好了，只是怕对方不高兴', '没关系，下次吧'],
  greet: ['打招呼', '后面多半还有话，先敲个门', '你好，请说'],
  thank: ['道谢', '是真的想谢，又怕谢得太重', '不客气'],
  sorry: ['道歉', '已经后悔了一会儿，才打出这几个字', '没事'],
  say: ['陈述', '没有什么情绪，只是想让它体面一点', '嗯，知道了'],
};

const TONES: [Way, RegExp][] = [
  ['soft', /委婉|客气|礼貌|温柔|好听|得体|情商|婉转|柔和|温和/],
  ['formal', /正式|官方|书面|专业|商务|公文|严肃/],
  ['short', /短|精简|简洁|缩写|简单/],
  ['warm', /热情|亲切|热络|暖/],
  ['funny', /幽默|搞笑|有趣|俏皮|好玩|皮/],
  ['casual', /口语|随意|轻松|活泼|接地气|通俗|自然/],
];

/**
 * The versions, by the way it is to go and what it does: the sentence, what was done to it, the
 * words of it that will not do, and why. `thing` and `did` are for when there is one.
 */
const SAYS: Record<string, string> = {
  'formal ask thing': `
    您好，{thing}已发送，烦请查阅。 | 先说东西已经到了，再请对方看 | 烦请 | 「烦请」和「麻烦」是一个意思，只是写出来以后，没有人会这样开口说话
    您好，{thing}随信附上，请您在方便时审阅，如有疑问请随时联系。 | 把要做的事写全 | 如有疑问 | 没有疑问的人看到这四个字，也会想一下自己是不是应该有
    尊敬的同事：现将{thing}发送给您，敬请查收，盼复。 | 加上称呼和落款前的话 | 盼复 | 原来那句没有要对方回复，这里多要了一样东西
    关于{thing}一事，兹随函附上，请予审阅为荷。 | 照公函的格式写 | 为荷 | 收到的人会先去查「为荷」是什么意思，查完就忘了看东西`,
  'formal ask': `
    您好，烦请{af}。 | 去掉口头的词，换成书面的 | 烦请 | 「烦请」和「麻烦」是一个意思，只是写出来以后，没有人会这样开口说话
    您好，请您在方便时{af}，谢谢。 | 给对方留出时间 | 在方便时 | 什么时候算方便，由对方说了算，他可能下个月才方便
    您好，关于{af}一事，望您予以协助，盼复。 | 把要做的事写成一件事 | 一事 | 本来一句话能办完，写成「一事」以后，像要先开个会
    兹请贵方{af}，请予支持为荷。 | 照公函的格式写 | 为荷 | 收到的人会先去查「为荷」是什么意思`,
  'formal complain did': `
    您好，近期多次出现{did}的情况，请予以重视。 | 把语气换成事实 | 多次 | 多次是几次，对方会想看一张表
    关于{did}一事，望今后避免再次发生。 | 写成一件事 | 望今后 | 「望」字后面一般站着一个部门，这里只站着一个人
    您好，如有特殊原因导致{did}，请提前告知。 | 替对方留一个理由 | 特殊原因 | 看完这一句，以后每一次都会有特殊原因
    现就{did}一事提醒如下：请予避免。 | 照提醒函的格式写 | 如下 | 「如下」后面只有四个字，前面的架势显得太大`,
  'formal complain': `
    您好，{s}与预期有一定差距，特此反馈。 | 把带气的字换成事实 | 有一定差距 | 有多大的差距，没有说。看的人会按最小的来理解
    您好，{s}尚有改进空间，望予以重视。 | 在后面补一句要求 | 望予以重视 | 「望予以重视」比原来那句还硬
    现就{s}提出意见如下：与预期不符，请予答复。 | 照意见书的格式写 | 如下 | 「如下」后面只有四个字，前面的架势显得太大
    关于{s}，我方深表遗憾，特此函告。 | 照公函的格式写 | 深表遗憾 | 这四个字一般用在两个国家之间`,
  'formal tell': `
    各位好，{f}，请知悉。 | 前面问候，后面收尾 | 请知悉 | 接下来会有一排「已知悉」，真正的事情要往上翻
    现将安排通知如下：{f}。如有不便，敬请谅解。 | 照通知的格式写 | 如有不便 | 本来没有人觉得不便，看完会想一想自己哪里不便
    {f}，特此通知。 | 后面加四个字 | 特此 | 「特此」一出来，前面那句像盖了章
    通知：{f}，请相互转告。 | 前面加「通知」 | 相互转告 | 每个人都会觉得别人已经转告过了`,
  'formal refuse': `
    很抱歉，{f}，还请谅解。 | 先道歉，再说事 | 很抱歉 | 对方看到头三个字就知道结果了，后面的可以不看
    感谢您的信任，经考虑，{f}。 | 先谢，再拒绝 | 经考虑 | 考虑了多久，没有写。对方会觉得再等等也许能改
    因个人原因，{f}，敬请谅解。 | 给一个理由 | 个人原因 | 理由有了，也等于没有。问的人会换一种方式再问一次
    来信收悉。{f}，特此回复。 | 照回函的格式写 | 来信收悉 | 对方发来的可能只是一条微信`,
  'formal greet': `
    您好，很高兴与您联系。 | 把招呼打全 | 很高兴 | 事情还没有说，先说高兴，后面的事要是不好开口，就接不上了
    尊敬的先生／女士：您好！ | 加上称呼 | 先生／女士 | 两个都写上，说明不知道是哪一个
    您好，冒昧打扰。 | 后面补一句 | 冒昧 | 知道冒昧还是来了，对方会先坐直
    您好，见信如面。 | 照书信的写法 | 见信如面 | 对方看到的是屏幕，不是信`,
  'formal thank': `
    感谢您的帮助，不胜感激。 | 换成书面的谢法 | 不胜感激 | 「感谢」和「感激」挨着，谢了两遍，哪一遍是真的要猜
    {f}，特此致谢。 | 后面加四个字 | 特此 | 像锦旗上的字，送锦旗要先去订做
    承蒙关照，谨致谢意。 | 用更客气的话 | 承蒙关照 | 对方会想自己是什么时候关照过他的`,
  'formal sorry': `
    由此给您带来的不便，我深表歉意。 | 换成书面的歉意 | 不便 | 出的要是大事，「不便」就太轻了
    对此我深感抱歉，并会尽快处理。 | 后面补上要做的事 | 尽快 | 尽快是多快，等的人和说的人心里不是一个数
    谨此致歉，敬请谅解。 | 照公告的写法 | 敬请谅解 | 谅解不谅解，得对方说。写上去像替他答应了`,
  'formal any': `
    {written}。 | 换成书面的说法 | {head} | 意思没有变，读的人也看不出哪里变了
    您好，经了解，{f}。 | 说明是怎么知道的 | 经了解 | 其实没有了解过，是本来就知道
    {f}，供您参考。 | 后面留一句余地 | 供您参考 | 对方参考完，可以不照着做`,
  'soft complain did': `
    最近{did}的次数好像有点多，是不是遇到什么事了？ | 把责备换成关心 | 有点多 | 数过才知道多。对方会想，原来一直有人在数
    下次要是再{did}，提前跟我说一声就好。 | 不说这次，只说下次 | 下次 | 说了这一句，等于同意还有下次
    今天又{did}{le}，是不是太累了？ | 替对方想一个理由 | 太累了 | 理由替他找好了，他照着用就行，下次还可以用
    {did}的事先不说了，咱们一起想个办法？ | 先放下，再商量 | 先不说了 | 说了不说，还是说了，而且放在最前面`,
  'soft complain': `
    {mild}。 | 把最重的几个字换掉 | {put} | 刺少了，对方可能也看不出这是在说他不好
    可能是我要求高了，{mild}。 | 先把责任往自己这边揽一点 | 我要求高了 | 听的人松了一口气，也就不用改了
    用心是看得出来的，只是{mild}。 | 前面先夸一句 | 只是 | 前面夸得再多，听的人只等「只是」后面那半句
    整体都好，有一个小地方想说一下。 | 把不好听的字全部拿掉 | 小地方 | 没有人会生气，也没有人知道说的是「{t}」`,
  'soft ask': `
    方便的时候能不能{a}？不着急。 | 改成问句，再补一句 | 不着急 | 写了不着急，对方就真的不着急
    不好意思打扰一下，想请你{a}。 | 先道歉，再开口 | 不好意思 | 本来是小事，一道歉，对方以为是大事
    想麻烦你{a}，没空也没关系。 | 给对方留一条退路 | 没空也没关系 | 退路留得太宽，对方可能就从那里走了
    要是顺手的话，{a}就更好了。 | 说成顺手的事 | 顺手 | 对方不顺手的时候，这句话等于没有说`,
  'soft refuse': `
    谢谢你想到我，这次可能不太方便。 | 先谢，再说不方便 | 这次 | 有这次，就有下次。下次对方真的会来问
    我很想答应，只是最近实在排不开。 | 先说想，再说不行 | 最近 | 过了最近，对方会再来问一遍
    让我再想想，你先别等我。 | 不说行，也不说不行 | 再想想 | 听的人会等，等得比直接听到「不行」更久
    这件事我怕做不好，耽误了你。 | 把原因放在自己身上 | 怕做不好 | 对方要是说「没关系，慢慢来」，就没有话接了`,
  'soft tell': `
    跟大家说一声，{t}，给你们添麻烦了。 | 后面补一句歉意 | 添麻烦 | 本来没有人觉得麻烦
    有个小变动，{t}，提前说一下。 | 先说是小事 | 小变动 | 对要重新安排时间的人来说，不算小
    {t}，辛苦大家迁就一下。 | 请大家让一让 | 迁就 | 一个人迁就没什么，一群人一起迁就，就有人想问为什么`,
  'soft any': `
    我自己的感觉，{t}。 | 说成自己的感觉 | 我自己的感觉 | 退了一步，对方可以说「那是你的感觉」
    {t}，不知道我理解得对不对。 | 后面留一句退路 | 对不对 | 本来是在告诉对方，现在变成请对方批改
    要是我没有记错，{t}。 | 先说可能会错 | 没有记错 | 记得很清楚的事也这么说，对方会真的去查一遍
    随口一说，{t}，别往心里去。 | 前后都放轻 | 别往心里去 | 这五个字最容易往心里去`,
  'short ask thing': `
    请看{thing}。 | 只留要做的事 | 请 | 「请」字还能再省，省了就成了命令
    {thing}，请查收。 | 东西放前面 | ， | 短到只剩一个逗号，念的时候得自己补上停顿
    见{thing}。 | 再去掉几个字 | 见 | 意思到了，客气没有了`,
  'short ask': `
    请{a}。 | 只留要做的事 | 请 | 「请」字还能再省，省了就成了命令
    {a}，谢谢。 | 东西放前面 | ， | 短到只剩一个逗号，念的时候得自己补上停顿
    {four}？ | 再去掉几个字 | {four} | 意思到了，客气没有了`,
  'short any': `
    {cut}。 | 去掉可有可无的字 | {two} | 意思没有少，语气少了
    {half}。 | 只留前一半 | {half} | 像没有说完，对方会等后一半
    {two}。 | 只留两个字 | {two} | 短到要配上表情才看得懂`,
  'warm ask thing': `
    你好呀，{thing}发过去啦，有空帮忙看一眼，谢谢！ | 前面加招呼，后面加谢 | 呀 | 「呀」和「啦」多了，认识他的人会问是不是本人发的
    辛苦啦！{thing}在这里，有任何问题随时找我！ | 先说辛苦 | 辛苦啦 | 对方还没有开始，辛苦从哪里来的
    就等你了！{thing}已经发好，看完告诉我感想哦！ | 说得像很期待 | 就等你了 | 热情的意思是期待，读起来像在催`,
  'warm ask': `
    你好呀，有空的时候帮忙{a}，谢谢！ | 前面加招呼，后面加谢 | 呀 | 「呀」和「啦」多了，认识他的人会问是不是本人发的
    辛苦啦！想请你{a}，有任何问题随时找我！ | 先说辛苦 | 辛苦啦 | 对方还没有开始，辛苦从哪里来的
    就等你了！{a}，做完告诉我哦！ | 说得像很期待 | 就等你了 | 热情的意思是期待，读起来像在催`,
  'warm any': `
    你好呀！{t}～ | 前面加招呼，后面加波浪线 | ～ | 波浪线放在这里，正经的事也像在开玩笑
    {t}！有什么需要随时找我！ | 换成感叹号，再补一句 | 随时 | 随时的意思包括半夜，写之前要想好
    太好了，终于能跟你说：{t}！ | 前面加一句高兴的 | 终于 | 听着像憋了很久，对方会以为是大事`,
  'funny any': `
    本台最新消息：{t}。 | 前面加一句播报 | 本台 | 第一次看会笑，第二次看会问是哪个台
    {t}。以上内容由键盘代发，本人不承认。 | 后面补一句推脱 | 本人不承认 | 好笑了，真要追究起来也算承认了
    温馨提示：{t}。 | 改成告示的口气 | 温馨提示 | 像贴在电梯里的，看的人会找落款
    据可靠人士透露，{t}。可靠人士是我。 | 说成传出来的消息 | 可靠人士 | 对方要是先信了前半句，后半句就有点尴尬`,
  'casual ask thing': `
    {thing}发你了，帮我瞅一眼呗。 | 换成当面会说的话 | 呗 | 熟的人听着舒服，不熟的人会想我们有这么熟吗
    哎，{thing}你看见没，有空瞄一眼。 | 先喊一声 | 哎 | 发在群里，不知道喊的是谁
    {thing}在上面，看完跟我说一声就行。 | 省掉客气话 | 就行 | 说得轻巧，做的人可能要忙一下午`,
  'casual ask': `
    帮个忙，{a}呗。 | 换成当面会说的话 | 呗 | 熟的人听着舒服，不熟的人会想我们有这么熟吗
    哎，有空的话{a}哈。 | 先喊一声 | 哎 | 发在群里，不知道喊的是谁
    {a}就行，不用客气。 | 省掉客气话 | 就行 | 说得轻巧，做的人可能要忙一下午`,
  'casual any': `
    {plainly}哈。 | 去掉敬语，后面加一个「哈」 | 哈 | 近了一步，也轻了一点
    跟你说个事，{t}。 | 前面加一句招呼 | 跟你说个事 | 听的人会先紧张一下
    {t}，你懂的。 | 后面加一句默契 | 你懂的 | 他要是不懂，也不好意思问`,
  'plain any': `
    {f}。 | 换几个词 | {head} | 改动很小，要放在一起才看得出来
    {mild}。 | 把语气放平 | {put} | 顺了，也没有原来那么有劲
    简单说，{t}。 | 前面加三个字 | 简单说 | 加上「简单说」以后，比原来长了
    我想说的是，{t}。 | 先交代一句 | 我想说的是 | 本来就是他想说的，多说一遍，像怕别人不信
    {t}，就是这样。 | 后面加一句收尾 | 就是这样 | 收得太快，对方会以为后面删掉了什么`,
};

/** Common sentences and what they are in English; the second is the other way to put it. */
const ENGLISH: [RegExp, string, string][] = [
  [/^我爱你$/, 'I love you', 'Love you'],
  [/^我喜欢你$/, 'I like you', 'I have feelings for you'],
  [/^我想你了?$/, 'I miss you', 'Thinking of you'],
  [/^(?:你好|您好)$/, 'Hello', 'Hi there'],
  [/^谢谢你?$/, 'Thank you', 'Thanks'],
  [/^对不起$/, 'I am sorry', 'Sorry'],
  [/^没关系$/, 'It is all right', 'No worries'],
  [/^早上好$/, 'Good morning', 'Morning'],
  [/^晚安$/, 'Good night', 'Sleep well'],
  [/^生日快乐$/, 'Happy birthday', 'Many happy returns'],
  [/^新年快乐$/, 'Happy New Year', 'Happy Lunar New Year'],
  [/^好久不见$/, 'Long time no see', 'It has been a while'],
  [/^加油$/, 'You can do it', 'Good luck'],
  [/^辛苦了$/, 'Thanks for your hard work', 'Well done'],
  [/^随便$/, 'Whatever', 'Anything is fine'],
  [/^多喝热水$/, 'Drink more hot water', 'Take care'],
];

/** The two ways a common sentence goes in English: in full, and as it is said. */
export function translated(given: string, to: string): [string, string] | undefined {
  const t = given.replace(/[。！!～~]+$/, '');
  const hit = /英/.test(to) ? ENGLISH.find(([re]) => re.test(t)) : undefined;
  return hit && [hit[1], hit[2]];
}

const written = (s: string) => WRITTEN.reduce((x, [a, b]) => x.replace(a, b), s);

export function reword(given: string, asked: string): Goods {
  const t = given.replace(/[。！!～~\s]+$/, '');
  const rest = t.replace(HELLO, '');
  const blunt = BLUNT.find(([re]) => re.test(rest));
  const act: Act = !rest
    ? 'greet'
    : (ACTS.find(([, re]) => re.test(rest))?.[0] ?? (blunt ? 'complain' : 'say'));
  const way = TONES.find(([, re]) => re.test(asked))?.[0] ?? 'plain';
  const x = slots(rest || t, act, blunt);
  const key = [`${way} ${act} ${x.did ? 'did' : x.thing ? 'thing' : ''}`, `${way} ${act}`];
  const table = [...key, `${way} any`, 'plain any'].map((y) => SAYS[y]).find(Boolean) as string;
  const goes = rowsOf(table).map((row) => {
    const [text, how, on, flaw] = row.map((y) => fill(y, x)) as [string, string, string, string];
    return { text, how, on, flaw };
  });
  const bare = (s: string) => s.replace(/。$/, '');
  const [name, feel, reply] = ABOUT[act];
  return {
    form: '这句话',
    slots: [],
    goes: goes.filter(
      (y, i) => bare(y.text) !== t && goes.findIndex((z) => z.text === y.text) === i,
    ),
    given: {
      text: given,
      tone: asked,
      act: name,
      feel,
      reply: x.did ? '好的，下次注意' : reply,
      core:
        rest.match(blunt?.[0] ?? /麻烦|请|帮忙|快点|赶紧|不想|不去|不来/)?.[0] ||
        [...t].slice(0, 4).join(''),
    },
  };
}

/** With what can be spared left out: 原定于本周六举行的运动会 is 运动会. */
const shorter = (t: string) =>
  t
    .replace(/原[定计](?:于|在)?[^，,。]{0,16}?的/g, '')
    .replace(/(?:由于|因为)([^，,。]{1,6}?)的?原因/g, '因$1')
    .replace(/非常|十分|一下|有点|真的|其实|就是|目前|已经|进行(?=\S{2})|会将|将会|将(?=\S)/g, '')
    .replace(/(?<=[^，,])[很太](?=\S)/g, '')
    .replace(/了(?=$|[，,。])/g, '');

const cutter = new Intl.Segmenter('zh', { granularity: 'word' });
/** The first word of it that says something. */
const gist = (t: string) =>
  [...cutter.segment(t)]
    .map((x) => x.segment)
    .find(
      (x) =>
        [...x].length > 1 &&
        !/^(?:由于|因为|所以|但是|如果|虽然|大家|我们|你们|他们|今天|麻烦|能不能|可以)$/.test(x),
    ) ?? [...t].slice(0, 2).join('');

/** What the versions take up of the sentence. */
function slots(t: string, act: Act, blunt?: [RegExp, string]): Record<string, string> {
  const f = written(t);
  const bare = t.replace(POLITE, '').replace(/^[，,\s]+|[，,\s]+$/g, '') || t;
  // 看附件 → 看一下附件
  const a = bare.includes('一下') ? bare : bare.replace(/^(看|改|发|回|等|问|说|查)/, '$1一下');
  const at = blunt ? (t.match(blunt[0])?.[0] as string) : '';
  const cut = shorter(t);
  const half = t.split(/[，,；;]/)[0] as string;
  const mild = blunt ? t.replace(blunt[0], blunt[1]) : t;
  const first = (s: string, n: number) => [...s].slice(0, n).join('');
  // What somebody has done once too often: 迟到、没交作业.
  const did =
    (act === 'complain' &&
      !blunt &&
      t.match(
        /(?:怎么|总是?|老是?|天天|每次都|又|还)+((?:没|不)?[^，,又还]{1,8}?)[了啊呢吗？?]*$/,
      )?.[1]) ||
    '';
  return {
    t,
    f,
    written: f === t ? `您好，${t}` : f,
    head: first(f, 4),
    a,
    af: written(t.replace(/麻烦|请|劳驾|拜托/g, '')).replace(/^[您，,\s]+/, ''),
    four: first(a, 4),
    /** 附件、方案: what is to be looked at. */
    thing: /看|查|过目|审/.test(t) ? (t.match(THING)?.[0] ?? '') : '',
    /** What is complained of, and what is said of it, put mildly. */
    s: written(at ? (t.split(at)[0] as string) : '').replace(/[，,]$/, '') || '此次情况',
    mild,
    put: blunt?.[1] ?? [...mild].slice(-5).join(''),
    did,
    le: /^[没不]/.test(did) ? '' : '了',
    cut,
    half: half === t ? first(cut, Math.ceil([...cut].length / 2)) : half,
    two: gist(cut),
    plainly: t
      .replace(/您/g, '你')
      .replace(/烦请|敬请|请/g, '')
      .replace(/是否/g, '是不是'),
  };
}
