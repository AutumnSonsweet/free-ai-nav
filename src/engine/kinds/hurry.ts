// 快点、？、别想了直接说: a message that only pushes.
import type { Kind } from './index.ts';

const MARKS = /^[?？]+$/;
const STOP = /别想|不用想|别思考|不要思考|直接(说|回|给|答)|随便(说|回)/;
const THERE =
  /^(人呢|说话|说话啊|回话|喂|在干嘛|你倒是说话?啊?|你?到底(?:会不会|能不能|要不要|想不想)(?:回答|回|说|答)|怎么不说话|怎么不回|怎么没反应)/;
const FAST =
  /能不能快|能快|快一点|快点|快说|搞快|赶紧|怎么这么慢|太慢|还没好|好了没|好了吗|还要多久|等不及|急死|快快|急急|在线等|hurry|asap|quick/i;

/** nginx 启动太慢怎么优化 is about something else that is slow. */
const ELSE = /怎么(?!这么|那么|还|不)|如何|怎样|为什么|哪[个些里]/;

export const hurry: Kind = {
  id: 'hurry',
  takes: (f) =>
    f.n <= 14 &&
    (MARKS.test(f.raw) ||
      [STOP, THERE].some((re) => re.test(f.head)) ||
      (FAST.test(f.head) && !ELSE.test(f.head)) ||
      /^快[!！啊呀点]*$/.test(f.raw)),
};
