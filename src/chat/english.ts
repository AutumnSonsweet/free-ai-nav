// Thinking in English loads apart from the page, the first time a message in English needs it.
import { talksIn } from './lang.ts';

type English = typeof import('../en/index.ts');

let loaded: English | null = null;

/** The English way of thinking, once it has loaded. */
export const english = () => loaded;

/**
 * Loads the English way of thinking if any of these messages is in English and it is not there
 * yet, trying three times; null when there is nothing to wait for. It never fails: where it could
 * not be loaded, the Chinese way thinks about the message instead.
 */
export function needEnglish(texts: readonly string[]): Promise<void> | null {
  if (loaded || !texts.some((t) => talksIn(t) === 'en')) return null;
  return thrice(() => import('../en/index.ts')).then(
    (m) => {
      loaded = m;
    },
    () => {},
  );
}

/** Loads something, trying up to three times, a little longer apart each time. */
export async function thrice<T>(load: () => Promise<T>, n = 1): Promise<T> {
  try {
    return await load();
  } catch (e) {
    if (n >= 3) throw e;
    await new Promise((then) => setTimeout(then, 600 * n));
    return thrice(load, n + 1);
  }
}
