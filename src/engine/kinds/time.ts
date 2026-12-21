// 现在几点、今天星期几、今天几号.
import type { Kind } from './index.ts';

const ASK =
  /几点|什么时间|现在时间|当前时间|星期几|周几|礼拜几|几号|多少号|几月|日期|今天是|什么日子|哪一年|哪年|今年是|几几年|what time|what day|what date|还有几天|还有多少天|还有多久/i;

export const time: Kind = {
  id: 'time',
  takes(f) {
    const asked = f.n <= 40 ? f.head.match(ASK)?.[0] : undefined;
    if (!asked || /写|总结|报告|计划|日程|列/.test(f.head)) return false;
    // 超市几点关门 asks about the shop, not the clock.
    if (
      /几点/.test(asked) &&
      /几点[^，,。？?]{0,4}(?:关|开|营业|打烊|下班|上班|结束|到|发车|起飞|放学)/.test(f.head)
    )
      return false;
    if (/日期/.test(asked) && /函数|代码|格式|脚本|字段/.test(f.head)) return false;
    // 长城是哪一年建的 asks for a fact.
    return !(
      /哪一?年/.test(asked) &&
      /造|发明|建|成立|举办|出生|发生|开始|结束|第一|首|最早|发布|上市|去世|创|登/.test(f.head)
    );
  },
};
