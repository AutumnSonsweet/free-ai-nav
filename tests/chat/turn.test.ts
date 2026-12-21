// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { Log } from '../../src/chat/log.ts';
import type { TurnEvent } from '../../src/chat/player.ts';
import type { TurnRecord } from '../../src/chat/turn.ts';
import { ENTRY_IDS, type EntryId } from '../../src/data/ids.ts';
import type { BaseRender } from '../../src/personas/common.ts';
import { PERSONAS } from '../../src/personas/registry.ts';
import { playerOf } from '../page.ts';

const START = Date.UTC(2026, 11, 13, 15, 41);
const H = 3600_000;

const record = (
  id: EntryId,
  text = '怎么学会早睡',
  more: Partial<TurnRecord> = {},
): TurnRecord => ({
  text,
  seed: 20261214,
  startedAt: START,
  model: PERSONAS[id].model,
  nudges: [],
  stop: null,
  ...more,
});

/** What a page would show, as plain data. */
const shown = (e: TurnEvent<BaseRender>) =>
  e.kind === 'nudge' ? `nudge ${e.text}` : JSON.stringify([e.beat.at, e.r]);
/** The same, as it is kept. */
const kept = (log: Log | undefined) =>
  log?.ops.map((op) => (op.kind === 'user' ? `nudge ${op.text}` : JSON.stringify([op.at, op.r]))) ??
  [];

/** Plays like a page does: a frame every `step` ms, with things done at given times. */
function live(
  id: EntryId,
  until: number,
  step: number,
  acts: { at: number; nudge?: string; stop?: true }[] = [],
  turns: TurnRecord[] = [record(id)],
  said: number[] = [],
) {
  const p = playerOf(id, turns, turns.length - 1, said);
  const out: string[] = [];
  const todo = [...acts];
  const rec = p.record;
  for (let ms = 0; ms <= until && !rec.stop; ms += step) {
    p.advance(ms, (e) => out.push(shown(e)));
    while (todo[0] && todo[0].at <= ms) {
      const act = todo.shift();
      if (act?.nudge) {
        p.nudge(act.nudge, ms, (e) => out.push(shown(e)));
        out.push(`nudge ${act.nudge}`);
      }
      if (act?.stop) p.stop(ms);
    }
  }
  return { rec, out, said: p.said };
}

