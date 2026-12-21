// What each page is given of the topics: the notes its own way uses, so that none downloads what
// only the others would say. The build writes each out as a module, virtual:topics/<entry>.
import type { EntryId } from '../data/ids.ts';
import { TOPICS } from './index.ts';
import type { Note, Topics, Use } from './note.ts';

const USES: Record<EntryId, Use[]> = {
  chatgpt: ['fact', 'more', 'item', 'but'],
  claude: ['fact', 'more', 'item', 'tone', 'term', 'myth', 'image'],
  gemini: ['fact', 'more', 'split'],
  deepseek: ['fact', 'more', 'item', 'aside', 'who'],
  claudecode: ['fact', 'more', 'item', 'run', 'cases'],
};

export function ownTopics(id: EntryId): Topics {
  const own = (notes: Note[]) => notes.filter((n) => USES[id].includes(n.as));
  return {
    packs: TOPICS.packs.map((p) => ({ ...p, notes: own(p.notes) })),
    everyday: own(TOPICS.everyday),
    common: own(TOPICS.common),
  };
}

/** A value of strings, numbers, lists, records and patterns as the code that makes it. */
function written(x: unknown): string {
  if (x instanceof RegExp) return String(x);
  if (Array.isArray(x)) return `[${x.map(written)}]`;
  if (typeof x !== 'object' || x === null) return JSON.stringify(x);
  const entries = Object.entries(x).filter(([, v]) => v !== undefined);
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${written(v)}`)}}`;
}

export const topicsModule = (id: EntryId) => `export const TOPICS = ${written(ownTopics(id))};`;
