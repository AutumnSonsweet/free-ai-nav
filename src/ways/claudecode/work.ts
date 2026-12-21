// Claude Code, when there really is something to do: it does it, as it does everything, and the
// checks it runs afterwards find something each time. Files, lines and output are the project's.
import type { Kit, Part, Step, Tool } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Site } from '../work/file.ts';
import { grep } from '../work/file.ts';
import type { Work } from '../work/index.ts';
import { goesIn, madeOf, type Snippet } from '../work/snippet.ts';
import type { Solved } from '../work/solved.ts';
import { text } from './text.ts';
import { bash, py, tool } from './tools.ts';

const on = (text: string, from: string, tools?: Tool[], flat = false): Step => ({
  text,
  from,
  tools,
  kin: 'topic',
  flat,
});
const flat = (text: string, from: string, tools?: Tool[]) => on(text, from, tools, true);
const took = (k: Kit) => `0.0${k.rng.range(2, 8)}s`;
const task = (k: Kit, what: string) => {
  const n = k.rng.range(3, 8);
  return tool(
    'Task',
    what,
    `Done (${n} tool uses · ${(n * 2.4 + k.rng.int(30) / 10 + 3).toFixed(1)}k tokens · ${n * 5 + k.rng.range(2, 12)}s)`,
  );
};
const nth = (h: string) => `${h.split(':')[0]} 第 ${h.split(':')[1]} 行`;
const body = (h: string) => h.split(':').slice(2).join(':').trim();

