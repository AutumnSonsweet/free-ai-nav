// 下班了、我家猫不吃饭、明天要交报告: the user tells something and asks nothing.
import { matterIn } from '../matter.ts';
import { momentIn } from '../moment.ts';
import { ASKS, orderOf, REQUEST } from '../says.ts';
import type { Kind } from './index.ts';

const GOOD =
  /第一次(?!被|用)|考上|拿到|中奖|买了|新家|搬了|考过|过了|结婚|怀孕|生日|上市|升职|加薪|录取|new job|got a|通过|搬家|毕业|上线|表扬|终于/i;
const BAD =
  /打不开|登不上|上不去|闪退|丢|碎|坏|裁|被拒|吵|发烧|感冒|疼|闪红|卡了|又卡|断|没发|涨房租|连不上|开不了|失恋|分手|没睡好|洒|忘带|不吃|加班|破|没动|不动|停了|漏水|漏了|不[^\s，。了]{1,2}了[。！!~]*$|没声音|没反应|送错|拿错|发错|错了|小了一码|大了一码|小了|迟到|晚点|延误|被盗|盗刷|刮了|撞|摔|叫了一晚上|堵|取消|挂科|扣钱|罚款|罚单|生病|住院|过敏|失眠|没电|没信号|死机|蓝屏|头晕|恶心|头痛|拉肚子|咳嗽|越来越慢|变慢|骗|投诉|\b(?:late|broke|broken|lost|stolen|failed|crashed|won't|doesn't work|cancel+ed)\b/i;
const TELLS = /我|咱|了[。.！!~]*$|刚|还没|要\S|在\S|是\S|又|一直|疼|发烧|\b(?:I|my|we|just)\b/i;

export const report: Kind = {
  id: 'report',
  takes(f, now) {
    if (f.n > 60 || f.han + f.latin < 3) return false;
    if (f.question || ASKS.test(f.head) || REQUEST.test(f.head) || orderOf(f)) return false;
    const fate = GOOD.test(f.head) || BAD.test(f.head);
    const moment = momentIn(f.head, now) !== null;
    // 刚吃完火锅、头好疼、路由器灯一直闪: a Chinese statement often leaves out who.
    const bare =
      fate ||
      /^(?:刚|又|一直|还在|头|肚子|嗓子|孩子|起床了|just\b)/i.test(f.head) ||
      /一直|好疼|疼死/.test(f.head);
    if (!bare && !moment && !matterIn(f.head) && !/我|咱|\b(?:I|my|we)\b/i.test(f.head))
      return false;
    // 信用卡被盗刷了两千: something that went wrong or right is told, whoever it happened to.
    return fate || moment || TELLS.test(f.head);
  },
};
