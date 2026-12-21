// The language a page is in, from its <html lang>: the English pages live under en/. What the
// thinking is in goes by the message instead; see talksIn.

export type Lang = 'zh' | 'en';

export const LANG: Lang =
  typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'zh';

const HAN = /\p{Script=Han}/gu;
const WORD = /[A-Za-z]{2,}/g;

/**
 * The language to think about a message in: English where it is written in English, Chinese where
 * it has more Chinese characters than English words, and the page's language where it has neither
 * (a number, an emoji).
 */
export function talksIn(text: string, page: Lang = LANG): Lang {
  const han = text.match(HAN)?.length ?? 0;
  const words = text.match(WORD)?.length ?? 0;
  if (han && han >= words) return 'zh';
  if (words) return 'en';
  return han ? 'zh' : page;
}
