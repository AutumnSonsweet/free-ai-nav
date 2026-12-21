// The Gemini page in English, as gemini.google.com's English interface writes it.
import type { Persona } from '../../personas/common.ts';
import { W } from './words.ts';

Object.assign(W, {
  closeSidebar: 'Close sidebar',
  addFiles: 'Add files',
  openSidebar: 'Open sidebar',
  newChat: 'New chat',
  images: 'Images',
  settings: 'Settings',
  hello: 'Hi, I’m Gemini. What can I do for you?',
  ask: 'Ask Gemini',
  stop: 'Stop response',
  send: 'Send message',
  mic: 'Dictate',
  showThinking: 'Show thinking',
  plan: (done: number, total: number) => `Research plan · ${done} of ${total} done`,
  planDone: (n: number) => `${n} ${n === 1 ? 'step' : 'steps'} done`,
  planRest: (n: number) => `${n} more ${n === 1 ? 'step' : 'steps'}`,
  folded: (n: number) => `${n} earlier thoughts collapsed`,
  stopped: 'You stopped this response',
  redo: 'Redo',
  recent: 'Recent',
} satisfies typeof W);

export const persona: Partial<Persona<never>> = {
  effort: 'Thinking level: High',
  placeholder: 'Type @ for connectors, skills and more',
  footer: 'Gemini is AI and can make mistakes.',
};