function* sum(_r: Reading, k: Kit, x: Solved): Part {
  yield flat(
    k.one('calc', ['直接算。', '不用写代码，命令行里算一次。', '先算出来，再看要不要写成脚本。']),
    `原话里的数：${x.shown}`,
    [py(`print(${x.code})`, x.out)],
  );
  yield flat(
    `${x.out === x.answer ? `结果是 ${x.answer}` : `${x.out}，换成题目问的就是${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}`}。${k.one('script', ['写成脚本，以后换数字不用重算。', '存成脚本，方便写测试。', '只算一次不算数，固定成脚本再验。'])}`,
    x.out,
    [
      tool('Write', 'solve.py', `Wrote ${x.slips.length + 4} lines to solve.py`),
      bash('python3 solve.py', x.answer),
    ],
  );
  let pass = 1;
  for (const [i, s] of [...x.slips].reverse().entries()) {
    if (i === 0)
      yield flat(
        k.one('pin', [
          `补一个测试，把 ${x.answer} 固定下来。`,
          `断言就一条，等于 ${x.answer}。`,
          `测试先写 ${x.answer}，以后谁改错了会报。`,
        ]),
        `得数 ${x.answer}`,
        [
          tool('Write', 'tests/test_solve.py', 'Wrote 5 lines to tests/test_solve.py'),
          bash('pytest -q tests/test_solve.py', `${pass} passed in ${took(k)}`),
        ],
      );
    yield on(
      k.one('probe', [
        `测试通过了，只测了一种情况。再查一下「${s.on}」。`,
        `「${s.on}」还没有测，单独跑一次。`,
        `换「${s.on}」来验。`,
        `脚本里没有处理「${s.on}」，先看它是什么结果。`,
        `绿得太快，加一条「${s.on}」。`,
        `查一个边界：「${s.on}」。`,
        `「${s.on}」算不算在内，脚本没有说，跑一下。`,
      ]),
      `${x.answer}：${s.on}`,
      [py(`print(${s.code})`, s.out)],
    );
    pass += 1;
    const widen = tool(
      'Update',
      'tests/test_solve.py',
      'Updated tests/test_solve.py with 4 additions',
    );
    const rerun = bash('pytest -q tests/test_solve.py', `${pass} passed in ${took(k)}`);
    yield on(
      k.one('widen', [
        `输出是 ${s.out}，脚本没有错，是断言写得太窄。把这一种也写进去，断言一共 ${pass} 条，都能通过，可是它们说的不是同一个答案。`,
        `${s.out} 和 ${x.answer} 要不要一起返回，题目没有规定。先加一个参数，默认关着，把决定留给调用的人。调用的人是我。`,
        `得到 ${s.out}。${s.open}。先写成注释放在测试上面，注释比测试长。`,
        `${s.out}，也说得通。给它单独写一条，名字叫「${s.on}」。以后这条失败了，看名字就知道不是算错，是题目变了。`,
        `打印出来是 ${s.out}，和 ${x.answer} 不冲突，两条断言可以都留着。都留着，看的人会问以哪一条为准。`,
        `结果 ${s.out}。脚本不用改，改的是说明：在第一行写上算的是哪一种。写完，说明成了脚本里最长的一行。`,
        `${s.out}。这个数是对的，只是没有人问。删掉可惜，先放在测试里，测试里可以放没有人问的东西。`,
      ]),
      `${s.on} 的输出 ${s.out}`,
      [widen, rerun],
    );
  }
  const road = k.road('sum end', 3);
  if (road === 1) {
    yield flat('算完了，看一眼改动再收尾。', 'solve.py', [bash('git diff --stat', '(No output)')]);
    yield on(
      `差异是空的，新文件没有加进版本控制，git 看不见它。算了这么久，在 git 看来什么都没有发生。先加进去，提交说明写「${x.name}」。`,
      'git diff 没有输出',
      [
        bash(
          'git add solve.py tests/test_solve.py && git status -s',
          'A  solve.py',
          'A  tests/test_solve.py',
        ),
      ],
    );
    return;
  }
  if (road === 2) {
    yield on(
      `脚本 ${x.slips.length + 4} 行，测试比脚本长，答案是一个数。交付的时候给哪个，用户要的是数。只给数，前面这些就没有地方放。先放进一个文件夹，文件夹的名字用${x.name}。`,
      `${pass} passed`,
      [bash('wc -l solve.py', `${x.slips.length + 4} solve.py`)],
    );
    yield on(
      `再从头读一遍题目，看列的式子对不对：${x.shown}。对的。式子是第一步就列好的，后面的步骤都没有动过它。`,
      x.shown,
      [py(`print(${x.code})`, x.out)],
    );
    return;
  }
  yield on('派一个没有看过题目的子代理，只给它代码，看它能不能说出原题。', 'solve.py', [
    task(k, '看代码还原题目'),
  ]);
  yield on(
    `子代理还原出来的题目比原题长，多了 ${x.slips.length} 个条件，都是我加的。按它写的题目，答案也是${/^\d/.test(x.answer) ? ' ' : ''}${x.answer}。先把参数删掉，重新从题目开始读。`,
    '子代理写的题目',
    [
      bash(
        'git checkout solve.py',
        "error: pathspec 'solve.py' did not match any file(s) known to git",
      ),
    ],
  );
}

/** The line that puts something new into a file: 登录按钮 is a button that says 登录. */
function added(file: string, what: string): string {
  const says = what.replace(/(?:按钮|链接|输入框|搜索框|标题)$/, '') || what;
  if (/\.py$/.test(file)) return `# ${what}`;
  if (/\.css$/.test(file)) return `/* ${what} */`;
  if (!/\.html$/.test(file)) return what;
  if (/按钮$/.test(what)) return `  <button>${says}</button>`;
  if (/链接$/.test(what)) return `  <a href="/">${says}</a>`;
  if (/框$/.test(what)) return `  <input placeholder="${says}">`;
  return /标题$/.test(what) ? `  <h2>${says}</h2>` : `  <p>${what}</p>`;
}

