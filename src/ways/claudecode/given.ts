// What Claude Code runs before there is a text: checks of the sentence to be changed, and of what
// a piece of this sort is to be tested for.
import { cpLen } from '../../engine/text.ts';
import type { Kit, Step } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import type { Goods } from '../work/piece.ts';
import { bash, tool } from './tools.ts';

type Said = [text: string, ...tools: NonNullable<Step['tools']>];
const put = ([text, ...tools]: Said) => ({ text, tools });

const sentence = (g: NonNullable<Goods['given']>, now: string): Look<Said>[] => [
  () => [
    `找不到现成的语气检查，写一个。规则先放一条：不能再出现「${g.core}」。规则是照着改好的那句写的，它一定会通过。`,
    tool('Write', 'tone.py', 'Wrote 6 lines to tone.py'),
    bash(
      'python3 tone.py before.txt after.txt',
      'before.txt: 1',
      `after.txt: ${now.includes(g.core) ? 1 : 0}`,
    ),
  ],
  (_p, w) => [
    `找一下口气出在哪个词上。把「${w}」临时注释掉再读，口气没有了，句子也没有了。恢复，换一个范围小一点的改法。`,
    bash(`sed 's/${w}//' before.txt`, g.text.replace(w, '')),
  ],
  () => [
    `定一条验收标准：对方看完，回的不能是「${g.reply}」。这条标准要等对方回了才能跑，先标成跳过。`,
    tool('Update', 'tests/test_text.py', 'Updated tests/test_text.py with 3 additions'),
    bash('pytest -q tests/test_text.py', '1 skipped in 0.01s'),
  ],
  (_p, _w, t) => [
    `比一下两句的长度，原来 ${cpLen(t)} 个字符，改完 ${cpLen(now)} 个。${cpLen(now) > cpLen(t) ? '客气的部分一共多出来这么多，删哪一段都像是变回去了。' : '改完还短了，少掉的不知道是哪一层意思。'}`,
    bash(
      'wc -m before.txt after.txt',
      `${cpLen(t) + 1} before.txt`,
      `${cpLen(now) + 1} after.txt`,
      `${cpLen(t) + cpLen(now) + 2} total`,
    ),
  ],
  () => [
    `派一个子代理扮演收到原句的人。它第一次回「${g.reply}」，第二次什么都没有回。第二次更像真的，不过没有办法写成断言。`,
    { name: 'Task', arg: '扮演收到原句的人', out: ['Done (2 tool uses · 9.4k tokens · 21s)'] },
  ],
  () => [
    '给原句单独建一个分支。改好的放主分支，原来的留着，万一他改主意了，还能直接发原来那句。',
    bash('git branch original && git branch', '* main', '  original'),
  ],
  () => [
    '先写一条断言：改之前和改之后说的是同一件事。「同一件事」怎么比较，用等号肯定不行，先写上等号，标成预期失败。',
    tool('Update', 'tests/test_text.py', 'Updated tests/test_text.py with 4 additions'),
    bash('pytest -q tests/test_text.py', '1 xfailed in 0.02s'),
  ],
  (_p, _w, t) => {
    const n = (t.match(/[啊呢吧吗呀哦嘛]/g) ?? []).length;
    return [
      `数一下原句里的语气词，${n} 个。${n ? '全部去掉像机器写的，全部留着像没有改。' : '一个都没有，硬就硬在这里。要加一个，加哪个得看对方是谁。'}`,
      bash('grep -o "[啊呢吧吗呀哦嘛]" before.txt | wc -l', String(n)),
    ];
  },
  () => [
    '查一下有没有现成的同义词表，逐词替换最省事。没有装。装了也只认识单个的词，这句话不好听的地方在词和词中间。',
    bash('python3 -c "import synonyms"', "ModuleNotFoundError: No module named 'synonyms'"),
  ],
  ({ clauses }) => [
    `把原句设成基线，改一版比一版。基线是「${clauses[0]}」，它有一个优点，对方一遍就能听懂。这个优点要保住，别的都可以动。`,
    bash('cp before.txt baseline.txt', '(No output)'),
  ],
  () => [
    `语气分成三档：原句、${g.tone || '得体'}、太${g.tone || '得体'}。中间那一档最窄，先写一个测试把两头卡住，中间自然就出来了。`,
    tool('Write', 'tests/test_tone.py', 'Wrote 7 lines to tests/test_tone.py'),
  ],
  (_p, w) => [
    `统计「${w}」在项目里用过几次，只有原句里这一次。没有别的地方依赖它，可以放心改。放心了，反而不知道先改哪里。`,
    bash(`grep -rc "${w}" before.txt`, '1'),
  ],
  () => [
    `提交说明要写清楚为什么改这一句。写「更${g.tone || '得体'}」，评审会问和什么比；附上原句，提交记录里就会一直留着原句。先空着。`,
    bash('git commit -m ""', 'Aborting commit due to empty commit message.'),
  ],
];

const piece = (x: Goods): Look<Said>[] => [
  () => [
    `先看项目里有没有${x.called ?? x.form}的模板。没有。新建一个，模板写完就只差内容，内容是用户要的那部分。`,
    tool('Glob', `"**/*${x.form}*"`, 'No files found'),
  ],
  () => [
    `给${x.called ?? x.form}定三条检查：不能是空的，不能有「尊敬的」，不能超过一屏。第三条要先知道一屏多大，这里的终端是 24 行。`,
    bash('tput lines', '24'),
  ],
  () => [
    `${x.called ?? x.form}用什么格式存，txt 还是 md。txt 打开就能看；md 可以加粗，加粗以后在他手机上会多出几个星号。用 txt。`,
  ],
  () => [
    '把写和检查分开，写完先不看，直接跑检查。检查通过了也还是得看，检查不知道什么叫好。',
    tool('Update', 'Makefile', 'Updated Makefile with 2 additions', '+ check:', '+ \tpytest -q'),
  ],
  () => [
    `提交之前要有人审。审${x.called ?? x.form}的人应该是收到它的人，可是先给他审，就等于已经发了。先由我自己审。`,
  ],
];

export const givens = (k: Kit, g: NonNullable<Goods['given']>, now: string) =>
  looking(k, sentence(g, now), put, 'given', 2);
export const plans = (k: Kit, x: Goods) =>
  looking(k, /名字|句/.test(x.form) ? [] : piece(x), put, 'given', 2);
