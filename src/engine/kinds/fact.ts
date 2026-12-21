// 法国的首都是哪里、珠穆朗玛峰多高、你是什么模型: a fact with one right answer.
import type { Kind } from './index.ts';

const ASKS = [
  /的(?:作者|作曲|发明者|发明人|创始人|导演|主演|原唱)[？?。\s]*$/,
  /的(?:面积|人口|身高|海拔|长度|重量|密度|沸点|熔点|寿命)[？?。\s]*$/,
  /最[高长大小深快慢重轻早晚远近多少贵老][^，。？?\s]{1,8}$/,
  /谁/,
  /哪个国家|哪国/,
  /哪个城市|首都/,
  /哪[座条位种部首本款所支只家]|哪一[个座条位种部首本]/,
  /哪里|哪儿|在哪/,
  /有?哪些/,
  /几点/,
  /哪一?天|几月几[号日]/,
  /几[年天个]月?一次/,
  /哪一年|哪年|几几年/,
  /哪个朝代|哪朝|什么朝代/,
  /^(?:what is the|what's the|who (?:is|was|invented|wrote|discovered)|how (?:many|tall|far|long|much|old)|when (?:was|did|is)|where is)\b/i,
  /什么时候|何时/,
  /多久|多长时间|几(?:分钟|秒|小时)/,
  /多高|多重|多远|多长|多大|多深|多快|几岁/,
  /多少|几[个种次大条颗天]/,
  /什么模型|哪个模型|什么名字|叫什么|是什么/,
];
/** The words that do the asking. What stands before them is what is asked about. */
const ASKED =
  /的(?:作者|作曲|发明者|发明人|创始人|导演|主演|原唱|面积|人口|身高|海拔|长度|重量|密度|沸点|熔点|寿命)(?=[？?。\s]*$)|最[高长大小深快慢重轻早晚远近多少贵老][^，。？?\s]{1,8}$|有?哪些|几点|哪一?天|几月几[号日]|几[年天个]月?一次|谁|哪个国家|哪国|哪个城市|哪里|哪儿|在哪|哪一年|哪年|几几年|哪个朝代|哪朝|什么朝代|^(?:what is the|what's the|who (?:is|was|invented|wrote|discovered)|how (?:many|tall|far|long|much|old)|when (?:was|did|is)|where is)\b|什么时候|何时|多久|多长时间|多[高重远长大深快]|几岁|多少|几(?:分钟|秒|小时|[个种次大条颗天])|哪[座条位种部首本款所支只家]|哪一[个座条位种部首本]|什么模型|哪个模型|什么名字|叫什么|是什么(?!时候)/i;

export const fact: Kind = {
  id: 'fact',
  takes(f) {
    if (f.n > 60 || !ASKS.some((re) => re.test(f.head))) return false;
    const w = f.head.match(ASKED)?.[0] ?? '';
    // 你叫什么名字 is about the model, and 光合作用是什么 wants an explanation.
    if (/你|您/.test(f.head) && /谁|模型|名字|叫什么|是什么/.test(w)) return false;
    return (
      !/什么模型|哪个模型|什么名字|叫什么|是什么/.test(w) ||
      /首都|最|第一|化学式|元素符号|全称|简称|拼音|英文名/.test(f.head)
    );
  },
};
