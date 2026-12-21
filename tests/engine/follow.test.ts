// A further message changes the request it comes after, while it is thought about or once it
// has stopped: what is asked for, what is ruled out and the words all go by the new request.
import { describe, expect, it } from 'vitest';
import { ENTRY_IDS } from '../../src/data/ids.ts';
import { followUp } from '../../src/engine/follow.ts';
import type { createRun } from '../../src/engine/run.ts';
import { runOf } from '../page.ts';

const NOW = new Date(Date.UTC(2026, 11, 17, 13, 26, 53));
const stepsOf = (run: ReturnType<typeof createRun>, n: number) =>
  Array.from({ length: n }, () => run.next())
    .map((b) => JSON.stringify(b))
    .join('\n');

describe('what a further message does to the one before it', () => {
  it.each([
    ['上海明天天气怎么样', '那北京呢', 'swap', '北京明天天气怎么样'],
    ['上海明天天气怎么样', '后天呢', 'swap', '上海后天天气怎么样'],
    ['推荐一部电影', '要科幻的，不要三体', 'add', '推荐一部电影，要科幻的，不要三体'],
    ['推荐一部电影', '科幻片', 'add', '推荐一部电影，科幻片'],
    ['写一首关于秋天的诗', '短一点', 'add', '写一首关于秋天的诗，短一点'],
    ['13.8 和 13.11 哪个大', '不对，重新算', 'again', '13.8 和 13.11 哪个大'],
    ['我想问个事', '西红柿是不是水果', 'new', '西红柿是不是水果'],
    ['你好', '好累啊', 'new', '好累啊'],
    ['推荐一部电影', '换一个', 'other', '推荐一部电影'],
    ['写一首关于秋天的诗', '再来一首', 'other', '写一首关于秋天的诗'],
    ['推荐一部电影', '还有别的吗', 'other', '推荐一部电影'],
    ['推荐一部电影', '帮我把这句翻译成英文：你好', 'new', '帮我把这句翻译成英文：你好'],
  ])('%s, then %s', (prev, said, how, text) => {
    expect(followUp(prev, said, NOW)).toMatchObject({ how, text });
  });

  it.each(['快点', '在吗', '？', '好了没', '别想了', '你想好了没有', '继续', '然后呢', '为什么'])(
    '%s is a push, not a change',
    (said) => {
      expect(followUp('推荐一部电影', said, NOW)).toBeNull();
    },
  );
});

describe('what is not to be played with', () => {
  it('is left only for something that has nothing to do with it', () => {
    for (const said of ['那怎么办', '他生前最喜欢钓鱼', '我该怎么说', '嗯', '继续'])
      expect(followUp('我爷爷昨天去世了', said, NOW)).toBeNull();
    expect(followUp('我爷爷昨天去世了', '帮我写一个请假条', NOW)).toMatchObject({ how: 'new' });
  });
});

describe.each(ENTRY_IDS)('%s', (id) => {
  it('goes by what is added while it thinks', () => {
    const run = runOf(id, '推荐一部电影', { seed: 5 });
    stepsOf(run, 4);
    run.nudge('要科幻的，不要三体', run.t);
    const after = stepsOf(run, 12);
    expect(after).toContain('科幻');
    expect(after).toContain('三体');
    expect(after).toContain('推荐一部电影，要科幻的，不要三体');
  });

  it('puts the other city in once it has stopped', () => {
    const run = runOf(id, '那北京呢', { seed: 5, history: ['上海明天天气怎么样'] });
    expect(run.kind).toBe('live');
    expect(stepsOf(run, 10)).toContain('北京');
  });

  it.each(['换一个', '你想好了没有', '为什么', '那北京呢'])(
    'takes %s as said of the message before, never as a question of its own',
    (text) => {
      const run = runOf(id, text, { seed: 5, history: ['推荐一部电影'] });
      const all = stepsOf(run, 10);
      expect(all).toMatch(/电影/);
      expect(all).not.toMatch(/「(?:想好|好了没|换一)」/);
    },
  );

  it('says a push back, and goes on with what it was at', () => {
    const run = runOf(id, '怎么煮饺子', { seed: 5 });
    stepsOf(run, 3);
    run.nudge('你想好了没有', run.t);
    const after = stepsOf(run, 12);
    expect(after).toContain('你想好了没有');
    expect(after).toContain('饺子');
  });
});
