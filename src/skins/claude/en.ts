// The Claude page in English, as claude.ai's English interface writes it.
import type { Persona } from '../../personas/common.ts';
import { W } from './words.ts';

Object.assign(W, {
  hello: (h: number) =>
    h < 5
      ? 'Hello, night owl'
      : h < 12
        ? 'Good morning'
        : h < 18
          ? 'Good afternoon'
          : 'Good evening',
  closeSidebar: 'Close sidebar',
  chatsTab: 'Chat',
  codeTab: 'Code',
  openSidebar: 'Open sidebar',
  newChat: 'New chat',
  search: 'Search',
  searchChats: 'Search your chats...',
  noChats: 'No chats found',
  projects: 'Projects',
  library: 'Library',
  explore: 'Explore',
  addFiles: 'Add files, connectors, and more',
  project: 'Project',
  auto: 'Auto',
  permission: 'Permission mode: Auto',
  resizeSidebar: 'Resize sidebar',
  stop: 'Stop response',
  send: 'Send message',
  voice: 'Voice mode',
  reply: 'Reply to Claude...',
  thinking: 'Thinking',
  folded: (n: number) => `${n} earlier updates collapsed`,
  stopped: 'Stopped',
  interrupted: 'Claude’s response was interrupted.',
  retry: 'Retry',
  recents: 'Recents',
  viewAll: 'View all',
} satisfies typeof W);

export const persona: Partial<Persona<never>> = {
  placeholder: 'How can I help you today?',
  footer: 'Claude can make mistakes. Please double-check responses.',
};
