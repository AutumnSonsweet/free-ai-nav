// The English of what the skins share, put in place on an English page before anything is drawn.
// Durations as the English interfaces write them; the rest as ChatGPT's English page has it where
// that has the same thing.
import { ACCOUNT, shortDur } from './kit.ts';
import { CW } from './words.ts';

const DAY = 86_400_000;

Object.assign(ACCOUNT, { name: 'Guest', initial: 'G' });
Object.assign(CW, {
  site: 'Free AI Nav',
  prevAnswer: 'Previous response',
  nextAnswer: 'Next response',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Couldn’t copy. Select the text and copy it yourself.',
  unsaved: (noun: string) =>
    `Browser storage isn’t available. This ${noun === '聊天' ? 'chat' : 'conversation'} won’t be saved and will be lost when you refresh or close the page.`,
  more: 'More options',
  rename: 'Rename',
  remove: 'Delete',
  confirmRemove: 'Confirm delete',
  chatName: 'Chat name',
  clearAll: 'Delete all chats',
  confirmClearAll: 'Yes, delete all chats',
  close: 'Close',
  groupOf(at: number, now: Date): string {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (at >= today) return 'Today';
    if (at >= today - DAY) return 'Yesterday';
    if (at >= today - 7 * DAY) return 'Previous 7 Days';
    if (at >= today - 30 * DAY) return 'Previous 30 Days';
    return 'Older';
  },
  agoOf(at: number, now: number): string {
    const m = Math.floor(Math.max(0, now - at) / 60_000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m} min ago`;
    if (m < 60 * 24) return `${Math.floor(m / 60)} hr ago`;
    const d = Math.floor(m / 60 / 24);
    return `${d} ${d === 1 ? 'day' : 'days'} ago`;
  },
  dur: (ms: number) => shortDur(ms),
} satisfies typeof CW);
