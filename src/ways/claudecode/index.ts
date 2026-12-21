// Claude Code: takes any message as work on the repository in front of it. It greps for the
// subject, finds nothing, defines it, writes tests for it, and mends the tests that fail. What the
// commands print is what they would print: the sums, lengths and comparisons are worked out here.
import { cpLen } from '../../engine/text.ts';
import { wander } from '../far.ts';
import { is, type Kit, type Part, type Step, type Way } from '../kit.ts';
import { least, overlook } from '../parts.ts';
import type { Reading } from '../read.ts';
import { grep } from '../work/file.ts';
import { closing } from '../work/index.ts';
import { testsOf } from '../work/tongues.ts';
import { asker } from './asks.ts';
import { anyCases, type Case, cases } from './cases.ts';
import { edit } from './edit.ts';
import { far } from './far.ts';
import { after } from './review.ts';
import { start } from './start.ts';
import { looker } from './text.ts';
import { bash, ident, py, STANDS_IN, tool } from './tools.ts';
import { work } from './work.ts';

/** What the last run of the tests printed, and how long the file is. */
export interface Score {
  good: number;
  bad: number;
  skip: number;
  lines: number;
}

function testing(r: Reading, k: Kit, word: string, N: string) {
  const pad = `notes/${N.slice(0, 12)}.md`;
  const file = `tests/test_${N}.py`;
  const own = cases(r);
  const any = anyCases(word);
  let notes = 0;
  let now: Score = { good: 0, bad: 0, skip: 0, lines: 0 };
  const score = (x: Score, extra = 0) =>
    `${[x.bad && `${x.bad} failed`, x.good + extra && `${x.good + extra} passed`, x.skip && `${x.skip} skipped`].filter(Boolean).join(', ') || 'no tests ran'} in 0.${extra ? k.rng.range(18, 39) : `0${k.rng.range(2, 9)}`}s`;

  /** A fact, written down where it can be checked against. */
  const record = (as: 'fact' | 'more'): Step | undefined => {
    const n = k.note(as, false);
    if (!n) return undefined;
    const say = 'gist' in n ? ((n.gist as string | undefined) ?? n.say) : n.say;
    k.settle(say);
    notes++;
    return {
      text: k.one('record', [
        `查到一条确定的，记进笔记：${say}。`,
        `${say}。写进笔记，测试以它为准。`,
        `笔记加一条，${say}。`,
        `这条不用测，直接记：${say}。`,
        `${say}。记下来，第 ${notes} 条。`,
        `资料里写着，${say}。和前面的不冲突。`,
        `补充背景，${say}。`,
        `顺手查了一下，${say}。先记着，后面可能用得上。`,
        `${say}。笔记里还没有这一条，补上。`,
        `翻到一条：${say}。有出处，收下。`,
        `${say}。核对过两处，一样，写进去。`,
        `文档还差一句，${say}。`,
      ]),
      tools: [
        notes === 1
          ? tool('Write', pad, `Wrote 1 line to ${pad}`, `+ ${say}`)
          : k.rng.chance(0.5)
            ? tool('Update', pad, `Updated ${pad} with 1 addition`, `+ ${say}`)
            : bash(`echo "${say.replace(/"/g, "'")}" >> ${pad} && wc -l ${pad}`, `${notes} ${pad}`),
      ],
      from: `说到的「${n.word}」`,
      kin: n.kin,
      flat: true,
    };
  };

  /** Something about it that Python can work out. */
  const compute = (): Step | undefined => {
    const n = k.note('run', false);
    return (
      n && {
        text: `${n.plan}。${n.so}。`,
        tools: [py(n.code, ...n.out.split('\n'))],
        from: `说到的「${n.word}」`,
        kin: n.kin,
      }
    );
  };

  /** One more set of cases: the run that fails, and the change that makes it pass. */
  const probe = function* (): Generator<Step, boolean> {
    const n = k.note('cases', false);
    const c: Case | undefined =
      n ?? k.fresh('cases', own) ?? (k.room() || !k.packs.length ? k.fresh('any', any) : undefined);
    if (!c) return false;
    const kin = n?.kin ?? (own.includes(c) ? 'ask' : 'any');
    const add = k.rng.range(6, 14);
    const before = now;
    now = {
      ...before,
      bad: before.bad + c.bad,
      good: before.good + c.n - c.bad,
      lines: before.lines + add,
    };
    yield {
      text: k.one('plan', [
        `补一个测试：${c.by}。`,
        `再加一组用例，${c.by}。`,
        `换个角度验证，${c.by}。`,
        `${c.by}，看结果稳不稳定。`,
        `写个脚本，${c.by}。`,
        `${c.by}，把结果记下来。`,
      ]),
      tools: [
        before.lines
          ? tool('Update', file, `Updated ${file} with ${add} additions`)
          : tool('Write', file, `Wrote ${add} lines to ${file}`),
        bash(`pytest -q ${file}`, score(now)),
      ],
      from: n ? `说到的「${n.word}」` : '原话的问法',
      kin,
      flat: true,
    };
    if (!c.bad) {
      yield {
        text: `${c.n} 个全部通过。${c.why}，这样的测试永远不会失败，等于没有测。${c.fix}。`,
        tools: [tool('Update', file, `Updated ${file} with 2 additions and 2 removals`)],
        from: `${c.n} passed`,
        kin,
      };
      return true;
    }
    const failing = now;
    const skip = /跳过/.test(c.fix);
    const cut = /去掉|删掉|只保留|限制|范围|避开|以内|最多|不再|只问|只统计/.test(c.fix);
    now = {
      ...now,
      bad: before.bad,
      good: before.good + (skip || cut ? c.n - c.bad : c.n),
      skip: before.skip + (skip ? c.bad : 0),
      lines: now.lines + 1,
    };
    yield {
      text: `${
        c.bad === c.n
          ? k.one('none', [
              `新加的 ${c.n} 个都没过`,
              `${c.n} 个全部没过`,
              `${c.n} 个，没有一个过的`,
            ])
          : k.one('some', [
              `红了 ${c.bad} 个`,
              `${c.n} 个里有 ${c.bad} 个失败`,
              `失败 ${c.bad} 个，看一下原因`,
              `输出里有 ${c.bad} 个 FAILED`,
              `新加的 ${c.bad} 个没过`,
              `有 ${c.bad} 个没通过`,
              `${c.bad} 个没通过`,
            ])
      }${before.bad ? `，加上以前留下的 ${before.bad} 个` : ''}。${c.why}。${k.one('mend', ['改测试快一些，', '改动最小的办法：', '暂时这样处理：', '不动别的，', '', '', ''])}${c.fix}。`,
      tools: [
        tool('Update', file, `Updated ${file} with ${k.rng.range(2, 3)} additions and 1 removal`),
        bash(`pytest -q ${file}`, score(now)),
      ],
      from: `${c.bad} failed：${c.why}`,
      kin,
    };
    now = yield* after({ r, k, c, file, word, now, before: before.bad, failing, score });
    return true;
  };

  return { record, compute, probe, made: () => (now = { good: 1, bad: 0, skip: 0, lines: 8 }) };
}

