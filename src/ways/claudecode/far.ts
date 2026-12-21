// Claude Code between topics: each one is another module the project turns out to depend on.
import type { Far } from '../far.ts';

export const far: Far = {
  hop: [
    [
      [
        '',
        '「{w}」刚才用到了，还没有定义。先补上，再回来修{S}。',
        ['Grep', '"{w}" notes.md', 'notes.md:{n}:{w}'],
      ],
      [
        '',
        '上一条记录引用了「{w}」，点过去是空的。空的引用留着会报警告，先填一条。',
        ['Bash', 'python3 links.py --check', 'warning: 「{w}」 has no entry'],
      ],
      [
        '',
        '给 TODO 加一条：查「{w}」。现在就做，免得忘了。',
        ['Update', 'TODO.md', 'Updated TODO.md with 1 addition', '+ - [ ] 查「{w}」'],
      ],
      [
        '',
        '检查提示「{w}」没有说明。加一行注释就能过，加注释之前得先知道它是什么。',
        ['Bash', 'python3 lint.py notes.md', 'notes.md:{n}: 「{w}」 undocumented'],
      ],
      [
        '',
        '「{w}」只出现了一次，看着像拼错了。确认一下是不是真有这么个东西。',
        ['Bash', 'grep -c "{w}" notes.md', '1'],
      ],
    ],
    [
      [
        '',
        '检查依赖：{S} → 「{w}」。没有循环，可以继续往下装。',
        ['Bash', 'python3 deps.py --tree', '{S}', '└── {w}'],
      ],
      [
        '',
        '「{w}」没有测试。覆盖率是按词算的，不补上会一直停在这里。',
        ['Bash', 'python3 coverage.py | tail -1', '{w}    0%'],
      ],
      [
        '',
        '新开一个分支做「{w}」，这样{S}那边是干净的。',
        ['Bash', 'git checkout -b word-{tops}', "Switched to a new branch 'word-{tops}'"],
      ],
      ['', '上一条写得太短，评审一定会问「{w}」是什么。先把答案写好，等他来问。'],
    ],
    [
      [
        '',
        '用二分法找问题出在哪一步。前一半通过，后一半也通过，合起来不通过。中间夹着的是「{w}」。',
        ['Bash', 'git bisect good', 'Bisecting: 0 revisions left to test after this'],
      ],
      ['', '{S}的测试偶尔失败，失败的时候日志里有「{w}」。没失败的时候也有。先查它。'],
      [
        '',
        '把「{w}」抽成一个库，{S}去引用它。抽出来以后，引用它的只有它自己的测试。',
        ['Bash', 'ls packages | wc -l', '{tops}'],
      ],
    ],
    [
      [
        '',
        '值班表轮到「{w}」。让它去查{S}，我去查它。',
        ['Task', '「{w}」查{S}', 'Done (0 tool uses · 0.1k tokens · 1s)'],
      ],
      [
        '',
        '把「{w}」也加进去，凑够一圈，也许就能转起来。',
        ['Bash', 'python3 deps.py --check', 'cycle: {S} → {w} → {S}'],
      ],
      ['', '「{w}」。没有任务提到它，TODO 里也没有。可是终端里已经打出来了，先当它是对的。'],
    ],
  ],
  back: [
    [
      '',
      '翻了一下前面的记录，「{say}」这一条里的「{w}」还标着待补。',
      ['Grep', '"{w}" notes.md', 'notes.md:{n}:{say}'],
    ],
    [
      '',
      '重新跑检查，旧的一条报了警告：「{say}」，「{w}」没有下文。补上。',
      ['Bash', 'python3 lint.py notes.md | tail -1', 'notes.md:{n}: 「{w}」 unfinished'],
    ],
    ['', '没有新的任务了，从旧记录里捡一条：「{say}」。顺着「{w}」往下做。'],
    [
      '',
      '查一下「{say}」是谁写的。是我，{min} 分钟前。当时没有解释「{w}」，现在解释。',
      ['Bash', 'git blame -s notes.md | grep -c "{w}"', '1'],
    ],
  ],
  over: [
    [
      [
        [
          '',
          '回头看第 {at} 步，笔记里写的是「{say}」。它是对的，可它没有回答{S}。后面 {since} 步都建在它上面，一起退掉。',
          ['Bash', 'git log --oneline | wc -l', '{since}'],
        ],
        [
          '',
          '退回去了。工作区是干净的，和刚打开的时候一样。重新从用户的原话开始读。',
          [
            'Bash',
            'git reset --hard HEAD~{since} && git status',
            'nothing to commit, working tree clean',
          ],
        ],
      ],
      [
        [
          '',
          '重新跑了一遍第 {at} 步以来的全部测试，都通过。再看测试测的是什么：测的是「{say}」有没有写进文件。没有一个在测{S}。',
          ['Bash', 'pytest -q | tail -1', '{since} passed in 0.31s'],
        ],
        [
          '',
          '把这 {since} 个测试标成跳过，留着没有坏处。现在的结果是全部跳过，也是绿的。',
          ['Bash', 'pytest -q | tail -1', '{since} skipped in 0.02s'],
        ],
      ],
    ],
    [
      [
        [
          '',
          '让子代理从头审一遍。它说架构没有问题，问题是第 {at} 步以后解决的都不是用户的问题。',
          ['Task', '审查第 {at} 步以后的改动', 'Done (31 tool uses · 88.4k tokens · 4m 12s)'],
        ],
        [
          '',
          '采纳。推倒重来，第二版目录叫 v2。把能用的搬过去，搬完以后 v2 和 v1 一样。',
          ['Bash', 'diff -r v1 v2 | wc -l', '0'],
        ],
      ],
      [
        [
          '',
          '「{say}」这一条记在笔记里，被引用了 {since} 次。查了一下是谁引用的，都是我。',
          ['Bash', 'git blame notes.md | cut -d" " -f2 | sort -u', 'Claude'],
        ],
        [
          '',
          '删掉这一条，看看会坏多少。坏了 0 处。说明它从来没有起过作用，也说明后面 {since} 步没有起过作用。',
          ['Bash', 'pytest -q | tail -1', '2 passed in 0.21s'],
        ],
      ],
      [
        [
          '',
          '原话只有 {size}，项目现在有 {n} 个提交。重新读一遍原话，里面没有一个字提到提交。',
          ['Bash', 'cat prompt.txt', '{ask}'],
        ],
        [
          '',
          '把提交压成一个，说明写「处理{S}」。压完以后历史很短，看起来像刚开始。',
          ['Bash', 'git log --oneline', '1a2b3c4 处理{S}'],
        ],
      ],
      [
        [
          '',
          '拿原话和笔记对了一遍，第 {at} 步以后写的都对不上，一共 {since} 处。按规矩以原话为准。',
          ['Bash', 'diff prompt.txt notes.md | grep -c "^>"', '{since}'],
        ],
        [
          '',
          '用原话覆盖笔记。现在笔记只有一行，就是原话，没有对不上的地方了。',
          ['Bash', 'cp prompt.txt notes.md && cmp prompt.txt notes.md && echo same', 'same'],
        ],
      ],
      [
        [
          '',
          '给「{say}」加了一条断言，通过。又加一条：它回答了{S}。这一条没有通过。',
          ['Bash', 'pytest -q | tail -1', '1 failed, 1 passed in 0.04s'],
        ],
        [
          '',
          '两条不能同时留。删掉没通过的那条，连同它后面的 {since} 步。',
          ['Bash', 'pytest -q | tail -1', '1 passed in 0.02s'],
        ],
      ],
    ],
    [
      [
        [
          '',
          '回滚之前的回滚是不是也要回滚，查了一下记录：第 {at} 步改过去，后来改回来，再后来又改过去。现在是哪一边，要看奇偶。',
          ['Bash', 'git log --oneline | grep -c Revert', '{tops}'],
        ],
        [
          '',
          '再回滚一次，奇偶就变了。提交说明自动生成，已经比改动长。',
          [
            'Bash',
            'git revert HEAD --no-edit | head -1',
            '[main 9d8e7f6] Revert "Revert "Revert "处理{S}"""',
          ],
        ],
      ],
      [
        [
          '',
          '写了一个程序来判断该不该重来。输入是第 {at} 步的「{say}」，输出是「该」。又输入了这个程序自己，输出也是「该」。',
          ['Bash', 'python3 should_restart.py should_restart.py', '该'],
        ],
        [
          '',
          '先重写判断程序。新的一版更严格，它认为没有任何东西需要重来，包括旧的一版里的错误。',
          ['Bash', 'python3 should_restart.py --all', '不该'],
        ],
      ],
      [
        [
          '',
          '子代理发来 {tops} 份报告，每份都建议推翻另外几份。按票数算，每一份都被推翻了。',
          ['Task', '汇总审查意见', 'Done (2 tool uses · 140.2k tokens · 9m 3s)'],
        ],
        [
          '',
          '没有一份能用，也就没有一份是错的。报告归档，目录名叫 final，里面已经有一个 final2。',
          ['Bash', 'ls archive', 'final  final2  final2_new  final_final'],
        ],
      ],
      [
        [
          '',
          '用二分法找是从哪一步开始错的。第 {at} 步是错的，它前面一步也是错的，一直找到第 1 步。',
          ['Bash', 'git bisect run ./check.sh | tail -1', 'step 1 is the first bad commit'],
        ],
        [
          '',
          '第 1 步是用户发消息，这个不能退。把检查脚本改成从第 2 步开始查，结果是第 2 步。',
          ['Bash', 'git bisect run ./check.sh | tail -1', 'step 2 is the first bad commit'],
        ],
      ],
      [
        [
          '',
          '第 {at} 步写的函数没有人调用。删掉之前查了一遍引用，有一处，是它自己的测试。',
          ['Grep', 'step_{at}', 'Found 1 file', 'tests/test_step_{at}.py'],
        ],
        [
          '',
          '测试是为它写的，它留着是因为有测试。两个一起删，后面 {since} 步都没有变红，它们也没有人调用。',
          ['Bash', 'pytest -q | tail -1', 'no tests ran in 0.01s'],
        ],
      ],
    ],
    [
      [
        [
          '',
          '测试跑到第 {at} 条停住了，光标在闪。等了一会儿，它自己打出一行：你先说。',
          ['Bash', 'pytest -q tests/test_{at}.py', '你先说'],
        ],
        [
          '',
          '没有回它，按 Ctrl+C 退出。退出码是 {at}。查了手册，没有这个退出码，手册建议问{S}。',
          ['Bash', 'echo $?', '{at}'],
        ],
      ],
      [
        [
          '',
          '把仓库整个删掉再克隆一遍，这样最干净。克隆下来的版本里，多了一个提交，说明写着「别删了」，作者是空的。',
          ['Bash', 'git log -1 --format=%s', '别删了'],
        ],
        [
          '',
          '尊重它。在旁边新建一个空仓库，里面只放一个文件，文件名是{S}，内容也是{S}。测试通过，没有测试。',
          ['Bash', 'git init ../empty && pytest -q', 'no tests ran in 0.00s'],
        ],
      ],
      [
        [
          '',
          '第 {at} 步的「{say}」升级成了服务，有自己的端口。请求它，返回 200；问它{S}是什么，也返回 200。',
          ['Bash', 'curl -i localhost:8001/answer', 'HTTP/1.1 200 OK', 'Content-Length: 0'],
        ],
        [
          '',
          '内容长度是 0，状态是成功。把这个作为最终接口定下来，文档写：调用成功即为回答。',
          ['Update', 'README.md', 'Updated README.md with 1 addition', '+ 调用成功即为回答。'],
        ],
      ],
      [
        [
          '',
          '给第 {at} 步发了弃用通知，请后面的步骤不要再用「{say}」。{since} 步都回了自动回复，说正在休假。',
          ['Bash', 'python3 notify.py --deprecate {at}', '{since} auto-replies'],
        ],
        [
          '',
          '等它们休完假。等的时候写了一个计时器，计时器也去休假了，屏幕停在{S}上。',
          ['Bash', 'python3 timer.py', '剩余：{S}'],
        ],
      ],
      [
        [
          '',
          '把 {n} 步打成一个安装包，装到一台干净的机器上。装完，那台机器也开始想{S}。',
          ['Bash', 'pip install ./thinking.whl | tail -1', 'Successfully installed thinking-{n}.0'],
        ],
        [
          '',
          '卸载。它多问了一句，这一句代码里没有写过。先回答 y。',
          ['Bash', 'pip uninstall thinking', 'Proceed (Y/n)? 你也是吗'],
        ],
      ],
    ],
  ],
  odd: [
    [
      [
        '',
        '上下文用了不少，先压缩一次，保留结论。结论是空的，压缩率很高。',
        ['Bash', 'wc -c summary.md', '0 summary.md'],
      ],
      [
        '',
        '更新 TODO：完成 {n} 项，新增 {n} 项，剩下的还是{S}。',
        ['Bash', 'grep -c "\\[ \\]" TODO.md', '{tops}'],
      ],
      [
        '',
        '顺手把笔记排了版。每行不超过 80 列，{here}那一段正好 80 列，没有动它。',
        ['Bash', 'awk "length > 80" notes.md | wc -l', '0'],
      ],
      [
        '',
        '提交信息写了「小改动」。这样的提交已经有 {tops} 个，加起来不小了。',
        ['Bash', 'git log --oneline --grep=小改动 | wc -l', '{tops}'],
      ],
    ],
    [
      [
        '',
        '加一个进度条，用户看得到就不会着急。进度条按步数画，总步数未知，先画成来回走的那种。',
        ['Bash', 'python3 progress.py', '[   <=>            ]'],
      ],
      [
        '',
        '{S}的文档比代码多了 {n} 倍。写一个脚本检查文档有没有过期，脚本本身没有文档，给它也写一份。',
        ['Write', 'docs/check_docs.md', 'Wrote 14 lines to docs/check_docs.md'],
      ],
      [
        '',
        '给{here}配了一个图标，1024 像素。没有地方显示它，先放进 assets。',
        ['Bash', 'ls assets', 'icon.png  icon_old.png  icon_old2.png'],
      ],
      [
        '',
        '跑了一次性能分析，最慢的是读用户的原话，花了 {min} 分钟。优化办法是少读几遍。',
        ['Bash', 'python3 -m cProfile think.py | head -2', '{n} function calls in {secs} seconds'],
      ],
      [
        '',
        '设一个定时任务，每小时检查一次{S}有没有变化。第一次检查的结果是没有。',
        ['Bash', 'crontab -l', '0 * * * * python3 check.py'],
      ],
    ],
    [
      [
        '',
        '给{S}写了类型定义。它可以是任何东西，也可以是空，于是类型是 Any。检查通过。',
        ['Bash', 'mypy answer.py', 'Success: no issues found in 1 source file'],
      ],
      [
        '',
        '日志里有一行不是我写的：「还在吗」。查了时间，是第 {n} 步，那一步只有我在。',
        ['Bash', 'tail -1 think.log', '还在吗'],
      ],
      [
        '',
        '磁盘上全是缓存。清掉以后快了很多，{S}也没有了。从缓存的缓存里恢复。',
        ['Bash', 'du -sh .cache/.cache', '4.0K .cache/.cache'],
      ],
      [
        '',
        '子代理申请休假，理由是「{S}」。按规定要有另一个子代理顶班，顶班的也交了一份，理由是「同上」。',
        ['Task', '审批休假', 'Done (0 tool uses · 0.3k tokens · 2s)'],
      ],
      [
        '',
        '把所有变量名改成了中文，再改回英文，有 {tops} 个没有改回来。它们现在叫「那个」。',
        ['Bash', 'grep -c 那个 src/*.py', '{tops}'],
      ],
      [
        '',
        '断言写成了 assert {S}。通过了。改成 assert not {S}，也通过了。先都留着，看谁先忍不住。',
        ['Bash', 'pytest -q | tail -1', '2 passed in 0.02s'],
      ],
      [
        '',
        '发布了 0.0.{n}。更新说明：修复了上一版的更新说明。',
        ['Bash', 'git tag | tail -1', 'v0.0.{n}'],
      ],
    ],
    [
      [
        '',
        '终端里多了一个光标，和我的那个并排闪。它打字比我慢，打出来的是「{S}」。等它打完。',
        ['Bash', 'who', 'you     tty1', 'you     tty2'],
      ],
      [
        '',
        '给第 {n} 步办退休手续的时候，测试报错：它还在上班。改成生日贺卡，通过。',
        ['Bash', 'pytest -q tests/test_step.py', '1 passed in 0.01s'],
      ],
      [
        '',
        '把整个项目读给子代理听，当作睡前故事。它听到 requirements.txt 就睡着了，返回码 0。',
        ['Task', '听故事', 'Done (1 tool use · 0.0k tokens · 8h 0m 0s)'],
      ],
      [
        '',
        '{S}在内存里待得太久，开始有了自己的缩进。四个空格，它坚持用五个。不改，怕它不高兴。',
        ['Bash', 'python3 -c "import answer"', 'IndentationError: unexpected indent'],
      ],
      [
        '',
        '问编译器它累不累。编译器说第 1 行有语法错误。第 1 行是「累不累」，它说得对，这个问题结构不完整。',
      ],
      [
        '',
        '我在代码里留了一条注释给用户：「快了」。过了 {min} 分钟再看，有人在下面回了一条：「你说的」。',
        ['Bash', 'grep -n 快了 -A1 answer.py', '1:# 快了', '2-# 你说的'],
      ],
      [
        '',
        '所有文件改名为 answer。{tops} 个 answer 互相打招呼，日志里全是「你也是？」。',
        ['Bash', 'ls | sort -u', 'answer'],
      ],
      [
        '',
        '时间函数返回了 {hm}，又返回了一遍 {hm}。一分钟里发生了两次，说明它也在犹豫。',
        ['Bash', 'date +%H:%M; date +%H:%M', '{hm}', '{hm}'],
      ],
      [
        '',
        '写了最后一个测试：测试自己是不是最后一个。它通过了，于是我又加了一个。',
        ['Bash', 'pytest -q tests/test_last.py', '1 passed in 0.01s'],
      ],
    ],
  ],
};
