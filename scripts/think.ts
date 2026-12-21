// Prints what the pages would think of a message:
//   node scripts/think.ts "<message>" [entry|all] [seconds] [seed] [--why]
import { talksIn } from '../src/chat/lang.ts';
import { ENTRY_IDS, isEntryId } from '../src/data/ids.ts';
import * as english from '../src/en/index.ts';
import { createRun } from '../src/engine/run.ts';
import type { BaseRender, Persona } from '../src/personas/common.ts';
import { direct } from '../src/personas/direct.ts';
import { mindOf, PERSONAS } from '../src/personas/registry.ts';
import { read } from '../src/ways/read.ts';

const START = new Date('2026-12-17T21:27:20+08:00').getTime();

/** What every page hands its skin, as far as it is words. */
type Shown = BaseRender & {
  title?: string;
  text?: string;
  tools?: { label: string; arg?: string; out?: string }[];
  lines?: {
    k: string;
    text?: string;
    name?: string;
    arg?: string;
    rows?: string[];
    items?: string[];
  }[];
};

/** A step in plain lines, as the page has it. */
export function plain(r: Shown): string[] {
  const under = (text = '') => text.split('\n').map((l) => `> ${l}`);
  const out = r.title ? [`# ${r.title}`] : [];
  if (r.text) out.push(r.text);
  for (const { label, arg, out: gave } of r.tools ?? [])
    out.push(`$ ${label}${arg ? ` ${arg}` : ''}`, ...(gave ? under(gave) : []));
  for (const l of r.lines ?? []) {
    if (l.k === 'tool') out.push(`$ ${l.name}${l.arg ? `(${l.arg})` : ''}`);
    else if (l.k === 'todos') out.push('$ Update Todos', ...(l.items ?? []).map((x) => `> ☐ ${x}`));
    else if (l.k === 'out' || l.k === 'diff')
      out.push(...under(l.text), ...(l.rows ?? []).map((x) => `> ${x}`));
    else if (l.text) out.push(l.text);
  }
  return out;
}

export function print(
  id: string,
  text: string,
  secs = 180,
  seed = 7,
  why = false,
  start = START,
  kept: number[] = [],
) {
  if (!isEntryId(id)) throw new Error(`no entry called ${id}`);
  const persona = PERSONAS[id] as Persona<BaseRender>;
  const { pace, engine } = persona;
  const mind = mindOf(id);
  const opts = { text, mind, pace, seed, startedAt: start, kept, ...engine };
  // A message in English is thought about in English, as on the pages.
  const en = talksIn(text, 'zh') === 'en';
  const run = en ? english.createRun(id, opts) : createRun(opts);
  const render = (en ? english.direct : direct)(persona, run, text);
  const out: string[] = [];
  do {
    const b = run.next();
    const from = b.type === 'thought' ? b.step.from : b.type;
    if (why) out.push(`   [${Math.round(b.at / 1000)} 秒 ← ${from}]`);
    out.push(...plain(render(b)));
    if (id === 'deepseek') out.push('');
  } while (run.t <= secs * 1000);
  return out.join('\n');
}

if (process.argv[1]?.endsWith('think.ts')) {
  const args = process.argv.slice(2).filter((x) => x !== '--why');
  const [text = '你好', who = 'all', secs = '180', seed = '7'] = args;
  console.log(`「${text}」 读成 ${read(text, new Date(START)).want}`);
  for (const id of who === 'all' ? ENTRY_IDS : [who]) {
    console.log(`\n==== ${id} ====`);
    console.log(print(id, text, Number(secs), Number(seed), process.argv.includes('--why')));
  }
}
