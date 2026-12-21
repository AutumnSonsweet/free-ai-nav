// Every model on the site comes from here: the home page's list, the chat pages' pickers, and the
// name the thinking is told. To add, replace or remove a model, change its line below and nothing
// else. Of each family only the newest is listed. A chat saved with a model that has since gone
// opens as it was; its next reply uses the model that replaced it (`was`), or else the entry's
// starting model.
//
// The account is each maker's highest plan as of 2026-12 (ChatGPT Pro, Claude Ultra, Google AI
// Ultra; DeepSeek has none), and the names are written as each picker writes them. Models not out
// yet, from leaks or the makers' own papers, are listed too, marked.
import type { EntryId } from './ids.ts';

/** What a model not out yet is marked with, wherever it is listed. */
type Badge = '预览' | '内部';

/** The mark as an English page writes it. */
const BADGE_EN: Record<Badge, string> = { 预览: 'Preview', 内部: 'Internal' };

/** A model's mark in the page's language. */
export const badgeIn = (badge: Badge, lang: 'zh' | 'en') =>
  lang === 'en' ? BADGE_EN[badge] : badge;

export interface Model {
  /** As the home page lists it. */
  name: string;
  /** As the chat page's picker shows it. Unique within an entry. */
  label: string;
  /** As the thinking is told it, where that is not the label. */
  said?: string;
  badge?: Badge;
  /** Labels it went by before, so chats saved under them still find it. */
  was?: readonly string[];
}

interface Lineup {
  /** In the order the picker lists them. */
  list: readonly Model[];
  /** The label of the model a chat starts with. */
  start: string;
  /** Whether the home page has a row for it; Claude Code shares Anthropic's. */
  listed: boolean;
}

export type Lineups = Record<EntryId, Lineup>;

/** claude.ai and Claude Code show the name without “Claude” in front. */
const claude = (label: string, badge?: Badge): Model => ({
  name: `Claude ${label}`,
  label,
  ...(badge && { badge }),
});
const anthropic: readonly Model[] = [
  claude('Fable 5.2'),
  claude('Opus 5.5'),
  claude('Sonnet 5.5'),
  claude('Haiku 5.5'),
  claude('Opus 5.6', '预览'),
  claude('Fable 5.5', '预览'),
  { name: 'Model 7', label: 'Model 7', badge: '内部' },
  claude('Mythos 5.2', '内部'),
];

/** Gemini's picker writes “4 Neon”; the thinking says the whole name. */
const gemini = (label: string, more: Partial<Model> = {}): Model => ({
  name: `Gemini ${label}`,
  label,
  said: `Gemini ${label}`,
  ...more,
});

export const MODELS: Lineups = {
  chatgpt: {
    list: [
      { name: 'GPT-6.3 Astra', label: 'GPT-6.3 Astra' },
      { name: 'GPT-6.2 Sol', label: 'GPT-6.2 Sol' },
      { name: 'GPT-6.1 Terra', label: 'GPT-6.1 Terra' },
      { name: 'gpt-saffron', label: 'gpt-saffron', badge: '内部' },
    ],
    start: 'GPT-6.2 Sol',
    listed: true,
  },
  claude: { list: anthropic, start: 'Opus 5.5', listed: true },
  gemini: {
    list: [
      gemini('4 Hydrogen', { was: ['Hydrogen'] }),
      gemini('4 Neon', { was: ['Neon'] }),
      gemini('4 Carbon', { was: ['Carbon'] }),
      gemini('4 Krypton', { badge: '预览' }),
      gemini('4 Cobalt', { badge: '预览' }),
      gemini('4 Gluon', { badge: '预览' }),
    ],
    start: '4 Neon',
    listed: true,
  },
  deepseek: {
    list: [
      { name: 'DeepSeek V4.1 Flash', label: 'DeepSeek V4.1 Flash', was: ['DeepSeek V4.1-Flash'] },
      { name: 'DeepSeek V4.1 Pro', label: 'DeepSeek V4.1 Pro', badge: '预览' },
    ],
    start: 'DeepSeek V4.1 Flash',
    listed: true,
  },
  claudecode: { list: anthropic, start: 'Opus 5.5', listed: false },
};

/** What the thinking is told the model is. */
export const saidOf = (m: Model) => m.said ?? m.label;

/**
 * The model a name, label or old label stands for on this entry, case aside; null if none, as for
 * a model since removed.
 */
export function findModel(id: EntryId, text: string | null, all: Lineups = MODELS): Model | null {
  const t = text?.trim().toLowerCase();
  if (!t) return null;
  const is = (s: string) => s.toLowerCase() === t;
  const { list } = all[id];
  return list.find((m) => is(m.label) || is(m.name)) ?? list.find((m) => m.was?.some(is)) ?? null;
}

/** The model a chat on this entry starts with. */
export function startModel(id: EntryId, all: Lineups = MODELS): Model {
  const { list, start } = all[id];
  return (list.find((m) => m.label === start) ?? list[0]) as Model;
}

/** The model a saved chat goes on with: the one it had, under whatever label, or the start. */
export const modelFor = (id: EntryId, saved: string | null, all: Lineups = MODELS): Model =>
  findModel(id, saved, all) ?? startModel(id, all);

/** What the home page lists: one row per maker, every model their chat pages' pickers offer. */
export const homeRows = (all: Lineups = MODELS) =>
  (Object.keys(all) as EntryId[])
    .filter((id) => all[id].listed)
    .map((id) => ({ id, models: all[id].list }));
