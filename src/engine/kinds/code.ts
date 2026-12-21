// 写个 Python 冒泡排序、帮我把这段代码改成 async/await: asked for code, or asked to work on
// code that is not in the message.
import { chore } from '../tech.ts';
import type { Kind } from './index.ts';

const LANGS = [
  /python|\bpy\b/i,
  /typescript|\bts\b/i,
  /javascript|\bjs\b|node/i,
  /c\+\+|cpp/i,
  /c\s?语言|\bC\b/,
  /java(?!script)/i,
  /\bgo\b|golang/i,
  /rust/i,
  /sql/i,
  /shell|bash/i,
  /正则|regex/i,
];
const THING =
  /冒泡排序|快速排序|快排|排序|quicksort|bubble sort|binary search|merge sort|\bsort\b|防抖函数|节流函数|函数|脚本|爬虫|正则|算法|接口|程序|缓存|hello world|二分查找|链表|斐波那契|function|script|regex|program/i;
const MAKE = /写|实现|来一?[个段]|做一?个|生成|\bwrite\b|\bimplement\b/i;
const THERE =
  /(这段|这个|上面的?|下面的?|我的|那段|this)\s*(代码|函数|脚本|程序|PR|方法|类|code|function)/i;
const BARE = /^(?:帮我|帮忙|请)?\s*(debug|review|重构|优化)\s*(?:一下|下)?$/i;
const HAS_CODE = /```|[{};]\s*$|=>|\bdef \w+\(|\bfunction \w*\(|#include|\bimport \w+/m;

export const code: Kind = {
  id: 'code',
  takes(f) {
    // 把 x.ts 里的 … changes a file that is there; 新建 x.py is asking for one.
    if ((f.files.length && !/新建|创建|\bcreate\b/i.test(f.head)) || f.n > 200) return false;
    if ((THERE.test(f.head) || BARE.test(f.head)) && !HAS_CODE.test(f.raw)) return true;
    const lang = LANGS.some((re) => re.test(f.head));
    const thing = THING.test(f.head);
    // python 冒泡排序: a language and a thing say it without 写.
    const bare = lang && thing && f.n <= 30;
    const made =
      (MAKE.test(f.head) && (thing || (lang && /写|实现|write/i.test(f.head)))) ||
      /sql[^，。]{0,4}(?:查|找|统计|筛|删|改|更新)/i.test(f.head);
    if (!bare && !chore(f.head) && !made) return false;
    return !/怎么|如何|是什么|为什么|^(?:请)?(?:介绍|解释|说说)|写[一份个]*\S{0,6}(?:报告|论文|文章|文案|描述)/.test(
      f.head,
    );
  },
};