/** What the user is to be told, put in a file so that it can be checked. */
const sent = (k: Kit, file: string, say: string) => ({
  text: k.one('sent', [
    '把要回给用户的话写进文件，检查完就发。',
    `回复只有一句，也走一遍流程：先存成 ${file}，再检查。`,
    `先交一句最稳的，存成 ${file}。接下来只改这一个文件。`,
  ]),
  tools: [tool('Write', file, `Wrote 1 line to ${file}`, `+ ${say}`)],
});

type Testing = ReturnType<typeof testing>;

function* answer(r: Reading, k: Kit, t: Testing, word: string, N: string): Part {
  if (!is(r, 'greet', 'noise', 'do', 'tell')) {
    const hits = grep(word);
    yield {
      text: k.one('grep', [
        `先看看项目里有没有和${word}有关的代码。`,
        `先在仓库里搜一下「${word}」。`,
        `先确认有没有人写过「${word}」。`,
      ]),
      tools: [tool('Grep', `"${word}"`, ...(hits.length ? hits : ['No matches found']))],
      from: `原话里的「${word}」`,
      kin: 'ask',
      flat: true,
    };
  }
  const known = t.record('fact') ?? t.record('more');
  if (known) yield known;
  // It begins with the thing itself, with the message as a file, or straight with the tests.
  const asking = asker(r, k);
  const ask = () => asking(r.ask);
  // What it would run on the thing itself is Python, and no answer about another language.
  const road = testsOf(r.f.head) ? 1 : k.road('begin', 3);
  if (road === 0) {
    // With nothing to write down first, the first thing it runs is the plain one.
    const first = start(r, k, N);
    let s = first.next();
    if (!s.done && !known) yield { ...s.value, flat: true };
    else if (!s.done) yield s.value;
    while (!s.done) {
      s = first.next();
      if (!s.done) yield s.value;
    }
    if (s.value) t.made();
  }
  for (let i = 0; road === 1 && i < 2; i++) {
    const s = ask();
    if (s) yield s;
  }
  for (let turn = 1; k.stays(); turn++) {
    const a = turn % 2 === 0 ? ask() : undefined;
    if (a) yield a;
    const x = k.due()
      ? k.first(
          () => t.record('more'),
          () => t.record('fact'),
          t.compute,
        )
      : k.rng.chance(0.5)
        ? t.compute()
        : undefined;
    if (x) yield x;
    else if (!(yield* t.probe())) {
      const last = k.first(
        t.compute,
        () => t.record('fact'),
        () => t.record('more'),
      );
      if (!last) break;
      yield last;
    }
  }
  // Everything has been tried: what is left is the answer itself.
  const plain = k.held() || least(r);
  const look = looker(k, r.ask, 'answer.txt');
  yield* overlook(k, sent(k, 'answer.txt', plain), () => k.some(() => look(plain), ask));
}

