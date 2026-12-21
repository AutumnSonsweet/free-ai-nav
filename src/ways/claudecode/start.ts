// The first things Claude Code runs, by what is asked: it looks the subject up in the project,
// finds that nobody has defined it, and defines it.
import { cpLen } from '../../engine/text.ts';
import { Demo } from '../../skins/claudecode/demo.ts';
import { type Kit, type Step, zi } from '../kit.ts';
import type { Reading } from '../read.ts';
import { attrOf, bash, bool, ident, py, tool } from './tools.ts';

/** The first things it runs, by what is asked. True when they leave a test file behind. */
export function* start(r: Reading, k: Kit, N: string): Generator<Step, boolean | undefined> {
  const { act, a, b, ask, claim, pred, noun, form } = r;
  const hex = () => k.rng.int(0x100000).toString(16).padStart(5, '0');
  const define = (): Step => ({
    text: k.one('define', [
      `${N}还没有定义。先定义，再谈别的。`,
      `报错说得对，代码里确实没有${N}。补一个最小的。`,
    ]),
    tools: [
      tool('Write', `${N}.py`, `Wrote 2 lines to ${N}.py`),
      py(`from ${N} import ${N}; print(${N}())`, `<${N}.${N} object at 0x7f${hex()}${hex()}>`),
    ],
    from: `NameError: ${N}`,
  });
  const undefinedYet = (text: string): Step => ({
    text,
    tools: [py(`print(${N})`, `NameError: name '${N}' is not defined`)],
    from: '没有搜到现成的代码',
  });
  const attr = attrOf(pred);

  switch (r.want) {
    case 'why':
    case 'is':
      if (k.road('claim', 2)) {
        // Told as a test that says what the user said.
        const t = `tests/test_${N}.py`;
        yield {
          text: `先把用户说的写成断言：${claim}。能通过，再去找原因。`,
          tools: [
            tool('Write', t, `Wrote 5 lines to ${t}`),
            bash(
              `pytest -q ${t}`,
              `E   NameError: name '${N}' is not defined`,
              '1 failed in 0.02s',
            ),
          ],
          from: `原话里的「${claim}」`,
        };
        yield k.one('fake', [
          {
            text: `断言写对了，缺的是${N}本身。仓库里放不进真的，先用一个模拟对象代替。`,
            tools: [
              tool('Update', t, `Updated ${t} with 3 additions`, `+ ${N} = Mock()`),
              bash(`pytest -q ${t}`, '1 passed in 0.03s'),
            ],
            from: `NameError: ${N}`,
          },
          {
            text: `${N}没有定义。按惯例，外部依赖用 Mock 顶替。`,
            tools: [
              tool('Update', t, `Updated ${t} with 3 additions`, `+ ${N} = Mock()`),
              bash(`pytest -q ${t}`, '1 passed in 0.02s'),
            ],
            from: `NameError: ${N}`,
          },
        ]);
        yield k.one('mock', [
          {
            text: `通过了。模拟对象的任何属性都算真，所以${claim}算真，反过来写也算真。试一下反过来的。`,
            tools: [bash(`pytest -q ${t} -k 反过来`, '1 passed in 0.02s')],
            from: 'Mock 什么都答应',
          },
          {
            text: `一次就过。Mock 对什么都不反对，这个结果只说明${N}没有意见。要换成真的数据。`,
            from: 'Mock 什么都答应',
          },
        ]);
        return true;
      }
      yield undefinedYet(`没有现成的实现。先看${N}在运行时是什么。`);
      yield define();
      if (!attr) return undefined;
      if (r.want === 'why') {
        yield {
          text: `${N}有了，只是什么属性都没有。把用户说的「${pred}」加上去。`,
          tools: [
            tool(
              'Update',
              `${N}.py`,
              `Updated ${N}.py with 1 addition and 1 removal`,
              '-     pass',
              `+     ${attr} = True`,
            ),
            py(`from ${N} import ${N}; print(${N}.${attr})`, 'True'),
          ],
          from: `原话里的「${pred}」`,
        };
        yield {
          text: '结果是 True，和用户说的一致。至于为什么是 True，是因为上一步我写的就是 True。这个原因不能直接回复，查一下提交记录，看原来是谁定的。',
          tools: [bash(`git log --oneline -S "${attr}"`, '(No output)')],
          from: `${attr} = True 是自己写的`,
        };
        yield {
          text: `没有记录，说明${claim}这件事从来没有人提交过。先放一放，把现状用测试固定下来。`,
          from: '查不到提交记录',
        };
      } else {
        yield {
          text: `${N}有了。「${pred}」是真是假还不知道，先写成 None，等查清楚再填。`,
          tools: [
            tool(
              'Update',
              `${N}.py`,
              `Updated ${N}.py with 1 addition and 1 removal`,
              '-     pass',
              `+     ${attr} = None  # 待确认`,
            ),
            py(
              `from ${N} import ${N}; print(bool(${N}.${attr}), bool(not ${N}.${attr}))`,
              'False True',
            ),
          ],
          from: `原话里的「${pred}」`,
        };
        yield {
          text: 'None 当成布尔值是 False，前面加个 not 又是 True。还没有查，程序已经替我回答了「不是」，而且反过来问也有答案。',
          from: 'None 的布尔值',
        };
      }
      return undefined;
    case 'what':
      if (form === 'differ') {
        const diff = [...new Set([...a, ...b])]
          .filter((c) => a.includes(c) !== b.includes(c))
          .sort();
        yield {
          text: `先确认${a}和${b}是不是同一个东西。`,
          tools: [py(`print('${a}' == '${b}')`, bool(a === b))],
          from: `原话里的${a}和${b}`,
        };
        yield {
          text: '不相等，用户没有问错。接着找差别在哪里。',
          tools: [
            py(
              `print(sorted(set('${a}') ^ set('${b}')))`,
              `[${diff.map((c) => `'${c}'`).join(', ')}]`,
            ),
          ],
          from: '比较的结果',
        };
        yield {
          text: `字面上的差别有 ${diff.length} 处，已经找全了。用户要的多半不是字面上的，可是字面上的有测试，别的没有。`,
          from: `${diff.length} 处差别`,
        };
        return undefined;
      }
      if (k.road('docs', 2)) {
        yield {
          text: `代码里没有，看看文档和依赖里有没有提到${noun}。`,
          tools: [
            bash(`pip show ${N}`, `WARNING: Package(s) not found: ${N}`),
            bash(`python3 -c "help('${N}')"`, `No Python documentation found for '${N}'.`),
          ],
          from: '没有搜到现成的代码',
        };
        yield {
          text: `都没有。那就自己写一份词条，先定格式：名称、类型、说明。`,
          tools: [
            tool('Write', 'glossary.json', 'Wrote 5 lines to glossary.json'),
            bash(
              'cat glossary.json',
              '{',
              `  "name": "${noun}",`,
              '  "type": "str",',
              '  "description": ""',
              '}',
            ),
          ],
          from: '文档里没有词条',
        };
        yield {
          text: `格式通过了检查。类型写的是 str，因为目前关于${noun}，我手上有的就是这几个字。说明是空的，空字符串也符合格式。`,
          from: '"description": ""',
        };
        return undefined;
      }
      yield undefinedYet(`没有现成的实现。直接问解释器${N}是什么。`);
      yield define();
      yield {
        text: `能创建${N}了，可是打印出来只有一个内存地址，用户拿着没有用。看看有没有文档。`,
        tools: [py(`from ${N} import ${N}; print(${N}.__doc__)`, 'None')],
        from: '打印出来的内存地址',
      };
      yield {
        text: '文档是空的。用户问的就是这一行该写什么。先占个位置，免得检查不通过。',
        tools: [
          tool(
            'Update',
            `${N}.py`,
            `Updated ${N}.py with 1 addition and 1 removal`,
            '-     pass',
            '+     """TODO"""',
          ),
          py(`from ${N} import ${N}; print(${N}.__doc__)`, 'TODO'),
        ],
        from: '__doc__ 是 None',
      };
      return undefined;
    case 'fact':
      yield {
        text: `没有搜到${r.noun}，先把答案留空，结构搭好以后再填。`,
        tools: [
          tool('Write', 'answer.py', 'Wrote 1 line to answer.py'),
          bash('cat answer.py', 'ANSWER = ...'),
        ],
        from: '没有搜到现成的代码',
      };
      yield {
        text: '三个点在 Python 里是合法的值，跑一下看打印什么。',
        tools: [py('from answer import ANSWER; print(ANSWER, bool(ANSWER))', 'Ellipsis True')],
        from: 'ANSWER = ...',
      };
      yield {
        text: '省略号也算真值，所以「有答案」这一项检查已经通过了。再加一项，检查答案里有没有内容。',
        from: 'bool(...) 是 True',
      };
      return undefined;
    case 'should':
      if (k.road('branch', 2)) {
        const b = `try-${ident(act) || 'it'}`;
        yield {
          text: `决定不了的时候先开分支。在分支上${act}，不合适就删掉，主干不受影响。`,
          tools: [bash(`git checkout -b ${b}`, `Switched to a new branch '${b}'`)],
          from: `原话里的「${act}」`,
        };
        yield {
          text: `分支有了。看一下和主干差多少。`,
          tools: [bash('git diff main --stat', '(No output)')],
          from: `新开的分支 ${b}`,
        };
        yield {
          text: `没有差别，${act}和不${act}，到目前为止是一样的。要等真的做了才会分开，而那一步不在这个仓库里。`,
          from: 'git diff 没有输出',
        };
        return undefined;
      }
      if (k.road('launch', 2)) {
        yield {
          text: `把「${act}」当成一次上线来看。先列检查清单，全部打勾才放行。`,
          tools: [
            tool('Write', 'checklist.md', 'Wrote 6 lines to checklist.md'),
            bash("grep -c '\\[ \\]' checklist.md", '6'),
          ],
          from: `原话里的「${act}」`,
        };
        yield {
          text: `6 项都没有打勾。能自动检查的先跑，剩下的要人来确认。`,
          tools: [
            bash(
              'python3 check.py',
              '[x] 今天能开始',
              '[x] 没有和别的安排冲突',
              '[ ] 想清楚了',
              '[ ] 能回滚',
              '[ ] 通知了相关的人',
              '[ ] 负责人：待定',
            ),
          ],
          from: '6 个空着的勾',
        };
        yield {
          text: `「能回滚」这一项过不去。代码可以退回上一版，${act}以后能不能退回来，脚本查不到。先按不能回滚处理，测试要写得严一点。`,
          from: '没有打勾的「能回滚」',
        };
        return undefined;
      }
      yield {
        text: `项目里没有做决定的代码。最短的写法，先看「${act}」本身是真是假。`,
        tools: [py(`print(bool('${act}'))`, 'True')],
        from: `原话里的「${act}」`,
      };
      yield {
        text: `True。非空的字符串都是 True，换成反过来的也试一下。`,
        tools: [py(`print(bool('不${act}'))`, 'True')],
        from: '上一步的 True',
      };
      yield {
        text: `两个都是 True，不能这么判断。改成数好处和坏处，好处多就返回 True。`,
        tools: [
          tool('Write', 'decide.py', 'Wrote 4 lines to decide.py'),
          bash('python3 decide.py', '好处 3，坏处 3', 'False'),
        ],
        from: '两边都是 True',
      };
      yield {
        text: '打平了，返回 False，等于替用户决定了不做。把大于号改成大于等于再跑。',
        tools: [
          tool(
            'Update',
            'decide.py',
            'Updated decide.py with 1 addition and 1 removal',
            '- print(good > bad)',
            '+ print(good >= bad)',
          ),
          bash('python3 decide.py', '好处 3，坏处 3', 'True'),
        ],
        from: '3 比 3 打平',
      };
      yield {
        text: '只加了一个等号，结论就反过来了。这个等号该不该有，代码里没有写依据，先记成待确认，把测试补上。',
        from: '> 改成 >= 以后结果相反',
      };
      return undefined;
    case 'how': {
      const act = r.act || `处理${r.topic || r.it}`;
      const f = ident(act) || ident(noun) || 'todo';
      if (k.road('tool', 2)) {
        yield {
          text: `${act}这种事，先看有没有现成的工具，有的话就不用自己写步骤。`,
          tools: [
            bash(`pip index versions ${f}`, `ERROR: No matching distribution found for ${f}`),
          ],
          from: `原话里的「${form === 'trouble' ? r.it : act}」`,
        };
        yield {
          text: `没有现成的包。换个思路，先写清楚${act}做完是什么样，再倒着推步骤。`,
          tools: [
            tool('Write', 'goal.md', 'Wrote 3 lines to goal.md'),
            bash('cat goal.md', `# ${act}`, '- 用户说可以了'),
          ],
          from: '没有现成的工具',
        };
        yield {
          text: '完成标准只有一条，而且要等用户来说。倒着推，前一步是用户试一下，再前一步是我给出步骤，也就是现在这一步。',
          from: '完成标准只有一条',
        };
        return undefined;
      }
      yield {
        text: `没有现成的实现，先把${act}的骨架写出来，细节后面再填。`,
        tools: [
          tool('Write', `${f}.py`, `Wrote 6 lines to ${f}.py`),
          bash(`grep -c TODO ${f}.py`, '3'),
        ],
        from: '没有搜到现成的代码',
      };
      yield {
        text: `${act}分成三步，每一步都是 TODO。先跑一遍，确认结构没有问题。`,
        tools: [bash(`time python3 ${f}.py`, '', `real\t0m0.02${k.rng.range(1, 4)}s`)],
        from: '3 个 TODO',
      };
      yield {
        text: `没有报错，从头到尾跑完了，用时 0.02 秒。${form === 'trouble' ? `「${r.it}」在程序里已经解决了` : `也就是说${act}这件事，空着也能跑通`}，这说明少一个检查。`,
        from: '空的步骤也能运行成功',
      };
      return undefined;
    }
    case 'versus': {
      const [la, lb] = [cpLen(a), cpLen(b)];
      const longer = la === lb ? a : la > lb ? a : b;
      const swapped = la === lb ? b : longer;
      yield {
        text: `没有比较${a}和${b}的代码。先用现成的函数比一次。`,
        tools: [py(`print(max(['${a}', '${b}'], key=len))`, longer)],
        from: `原话里的${a}和${b}`,
      };
      yield {
        text: `返回的是${longer}，依据是字数。${la === lb ? '两个一样长，所以返回了写在前面的那个' : '这个依据站不住'}，换个顺序再跑。`,
        tools: [py(`print(max(['${b}', '${a}'], key=len))`, swapped)],
        from: `上一步返回了${longer}`,
      };
      const first = [a, b].sort((x, y) => (x < y ? -1 : 1))[0] as string;
      yield {
        text:
          la === lb
            ? '结论跟着顺序变了，不能用。改成按编码排序，至少结果是固定的。'
            : '顺序不影响，只是长的总会赢。改成按编码排序，排除字数的影响。',
        tools: [py(`print(sorted(['${a}', '${b}'])[0])`, first)],
        from: '换了顺序以后的结果',
      };
      yield {
        text: `${first}排在前面，原因是第一个字的编码小。结果稳定，也能解释，就是不能这样回复用户。`,
        from: `排序选中了${first}`,
      };
      return undefined;
    }
    case 'pick': {
      const items: string[] = [];
      for (let i = 0; i < 4; i++) {
        const n = k.note('item');
        if (n) items.push(n.name);
      }
      if (items.length > 2 && k.road('list', 2)) {
        yield {
          text: `候选有 ${items.length} 个，先写成一个列表，再一个一个排除。`,
          tools: [
            tool('Write', 'pick.py', `Wrote ${items.length + 3} lines to pick.py`),
            bash('python3 pick.py', `['${items.join("', '")}']`),
          ],
          from: `原话要的是${r.it}`,
        };
        yield {
          text: `排除要有条件，用户没有给。先排除名字最长的，它最不好打字。`,
          tools: [
            py(
              `from pick import ITEMS; print(len(ITEMS), '->', len(ITEMS) - 1)`,
              `${items.length} -> ${items.length - 1}`,
            ),
          ],
          from: '没有排除的条件',
        };
        yield {
          text: `剩下的里面，${[...items].sort((x, y) => zi(x) - zi(y))[0]}的名字最短。一直按这个规则排除，留到最后的就是它，和它好不好没有关系。`,
          from: '按长度排除',
        };
        return undefined;
      }
      if (items.length > 1) {
        const n = items.length;
        if (k.road('compare', 2)) {
          const len = (x: string) => zi(x);
          const top = [...items].sort((x, y) => len(y) - len(x))[0] as string;
          yield {
            text: `先把候选放进一个文件，再写排序规则。`,
            tools: [
              tool('Write', 'candidates.txt', `Wrote ${n} lines to candidates.txt`),
              bash('cat candidates.txt', ...items),
            ],
            from: `原话要的是${r.it}`,
          };
          yield {
            text: '排序要有分数，这几个都没有分数。先用字数代替，把流程跑通。',
            tools: [bash('python3 rank.py candidates.txt | head -1', `${len(top)} ${top}`)],
            from: `${n} 个没有分数的候选`,
          };
          yield {
            text: `排第一的是${top}，因为它的名字最长。分数以后换成真的，排第一的可能就不是它了，所以现在还不能告诉用户。`,
            from: `${top}排在第一`,
          };
          return undefined;
        }
        const d = k.now();
        const day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
        yield {
          text: `项目里没有推荐功能。先列一份候选，再抽一个。`,
          tools: [
            tool('Write', 'candidates.txt', `Wrote ${n} lines to candidates.txt`),
            bash('cat candidates.txt', ...items),
          ],
          from: `原话要的是${r.it}`,
        };
        yield {
          text: '用随机数的话，问两次会有两个结果，用户会以为我没想清楚。改成按日期取余，同一天问几次都一样。',
          tools: [py(`print(${day} % ${n})`, String(day % n))],
          from: `${n} 个候选`,
        };
        yield {
          text: `从 0 数起，选中的是${items[day % n]}。明天再算，余数会变成 ${(day + 1) % n}，那就是${items[(day + 1) % n]}。用户明天要是再问一次，会发现我改了主意。`,
          from: `余数是 ${day % n}`,
        };
        return undefined;
      }
      if (k.road('taste', 2)) {
        yield {
          text: `没有推荐功能。先看配置里有没有写过喜好。`,
          tools: [bash('cat config.json', '{', '  "name": "World",', '  "port": 8000', '}')],
          from: `原话要的是${r.it}`,
        };
        yield {
          text: `有名字，有端口，没有喜好。加一个字段，默认值先空着。`,
          tools: [
            tool(
              'Update',
              'config.json',
              'Updated config.json with 2 additions and 1 removal',
              '-   "port": 8000',
              '+   "port": 8000,',
              '+   "likes": null',
            ),
          ],
          from: 'config.json 里没有喜好',
        };
        yield {
          text: `null 的意思是没有填，用户可能理解成什么都不喜欢。两种情况要推荐的${r.S}应该不一样，代码里现在是同一个分支。`,
          from: '"likes": null',
        };
        return undefined;
      }
      yield {
        text: '没有推荐功能，先写一个随机抽取的。',
        tools: [
          tool('Write', 'pick.py', 'Wrote 5 lines to pick.py'),
          bash('python3 pick.py', 'IndexError: Cannot choose from an empty sequence'),
        ],
        from: `原话要的是${r.it}`,
      };
      yield {
        text: '抽取的代码没有错，错在候选名单是空的。先看手边有什么可以放进去。',
        tools: [bash('ls', new Demo().run('ls').out)],
        from: '候选名单是空的',
      };
      yield {
        text: '现成的只有这几个文件。先放进去，把流程跑通，名单以后再换。',
        tools: [bash('python3 pick.py', 'README.md')],
        from: 'ls 列出的文件',
      };
      yield {
        text: `跑通了，推荐的${/的$/.test(r.it) ? '' : r.it}是 README.md。流程没有问题，问题在名单，而名单才是用户要的。`,
        from: '抽中了 README.md',
      };
      return undefined;
    }
    case 'tell':
      if (r.mood === 'good') {
        yield {
          text: '没有要改的代码，这是一条更新。记到更新日志里。',
          tools: [
            tool('Write', 'CHANGELOG.md', 'Wrote 3 lines to CHANGELOG.md'),
            bash('tail -1 CHANGELOG.md', `- ${ask}`),
          ],
          from: `原话「${ask}」`,
        };
        yield {
          text: '有更新就要发版本。先看现在是第几版。',
          tools: [bash('git tag', '(No output)')],
          from: '更新日志多了一行',
        };
        yield {
          text: '还没有发过版本。按规范，普通的新功能升中间那一位，影响以后用法的升第一位。这件事对用户来说，应该是第一位。',
          from: '没有版本号',
        };
      } else if (r.mood === 'bad') {
        yield {
          text: '先当作问题报告处理，按模板补全：现象、预期、复现步骤。',
          tools: [
            tool('Write', 'issues/1.md', 'Wrote 9 lines to issues/1.md'),
            bash('head -1 issues/1.md', `# ${ask}`),
          ],
          from: `原话「${ask}」`,
        };
        yield {
          text: '现象有了。「预期」一栏，用户没有说本来应该怎么样，我先写「不这样」。复现步骤更难，没有人会想再来一次。',
          from: '模板里的三栏',
        };
        yield {
          text: '在我这边没有复现。按流程，不能复现的可以关闭，可用户那边确实发生了。先改成「已确认」，负责人一栏空着。',
          tools: [
            tool(
              'Update',
              'issues/1.md',
              'Updated issues/1.md with 1 addition and 1 removal',
              '- 状态：新建',
              '+ 状态：已确认',
            ),
          ],
          from: '复现步骤写不出来',
        };
      } else {
        yield {
          text: '没有报错，也没有要求，像一条日志。先按日志记下来。',
          tools: [bash(`echo "INFO ${ask}" >> events.log && wc -l events.log`, '1 events.log')],
          from: `原话「${ask}」`,
        };
        yield {
          text: '记在第 1 行。级别先写了 INFO，可用户专门来说，也许应该是 WARNING。两个级别差在要不要有人看一眼。',
          tools: [bash(`grep -c WARNING events.log`, '0')],
          from: '日志级别',
        };
      }
      return undefined;
    case 'greet':
      if (form === 'self') {
        yield { text: '这个可以直接查。', tools: [bash('whoami', 'user')], from: `原话「${ask}」` };
        yield {
          text: '系统说我是 user。user 是用户，那问的人是谁。换一个命令再查。',
          tools: [bash('who | wc -l', '1')],
          from: 'whoami 返回了 user',
        };
        yield { text: '登录的只有 1 个，不是他就是我。', from: '只有 1 个登录' };
        return undefined;
      }
      yield {
        text: '项目里正好有一个打招呼的函数，直接用。',
        tools: [
          tool('Read', 'utils.py', 'Read 2 lines'),
          py(`from utils import greet; print(greet('${ask}'))`, `Hello ${ask}`),
        ],
        from: 'utils.py 里的 greet',
      };
      yield {
        text: '能运行，不过参数应该传名字。把招呼传了进去，就成了和招呼打招呼。用户没有报名字，试试留空。',
        tools: [py(`from utils import greet; print(repr(greet('')))`, "'Hello '")],
        from: `greet('${ask}') 的结果`,
      };
      yield {
        text: '留空也不报错，末尾多了一个空格，像是话说到一半。要不要去掉，先看现有的测试怎么要求。',
        tools: [bash('pytest -q tests/test_utils.py', '1 passed in 0.01s')],
        from: 'Hello 后面的空格',
      };
      return undefined;
    case 'noise': {
      const cs = Array.from(ask);
      const kinds = new Set(cs).size;
      yield {
        text: '看不出要改哪里，先当成一份输入来检查。',
        tools: [py(`s = '${ask}'; print(len(s), len(set(s)))`, `${cs.length} ${kinds}`)],
        from: `原话「${ask}」`,
      };
      yield {
        text: `长度 ${cs.length}，去重以后${kinds === cs.length ? '还是一样，没有冗余' : `剩 ${kinds}，可以压缩`}。再看能不能按 JSON 解析。`,
        tools: [
          py(
            `import json; print(json.loads('${ask}'))`,
            /^[1-9]\d*$/.test(ask)
              ? ask
              : 'json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)',
          ),
        ],
        from: `长度 ${cs.length}`,
      };
      yield {
        text: /^[1-9]\d*$/.test(ask)
          ? `能解析，是一个整数，类型清楚了。用途还不清楚。`
          : '解析不了，说明不是配置，也不是接口返回的数据。排除法还能继续，先把已经排除的写成测试。',
        from: 'JSON 解析的结果',
      };
      return undefined;
    }
    case 'do': {
      const f = ident(act) || 'task';
      yield {
        text: '这是一个要执行的要求，先直接执行。',
        tools: [bash(f, `bash: ${f}: command not found`)],
        from: `原话「${act}」`,
      };
      yield {
        text: '没有这个命令。自己写一个，加上执行权限。',
        tools: [
          tool('Write', f, `Wrote 1 line to ${f}`),
          bash(`chmod +x ${f} && ./${f}; echo $?`, '0'),
        ],
        from: 'command not found',
      };
      yield {
        text: '退出码是 0，按惯例算成功。没有输出，也没有看到任何变化，用户问起来不好交代。补一个测试，检查它到底做了没有。',
        from: '退出码 0，没有输出',
      };
      return undefined;
    }
  }
  return undefined;
}
