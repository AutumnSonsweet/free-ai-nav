// 明天要不要带伞、这个值得买吗: a question that takes yes or no.
import type { Kind } from './index.ts';

/** Can dogs eat grapes, is it safe: an English question that takes yes or no. */
const EN =
  /^(can|could|is|are|was|were|do|does|did|should|will|would|has|have)\s+(?!you\b)(.+?)\s*\??\s*$/i;

export const yesno: Kind = {
  id: 'yesno',
  takes(f) {
    if (EN.test(f.head)) return true;
    // 时不时、动不动 are not questions.
    const both = f.head.match(/([一-鿿])不\1/) ?? f.head.match(/(有)没有/);
    if (both && !/[不时动]/.test(both[1] as string)) return true;
    return (f.head.match(/^([\s\S]*?)吗[？?。.！!\s]*$/)?.[1] ?? '').trim() !== '';
  },
};
