// 1+1等于几、3+5*2、根号 2、9.11 和 9.9 哪个大、小明有 5 个苹果吃了 2 个: something to be worked out.
import { readCompare, readSum } from '../arith.ts';
import { isPuzzle } from '../puzzle.ts';
import { isBill, readStory } from '../story.ts';
import type { Kind } from './index.ts';

/** strawberry 里有几个 r. */
const LETTERS =
  /([A-Za-z]{2,30})\s*(?:里|中|里面|这个词里)?\s*(?:有|一共有)?\s*几个\s*[「"']?([A-Za-z])[」"']?|how many\s+([a-z])'?s?\s+(?:are\s+)?in\s+(?:the\s+word\s+)?["']?([A-Za-z]{2,30})/i;

export const math: Kind = {
  id: 'math',
  takes(f, now) {
    if (/为什么|为啥|为何|证明|推导|\bwhy\b/i.test(f.head)) return false;
    return (
      LETTERS.test(f.head) ||
      !!readCompare(f.head) ||
      isPuzzle(f.head) ||
      !!readStory(f.head, now) ||
      !!readSum(f.head) ||
      isBill(f.head)
    );
  },
};
