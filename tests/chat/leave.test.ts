// @vitest-environment happy-dom
// What was shown is there again after the page is left in the middle of a word, however little
// time the browser gives it; and what two tabs add to one chat is kept.
import { beforeEach, describe, expect, it } from 'vitest';
import { MARK_EVERY, markTime, markTurn, takeMarks } from '../../src/chat/mark.ts';
import { mergeInto } from '../../src/chat/merge.ts';
import { memoryStore, type Session } from '../../src/chat/store.ts';
import { historyOf, type TurnRecord } from '../../src/chat/turn.ts';

const START = Date.UTC(2026, 11, 17, 13, 26);
const turn = (text: string, at: number, ms: number | null = 5_000): TurnRecord => ({
  text,
  seed: at,
  startedAt: START + at,
  model: 'm',
  nudges: [],
  stop: ms === null ? null : { step: 3, ms },
});
const chat = (...turns: TurnRecord[]): Session => ({
  id: 'a',
  entry: 'chatgpt',
  title: turns[0]?.text ?? '',
  createdAt: START,
  updatedAt: START,
  model: 'm',
  turns,
});

describe('a page left while words are coming', () => {
  beforeEach(() => localStorage.clear());

  it('is taken up where the last mark says, with what came since', () => {
    const s = chat(turn('问题', 0, null));
    markTurn(s);
    markTime(s, 7_300);
    const saved = chat(turn('问题', 0, null));
    expect(takeMarks('chatgpt', [saved]).map((x) => x.session)).toEqual([saved]);
    expect(saved.updatedAt).toBe(START + 7_300 + MARK_EVERY);
  });

  it('is stopped exactly where it was when there was time to say so', () => {
    const s = chat(turn('问题', 0, null));
    markTurn(s);
    markTime(s, 7_310, { step: 4, ms: 7_310 });
    const saved = chat(turn('问题', 0, null));
    takeMarks('chatgpt', [saved]);
    expect(saved.turns[0]?.stop).toEqual({ step: 4, ms: 7_310 });
  });

  it('keeps a question and a message whose saving never finished', () => {
    const s = chat(turn('问题', 0, null));
    markTurn(s);
    const none: Session[] = [];
    takeMarks('chatgpt', none);
    expect(none[0]?.turns[0]?.text).toBe('问题');
    const more = chat(turn('问题', 0), turn('再问', 60_000, null));
    more.turns[1]?.nudges.push({ text: '快点', at: 900 });
    markTurn(more);
    const saved = chat(turn('问题', 0));
    takeMarks('chatgpt', [saved]);
    expect(saved.turns.map((t) => t.text)).toEqual(['问题', '再问']);
    expect(saved.turns[1]?.nudges).toEqual([{ text: '快点', at: 900 }]);
  });

  it('leaves the marks of other entries alone', () => {
    markTurn({ ...chat(turn('问题', 0, null)), entry: 'claude' });
    const list: Session[] = [];
    expect(takeMarks('chatgpt', list)).toEqual([]);
    expect(list).toEqual([]);
    expect(localStorage.length).toBe(1);
  });
});

describe('one chat in two tabs', () => {
  it('keeps what each tab added, each turn thought with what it had before it', async () => {
    const store = memoryStore();
    await store.put(chat(turn('一', 0)));
    const [a] = await store.list('chatgpt');
    const [b] = await store.list('chatgpt');
    if (!a || !b) throw new Error('not saved');
    b.turns.push(turn('二', 1_000));
    expect(await store.put(b)).toBe(false);
    a.turns.push(turn('三', 2_000));
    expect(await store.put(a)).toBe(true);
    const [s] = await store.list('chatgpt');
    expect(s?.turns.map((t) => t.text)).toEqual(['一', '二', '三']);
    expect(historyOf(s?.turns ?? [], 1)).toEqual(['一']);
    expect(historyOf(s?.turns ?? [], 2)).toEqual(['一']);
  });

  it('does not bring back a turn one of them took off', async () => {
    const store = memoryStore();
    await store.put(chat(turn('一', 0), turn('二', 1_000)));
    const [a] = await store.list('chatgpt');
    const [b] = await store.list('chatgpt');
    if (!a || !b) throw new Error('not saved');
    b.turns.length = 1;
    await store.put(b);
    a.title = '改了名';
    await store.put(a);
    expect((await store.list('chatgpt'))[0]?.turns.map((t) => t.text)).toEqual(['一']);
  });

  it('takes the later stop of a turn both have', () => {
    const ours = chat(turn('一', 0, 2_000));
    expect(mergeInto(ours, chat(turn('一', 0, 9_000)), new Set())).toBe(true);
    expect(ours.turns[0]?.stop?.ms).toBe(9_000);
  });
});
