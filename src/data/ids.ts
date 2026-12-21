/** The five chat pages, in the order the first page lists them. */
export const ENTRY_IDS = ['chatgpt', 'claude', 'gemini', 'deepseek', 'claudecode'] as const;

export type EntryId = (typeof ENTRY_IDS)[number];

export const isEntryId = (id: unknown): id is EntryId =>
  typeof id === 'string' && (ENTRY_IDS as readonly string[]).includes(id);
