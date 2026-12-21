// Words that turn up in any question, whatever it is about: people, times, degrees, money.
export const BOSS = /老板|领导|经理|上司|主管/;
export const LOVE = /女朋友|男朋友|对象|老婆|老公|媳妇|女友|男友/;
export const PARENT = /妈妈|爸爸|父母|爸妈|爷爷|奶奶|婆婆|[妈爸]/;
export const CHILD = /孩子|儿子|女儿|小孩|宝宝|娃/;
export const FRIEND = /(?<![男女])朋友(?!圈)|闺蜜|兄弟|室友/;
/** Who is handed the homework: not 教手风琴的老师, who is looked for. */
export const TEACHER = /(?<!教.{1,6}的?|有没有.{0,8}|找.{0,8})(?:老师|导师|教授)/;
export const SEX = /女生|男生|女人|男人|女孩|男孩/;
export const PEOPLE = /(?<!别|个|爱|有|本|机器|工)人(?!生|工|家|民|物|气|情|事|数)|人类|大家|人们/;
export const TONIGHT = /今晚|今天晚上|今夜|晚上|半夜|深夜|夜里/;
export const WEEKEND = /周末|星期[六日天]|周[六日]|礼拜天/;
export const TOMORROW = /明天|明早|明晚/;
export const DAILY = /每天|天天|每晚|每次/;
export const ALWAYS = /总是|老是|一直|经常|总(?![之结统经监共])/;
export const LATELY = /最近|近来|这几天|这段时间/;
export const NOW = /现在|目前/;
export const MOST = /最(?!近|后|终|初)/;
export const GOOD = /(?<![你您正刚最美只友想])好(?![像几多吗呀啊的受写记看听说喝吃玩用不]|$)/;
export const BEST = /最好|更好|哪个好/;
export const AGAIN = /又(?!是)/;
export const LITTLE = /一点|有点|一下|稍微/;
export const ALL = /所有|全部|都(?!市|是)/;
export const REAL = /真的|真正|是真/;
export const MONEY = /钱|工资|便宜|(?<![宝珍])贵|房租|房贷|存款|[\d一两几十百千]+\s*[块元万]/;
// 数学, 化学: a 学 that names a subject is no learning; nor is 练习题, which is set.
export const LEARN =
  /(?<![数化科哲文医力光声美法经史理药农])学(?!校|生|历|期|院|术|位|长|姐|霸|区)|练习(?!题)/;
export const BUY = /买(?!单)/;
export const GIFT = /礼物|送(?!货|达|餐)/;
export const CHANGE = /换(?!句|言)|改成|改为/;
export const LIKE = /喜欢|(?<!可)爱(?!好|国|奇|马)/;
export const SLIM = /减肥|瘦|体重|运动|健身|跑步/;
export const EXAM = /考试|考研|考公|高考|中考|期末|成绩|复习/;
export const AI = /AI|人工智能|机器人|ChatGPT|大模型/i;
export const WORLD = /世界|全球|地球/;
export const ROUND = /圆(?!满|明|周)/;
export const COLOR = /[红绿黄黑白紫]色?的|颜色|蓝色/;
export const READ = /书(?!记|包|店|桌)|小说|阅读/;
export const FILM = /电影|电视剧|剧集|动漫|综艺/;
export const SORRY = /道歉|对不起|认错|和好/;
export const REFUSE = /拒绝|推掉|不想去|借钱/;
export const ANGRY = /骂|吵架|生气|发火|冷战/;
export const LOST = /丢了|掉进|摔|坏了|弄丢|被偷/;
export const WIN = /考上|中奖|升职|加薪|通过了|成功/;
export const HOUSE = /房子|买房|租房|搬家|装修/;
export const HOW_LONG = /多久|多长时间|几天|几年/;
export const WEAR = /衣服|穿|鞋|裙|外套/;
export const ENGLISH = /^[^\p{Script=Han}]*[A-Za-z]{2,}[^\p{Script=Han}]*$/u;
