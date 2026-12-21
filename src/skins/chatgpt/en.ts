// The ChatGPT page in English, as chatgpt.com's English interface writes it; lines not checked
// against the real page are the nearest it has.
import type { Persona } from '../../personas/common.ts';
import { W } from './words.ts';

Object.assign(W, {
  closeSidebar: 'Close sidebar',
  close: 'Close',
  openSidebar: 'Open sidebar',
  search: 'Search chats',
  searchChats: 'Search chats...',
  noResults: 'No results',
  newChat: 'New chat',
  library: 'Library',
  more: 'More',
  deleteAll: 'Delete all chats',
  chat: 'Chat',
  work: 'Work',
  share: 'Share',
  options: 'Open conversation options',
  hero: 'What can I help with?',
  heroWork: 'What are we working on?',
  placeholderWork: 'Work with ChatGPT',
  pickModel: 'Model selector',
  dictate: 'Dictate',
  addFiles: 'Add files and more',
  locked: 'Only Persistent works with this agent. Other reasoning levels have no effect.',
  resizeSidebar: 'Resize sidebar',
  resizePanel: 'Resize activity panel',
  stop: 'Stop streaming',
  send: 'Send prompt',
  voice: 'Start voice mode',
  copyMessage: 'Copy',
  activity: 'Activity',
  thinking: 'Thinking',
  thoughtFor: (d: string) => `Thought for ${d}`,
  folded: (n: number, d: string) => `${n} earlier steps folded (${d})`,
  stopped: 'Stopped thinking',
  retry: 'Try again',
  feedback: 'Good response',
  readAloud: 'Read aloud',
  moreActions: 'More actions',
  recents: 'Chats',
} satisfies typeof W);

export const persona: Partial<Persona<never>> = {
  effort: 'Persistent',
  placeholder: 'Ask anything',
  footer: 'ChatGPT can make mistakes. Check important info.',
};