describe.each(ENTRY_IDS)('%s', (id) => {
  it('keeps what it showed as it was shown: nudges and a stop included', () => {
    const { rec, out } = live(id, 120_000, 250, [
      { at: 9_000, nudge: '快点' },
      { at: 9_000, nudge: '在吗' },
      { at: 30_000, nudge: '好了没' },
      { at: 70_000, stop: true },
    ]);
    expect(rec.stop).not.toBeNull();
    expect(rec.nudges).toHaveLength(3);
    expect(out.length).toBeGreaterThan(7);
    expect(kept(rec.log)).toEqual(out);
    expect(rec.log?.seq).toBe(out.length);
    expect(rec.log?.count).toBe(out.length - 3);
    expect(rec.log?.last?.at).toBeLessThanOrEqual(70_000);
  });

  it('thinks the same again from the same seed and the same things said before', () => {
    const once = live(id, 180_000, 250, [], [record(id)], [1, 2, 3]);
    const again = live(id, 180_000, 5_000, [], [record(id)], [1, 2, 3]);
    expect(again.out).toEqual(once.out);
    expect(again.said).toEqual(once.said);
  });

  it('keeps only the newest steps of a long turn, and counts them all', () => {
    const { rec, out } = live(id, 2 * H, 60_000);
    expect(out.length).toBeGreaterThan(250);
    expect(rec.log?.ops).toHaveLength(200);
    expect(rec.log?.count).toBe(out.length);
    expect(kept(rec.log)).toEqual(out.slice(-200));
  });

  it('puts what is sent after the last step shown, when the clock was set back', () => {
    const p = playerOf(id, [record(id)]);
    const see = () => {};
    for (let ms = 0; ms <= 40_000; ms += 250) p.advance(ms, see);
    const last = p.log.last?.at ?? 0;
    // The clock goes back 10 s, then to before the start.
    p.nudge('快点', 30_000, see);
    p.nudge('在吗', -5_000, see);
    p.stop(-60_000);
    const [a = 0, b = 0] = p.record.nudges.map((n) => n.at);
    expect(a).toBeGreaterThanOrEqual(last);
    expect(b).toBeGreaterThanOrEqual(a);
    expect(p.record.stop?.ms).toBeGreaterThanOrEqual(b);
  });

  it('reads a message sent while thinking next, in a few seconds', () => {
    const { out } = live(id, 60_000, 250, [{ at: 20_000, nudge: '快点' }]);
    const said = out.indexOf('nudge 快点');
    const [at, r] = JSON.parse(out[said + 1] as string) as [number, unknown];
    // The very next step is about the message, once the server has had it for a moment.
    const { react } = PERSONAS[id].pace;
    expect(at).toBeGreaterThanOrEqual(20_000 + react[0] * 1000);
    expect(at).toBeLessThanOrEqual(20_000 + react[1] * 1000 + 3_000);
    expect(JSON.stringify(r)).toContain('快点');
  });

  it('waits as long for a message sent before anything came, then reads each one sent', () => {
    const first = live(id, 60_000, 10).rec.log?.ops[0];
    const at = first?.kind === 'beat' ? first.at : 0;
    expect(at).toBeGreaterThan(1_000);
    const { out } = live(id, 60_000, 250, [
      { at: 250, nudge: '第一条' },
      { at: 500, nudge: '第二条' },
    ]);
    expect(out.slice(0, 2)).toEqual(['nudge 第一条', 'nudge 第二条']);
    expect((JSON.parse(out[2] as string) as [number])[0]).toBeGreaterThanOrEqual(at - 10);
    const steps = out.slice(2, 8);
    expect(steps.some((x) => x.includes('第一条'))).toBe(true);
    expect(steps.some((x) => x.includes('第二条'))).toBe(true);
  });

  it('goes on after 继续 from where it was stopped, and says nothing a second time', () => {
    const first = live(id, 120_000, 250, [{ at: 60_000, stop: true }]);
    const next = record(id, '继续', { startedAt: START + 60_000, seed: 5, goesOn: true });
    const second = live(id, 60_000, 250, [], [first.rec, next]);
    const [back, ...rest] = second.out;
    const { made } = first.rec.log as Log;
    expect(back).toContain(`上次停在第 ${made.step} 步${made.on && `“${made.on}”`}`);
    // Had it not been stopped, the same would have come; Claude Code's verb and count are new.
    const all = live(id, 300_000, 250).out.map((x) => (JSON.parse(x) as [number, unknown])[1]);
    const came = rest.map((x) => (JSON.parse(x) as [number, unknown])[1]);
    const words = (r: unknown) =>
      JSON.stringify({ ...(r as object), status: '', verb: '', tokens: 0 });
    expect(words(came[0])).toBe(words(all[first.out.length]));
    expect(rest.length).toBeGreaterThan(2);
    for (const x of rest.slice(0, 4)) expect(first.out).not.toContain(x);
  });

  it('goes on from a turn of many hours in no time', () => {
    const first = record(id);
    const p = playerOf(id, [first]);
    p.advance(9 * H, () => {});
    p.stop(9 * H);
    const next = record(id, '继续', { startedAt: START + 10 * H, goesOn: true });
    const again = playerOf(id, [first, next], 1);
    const t0 = performance.now();
    let calls = 0;
    let came = '';
    // A frame at a time, each with a little of it.
    while (!came && calls < 5_000) {
      calls++;
      again.advance(
        20_000,
        (e) => {
          came ||= shown(e);
        },
        6,
      );
    }
    expect(came).toContain(`上次停在第 ${first.log?.made.step} 步`);
    expect(calls).toBeGreaterThan(1);
    expect(performance.now() - t0).toBeLessThan(6_000);
  });
});
