// 睡不着怎么办、我该不该辞职、I need some advice: asked what to do about one's own life.
import type { Kind } from './index.ts';

const WAY =
  /怎么办|咋办|咋整|怎么破|如何是好|该怎么|怎么才能|怎样才能|怎么跟|怎么和|吃什么药|聊什么|从哪开始|注意什么|what should i|what do i do|how (?:do|should|can) i (?:tell|talk|ask|deal|handle|get over|stop|say|break|quit|cope)/i;
/** Troubles of one's own life: asked how to get out of them, the question is for advice. */
const TROUBLE =
  /失恋|分手|拖延|社恐|焦虑|失眠|抑郁|自卑|内耗|吵架|迷茫|紧张|压力大|孤独|没朋友|被裁|欠债|戒不掉/;
const EITHER = /该不该|要不要|应不应该|值不值得?|来得及吗|还来得及|should i\b/i;
const OPEN = /建议|主意|出出主意|advice|指点|怎么看/i;

export const advice: Kind = {
  id: 'advice',
  takes: (f) =>
    f.n <= 80 &&
    (WAY.test(f.head) ||
      (TROUBLE.test(f.head) && /怎么|如何|怎样/.test(f.head)) ||
      EITHER.test(f.head) ||
      OPEN.test(f.head)),
};
