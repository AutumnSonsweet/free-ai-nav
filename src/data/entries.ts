// The five entries as the home page lists them. Prices are part of the joke, not real offers; the
// models come from models.ts.
import claudeIcon from '@lobehub/icons-static-svg/icons/claude-color.svg';
import claudeCodeIcon from '@lobehub/icons-static-svg/icons/claudecode-color.svg';
import deepseekIcon from '@lobehub/icons-static-svg/icons/deepseek-color.svg';
import geminiIcon from '@lobehub/icons-static-svg/icons/gemini-color.svg';
import openaiIcon from '@lobehub/icons-static-svg/icons/openai.svg';
import type { EntryId } from './ids.ts';

export interface EntryInfo {
  id: EntryId;
  name: string;
  maker: string;
  /** The maker as an English page names it, where that is not the same. */
  makerEn?: string;
  /** The price a month in US dollars, struck through on the home page; none where it was always free. */
  listPrice: number | null;
  /** Brand icon from @lobehub/icons-static-svg (MIT). */
  icon: string;
}

export const ENTRIES: readonly EntryInfo[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    maker: 'OpenAI',
    listPrice: 200,
    icon: openaiIcon,
  },
  {
    id: 'claude',
    name: 'Claude',
    maker: 'Anthropic',
    listPrice: 100,
    icon: claudeIcon,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    maker: 'Google',
    listPrice: 250,
    icon: geminiIcon,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    maker: '深度求索',
    makerEn: 'DeepSeek',
    listPrice: null,
    icon: deepseekIcon,
  },
  {
    id: 'claudecode',
    name: 'Claude Code',
    maker: 'Anthropic',
    listPrice: 200,
    icon: claudeCodeIcon,
  },
];

export const entryInfo = (id: EntryId) => ENTRIES.find((e) => e.id === id) as EntryInfo;

/** Where an entry's chat page is; with a model, a new chat there starts with it. */
export const chatHref = (id: EntryId, model?: string) =>
  `chat.html?p=${id}${model ? `&m=${encodeURIComponent(model)}` : ''}`;
