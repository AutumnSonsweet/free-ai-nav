// 周杰伦最近怎么样了、华为最新的手机是哪款: asked how somebody or something is doing lately.
import { RECENT } from '../moment.ts';
import type { Kind } from './index.ts';

const HOW =
  /怎么样|如何|在干嘛|在干什么|在做什么|干什么|有什么|出了什么|有没有|有新|是谁|给了谁|哪个|哪款|哪家|哪部|流行|卖得|还好吗|doing|up to/i;
/** GPT-7 什么时候发布: whether it is out yet is the first thing not known. */
const OUT =
  /(?:什么时候|啥时候|何时|哪天|几月|多久)(?:才?能?会?)?(?:正式)?(发布|出来|出|上市|上线|上映|开售|开卖|更新|开播)/;

export const news: Kind = {
  id: 'news',
  takes(f) {
    if (f.n > 50) return false;
    if (OUT.test(f.head) && !/^(?:你|您|我)/.test(f.head)) return true;
    if (!RECENT.test(f.head) || !HOW.test(f.head)) return false;
    if (/^(?:你|您)/.test(f.head) || /我(?!老家)/.test(f.head)) return false;
    // 最近有什么好看的电影 asks for something to pick.
    return !/有(?:什么|啥)好(?:看|玩|吃|听|用)/.test(f.head);
  },
};
