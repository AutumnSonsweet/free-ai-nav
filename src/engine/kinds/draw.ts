// 画一只猫、生成一张图片：赛博朋克城市: asked for a picture.
import type { Kind } from './index.ts';

const DRAW =
  /(?:画|绘制)\s*(?:一下|个|一?[张幅只个条头朵座棵艘辆位匹]|出)|^(?:帮我|请|给我|你)?(?:画(?![家展廊面布风]))|(?:生成|做|设计|来|要)\s*(?:一?[张幅个]|一下)?[^，。]{0,10}(?:图片|图像|插画|海报|头像|壁纸|表情包|logo|流程图|照片)|(?:创造|创作|生成|设计)[^，。]{0,20}(?:[全半]身像|画像|肖像)|^(?:please\s+)?(?:draw|sketch|paint)\b|\b(?:generate|create|make)\b.{0,20}\b(?:image|picture|photo|logo|poster|illustration)\b/i;
const NOT = /怎么画|如何画|画饼|画重点|漫画推荐|\bhow to draw\b/i;

export const draw: Kind = {
  id: 'draw',
  takes: (f) => f.n <= 300 && DRAW.test(f.head) && !NOT.test(f.head) && !/写一?[篇份]/.test(f.head),
};
