// What each way has said in this browser, by number, so that the next message is told something
// else. When it cannot be read or written, it is as if nothing had been said.

/** How many of the things said of earlier messages are kept in mind. */
export const KEPT = 1500;

const key = (id: string) => `fan:said:${id}`;

/** The list for `think`, which adds to it as it goes. */
export function said(id: string): number[] {
  try {
    const xs: unknown = JSON.parse(localStorage.getItem(key(id)) ?? '[]');
    return Array.isArray(xs) ? xs.filter((x) => Number.isInteger(x)) : [];
  } catch {
    return [];
  }
}

/** Adds what was said to the list, as the latest. Only so many are kept in mind. */
export function keepSaid(id: string, xs: readonly number[]): void {
  const now = new Set(xs);
  const all = [...said(id).filter((x) => !now.has(x)), ...now];
  try {
    localStorage.setItem(key(id), JSON.stringify(all.slice(-KEPT)));
  } catch {}
}
