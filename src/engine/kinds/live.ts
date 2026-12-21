// 明天会下雨吗、比特币现在多少钱: asked for something that is only true at one moment.
import { matterIn } from '../matter.ts';
import type { Kind } from './index.ts';

const LIVE = new Set(['weather', 'quote', 'headline', 'match', 'transit', 'parcel', 'nearby']);
const SHOWING = /上映|档期|新片|排片/;
/** A sentence that tells rather than asks: 外面下雨了. */
const TOLD = /了[。.！!~]*$/;

export const live: Kind = {
  id: 'live',
  takes(f) {
    if (f.n > 50) return false;
    const id = matterIn(f.head) ?? '';
    if (!SHOWING.test(f.head) && !LIVE.has(id)) return false;
    // 比特币最近怎么样 asks about a stretch of time, not about this minute.
    if (/最近(?!的?\S{0,6}(?:在哪|怎么走|怎么去|有多远|几点))|近来|近期|最新|这阵子/.test(f.head))
      return false;
    // 水温多少度 is not the weather.
    if (
      id === 'weather' &&
      /角|沸点|熔点|冰点|体温|空调|冰箱|水温|热水|近视|白酒|[开调设烧泡烤煮洗]\S{0,3}多少度/.test(
        f.head,
      )
    )
      return false;
    if (/为什么|为啥|为何|\bwhy\b/i.test(f.head)) return false;
    const asks =
      f.question ||
      /怎么样|如何|多少|几点|几度|吗|嘛|哪|谁|什么|涨是跌|\b(?:what|how|will|is it)\b/i.test(
        f.head,
      );
    return asks || !(TOLD.test(f.raw) || /我|帮|请/.test(f.head) || f.n > 14);
  },
};