function* code(r: Reading, k: Kit, x: Snippet): Part {
  const [ext] = madeOf(x);
  const f = `${x.file}.${ext}`;
  const [t, run] = x.test ?? [`tests/test_${x.file}.py`, `pytest -q tests/test_${x.file}.py`];
  const hits = grep(x.fn);
  yield flat(
    k.one('grep', [
      `先看项目里有没有现成的 ${x.fn}。`,
      `搜一下 ${x.fn}，有的话直接用，不重复写。`,
      `动手之前先确认没有人写过 ${x.fn}。`,
    ]),
    `原话要的是${x.name}`,
    [tool('Grep', `"${x.fn}"`, ...(hits.length ? hits : ['No matches found']))],
  );
  yield flat(
    `${k.one('new', ['没有，新建一个。', '搜不到，那就写。', '没有重名的，放心用这个名字。'])}${x.idea}。`,
    '没有搜到现成的代码',
    [tool('Write', f, `Wrote ${x.lines.length} lines to ${f}`, ...x.lines.map((l) => `+ ${l}`))],
  );
  yield flat(
    k.one('tests', [
      `写测试，先放 ${x.good.length} 个例子。`,
      `补测试。${x.good.length} 个例子，都是一看就知道答案的。`,
      `先用 ${x.good.length} 个例子固定住现在的行为，再往下查。`,
    ]),
    f,
    [
      tool(
        'Write',
        t,
        `Wrote ${x.good.length * 2 + 3} lines to ${t}`,
        ...x.good.map(([i, o]) => `+ ${x.fn}(${i}) == ${o}`),
      ),
      bash(run, `${x.good.length} passed in ${took(k)}`),
    ],
  );
  let n = x.good.length;
  for (const [i, trap] of x.traps.entries()) {
    const open = /待定/.test(trap.want) || trap.got === trap.want;
    n += 1;
    yield on(
      k.one('case', [
        `都通过了，例子太普通。加一个「${trap.on}」。`,
        `再补「${trap.on}」。`,
        `例子都是我挑的，挑的都是会过的。换「${trap.on}」。`,
        `「${trap.on}」没有人测过，先写测试，再看结果。`,
        `想一个会出错的输入：「${trap.on}」。`,
        `还缺「${trap.on}」，加上。`,
      ]),
      `${x.fn} 还没有测 ${trap.on}`,
      [
        tool(
          'Update',
          t,
          `Updated ${t} with 2 additions`,
          `+ ${x.fn}(${trap.input}) == ${trap.want}`,
        ),
        bash(
          run,
          ...(open
            ? [`${n} passed in ${took(k)}`]
            : [
                `E   ${/Error$/.test(trap.got) ? trap.got : `assert ${trap.got} == ${trap.want}`}`,
                `1 failed, ${n - 1} passed in ${took(k)}`,
              ]),
        ),
      ],
    );
    yield (i === 0 ? flat : on)(
      open
        ? `通过了，可是不知道该不该通过。${trap.why}，先这样写着，${trap.open}。`
        : `${trap.why}。${i === 0 ? k.one('mend', ['改这一行。', '只改出错的那一行。', '改完重跑。']) : `改完会带出另一件事：${trap.open}。先改。`}`,
      `${trap.on}：${trap.got}`,
      [
        tool(
          'Update',
          f,
          `Updated ${f} with 1 addition${goesIn(x, trap) ? '' : ' and 1 removal'}`,
          ...(goesIn(x, trap) ? [] : [`- ${trap.old}`]),
          `+ ${trap.fix}`,
        ),
        bash(run, `${n} passed in ${took(k)}`),
      ],
    );
    if (i === 0)
      yield on(
        `${k.one('green', [`${n} 个都通过了。`, `全绿，一共 ${n} 个。`, `这一版没有失败的，${n} 个例子都认。`])}${trap.open}，${k.one('todo', ['这一条先记在 TODO 里。', '写一行 TODO，日期先不填。', '测试管不到这个，留一行 TODO。'])}`,
        trap.fix.trim(),
        [bash(`grep -c TODO ${f}`, '1')],
      );
  }
  const road = ext === 'py' ? k.road('code end', 3) : 0;
  if (road === 1) {
    yield flat('跑一遍格式检查。', f, [bash(`ruff check ${f}`, 'All checks passed!')]);
    yield on(
      '格式没有问题。它查的是空格和引号，不查做的是不是用户要的。做的是不是用户要的，没有命令可以跑，只能回去看原话。',
      'All checks passed!',
    );
    yield on(
      `在文件开头写一段用法，写了 ${x.lines.length} 行，和代码一样长。用户要的是代码，这一半是我自己加的。删掉用法，又没有地方说明「${x.traps.at(-1)?.on}」该怎么算。`,
      `${x.lines.length} 行代码`,
      [tool('Update', f, `Updated ${f} with ${x.lines.length} additions`)],
    );
    return;
  }
  if (road === 2) {
    yield flat('功能做完了，再看一眼体积。', f, [
      bash(
        `wc -l ${f} ${t}`,
        `${x.lines.length} ${f}`,
        `${n * 2 + 3} ${t}`,
        `${x.lines.length + n * 2 + 3} total`,
      ),
    ]);
    yield on(
      `测试 ${n * 2 + 3} 行，代码 ${x.lines.length} 行。按行数算，我主要在写测试，顺便写了 ${x.fn}。提交说明的标题该写哪一个，两个都写就超过 50 个字符了。`,
      `${x.lines.length + n * 2 + 3} total`,
    );
    yield on(
      `换一台机器再跑一次才算数。手边没有别的机器，开一个新的虚拟环境代替。通过了，它和原来那个是同一台机器上的同一个 Python。`,
      '只在这台机器上跑过',
      [bash(`python3 -m venv .tmp && .tmp/bin/python -c "import ${x.file}"`, '(No output)')],
    );
    return;
  }
  yield on('测试是我写的，代码也是我写的，换一个没看过经过的子代理来复核。', t, [
    task(k, `复核 ${f}`),
  ]);
  yield on(
    `子代理说代码没有错，问为什么不用现成的库。查了一下，标准库里有没有${x.name}要看版本，为了这 ${x.lines.length} 行装一个库，${x.made ? '装库的说明' : 'requirements.txt '}会比 ${f} 先出问题。`,
    '子代理的意见',
    x.made ? [] : [bash('cat requirements.txt', 'flask==3.1.2', 'pytest==8.4.2')],
  );
  yield on(
    `那就保留自己写的。再想一下${x.name}这个需求：用户说的是${r.asked}，没有提过测试。把测试删掉，代码就没有人证明；留着，交给他的东西里有一大半他没有要。`,
    `${n} passed`,
  );
}

