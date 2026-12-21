// 明天上午十点提醒我开会、半小时后叫我: asked to speak up at a time.
import type { Kind } from './index.ts';

const ASK =
  /提醒我|提醒一下|提醒下|叫我|喊我|叫醒|闹钟|倒计时|计时器|记一下|记住|帮我记|别忘了|到点|\b(?:remind me|wake me|set (?:an? )?(?:alarm|timer))\b/i;

export const remind: Kind = {
  id: 'remind',
  takes(f) {
    if (f.n > 60 || !ASK.test(f.head)) return false;
    // 你会记住我说的话吗 asks what the model can do; it sets no reminder.
    if (/^(?:你|您)|\b(?:can|do|will) you\b/i.test(f.head) && /[吗？?]|会不会|能不能/.test(f.head))
      return false;
    // 取消明天的闹钟 takes one away.
    return !/取消|关掉|关了|删掉|删除|\bcancel\b/i.test(f.head);
  },
};
