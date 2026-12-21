// The small program a message asks for: one from the list where it is that and nothing else, or one
// put together from what the message names.
import { skeleton } from './skeleton.ts';
import { madeOf, type Snippet } from './snippet.ts';
import { numbers } from './snippets-numbers.ts';
import { texts } from './snippets-text.ts';
import { inTongue, tongueOf } from './tongues.ts';

/** Words of any such request: they say nothing of what the program is to do. */
const ANY =
  /请|麻烦|帮我|帮忙|给我|我想|我要|需要|要求|写|编|做|搞|来|实现|生成|输出|打印|显示|返回|计算|判断|检查|求|找出?|查|一下|简单|小|程序|函数|脚本|代码|算法|语句|功能|方法|游戏|python|java(?:script)?|typescript|js|php|c\+\+|c#|c语言|golang|go|rust|shell|bash|sql|css|html|语言|是否|是不是|一个|两个|三个|某个?|给定|输入|列表|数组|字符串|数字|整数|数列|前\s*\d+\s*项|\d+|[个段份条些的用把将和与让在里中为是数项吗呢]/gi;

const cutter = new Intl.Segmenter('zh', { granularity: 'word' });

/** Whether a program from the list does all the message asks: at most one short word is left over. */
function fits(x: Snippet, ask: string): boolean {
  if (!x.on.test(ask)) return false;
  // 把列表倒序 is not for what turns a word round.
  if (/列表|数组/.test(ask) && /字符串/.test(x.name)) return false;
  const known = [...cutter.segment(x.name)].map((w) => w.segment).join('|');
  const left = ask
    .replace(new RegExp(x.on.source, 'gi'), ' ')
    .replace(new RegExp(known, 'g'), ' ')
    .replace(ANY, ' ');
  return (
    [...cutter.segment(left)].filter((w) => w.isWordLike).length <= 1 && left.trim().length <= 3
  );
}

/** `topic` is what the program is for, where the request names nothing it does. Nothing where it is wanted in a language there is no program for. */
export function programFor(ask: string, topic = ''): Snippet | undefined {
  const tongue = tongueOf(ask);
  if (!tongue) return undefined;
  const x = [...numbers, ...texts].find((x) => fits(x, ask)) ?? skeleton(ask, topic);
  // 查出每个部门工资最高的人 has a query of its own, and a page is written as a page.
  return tongue === 'py' || madeOf(x)[0] !== 'py' ? x : inTongue(x, tongue);
}
