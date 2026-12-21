// 帮我写一封辞职信、给我的猫起个名字、讲个笑话: something to be written.
import type { Kind } from './index.ts';

/** What there is to write. */
const GENRES = [
  /辞职信|请假条|邀请函|感谢信|道歉信|介绍信|推荐信|申请书|情书|邮件|封信|写信|回信|书信|借条|欠条|收条|通知|封\S{1,10}的信|\bletter\b|\bemail\b/i,
  /代码|函数|脚本|程序|算法|排序|正则|SQL|爬虫|接口/i,
  /笑话|段子|\bjokes?\b/i,
  /名字|起名|取名|昵称|网名|店名|队名|群名|小名|乳名|大名|艺名|笔名|(?:起|取|想)\S{0,2}(?:标题|题目)|英文名|游戏 ?ID|\bID\b/i,
  /诗|对联|歌词|填词|haiku|poem/i,
  /朋友圈|动态|个性签名|签名/,
  /文案|广告|标语|口号|slogan|简介|宣传/i,
  /故事|小说|童话|剧本|\bstor(?:y|ies)\b/i,
  /大纲|提纲|表格|清单|日程|计划表|PPT/i,
  /作文|文章|论文|报告|总结|周报|日报|检讨|演讲稿|发言稿|心得|读后感|方案|计划|简历|自我介绍|评语|祝福|贺词|README/,
];
/** 写、拟、生成 ask for writing by themselves; 讲、来、起 only with something to write named. */
const STRONG =
  /(写|拟|生成)\s*(一|两|三|几|个|首|封|段|篇|份|条|句|点|下|出)|^(帮我|给我|替我|请)?(写|起名|取名|润色|改写|扩写)|^(?:please )?(?:write|compose)\b/i;
const WEAK =
  /(起|取|讲|来|编|说|想|做|列|排|安排|整理)\s*([一二两三四五六七八九十几]|\d+\s*[个首段条句份]|个|首|段|条|句|份|出)|\btell me (?:a|an|some)\b/i;

export const write: Kind = {
  id: 'write',
  takes(f) {
    // 如何写一篇小说 asks for the way to do it.
    if (
      /(?:怎么|如何|怎样)(?!样|说)[^，,。；;\n]{0,12}(?:写|[起取列做]|进行)/.test(f.head) &&
      !/帮我写|给我写/.test(f.head)
    )
      return false;
    return STRONG.test(f.head) || (WEAK.test(f.head) && GENRES.some((re) => re.test(f.head)));
  },
};
