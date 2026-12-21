// 我好累、哈哈哈、晚安: the user says how they feel and asks for nothing.
import type { Kind } from './index.ts';

const LOW =
  /心情不好|不开心|不高兴|丧|\b(?:tired|sad|bored|hungry|stressed|exhausted|upset|lonely)\b|睡不着|不想上班|不想上学|不想起床|不想动|难过|伤心|郁闷|崩溃|焦虑|失眠|想哭|难受|心累|好难$|太难了|压力|无聊|没意思|孤独|寂寞|委屈|生气|气死|烦死|头疼|emo|累|困|烦|饿|热死|冷死|渴死|唉|呜/i;
const HIGH =
  /哈哈|嘿嘿|嘻嘻|开心|高兴|太好了|好棒|激动|快乐|幸福|笑死|耶|太爽|\b(?:happy|excited|great day)\b/i;
const BYE = /晚安|睡了|去睡/;

export const mood: Kind = {
  id: 'mood',
  takes: (f) => f.n <= 30 && [LOW, HIGH, BYE].some((re) => re.test(f.head)),
};
