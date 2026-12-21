// What the parts the skins share say. This is the Chinese; on an English page ./en.ts puts the
// English in its place before anything is drawn.
import { fmtDur } from '../engine/text.ts';

const DAY = 86_400_000;

export const CW = {
  site: '免费 AI 导航',
  prevAnswer: '上一个回答',
  nextAnswer: '下一个回答',
  copy: '复制',
  copied: '已复制',
  copyFailed: '复制失败，请长按或选中文本后复制',
  unsaved: (noun: '对话' | '聊天') => `浏览器存储不可用，${noun}不会保存，刷新或关闭页面后将丢失`,
  more: '更多操作',
  rename: '重命名',
  remove: '删除',
  confirmRemove: '确认删除',
  chatName: '对话名称',
  clearAll: '删除所有对话',
  confirmClearAll: '确认删除所有对话',
  close: '关闭',
  /** 今天 · 昨天 · 前 7 天 · 前 30 天 · 更早, as ChatGPT heads its chat list. */
  groupOf(at: number, now: Date): string {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (at >= today) return '今天';
    if (at >= today - DAY) return '昨天';
    if (at >= today - 7 * DAY) return '前 7 天';
    if (at >= today - 30 * DAY) return '前 30 天';
    return '更早';
  },
  /** 刚刚 · 5 分钟前 · 3 小时前 · 2 天前 */
  agoOf(at: number, now: number): string {
    const m = Math.floor(Math.max(0, now - at) / 60_000);
    if (m < 1) return '刚刚';
    if (m < 60) return `${m} 分钟前`;
    if (m < 60 * 24) return `${Math.floor(m / 60)} 小时前`;
    return `${Math.floor(m / 60 / 24)} 天前`;
  },
  /** A long time, as the folded steps' note says it. */
  dur: fmtDur,
};
