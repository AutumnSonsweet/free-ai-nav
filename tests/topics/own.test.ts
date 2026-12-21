// Each page is built with the topics its own way uses and no others. It must think the same with
// those as it would with all of them.
import { describe, expect, it } from 'vitest';
import { ENTRY_IDS, type EntryId } from '../../src/data/ids.ts';
import { mindOf } from '../../src/personas/registry.ts';
import { TOPICS } from '../../src/topics/index.ts';
import type { Topics } from '../../src/topics/note.ts';
import { ownTopics, topicsModule } from '../../src/topics/own.ts';
import { think } from '../../src/ways/index.ts';

const START = Date.UTC(2026, 11, 17, 13, 26);

const steps = (id: EntryId, text: string, topics: Topics) => {
  let t = 0;
  const all = think(text, { ...mindOf(id), topics, seed: 11, clock: () => new Date(START + t) });
  return Array.from({ length: 250 }, () => {
    t += 12_000;
    const { from: _, ...s } = all.next().value;
    return s;
  });
};

describe.each(ENTRY_IDS)('the topics of %s', (id) => {
  it.each(['怎么学会早睡', '猫为什么怕黄瓜', '写一封道歉信', '你好'])(
    'are all it needs for %s',
    (text) => {
      expect(steps(id, text, ownTopics(id))).toEqual(steps(id, text, TOPICS));
    },
  );

  it('come out of the build as they went in', async () => {
    const url = `data:text/javascript;base64,${Buffer.from(topicsModule(id)).toString('base64')}`;
    const built = (await import(/* @vite-ignore */ url)).TOPICS;
    expect(JSON.stringify(built)).toBe(JSON.stringify(ownTopics(id)));
    expect(built.packs.map((p: Topics['packs'][number]) => String(p.theme))).toEqual(
      TOPICS.packs.map((p) => String(p.theme)),
    );
  });
});
