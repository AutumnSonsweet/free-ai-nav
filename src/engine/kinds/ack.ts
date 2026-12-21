// 好的、谢谢、算了、然后呢: a word that answers something, or is sent with nothing to answer.
import type { Kind } from './index.ts';

const WORDS = [
  /^(嗯+|哦+|噢|好的?|ok(?:ay)?|行吧?|可以|收到|好吧|对|是的|没错|yes|yep|行|中|懂了|明白了?|知道了|了解|get it|got it)$/i,
  /^(谢谢\S{0,4}|多谢|感谢|谢了|thanks|thank you|thx|3q)$/i,
  /^(再见|拜拜|bye|88|回头见|走了|下了|goodbye)$/i,
  /^(算了|没事|没事了|不用了|当我没说|随便|都行|无所谓)$/,
  /^(?:(?:不对|不是|错了)[，, ]*)?(?:重新|再)(?:算|想|写|来|试|查|答|说|做)(?:一遍|一次|一下|过)?$/,
  /^(不是|不对|不|no|nope|错了|不行)$/i,
  /^(然后呢|然后|那个|继续|接着说|还有呢|所以呢|啥|什么|嗯[?？]|啊[?？])$/,
  /^(呵+|哈+|嘿+|lol|2333*|666+|hhh+|笑死|啊这|额+|呃+|6)$/i,
];

export const ack: Kind = {
  id: 'ack',
  takes(f) {
    const said = f.raw.replace(/[。.!！~～，,\s]+$/, '') || f.raw;
    return f.n <= 8 && WORDS.some((re) => re.test(said));
  },
};