/** A change to a file that is there: read, change, look at the difference, test, have it checked. */
function* change(r: Reading, k: Kit, x: Site): Part {
  const only = r.conds.find((c) => /只|仅/.test(c));
  const drop = x.op === 'drop';
  const label = x.was === x.what ? `「${x.what}」` : x.what;
  yield flat(
    `${label}在第 ${x.at} 行，现在是 ${x.was}。${drop ? '删掉这一行。' : `改成 ${x.to}。`}`,
    `${x.file} 第 ${x.at} 行`,
    [
      tool(
        'Update',
        x.file,
        `Updated ${x.file} with ${drop ? '1 removal' : '1 addition and 1 removal'}`,
        `- ${x.old}`,
        ...(drop ? [] : [`+ ${x.now}`]),
      ),
    ],
  );
  yield flat('看一下差异，确认只动了这一行。', `改好的 ${x.file}`, [
    bash(
      'git diff --stat',
      ` ${x.file} | ${drop ? '1 -' : '2 +-'}`,
      ` 1 file changed, ${drop ? '' : '1 insertion(+), '}1 deletion(-)`,
    ),
  ]);
  if (!drop && only)
    yield on(
      `git 显示 2 处改动，删一行、加一行各算一次，实际只改了 1 行。用户写了「${only}」，他自己跑这条命令，看到的也是 2。先记下来。`,
      '2 +-',
    );
  const red = x.tests.some((l) => /failed/.test(l));
  yield flat('跑一遍测试。', '1 file changed', [bash('pytest -q', ...x.tests)]);
  if (red) {
    const t = x.file === 'utils.py' ? 'tests/test_utils.py' : 'tests/test_app.py';
    yield on(
      `测试没过，${t} 里写死了原来的样子。改文件是用户要的，改测试他没有提，可是不改测试就是红的。先改测试。`,
      x.tests[0] as string,
      [
        tool('Update', t, `Updated ${t} with 1 addition and 1 removal`),
        bash('pytest -q', '2 passed in 0.22s'),
      ],
    );
    yield on(
      `通过了。用户说的是 1 个文件，我改了 2 个。退回去，测试过不了；不退，改的比要求的多。把多改的单独列出来。`,
      '2 passed',
      [bash('git diff --stat | tail -1', ' 2 files changed, 2 insertions(+), 2 deletions(-)')],
    );
  } else if (/端口/.test(x.what) && !drop) {
    yield on(
      `通过了。不过两个测试都没有用到端口，写成几它们都会通过。启动一次，看它到底监听哪里。`,
      '2 passed',
      [bash('timeout 3 python app.py | tail -1', ` * Running on http://127.0.0.1:${x.to}`)],
    );
  } else
    yield on(
      `通过了。这两个测试一个看首页能不能打开，一个看打招呼，和第 ${x.at} 行没有关系。没有测试管着这一行，补一个。`,
      '2 passed',
      [
        tool(
          'Write',
          'tests/test_change.py',
          'Wrote 4 lines to tests/test_change.py',
          `+ assert ${JSON.stringify((x.now.trim() || x.to || x.was).slice(0, 40))} in text`.replace(
            'assert',
            drop ? 'assert not' : 'assert',
          ),
        ),
        bash('pytest -q', '3 passed in 0.24s'),
      ],
    );
  const other = x.others[0];
  if (other)
    yield on(`搜一下还有谁写着 ${x.was}。`, `原来的 ${x.was}`, [
      tool('Grep', `"${x.was}"`, ...x.others),
    ]);
  else
    yield flat(`搜一下还有谁写着 ${x.was}。`, `原来的 ${x.was}`, [
      tool('Grep', `"${x.was}"`, 'No matches found'),
    ]);
  yield on(
    other
      ? `${nth(other)}还是 ${body(other)}。${x.users[0] ? `程序读的是 ${x.file}，见 ${nth(x.users[0])}，那一处没有人读。` : ''}用户只提了 ${x.file}，先不动，让子代理看看。`
      : `没有了，改得很干净。干净到没有任何地方能说明它以前是 ${x.was}。让子代理看一遍。`,
    other ? nth(other) : 'No matches found',
    [task(k, `复核 ${x.file} 的改动`)],
  );
  yield on(
    other
      ? `子代理认为改动正确，另外问了一句：一处写着 ${x.to || '（没有）'}，一处写着 ${x.was}，以后的人该信哪一处。这个问题不在要求里，可是它是因为我改了才有的。先撤回。`
      : `子代理认为改动正确，问能不能说明为什么是 ${x.to || '删掉'}。我把用户的原话给它看，它说原话里也没有写。先撤回，重新读一遍要求。`,
    '子代理的问题',
    [bash(`git checkout ${x.file}`, 'Updated 1 path from the index')],
  );
  yield flat(`回到改之前，从读文件重新开始。`, `撤回以后的 ${x.file}`, [
    tool('Read', x.file, `Read ${x.lines.length} lines`),
  ]);
  yield on(
    `第 ${x.at} 行还是 ${x.old.trim()}。这次先写测试再改，测试里要写明改成什么、别处不变。别处一共 ${x.lines.length - 1} 行，逐行写进去。`,
    `${x.file} 第 ${x.at} 行`,
    [
      tool(
        'Write',
        'tests/test_rest.py',
        `Wrote ${x.lines.length + 4} lines to tests/test_rest.py`,
      ),
      bash('pytest -q tests/test_rest.py', `1 failed, ${x.lines.length - 1} passed in ${took(k)}`),
    ],
  );
  yield on(
    `没过的是要改的那一行，符合预期。再改一次，这个失败就会变成通过。现在停在这里，它也是对的：要求还没有完成，测试如实报了出来。`,
    '1 failed',
  );
}

