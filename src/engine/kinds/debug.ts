// 这段代码有什么问题？ with the code in the message.
import { hasCode } from '../says.ts';
import type { Kind } from './index.ts';

const ASKS =
  /有什么问题|有没有问题|哪里(?:错|有问题|不对)|错在哪|为什么(?:不|报|输出|结果)|怎么(?:不|改)|对吗|对不对|review|看看|看一下|检查|优化|debug|what'?s wrong|is this (?:right|correct)|why (?:does|is)|fix/i;

export const debug: Kind = {
  id: 'debug',
  takes(f) {
    if (
      !hasCode(f) &&
      !/\b(?:def|function)\s+\w+\s*\(|\b\w{1,40}\s*\([^)\n]{0,200}\)\s*[:{]/.test(
        f.raw.slice(0, 20_000),
      )
    )
      return false;
    // What is said around the code has to ask about it.
    const around = f.head.replace(/```[\s\S]*?(?:```|$)/g, '');
    if (/\p{Script=Han}{2}/u.test(around) && !ASKS.test(around)) return false;
    return !/\w{0,40}Error\b|Exception|Traceback/.test(f.head);
  },
};
