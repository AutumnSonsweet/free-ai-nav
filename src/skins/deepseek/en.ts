// The DeepSeek page in English, as chat.deepseek.com's English interface writes it.
import type { Persona } from '../../personas/common.ts';
import { W } from './words.ts';

Object.assign(W, {
  group: (days: number) =>
    days <= 0
      ? 'Today'
      : days <= 1
        ? 'Yesterday'
        : days < 7
          ? '7 Days'
          : days < 30
            ? '30 Days'
            : '',
  closeSidebar: 'Close sidebar',
  attach: 'Upload attachments',
  openSidebar: 'Open sidebar',
  newChat: 'New chat',
  settings: 'Settings',
  untitled: 'New chat',
  greet: 'How can I help you today?',
  deepThink: 'DeepThink',
  deepThinkTip: 'Think before responding to solve reasoning problems',
  search: 'Search',
  searchTip: 'Search the web when needed',
  stop: 'Stop generating',
  send: 'Send',
  thinking: 'Thinking...',
  thoughtFor: (s: number) => `Thought for ${s} ${s === 1 ? 'second' : 'seconds'}`,
  searched: (n: number) => `Found ${n} web pages`,
  folded: (n: number) => `${n} earlier paragraphs collapsed`,
  stopped: 'Stopped',
  regenerate: 'Regenerate',
  unsaved:
    'This chat can’t be saved on this device and will be lost when you close or refresh the page.',
} satisfies typeof W);

export const persona: Partial<Persona<never>> = {
  placeholder: 'Message DeepSeek',
  footer: 'AI-generated, for reference only',
};
