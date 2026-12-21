// Names: of countries, all of them, and of people, as far as the letters can tell. Whatever may be
// somebody's name is not taken to pieces, and not played with.

/** Two letters name a country in every list of them: what each is called comes with the browser. */
function countries(): string {
  const known = new Intl.DisplayNames('zh', { type: 'region', fallback: 'none' });
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const names = letters
    .flatMap((a) => letters.map((b) => known.of(a + b)))
    .filter((x) => x && !/^(?:伪|未知|联合国|欧)/.test(x))
    .map((x) => x?.replace(/（.*/, '').replace(/^中国(?=.)|特别行政区$|领土$/g, ''));
  return [...new Set(names)].join('|');
}
/** Every country, and the shorter names they go by. */
const COUNTRY = `${countries()}|沙特|阿联酋|印尼|孟加拉|中非|波黑|波斯尼亚|马其顿|多米尼加|苏联`;

/** Whether a place is part of a country, or whose it is: told by how it is asked, of any of them. */
export const WHOSE_LAND = new RegExp(
  `(?:是|算|属于|归)[^，。？?\\n]{0,6}?(?:${COUNTRY})的?(?:一部分|领土|国土|地盘|殖民地|(?:一?[个座])?(?:省|州|地区|岛屿?|城市))(?:吗|么|吧|[？?\\s]|$)|(?:属于|归)(?:${COUNTRY})(?:的|管)?(?:吗|么|还是|[？?\\s]|$)`,
);

/** The commonest family names, which a name in Chinese starts with. */
export const COMMON =
  '王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤鲁';
/** And those met less often. */
export const SURNAME = `[${COMMON}褚卫尤施华戚喻柏窦章葛郎苗俞柳鲍费倪毕安常傅卞齐康伍穆萧祁狄臧庞纪舒屈项祝阮季童梅骆樊霍柯管洪包左邢裴翁曲封储靳焦谷车全班仇伊宫宁甘厉符景詹蒲赖卓蒙池乔翟申冉牛燕尚温庄晏柴瞿阎连习易耿匡寇欧聂敖冷辛简饶沙关游]`;
/** Letters a name from another language is written with. */
const SOUND =
  '[得连万琴柯阿埃艾爱安奥巴柏班贝本比彼宾波伯博布查茨达戴丹德迪蒂丁杜顿多恩尔法费菲芬弗夫福盖格戈古哈汉赫霍基吉加贾杰卡凯坎科克肯库拉莱兰朗劳勒雷里理利莉琳隆卢鲁伦罗洛玛麦曼梅蒙米莫姆穆纳娜奈内尼妮涅努诺欧帕潘佩皮珀普奇契乔切琼热瑞萨塞桑莎圣什史斯丝思索塔泰坦汤特提廷图托瓦威韦维魏温沃乌西希夏谢辛休雅亚扬耶伊因尤约泽扎詹兹佐娃·•]';
/** Letters given names are made of. */
const GIVEN =
  '[伟芳娜秀英敏静丽强磊军洋勇艳杰娟涛明超兰霞平刚桂文华玉萍红鹏飞雪梅琳燕玲婷倩颖雅欣怡佳嘉俊浩宇轩涵梓晨子琪思雨晓小建国志诗彤瑶璐露洁莹莉薇珊珍琴云凤美慧巧丹蓉君健康东海波宁龙林斌辉峰亮旭阳帅凯翔博睿哲泽瀚天一然若若曦悦乐可心语萱茜蕾芸芬兴旺福贵春秋冬夏荣昌盛德义仁信礼忠孝]';

const WHO_IS = '(?:是谁|是什么人|是哪位|是何人|是干什么的)';
const CALLED =
  '(?:名叫|叫做|名字(?:是|叫)|作者|作家|诗人|画家|歌手|演员|导演|教授|明星|博主|主播|老师|同学|同事|朋友|客户|老婆|老公|女儿|儿子)(?:是|叫)?[（( ]?';
const TITLED = '(?:老师|同学|先生|女士|小姐|教授|医生|师傅|总(?=[，。的]|$))';
const FULL = `${SURNAME}\\p{Script=Han}{1,2}`;
const PEOPLE: RegExp[] = [
  new RegExp(`^(?:请问|你知道)?(\\p{Script=Han}{2,4}|${SOUND}{2,10})${WHO_IS}`, 'u'),
  new RegExp(`${CALLED}(${FULL}|${SOUND}{3,10})(?=[）)，。,的是在\\s]|$)`, 'gu'),
  new RegExp(`(${FULL})${TITLED}`, 'gu'),
  new RegExp(
    `(?:^|[^一-龥]|[喜欢评价分析])(${SURNAME}\\p{Script=Han}{1,2})的(?:[画诗词歌书戏]|小说|散文|作品|文章|电影|专辑|演技)`,
    'gu',
  ),
  new RegExp(
    `[给跟替为](${SURNAME}(?:${GIVEN}\\p{Script=Han}|\\p{Script=Han}${GIVEN}))(?=[写买发画做送选订挑]|准备|打电话|道歉)`,
    'gu',
  ),
  new RegExp(
    `(?:^|[^一-龥]|[给跟和与让请把对为是找])(${SURNAME}${GIVEN}{2})(?=[^一-龥]|[的是在和与跟把被说从会也又]|$)`,
    'gu',
  ),
];
/** 克罗恩病 and 傅里叶变换 are called after somebody, and are nobody. */
const ABROAD = new RegExp(
  `${SOUND}{3,12}(?![病症]|综合|定[律理]|效应|模型|方程|函数|分布|算法|变换|[一-龥]{0,8}模型)`,
  'g',
);
/** Of those letters too, and no name: 阿拉伯, 巴西, 比利时 and what is measured or eaten. */
const NO_NAME = new RegExp(
  `^(?:${COUNTRY})$|阿拉伯|阿里巴巴|特斯拉|奥特曼|巴黎|罗马|西班牙|加拿大|比特|特曼|迪士尼|麦克风|尼古丁|维他|乌托邦|蒙太奇|阿司匹|比基尼|奥林匹|沙拉|西米|特尔$|特维|卡路里|卡布奇诺|格言|特别|思维|理想|本科|安全`,
);

const cutter = new Intl.Segmenter('zh', { granularity: 'word' });

/** What may be somebody's name in a text. A name the dictionary has is known, and not counted. */
export function namesIn(text: string): string[] {
  const s = text.slice(0, 400);
  const words = new Set([...cutter.segment(s)].map((x) => x.segment));
  // 美国总统 is two words anybody knows, and 林柚 falls apart into letters.
  const known = (x: string) =>
    words.has(x) || [...cutter.segment(x)].every((w) => w.segment.length > 1);
  const own = PEOPLE.flatMap((re) =>
    [...s.matchAll(re.global ? re : new RegExp(re.source, 'gu'))].map((m) => m[1] as string),
  );
  const far = (s.match(ABROAD) ?? []).filter((x) => !NO_NAME.test(x));
  return [...new Set([...own, ...far])].filter(
    (x) => !known(x) && !/[我你您他她它们这那谁哪什么]/.test(x),
  );
}