function* file(r: Reading, k: Kit, x: Site): Part {
  if (!x.exists) {
    const ext = (r.file || x.file).split('.').pop();
    yield flat(`先读 ${r.file || x.file}。`, `原话里的 ${r.file || x.file}`, [
      tool('Read', r.file || x.file, 'File does not exist.'),
    ]);
    yield flat('可能在别的目录里，按名字找一遍。', 'File does not exist.', [
      tool('Glob', `**/*.${ext}`, ...(x.near.endsWith(`.${ext}`) ? [x.near] : ['No files found'])),
    ]);
    yield on(
      x.near.endsWith(`.${ext}`)
        ? `后缀一样的只有 ${x.near}，名字对不上。直接改它，可能改错文件；不改，这次就什么都没有做。先建一个 ${r.file || x.file}，内容按用户说的写。`
        : `整个项目里没有 .${ext} 文件。先按用户说的建一个 ${r.file || x.file}，免得下一步还是找不到。`,
      `${x.near}`,
      [tool('Write', r.file || x.file, `Wrote 1 line to ${r.file || x.file}`)],
    );
    yield on(
      x.op === 'swap'
        ? `第一版写的是${x.what}，再按要求改成 ${x.to}。`
        : `文件有了，再按要求动手：${r.act || r.ask}。`,
      `新建的 ${r.file || x.file}`,
      [
        tool(
          'Update',
          r.file || x.file,
          `Updated ${r.file || x.file} with 1 addition and 1 removal`,
          ...(x.op === 'swap' ? [`- ${x.what}`, `+ ${x.to}`] : []),
        ),
        bash('git status -s', `?? ${r.file || x.file}`),
      ],
    );
    yield on(
      `要求完成了，用户要的改动在这个文件里都能看到。只是文件是我建的，要改的地方也是我先写错再改对的。用户那边还有一个真的 ${r.file || x.file}，它没有变。`,
      `?? ${r.file || x.file}`,
    );
    return;
  }
  if (x.via) {
    yield flat(`先读 ${r.file || x.file}。`, `原话里的 ${r.file || x.file}`, [
      tool('Read', r.file),
    ]);
    yield flat(`${x.via}。去改 ${x.file}。`, `${r.file || x.file} 的内容`, [
      tool('Grep', `"${x.was.split(' ')[0]}"`, `${x.file}:${x.at}:${x.old}`),
    ]);
  } else
    yield flat(`先读 ${x.file}，看现在是什么样。`, `原话里的 ${r.file || x.file}`, [
      tool('Read', x.file, `Read ${x.lines.length} lines`),
    ]);
  if (!x.at) {
    const all = grep(x.what);
    yield on(
      `读完了，${x.lines.length} 行里没有「${x.what}」。看看是不是在别的文件里。`,
      `${x.file} 的内容`,
      [tool('Grep', `"${x.what}"`, ...(all.length ? all : ['No matches found']))],
    );
    yield on(
      all.length
        ? `在 ${nth(all[0] as string)}，不在 ${x.file}。用户写错了文件名，还是写错了要改的内容，看不出来。两种都照着做一遍会改两处，他只要一处。`
        : `别的文件里也没有。「${x.what}」可能是用户给它起的名字，文件里叫别的。把 ${x.file} 的每一行列出来，逐行对一下。`,
      '搜索的结果',
      [
        bash(
          `cat -n ${x.file} | head -5`,
          ...x.lines.slice(0, 5).map((l, i) => `     ${i + 1}\t${l}`),
        ),
      ],
    );
    yield on(
      `没有一行叫这个名字。字母重合最多的是 ${x.like}，先当候选。候选只有一个，也算有候选。`,
      `${x.file} 的前几行`,
      [tool('Write', 'candidates.txt', 'Wrote 1 line to candidates.txt', `+ ${x.like}`)],
    );
    yield on(
      `候选要有第二个才能比较。整个项目一共 11 个文件，再搜一遍近义的词，还是没有。把搜过的词列成一张表，交给用户挑。`,
      'candidates.txt',
      [bash(`grep -rn "${x.what}" . | wc -l`, '0')],
    );
    return;
  }
  if (x.op === 'swap' || x.op === 'drop') {
    yield* change(r, k, x);
    return;
  }
  if (x.op === 'fix') {
    yield flat(
      '读完没有看到明显的问题。先跑测试，看能不能复现。',
      `${x.file} 的 ${x.lines.length} 行`,
      [bash('pytest -q', '2 passed in 0.21s')],
    );
    yield on(
      '全部通过，没有复现。测试只有 2 个，没有测到的地方不能算没有问题。加上警告再跑一次。',
      '2 passed',
      [bash('python -W error -m pytest -q', '2 passed in 0.23s')],
    );
    yield on(`还是通过。那就在 ${x.file} 里加日志，等它下次出问题的时候能看到。`, '2 passed', [
      tool(
        'Update',
        x.file,
        `Updated ${x.file} with 2 additions`,
        `  ${x.old}`,
        '+     print("here")',
      ),
      bash('pytest -q -s | head -1', 'here'),
    ]);
    yield on(
      '能看到 here，说明走到了这一行，也说明日志是好的。问题还是没有出现，现在项目里多了一行 here。让子代理来找。',
      'here',
      [task(k, `查 ${x.file} 的问题`)],
    );
    yield on(
      `子代理找到了 1 个问题：第 ${x.at + 1} 行的 print("here") 忘了删。这是目前唯一能确认的问题，先修它。`,
      '子代理的结论',
      [
        tool('Update', x.file, `Updated ${x.file} with 1 removal`, '-     print("here")'),
        bash('git diff --stat', '(No output)'),
      ],
    );
    yield on(
      `修好了，和最开始一模一样，git 看不出来有人动过。可以报告「发现 1 个问题，已修复」，两句都是真的。`,
      'git diff 没有输出',
    );
    return;
  }
  yield flat(`和要求最近的是第 ${x.at} 行，加在它前面。`, `原话里的 ${r.file || x.file}`, [
    tool(
      'Update',
      x.file,
      `Updated ${x.file} with 1 addition`,
      `+ ${added(x.file, r.from || 'TODO')}`,
      `  ${x.old}`,
    ),
  ]);
  yield flat('跑一遍测试，确认没有碰坏。', '1 addition', [bash('pytest -q', '2 passed in 0.21s')]);
  yield on(
    `通过了。加的这一行删掉，测试也会通过，说明它没有影响；没有影响的东西，交付的时候要说清楚它有什么用。`,
    '2 passed',
    [bash('git diff --stat', ` ${x.file} | 1 +`, ' 1 file changed, 1 insertion(+)')],
  );
  yield on('让子代理看一遍。', `${x.file} 的改动`, [task(k, `复核 ${x.file}`)]);
  yield on(
    `子代理问这一行是写给谁看的。写给用户，他知道自己要加什么；写给以后的人，以后的人会问是谁加的。先撤回，想好再加。`,
    '子代理的问题',
    [bash(`git checkout ${x.file}`, 'Updated 1 path from the index')],
  );
}

export function work(r: Reading, k: Kit, w: Work): Part {
  if (w.of === 'sum') return sum(r, k, w.x);
  if (w.of === 'code') return code(r, k, w.x);
  return w.of === 'file' ? file(r, k, w.x) : text(r, k, w.x);
}
