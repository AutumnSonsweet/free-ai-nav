// 翻译一下「你好」、加油用英语怎么说、ありがとう是什么意思.
import type { Kind } from './index.ts';

const ASK =
  /翻译|翻成|译成|译为|translate|用\S{1,4}(怎么|如何)(说|讲|写)|的?(英文|英语|日文|日语|韩语|中文)(是|怎么)|how (?:do|to) (?:you )?say|in english|in chinese/i;
/** A line asked about in another language: ありがとう是什么意思、这句英文什么意思：break a leg. */
const MEANS =
  /(?:这句|这个)?(?:英文|英语|日语|日文|韩语)?(?:是)?什么意思|啥意思|what does .+ mean/i;

/** Whether a piece of text is in something other than Chinese, by its letters. */
function foreign(s: string): boolean {
  const han = (s.match(/\p{Script=Han}/gu) ?? []).length;
  const latin = (s.match(/[A-Za-z]/g) ?? []).length;
  return /[\u3040-\u30ff\uac00-\ud7a3\u0400-\u04ff\u0600-\u06ff]/.test(s) || latin > han;
}

export const translate: Kind = {
  id: 'translate',
  takes: (f) =>
    ASK.test(f.head) ||
    (MEANS.test(f.head) && foreign(f.head.replace(MEANS, ' ').replace(/^这句|^这个/, ''))),
};
