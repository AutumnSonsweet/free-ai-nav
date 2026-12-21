import { describe, expect, it } from 'vitest';
import type { Cue, SkinView } from '../../src/chat/skin.ts';
import { KEEP, LIMIT, StepWindow } from '../../src/chat/window.ts';
import type { BaseRender } from '../../src/personas/common.ts';

/** A page as a list of lines. */
function fakeView(inlineUsers: boolean) {
  let lines: string[] = [];
  const view: SkinView<BaseRender> = {
    inlineUsers,
    refreshSend() {},
    user: (text) => void lines.push(`user ${text}`),
    begin() {},
    think() {},
    head() {},
    step(r): Cue[] {
      lines.push(`step ${r.status}`);
      return [];
    },
    fold(n, ms) {
      lines = lines.filter((l) => l.startsWith('user') && !inlineUsers);
      lines.unshift(`fold ${n} ${ms}`);
    },
    stopped() {},
    reply() {},
    cut() {},
    stick() {},
    sessions() {},
    model() {},
    unsaved() {},
    dispose() {},
  };
  return { view, lines: () => lines };
}

const beat = (n: number): BaseRender => ({ status: String(n) });

describe('StepWindow', () => {
  it('keeps at most LIMIT steps on the page however long it runs', () => {
    const { view, lines } = fakeView(false);
    const w = new StepWindow(view);
    let most = 0;
    for (let n = 0; n < 500; n++) {
      w.beat(beat(n), n * 1000);
      w.sync('live');
      most = Math.max(most, lines().filter((l) => l.startsWith('step')).length);
    }
    expect(most).toBe(LIMIT);
    expect(w.count).toBe(500);
    expect(lines()[0]).toMatch(/^fold \d+ \d+$/);
  });

  it('folds the same whether shown one by one or all at once, as after a reload', () => {
    const one = fakeView(true);
    const w1 = new StepWindow(one.view);
    const all = fakeView(true);
    const w2 = new StepWindow(all.view);
    for (let n = 0; n < 137; n++) {
      if (n % 9 === 4) {
        w1.user(`msg ${n}`);
        w2.user(`msg ${n}`);
      }
      w1.beat(beat(n), n * 1000);
      w1.sync('live');
      w2.beat(beat(n), n * 1000);
    }
    w2.sync();
    expect(all.lines()).toEqual(one.lines());
    const steps = one.lines().filter((l) => l.startsWith('step'));
    expect(steps.length).toBeGreaterThanOrEqual(KEEP);
    expect(steps.length).toBeLessThanOrEqual(LIMIT);
    // The fold line says where the steps still shown begin.
    const first = Number(steps[0]?.slice(5));
    expect(one.lines()[0]).toBe(`fold ${first} ${first * 1000}`);
  });

  it('leaves only the newest step to come over time, with what was sent after it there', () => {
    const typed: string[] = [];
    const { view } = fakeView(false);
    view.step = (r) => [
      { node: { textContent: '' } as Node, text: r.status, after: () => typed.push(r.status) },
    ];
    const w = new StepWindow(view);
    w.beat(beat(1), 0);
    w.beat(beat(2), 1);
    w.user('快点');
    const live = w.sync('live');
    expect(typed).toEqual(['1']);
    expect(live.map((t) => t.text)).toEqual(['2']);
  });
});
