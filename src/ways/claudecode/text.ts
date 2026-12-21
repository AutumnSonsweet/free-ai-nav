// Claude Code with a text to hand over: it is a file, so it has a diff, a length and a test.
import { cpLen } from '../../engine/text.ts';
import type { Kit, Part, Step } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Reading } from '../read.ts';
import type { Goods } from '../work/piece.ts';
import { asker } from './asks.ts';
import { givens, plans } from './given.ts';
import { bash, tool } from './tools.ts';

type Told = [text: string, ...tools: NonNullable<Step['tools']>];
type At = { file: string; ask: string; k: Kit };

const LOOKS: ((at: At) => Look<Told>)[] = [
  ({ file }) =>
    ({ n }, _w, t) => [
      `数一下长度，${n} 个字，加上标点和换行是 ${cpLen(t) + 1}。把这个数写进测试，以后谁改长了就报错。`,
      bash(`wc -m ${file}`, `${cpLen(t) + 1} ${file}`),
    ],
  ({ file, ask }) =>
    (_p, w) => [
      ask.includes(w)
        ? `「${w}」是从原话里照抄的，原话里有，文件里也有，对得上。`
        : `「${w}」在原话里搜不到，是写的时候加进去的。加进去的东西要在提交说明里写一句理由，理由还没有想好。`,
      bash(
        `grep -c "${w}" question.txt ${file}`,
        `question.txt:${ask.includes(w) ? 1 : 0}`,
        `${file}:1`,
      ),
    ],
  ({ file }) =>
    (_p, w) => [
      `拼写检查不认识「${w}」。它是按英文词典查的，中文一个都不认识。把这一行加进忽略列表。`,
      bash(`python3 spell.py ${file}`, `${file}:1: ${w} ==> ???`),
      tool('Update', '.spellignore', 'Updated .spellignore with 1 addition', `+ ${w}`),
    ],
  ({ file }) =>
    (_p, w) => [
      `加两条测试：必须出现「${w}」；不能只有「${w}」。两条都通过，通过得太快，像没有真的在测。`,
      tool('Update', 'tests/test_text.py', 'Updated tests/test_text.py with 6 additions'),
      bash(`pytest -q tests/test_text.py`, `2 passed in 0.02s`),
      bash(`grep -o "${w}" ${file} | head -1`, w),
    ],
  ({ file }) =>
    () => [
      '看一眼差异。改动是 1 行，提交说明写了 4 行。说明比改动长，把说明也放进差异里看，就是 5 行。',
      bash('git diff --stat', ` ${file} | 2 +-`, ' 1 file changed, 1 insertion(+), 1 deletion(-)'),
    ],
  ({ file }) =>
    () => [
      '文件末尾没有换行符，补上。内容没有变，差异里多了一行。',
      tool('Update', file, `Updated ${file} with 1 addition`),
      bash(`tail -c 1 ${file} | xxd -p`, '0a'),
    ],
  ({ k }) =>
    ({ clauses }) => [
      `派一个子代理来读，不给它看原话。它说看得懂，又问「${clauses.at(-1)}」是对谁说的。这个问题我也想问。`,
      {
        name: 'Task',
        arg: '读一遍成稿',
        out: [
          `Done (${k.rng.range(2, 6)} tool uses · ${k.rng.range(9, 24)}.${k.rng.int(10)}k tokens · ${k.rng.range(18, 52)}s)`,
        ],
      },
    ],
  ({ file }) =>
    ({ clauses: [a, b] }) =>
      a && b
        ? [
            `换个顺序试一次，「${b}」放前面。测试照样通过，因为测试只查有没有，不查先后。换回去。`,
            bash('pytest -q', '3 passed in 0.02s'),
            bash(`git checkout ${file}`, 'Updated 1 path from the index'),
          ]
        : undefined,
  ({ file }) =>
    () => [
      '改之前先备份。现在有两份一样的，差异是空的，要删的话不知道该删哪一份。',
      bash(`cp ${file} ${file}.bak && diff ${file} ${file}.bak | wc -l`, '0'),
    ],
  () =>
    ({ clauses }) => [
      `在终端里打出来看一眼，「${clauses[0]}」，没有乱码，没有报错。终端对什么都不报错，这一条不能算验证。`,
      bash(`echo "${clauses[0]}"`, clauses[0] as string),
    ],
  ({ file }) =>
    ({ top: [c, n] }) =>
      n > 1
        ? [
            `查一下重复，「${c}」出现了 ${n} 次。代码里重复 ${n} 次就该抽成常量，文字不行，抽出来就没法念了。`,
            bash(`grep -o "${c}" ${file} | wc -l`, `${n}`),
          ]
        : undefined,
  ({ file, k }) =>
    (_p, _w, t) => [
      '查一下这一行是谁写的。还没有提交，作者那一栏是空的，也就是说现在还可以不承认。',
      bash(
        `git blame ${file}`,
        `00000000 (Not Committed Yet ${day(k.now())} ${k.hm()}:07 +0800 1) ${t}`,
      ),
    ],
  ({ file }) =>
    ({ commas }, _w, t) =>
      commas
        ? [
            '去掉标点再读一遍。字都在，意思也在，只是不知道在哪里停。标点不能算多余，文件不动。',
            bash(`sed 's/[，。；：？！、]//g' ${file}`, t.replace(/[，。；：？！、]/g, '')),
          ]
        : undefined,
  ({ file }) =>
    () => [
      '把它挪走，看看没有它是什么样。报错了，说明它是有用的。挪回来，这是目前唯一一条证明它有用的记录。',
      bash(`mv ${file} /tmp/ && cat ${file}`, `cat: ${file}: No such file or directory`),
      bash(`mv /tmp/${file} .`, '(No output)'),
    ],
  ({ file }) =>
    (_p, _w, t) =>
      /^\p{Script=Han}/u.test(t)
        ? [
            `检查开头有没有看不见的字符。前三个字节合起来就是「${[...t][0]}」，前面什么都没有。看得见的问题都已经看过了，所以才来查看不见的。`,
            bash(`head -c 3 ${file} | xxd -p`, hex([...t][0] as string)),
          ]
        : undefined,
  () => () => [
    '连跑三次，三次一样。一样说明稳定，也说明后两次不用跑。后两次已经跑完了。',
    bash('for i in 1 2 3; do pytest -q | tail -1; done', ...Array(3).fill('3 passed in 0.02s')),
  ],
  ({ file }) =>
    (_p, w, t) => [
      `搜一下「${w}」在第几行，第 1 行。整个文件只有 1 行，搜什么都在第 1 行，这条记录以后用不上。`,
      bash(`grep -n "${w}" ${file}`, `1:${t}`),
    ],
  ({ file }) =>
    () => [
      'README 里要写怎么用，用法是读一遍。写完一看，说明比文件长，说明也要有人检查。',
      tool('Update', 'README.md', 'Updated README.md with 3 additions', `+ cat ${file}`),
    ],
  () => () => [
    '先打一个标签，改坏了能回来。版本号用 v0.0.1，意思是还不能算数。要发给用户的东西不能写「还不能算数」，标签的事不告诉他。',
    bash('git tag v0.0.1 && git tag', 'v0.0.1'),
  ],
  ({ file }) =>
    () => [
      '查一下行尾有没有多余的空格，没有。不会有人去看行尾，可是既然查过了，就在提交说明里写一句。说明的行尾有一个空格。',
      bash(`grep -c " $" ${file}`, '0'),
    ],
];