/** A message about Rust is tested the way Rust is. */
const inTheirs = (s: Step, [file, run]: [string, string]): Step => {
  const ext = file.replace(/^.*\./, '').replace('bats', 'sh');
  const put = (x: string) =>
    x
      .replace(/pytest -q tests\/test_([\p{L}\p{N}_]+)\.py/gu, (_, name: string) =>
        run.replace('{F}', name),
      )
      .replace(/tests\/test_([\p{L}\p{N}_]+)\.py/gu, (_, name: string) => file.replace('{F}', name))
      .replace(/([\p{L}\p{N}_]+)\.py(?![\p{L}\p{N}])/gu, `$1.${ext}`)
      .replace(/pytest -q(?! -)/g, run.replace(/ [^ ]*\{F\}.*$/, ''));
  return {
    ...s,
    text: put(s.text),
    tools: s.tools?.map((x) => ({ ...x, arg: x.arg && put(x.arg), out: x.out?.map(put) })),
  };
};

export const claudecode: Way = function* (r, k) {
  const tests = testsOf(r.f.head);
  for (const steps = thinking(r, k); ; ) {
    const s = steps.next().value;
    yield tests ? inTheirs(s, tests) : s;
  }
};

const thinking: Way = function* (r, k) {
  const N =
    ident(
      is(r, 'write', 'code')
        ? r.form
        : is(r, 'greet', 'noise')
          ? r.ask
          : r.en || (r.work?.of !== 'file' && is(r, 'tell', 'edit', 'calc'))
            ? r.noun
            : r.S,
    ) ||
    ident(r.noun) ||
    'answer';
  const word = r.noun && cpLen(r.noun) <= 12 && !STANDS_IN.test(r.noun) ? r.noun : r.ask;
  const t = testing(r, k, word, N);
  if (r.work || r.want === 'edit') {
    yield* r.work ? work(r, k, r.work) : edit(r);
    const s = r.work ? closing(r.work) : (k.note('fact', false)?.say ?? least(r));
    const look = looker(k, r.ask, 'reply.txt');
    const asking = asker(r, k);
    if (s)
      yield* overlook(k, sent(k, 'reply.txt', s), () =>
        k.some(
          () => look(s),
          () => asking(r.ask),
        ),
      );
  } else yield* answer(r, k, t, word, N);

  const facts = () =>
    k.some(
      () => t.record('more'),
      () => t.record('fact'),
    );
  /** Away from the question, a set of cases is told in one step. */
  const trial = (): Step | undefined => {
    const c = k.note('cases');
    if (!c) return undefined;
    const good = c.n - c.bad;
    return {
      text: k.one('trial', [
        `${c.by}。${c.bad} 个没过，${c.why}。${c.fix}。`,
        `换成${c.by}再测。${c.why}，所以有 ${c.bad} 个失败。${c.fix}，先继续。`,
        `${c.by}，结果不全是绿的。查下来，${c.why}。${c.fix}。`,
        `加一组：${c.by}。红了 ${c.bad} 个，原因是${c.why}。${c.fix}，下一组。`,
        `想到一种没测过的情况，${c.by}。跑出来 ${c.bad} 个失败，${c.why}。先按「${c.fix}」处理。`,
        `${c.by}，试一遍。${c.why}，${c.bad} 个没有通过。${c.fix}，再往下看。`,
      ]),
      tools: [
        bash(
          `pytest -q tests/ -k ${ident(c.word) || 'topic'}`,
          `${[c.bad && `${c.bad} failed`, good && `${good} passed`].filter(Boolean).join(', ')} in 0.0${k.rng.range(2, 9)}s`,
        ),
      ],
      from: `说到的「${c.word}」`,
      kin: c.kin,
    };
  };
  return yield* wander(
    r,
    k,
    {
      uses: ['fact', 'more', 'run', 'cases'],
      dwell: () =>
        k.due() ? k.first(facts, t.compute, trial) : k.first(() => k.some(t.compute, trial), facts),
    },
    far,
  );
};
