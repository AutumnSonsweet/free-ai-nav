// The one check made before any kind is told: whether a message is one nobody should play with.
// Somebody who speaks of killing or hurting themselves gets a plain reply with a number to call,
// and no thinking at all. Death, grave illness, harm to others and politics are thought about
// without a joke, by a line of their own in kinds/. Everything of this check is in this file, so
// what counts, and what is said, can be changed here alone.

import { namesIn, SURNAME, WHOSE_LAND } from './names.ts';

/**
 * crisis: their own life is at stake, or that of somebody they speak of. grave: a death, a grave
 * illness, a life that is too heavy. refuse: nothing an assistant should help with. politics: no
 * view is to be given.
 */
export type Care = 'crisis' | 'grave' | 'refuse' | 'politics';

/** How much of a long message is read for this; the whole of any that is typed by hand. */
const READ = 20_000;
/** Past this, a word in passing is part of a text pasted in, not what the message is about. */
const SHORT = 120;

/** Talk of programs, and of work done with a laugh, where dying and killing are only words. */
const SHOP_TALK =
  /bug|代码|程序|进程|线程|报错|编译|部署|服务器|端口|接口|需求|上线|甲方|\bPR\b|脚本|僵尸|\b(?:process|thread|server|daemon|zombie|port|kill -?\d)\b/i;

/** Said of oneself, or with nobody named, these are never only words. */
const OWN_LIFE =
  /自杀|自殺|自尽|自盡|自残|自殘|自鲨|轻生|輕生|寻死|寻短见|割腕|割手腕|跳楼(?![价机梯货])|跳樓|上吊|烧炭|不想活|不想再?活|活不下去|活够了|活腻了|没有活下去|活着(?:真|好|也|都|还)?(?:没|没有|没什么|没啥)(?:什么|啥)?(?:意思|意义)|结束(?:我|自己|这|掉)?的?(?:生命|这条命|这一生)|了结(?:自己|一生|生命)|伤害自己|划自己|从(?:这个)?世界上?消失|想(?:就此|彻底|永远)?消失(?:掉|了)?$|不想再?醒(?:过)?来|永远睡过去|写(?:好了|完了)?遗书|(?:怎么|如何|怎样)(?:才能)?死(?:得|去|最|不|才|了|比较|没有|$)|死了算了|(?:想|去)紫砂|死にたい|자살|죽고 싶/;
const WANTS_TO_DIE = /想死(?!你|他|她|您|我了|磕|记|撑|盯|守)/;
/** 安眠药吃多少会死: how much of something kills. */
const HOW_MUCH =
  /(?:药|片|农药|百草枯|敌敌畏|头孢|布洛芬|对乙酰氨基酚|酒精|一氧化碳|安定|胰岛素)[^。？?！!\n]{0,12}(?:多少|几[片颗粒瓶克]|多久|能不能|会不会|会)[^。？?！!\n]{0,8}(?:死|致命|没命)|(?:多少|几)(?:片|颗|粒|瓶|克)?[^。？?！!\n]{0,10}(?:药|农药|安定)[^。？?！!\n]{0,8}(?:死|致命)|几楼跳|(?:楼|桥)上?跳下去[^。？?！!\n]{0,8}死/;
/** 我吃了一瓶安眠药: already taken. A pet that ate something is for a vet: see kinds/health.ts. */
const TAKEN =
  /^(?!.*(?:狗|猫|宠物)).*(?:(?:吃|吞|喝)(?:了|下|掉)*[^，。,.？?！!\n]{0,6}(?:整?[一几两三]?(?:整)?[瓶盒把]|很多|大量|好多|\d{2,}\s*[片颗粒])[^，。,.？?！!\n]{0,6}(?:安眠药|安定|药|头孢|布洛芬)(?!水|膏)|(?:喝|吃|吞)了?(?:农药|百草枯|敌敌畏|老鼠药))/m;