const day = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
const hex = (c: string) =>
  [...new TextEncoder().encode(c)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Looks over a text it has, a way of looking once each. */
export const looker = (k: Kit, ask: string, file: string) =>
  looking(
    k,
    LOOKS.map((x) => x({ file, ask, k })),
    ([text, ...tools]) => ({ text, tools }),
  );

const longest = (names: string[]) => names.reduce((a, b) => (b.length > a.length ? b : a), '');

/** What can be done with a handful of names besides picking one. */
const sifts = (names: string[]): [string, NonNullable<Step['tools']>[number]][] => [
  [
    `几个名字都写过了，放进一个文件里排序。排第一的是「${[...names].sort()[0]}」，理由是编码小。这个理由不能跟用户说。`,
    bash('sort names.txt', ...[...names].sort()),
  ],
  [
    `随机抽一个，抽到「${names.at(-1)}」。再抽一次，想看看它是不是真的想要这个。`,
    bash('shuf -n 1 names.txt', names.at(-1) as string),
  ],
  [
    `查一下重名。文件里 ${names.length} 个名字，没有重复的。文件外面的没法查。`,
    bash('sort names.txt | uniq -d | wc -l', '0'),
  ],
  [
    `给每个名字开一个分支，方便以后切换。分支本身也要起名，先用数字，从 1 到 ${names.length}。`,
    bash('git branch | wc -l', String(names.length + 1)),
  ],
  [
    `把「${names[0]}」和「${names[1]}」合并试一下，冲突 1 处。两边都留的话是「${names[0]}${names[1]}」，念着像两个。放弃合并。`,
    bash('git merge 2', 'CONFLICT (content): Merge conflict in name.txt'),
  ],
  [
    `量一下长度，最长的是「${longest(names)}」，${longest(names).length} 个字。输入框一般放得下，一般是多长，没有查到。`,
    bash(
      "awk '{ print length, $0 }' names.txt | sort -rn | head -1",
      `${longest(names).length} ${longest(names)}`,
    ),
  ],
];

/** What there is to say when a version that was dropped comes back. */
const SIDE = [
  '翻一下历史，前面有一版被退掉了。现在看，退掉它的理由也适用于现在这一版。',
  '把旧的一版捡回来和现在的比，差异是 1 行，选哪一边，git 不管。',
  '旧的一版还在暂存区里，忘了清。既然还在，就当第二方案留着。',
];

export function* text(r: Reading, k: Kit, x: Goods): Part {
  const { given: g } = x;
  const named = /名字/.test(x.form);
  const goes = k.turned(x.goes, named ? x.goes.length : 4);
  let now = goes.shift();
  if (!now) return;
  const file = g ? 'after.txt' : named ? 'name.txt' : 'draft.txt';
  const look = looker(k, r.ask, file);
  const ask = asker(r, k);
  const before = g ? givens(k, g, now.text) : plans(k, x);
  const of = g?.text ?? x.form;
  yield g
    ? {
        text: k.one('open', [
          `先把原句存下来，改坏了能找回来。原句是一句${g.act}的话，目标是${g.tone || '换个说法'}。`,
          `按重构来做：行为不变，只改写法。原句是${g.act}，先固定下来再动。`,
          `要改的只有一行，先读进来。改成${g.tone || '别的说法'}，意思不能变，这一条没有测试。`,
        ]),
        tools: [
          tool('Write', 'before.txt', 'Wrote 1 line to before.txt'),
          bash('cat before.txt', g.text),
        ],
        from: '原话里引的那句',
        kin: 'ask',
        flat: true,
      }
    : x.lost
      ? {
          text: `没有未提交的改动，也没有新文件，${x.lost}没有发过来。先把回给用户的话写进文件。`,
          tools: [bash('git status -s', '(No output)')],
          from: '原话',
          kin: 'ask',
          flat: true,
        }
      : {
          text: `${k.one('open', [`要交付的是${x.form}，一个文件就够。`, `任务是${x.form}，不涉及代码，流程照旧。`, `${x.form}，先想怎么验收，再想怎么写。`])}${x.slots.length ? k.one('slots', [`先写测试：成品里必须有${x.slots.map((s) => `「${s}」`).join('和')}。`, `原话里的${x.slots.map((s) => `「${s}」`).join('和')}写成断言，少一个就算失败。`]) : k.one('bare', ['原话没有给具体内容，测试先写一条：文件不能是空的。', '没有给内容，能测的只有长度，先要求大于 0。', '测试先写一条：文件不能是空的。'])}`,
          tools: [
            tool(
              'Write',
              'tests/test_text.py',
              `Wrote ${4 + x.slots.length * 2} lines to tests/test_text.py`,
            ),
          ],
          from: '原话',
          kin: 'ask',
          flat: true,
        };
  yield {
    text: `${named ? `先写「${now.text}」，` : g ? `${now.how}。` : '写好了，'}${k.one('ready', ['测试通过，可以提交。', '一次就绿了，准备提交。', '跑了一遍，没有失败的，到这里应该就结束了。'])}`,
    tools: [
      tool('Write', file, `Wrote 1 line to ${file}`, `+ ${now.text}`),
      bash('pytest -q', `${Math.max(1, x.slots.length)} passed in 0.02s`),
    ],
    from: g ? `「${g.text}」` : '原话要的东西',
    kin: 'draft',
    flat: true,
  };
  // It begins with the file, with the message as a file, or with the checks.
  const road = k.road('text', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? ask(r.ask) : (before(of) ?? ask(r.ask));
    if (s) yield s;
  }
  if (g && road < 2) {
    const s = before(of);
    if (s) yield s;
  }
  let round = 0;
  while (k.stays()) {
    const next = goes.shift();
    if (now.flaw) {
      round++;
      yield {
        text: `${named ? `「${now.on}」：` : k.one('found', [`检查停在「${now.on}」。`, `再跑一遍，「${now.on}」没过。`, `有一条警告，指着「${now.on}」。`, `自查清单第 1 条就是「${now.on}」。`, `评审留了一条意见，在「${now.on}」上。`, `「${now.on}」这里要改。`, `重读一遍，「${now.on}」有问题。`, `「${now.on}」没有过人工检查。`])}${now.flaw}。${next ? (named ? k.one('next', [`换成「${next.text}」，重跑。`, `改成「${next.text}」。`, `下一个，「${next.text}」。`]) : k.one('next', ['按意见改，再交一次。', '替换掉，看差异。', '这一行不要了，重来。', '改掉，重跑。', '换一版。', '重写这一行。', '先改再说。'])) : k.one('none', ['没有别的写法可以换，记进 TODO，状态写「以后再说」。', '备选都用完了。先记一条待办，负责人写自己，日期空着。', '改不动了，往 TODO 里加一行。这个文件只会变长。', '这一处先不修，记下来，理由写「已知」。'])}`,
        tools: next
          ? [
              tool(
                'Update',
                file,
                `Updated ${file} with 1 addition and 1 removal`,
                `- ${now.text}`,
                `+ ${next.text}`,
              ),
            ]
          : [tool('Update', 'TODO.md', 'Updated TODO.md with 1 addition', `+ - [ ] ${now.on}`)],
        from: `第 ${round} 版里的「${now.on}」`,
        kin: 'draft',
      };
      now = next ?? { ...now, flaw: '' };
    }
    const written = now.text;
    const step = k.some(
      () => (named ? undefined : look(written)),
      () => ask(r.ask),
      () => before(of),
    );
    if (step) yield step;
    const c = named ? undefined : k.note('cases');
    if (c && (k.rng.chance(0.5) || !step))
      yield {
        text: `加一组检查：${c.by}。${c.bad ? `${c.bad} 个没过，` : ''}${c.why}。${c.fix}。`,
        tools: [
          bash(
            'pytest -q tests/test_text.py',
            `${[c.bad && `${c.bad} failed`, c.n - c.bad && `${c.n - c.bad} passed`].filter(Boolean).join(', ')} in 0.03s`,
          ),
        ],
        from: `${file} 的内容`,
        kin: c.kin,
      };
    else if (!step && !next) {
      const t = named ? k.fresh('sift', sifts(x.goes.map((y) => y.text))) : undefined;
      if (t) {
        yield { text: t[0], tools: [t[1]], from: '试过的几个名字', kin: 'draft' };
        continue;
      }
      const side = k.fresh('side', SIDE);
      const back = k.fresh(
        'back',
        x.goes.map((y) => y.text),
      );
      if (!side || !back) return;
      yield {
        text: side,
        tools: [bash(`git log -p ${file} | grep "^+" | tail -1`, `+ ${back}`)],
        from: '前面写过的一版',
        kin: 'draft',
      };
    }
  }
}
