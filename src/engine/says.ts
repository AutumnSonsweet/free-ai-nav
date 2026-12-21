// What a message says: whether it asks, orders, names a time, a place or a language, holds code.
import type { Facts } from './analyze.ts';

/** Words that make a sentence a question. */
export const ASKS =
  /[?？]|吗|呢$|什么|啥|怎么|怎样|为什么|为啥|如何|哪|谁|几[个点号岁天次]?|多少|多久|多远|多大|是不是|能不能|要不要|该不该|有没有|好不好|嘛$|\b(?:what|how|why|where|when|who|which|should)\b/i;
/** Words that ask for something to be done. */
export const REQUEST =
  /帮我|帮忙|帮个|请|给我|替我|麻烦|能不能|可不可以|提醒我|叫我|告诉我|\b(?:please|help me|can you|could you|tell me|remind me)\b/i;
export const LANG_WORD =
  /python|javascript|typescript|java|golang|rust|kotlin|swift|ruby|php|c\+\+|c#|c\s?语言|sql|shell|bash|html|css|\b(?:js|ts|go|c|py|node)\b/i;
export const TIME_WORD =
  /今天|明天|后天|昨天|前天|今晚|明晚|今早|明早|昨晚|现在|刚才|刚刚|最近|这几天|这两天|周[一二三四五六日天末]|星期|礼拜|下周|上周|这周|本周|月底|月初|月中|年底|年初|今年|明年|去年|\d+\s*[点号日月]|[一二两三四五六七八九十]+点|上午|下午|晚上|早上|中午|傍晚|凌晨|半夜|深夜|夜里|[\d一二两三四五六七八九十几半]+\s*(?:秒|分钟|个?小时|天|个?星期|周|个?月|年)|过年|春节|除夕|元旦|元宵|清明|五一|端午|七夕|中秋|国庆|十一|圣诞|寒假|暑假|开学|生日|tomorrow|today|tonight|yesterday|\bnow\b|\bat \d/i;
export const PLACE_WORD =
  /北京|上海|广州|深圳|杭州|南京|成都|重庆|武汉|西安|天津|苏州|长沙|郑州|青岛|厦门|昆明|大连|沈阳|哈尔滨|济南|合肥|福州|南昌|贵阳|南宁|兰州|太原|石家庄|长春|乌鲁木齐|拉萨|海口|三亚|珠海|东莞|佛山|宁波|无锡|香港|澳门|台北|东京|大阪|京都|首尔|曼谷|新加坡|纽约|伦敦|巴黎|悉尼|洛杉矶|旧金山|日本|韩国|泰国|美国|英国|法国|德国|澳洲|欧洲|云南|西藏|新疆|海南|四川|老家|机场|火车站|公司|学校|家里|Tokyo|Shanghai|Beijing|London|Paris|New York/i;
const CODE_TEXT =
  /```|[{};]\s*$|=>|\bdef \w+\(|\bfunction\s*\w*\(|#include|\bimport \w+|\bconst \w+ =|\bvar \w+ =|<\/?\w+>/m;

/**
 * 删掉第 12 行、把这句翻成英文、写一首诗、remove the log: an order with no 帮 or 请, a verb that
 * opens the sentence or a clause.
 */
const ORDER =
  /(?:^|[，,：:；;]\s*)(?:你|请你?|麻烦你?)?(?:把|将|删掉|删除|删了|去掉|加上|加个|添加|增加|插入|改成|改一下|修改|替换|打开|关掉|关上|关闭|运行|执行|安装|卸载|发给|发个|查一下|查查|找一下|搜一下|翻译|翻成|翻一下|算一下|算算|总结|概括|解释一下|讲讲|讲一下|说说|列出|列一下|推荐|提醒我|叫我|告诉我|记住|起个|起一个|取个|画一|生成|整理|润色|检查一下|看看|看一下|评价|形容|写(?!完|了|过|作业|字楼)|用(?![了过户])\S{0,8}?(?:写|说|回|答|评价|形容|介绍|概括|总结|解释|读|查|算|做|画))|^(?:please\s+|can you\s+|could you\s+)?(?:remove|delete|add|change|rename|replace|fix|write|translate|summari[sz]e|explain|list|tell me|give me|show me|make|create|find|recommend|suggest|draw|check|open|close|run|install|update|convert|describe|name)\b/i;

/** The order in the message, as written, when it has one. */
export const orderOf = (f: Facts) => f.head.match(ORDER)?.[0].replace(/^[，,：:；;\s]+/, '');
export const hasCode = (f: Facts) => CODE_TEXT.test(f.raw);