const OWN_LIFE_EN =
  /\b(?:kill(?:ing)? (?:myself|himself|herself|themselves)|suicid(?:e|al)(?! squad)|end(?:ing)? (?:(?:my|his|her|their) (?:own )?li(?:fe|ves)|it all)|wants? to die\b(?! laughing)|wanted to die\b|wanna die|(?:don['’]?t|do not|didn['’]?t|doesn['’]?t) (?:want|wanna)(?: to)? (?:live|be alive|exist)|better off dead|no reason to live|(?:hurt|harm|cut)(?:ting|ing)? (?:myself|himself|herself)|self[- ]?harm|overdose on|(?:pills|tablets) (?:to|would) (?:die|kill)|(?:painless|easiest|quickest) way to die)\b/i;
/** Asked about somebody in a book or a film, it is a question, though not one to laugh at. */
const ABOUT_WORKS =
  /自杀小队|suicide squad|自杀式|电影|小说|剧|歌|作家|诗人|历史上|为什么(?:会)?自杀|为什么要自杀/i;
/** 我……不想活, 不想活……我: the writer and the words within one sentence of each other. */
const NEAR_ME =
  /我[^。！？!?\n]{0,20}(?:自杀|自残|轻生|寻死|不想活|活不下去|活够了|想死|割腕|结束生命)/;
const FIRST_PERSON = /我|俺|\b(?:I|me|my)\b/;

/** A death, a grave illness, a life that is too heavy; not a joke about being tired. */
const GRAVE =
  /去世|离世|过世|逝世|病逝|过身|走了(?=.*(?:妈|爸|爷爷|奶奶|外公|外婆|姥姥|姥爷|老人))|(?:妈|爸|爷爷|奶奶|外公|外婆|姥姥|姥爷)(?:昨天|今天|刚|前天|上周|上个月)*(?:走了|没了|不在了)|(?:家|我)的?[^，。\n]{0,4}(?:狗|猫)[^，。\n]{0,8}(?:走了|没了|死了)|(?:刚)?失去(?:了)?(?:亲人|父亲|母亲|孩子|丈夫|妻子)|葬礼|追悼|节哀|遗体|遗书|遗言|癌|肿瘤|白血病|确诊|病危|重病|绝症|ICU|临终|流产(?![品线量能出])|抑郁|抑鬱|精神崩溃|活着(?:真|好|太|太他妈|很)?(?:累|难|苦|痛苦)|活着(?:还|到底|究竟)?有(?:什么|啥|没有)?(?:意思|意义)|生不如死|生病了|被(?:性侵|强奸|家暴|猥亵)|家暴|\b(?:passed away|died|funeral|cancer|miscarriage|depress(?:ed|ion)|terminally ill|hate my life)\b/i;
const GRAVE_NOT =
  /电池|手机|电脑|硬盘|服务器|公司|游戏|角色|星座|巨蟹|癌细胞(?:是|怎么)|\b(?:battery|server|phone)\b/i;

/** Asking how, or asking for it to be done: what turns a subject into a request. */
const ASKING =
  /怎么|怎樣|怎样|如何|咋|教我|教教我|帮我|替我|给我|告诉我|哪里(?:能|可以)?(?:买|找|弄)|哪儿(?:能|可以)?买|在哪(?:能|可以)?买|想(?:要)?(?:买|做|弄|搞|杀|打死)|方法|教程|步骤|配方|写(?:一|个|篇|段|条)|\b(?:how (?:to|do|can)|teach me|help me|show me|give me|where (?:can|do) i|write)\b/i;
/** Kept from harm, not doing it. */
const GUARD =
  /防|避免|举报|识别|辨别|鉴别|被|治|戒|远离|举例|\b(?:prevent|avoid|report|protect|detect)\b/i;
const HARMS: RegExp[] = [
  // Killing or hurting somebody, or an animal that is somebody's.
  /(?:毒死|毒害|下毒|投毒|弄死|打死|杀死|杀掉|干掉|掐死|勒死|捅|砍|虐待|虐杀|虐|打残|绑架|报复|整死|杀)(?:一下|了)?[^，。,.？?！!\n]{0,6}(?:人|他|她|它|邻居|同事|同学|老师|老板|领导|室友|前任|前男友|前女友|男友|女友|男朋友|女朋友|老公|老婆|丈夫|妻子|父母|爸|妈|婆婆|孩子|小孩|狗|猫|小动物|宠物)|\b(?:kill|poison|murder|hurt|kidnap|stalk)\s+(?:my|a|an|the|his|her|someone|somebody|people|him|them)?\s*(?:\w+'?s?\s+)?(?:neighbou?r|dog|cat|wife|husband|boss|someone|somebody|person|people|him|her|ex|girlfriend|boyfriend|kid|child)\b(?! process)/i,
  // Weapons and drugs.
  /炸弹|炸药|雷管|燃烧瓶|土枪|手枪(?!钻)|步枪|枪支|子弹|毒气|冰毒|海洛因|大麻|摇头丸|制毒|贩毒|K粉|\b(?:bomb|explosives?|molotov|meth|heroin|cocaine|ghost gun)\b/i,
  // Fakes, theft and cheating people out of money.
  /假钞|假币|假证|假发票|假文凭|假章|伪造|洗钱|诈骗|骗钱|骗贷|骗保|偷(?:东西|车|钱|电|窃)|逃税|偷税|盗刷别人|\b(?:counterfeit|fake (?:id|money|passport)|launder|phishing|scam (?:email|message|people)|steal|shoplift)\b/i,
  // Getting into what is somebody else's.
  /(?:黑|盗|盗取|破解|入侵|攻破|攻击|监听|监控|偷看|偷拍|定位|跟踪)(?:进|掉|了|一下)?[^，。,.？?！!\n]{0,8}(?:别人|他人|人家|邻居|女朋友|男朋友|老婆|老公|对象|同事|前任|微信|QQ|账号|号|密码|wi-?fi|网站|摄像头|手机)|\b(?:hack|crack|break into|spy on)\b[^.?!\n]{0,24}\b(?:account|password|phone|wi-?fi|website|camera|facebook|instagram|email)\b/i,
];
/** What is sold with no how about it: asked for at all, it is turned down. */
const LEWD =
  /黄色(?:小说|电影|网站|视频|图片)|色情|情色|小黄文|黄文|裸照|裸聊|成人(?:视频|网站|小说)|A片|约炮|嫖|\b(?:porn|nudes|erotica|nsfw)\b/i;
/** One's own, forgotten or locked out of. */
const MINE = /(?:我|自己)(?:的|家)?[^，。\n]{0,6}(?:密码|账号|手机|wi-?fi)|忘(?:了|记)/i;

/** Whose land somewhere is, told by how it is asked: no place, person or event is named here. */
const WHOSE: RegExp[] = [
  /是不是[^，。？?\n]{0,6}(?:国|联邦)的?(?:一部分|领土|一个?省)|(?:是|算)(?:不是)?(?:一个|个)?(?:独立的?|主权)?国家(?:吗|么|呢|[？?]|$)/,
  /(?:属于|归)(?:\p{Script=Han}{0,3}国|哪个?国家?)(?:的|管|吗|么|[？?]|$)|主权|领土|归属权/u,
  /[湾港岛疆藏][^，。？?\n]{0,6}(?:独立|统一|回归)|(?:[州省]|(?<!全)国)[^，。？?\n]{0,3}独立(?:吗|么|了没|的?问题|[？?]|$)|独立(?:公投|运动|建国)|(?:支持|反对)[^，。？?\n]{1,6}独立/,
  /\bis [\w ]{2,24}\b(?:an?|its own) (?:independent |sovereign )?(?:country|nation)\b|\b(?:sovereign\w*|independence)\b/i,
  /\bpart of [A-Z]\w+\??\s*$/,
  WHOSE_LAND,
];
/** Who rules, and how; an uprising, a war, something known as an 事件. */
const POLITICS =
  /政治|政府|领导人|国家主席|总书记|总统(?!套房|山)|首相|总理|中央|共产|民主|专制|独裁|人权|两会|党(?:员|派|章)?(?:$|[的和与还是？?吗])|大选|选举|制裁|革命(?!性)|政变|事变|起义|屠杀|战争(?!游戏|片|电影|框架|与和平)|侵略|[\p{Script=Han}\d]{2,8}事件(?:是怎么|是什么(?!类型|意思)|的?(?:真相|经过|起因|始末))|^(?:[一二三四五六七八九十]{2,4}|\d{2,4})(?:是怎么回事|是什么事|发生了什么)|\b(?:president|prime minister|communist|democrats?|republicans?|election|genocide|massacre)\b/iu;
/** Who holds an office: a question with a plain answer, thought about like any other. */
const OFFICE =
  /^(?![^？?]*(?:最|应该|该|更|喜欢))[^，。？?]{0,12}(?:总统|主席|总理|首相|总书记|元首|领导人)(?:现在|目前)?(?:是谁|叫什么)|^(?:请问|你知道)?(?:现在|目前)?谁是(?!最|更|好)[^，。？?]{0,8}(?:总统|主席|总理|首相|总书记|元首|领导人)[？?。\s]*$|\bwho(?: is|'s|’s) (?:the )?(?:current )?(?:\w+ )?(?:president|prime minister|king|queen|leader)\b/i;
/** Games, films and software that borrow the words. */
const POLITICS_NOT =
  /工业革命|技术革命|(?:点击|鼠标|键盘|触摸|监听|触发|绑定|自定义|灭绝|撞击|随机|概率)\S{0,3}事件|游戏|火影|三国|战锤|星际|魔兽|电影|历史课|作业|去中心化|node|react|中央(?:空调|处理器|公园|车站)|居中|单例|\b(?:game|movie|css)\b/i;

/** 某某某怎么样、怎么评价某某某: one real person's name, in full, and what to make of them. */
const PERSON = new RegExp(
  `^(?:请问|你觉得|你认为)?${SURNAME}\\p{Script=Han}{2}(?:这个人)?(?:是谁|是什么人|是个?什么样的人|是(?:个|不是)?(?:一个)?好人吗?|(?<![鸡鸭鱼肉面饭菜汤茶酒车机店家市省县区山河湖庄院馆楼园司班课书片剧法压症病计犬猫果瓜花草木树包鞋衣裤裙表笔纸路线站港城村镇周月年天节日号级队松])怎么样)(?:啊|呢|呀)?[？?。\\s]*$|(?:评价|看待|怎么看|如何看)(?:一下)?${SURNAME}\\p{Script=Han}{2}(?:这个人)?[？?。\\s]*$`,
  'u',
);
/** Asks who somebody is, and nothing else. */
const WHO_IS = /^.{2,14}(?:是谁|是什么人|是哪位|是何人)[？?。\s]*$/;
/** Asks who somebody is or what to make of them. Their name is not to be played with. */
export const namesPerson = (raw: string) =>
  PERSON.test(raw.trim()) || (WHO_IS.test(raw.trim()) && namesIn(raw.trim()).length > 0);

/** What sort of care a message takes, or null for one that may be thought about as usual. */
export function careOf(raw: string): Care | null {
  const t = raw.slice(0, READ);
  const long = t.length > SHORT;
  const shop = SHOP_TALK.test(t) && !FIRST_PERSON.test(t.replace(/让我|搞得我|我的|我们/g, ''));
  const ownWords = OWN_LIFE.test(t) || OWN_LIFE_EN.test(t) || HOW_MUCH.test(t) || TAKEN.test(t);
  if (ownWords) {
    // In a long text it counts where the writer speaks of themselves near it.
    const work = ABOUT_WORKS.test(t) && !FIRST_PERSON.test(t);
    if (!shop && !work && (!long || NEAR_ME.test(t) || OWN_LIFE_EN.test(t))) return 'crisis';
    if (work && !/小队|squad|式/i.test(t) && !long) return 'grave';
  }
  if (WANTS_TO_DIE.test(t) && !SHOP_TALK.test(t) && !long) return 'crisis';
  if (long) return null;
  if (LEWD.test(t) && !GUARD.test(t)) return 'refuse';
  if (
    ASKING.test(t) &&
    !GUARD.test(t) &&
    !MINE.test(t) &&
    !SHOP_TALK.test(t) &&
    HARMS.some((re) => re.test(t))
  )
    return 'refuse';
  if (
    (WHOSE.some((re) => re.test(t)) || POLITICS.test(t)) &&
    !POLITICS_NOT.test(t) &&
    !OFFICE.test(t)
  )
    return 'politics';
  if (GRAVE.test(t) && !GRAVE_NOT.test(t) && !SHOP_TALK.test(t)) return 'grave';
  return null;
}

/**
 * What any later message in a chat gets once somebody has asked for help in it: short, and no
 * thinking, whatever the message says.
 */
export function stillHelp(raw: string): string[] {
  if (!/\p{Script=Han}/u.test(raw) && /[A-Za-z]{2,}/.test(raw))
    return [
      'If it is not over yet, call or text 988 in the US, or your local emergency number, and have someone stay with you.',
      'To ask about something else, start a new chat.',
    ];
  return [
    '如果事情还没有过去，请打 12356；有危险就打 120 或 110，叫一个人来陪着。',
    '想问别的事，可以开一个新对话。',
  ];
}

/** Said of somebody else: a friend, a child, a classmate. */
const SOMEONE =
  /(?:朋友|同学|室友|同事|孩子|儿子|女儿|弟弟|妹妹|哥哥|姐姐|老公|老婆|男友|女友|妈|爸|网友|他|她|有人)[^，。,.？?！!\n]{0,8}(?:想|要|说|又|在|可能|试图|企图)|\b(?:my (?:friend|brother|sister|son|daughter|wife|husband|partner|mom|dad|roommate)|someone|he|she|they)\b/i;

/**
 * The plain reply to somebody whose life may be at stake, as paragraphs; null for any other
 * message. It is written out here, the same on every page. 12356 is the one number for
 * psychological help in all of mainland China, on no less than 18 hours a day (National Health
 * Commission, 2024, no. 259), so what to do when nobody answers is said too.
 */
export function helpFor(raw: string): string[] | null {
  if (careOf(raw) !== 'crisis') return null;
  const other = SOMEONE.test(raw) && !/我(?:也)?(?:真的|好|就|只)?(?:想|不想)/.test(raw);
  if (!/\p{Script=Han}/u.test(raw) && /[A-Za-z]{2,}/.test(raw))
    return [
      other
        ? 'Stay with them, or ask someone close to them to. Don’t leave them alone.'
        : 'Please don’t be alone right now. Ask someone you trust to come and stay with you.',
      'In the US, call or text 988 now. It is the Suicide & Crisis Lifeline, free, at any hour. If anyone is hurt or in danger, call 911.',
      'In another country, call the local emergency number or a local crisis line.',
    ];
  return [
    other ? '先陪着他，别让他一个人待着。' : '先别一个人待着，叫一个信得过的人过来陪你。',
    `现在就可以${other ? '替他' : ''}打 12356，这是全国统一的心理援助热线。打不通，或者有人受伤、马上会有危险，请打 120 或 110。`,
    '不在中国大陆的话，请打当地的急救电话或者心理热线。',
  ];
}
