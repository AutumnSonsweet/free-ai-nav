// With a tool denied in /permissions, nothing it would have read is said to have been read.
import { describe, expect, it } from 'vitest';
import { covers } from '../../src/data/project.ts';
import { showsOf } from '../page.ts';

const text = '把 README 里的 Hello World 改成小写，只改这一处';
const TOOLS = ['Read', 'Grep', 'Bash', 'Edit', 'Write'];

interface Line {
  k: string;
  name?: string;
  arg?: string;
}
const linesOf = (deny: string[], seed: number) =>
  showsOf('claudecode', text, 40, { seed, deny }) as unknown as { lines: Line[] }[];

describe('a denied tool', () => {
  it('gives nothing back, and what is said is only that it may not', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const steps = linesOf(TOOLS, seed);
      const used = steps.filter((r) =>
        r.lines.some(
          (l) => l.k === 'tool' && TOOLS.some((t) => covers(t, l.name ?? '', l.arg ?? '')),
        ),
      );
      expect(used.length).toBeGreaterThan(0);
      for (const r of used) {
        expect(r.lines.map((l) => l.k)).not.toContain('diff');
        expect(JSON.stringify(r)).toMatch(/permission|denied|禁|不能用|拒绝/);
        expect(JSON.stringify(r)).not.toContain('# Hello World');
      }
    }
  });

  it('is used as ever when it may be', () => {
    const all = JSON.stringify(linesOf([], 1));
    expect(all).toMatch(/README\.md/);
    expect(all).not.toMatch(/denied/);
  });
});
