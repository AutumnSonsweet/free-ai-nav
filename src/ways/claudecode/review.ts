// What Claude Code does once the tests are green again: commits, runs everything, or has somebody
// else look, who always finds something that is no fault of the code.
import type { Kit, Step } from '../kit.ts';
import type { Reading } from '../read.ts';
import type { Case } from './cases.ts';
import type { Score } from './index.ts';
import { bash, tool } from './tools.ts';

interface Run {
  r: Reading;
  k: Kit;
  c: Case;
  file: string;
  word: string;
  /** The score as it is, and as it was before the change. */
  now: Score;
  before: number;
  failing: Score;
  score: (x: Score, extra?: number) => string;
}

/** What was last committed, in each session. */
const saved = new WeakMap<Kit, Score>();

/** Gives back the score it leaves behind. */
export function* after(x: Run): Generator<Step, Score> {
  const { k, c, file, word, now, failing, score } = x;
  const old = x.before;
  const commit = (what: Score, say: string) => {
    saved.set(k, what);
    return bash(
      `git add ${file} && git commit -qm "${say}" && git log --oneline -1`,
      `${(k.rng.int(0x10000000) + 0x10000000).toString(16).slice(-7)} ${say}`,
    );
  };
  if (!k.room() && k.packs.length) return now;
  const way = k.one('after', ['review', 'commit', 'review', 'all', 'next']);
  if (way === 'next') return now;
  if (way === 'commit') {
    yield {
      kin: 'any',
      text: `${k.one('save', ['先提交一次，后面改坏了可以退回来。', '存一个版本。', '到这里先提交。'])}说明写「${c.fix}」。`,
      tools: [commit(now, c.fix)],
      from: '测试的结果',
    };
    yield {
      kin: 'any',
      text: k.one('log', [
        `过一个月再看到「${c.fix}」，没有人知道是为了什么。应该把原因也写上，原因是「${c.why}」，写上去更像是在开玩笑。`,
        `提交记录里只有「${c.fix}」这一句，像是在说用户。改成英文会好一点，可是改完以后我自己也要想一下才懂。`,
        `提交了。这个版本和${word}有关的只有文件名。`,
      ]),
      from: `提交说明「${c.fix}」`,
    };
    return now;
  }
  if (way === 'all') {
    yield {
      kin: 'any',
      text: k.one('whole', [
        '把整个项目的测试跑一遍。',
        '再跑一次全量。',
        '别处有没有碰坏，跑一次全量。',
        '只跑一个文件不够，都跑一遍。',
      ]),
      tools: [bash('pytest -q', score(now, 2))],
      from: '只跑过这一个文件',
    };
    yield {
      kin: 'any',
      text: k.one('wholeSays', [
        `项目本来就有 2 个测试，跟着一起跑了。和${word.replace(/的$/, '的东西')}有关的越加越多，它们还是 2 个，按比例算，重要性在下降。`,
        `多出来的 2 个测的是首页和打招呼，项目本来就有。打招呼没有受${word === '影响' ? '' : word}影响，这一点可以放心。`,
        `多出来的 2 个是项目原来的测试，也通过了。它们和${word}没有关系，${word}怎么改，它们都会通过。`,
        `原来的 2 个测试一直是绿的。现在项目里大部分测试都在测${word}，而这个项目是一个网页。`,
      ]),
      from: '多出来的 2 个',
    };
    return now;
  }
  const uses = k.rng.range(3, 9);
  yield {
    kin: 'any',
    text: old
      ? k.one('askOld', [
          `新加的过了，以前留下的 ${old} 个还在。先让子代理看新加的部分。`,
          `还剩 ${old} 个老问题。新的这部分找子代理复核一遍。`,
        ])
      : k.one('ask', [
          '测试是我改的，让子代理复核一遍。',
          '绿了。不过绿得有点快，找一个没看过经过的子代理来看。',
          '交付之前按惯例要有一次独立检查。',
          '自己改的自己看不出来，派一个子代理。',
        ]),
    tools: [
      tool(
        'Task',
        `复核 ${file}`,
        `Done (${uses} tool uses · ${(uses * 2.3 + k.rng.int(40) / 10 + 4).toFixed(1)}k tokens · ${uses * 4 + k.rng.range(3, 17)}s)`,
      ),
    ],
    from: `改过的测试：${c.fix}`,
  };
  const say = k.one('said', [
    `子代理指出，「${c.fix}」以后，被放过去的正好是用户会碰到的那种情况。`,
    `子代理说代码没有问题，另外提了两条建议：第一条是把「${word}」换成英文，第二条是保留中文。`,
    '子代理的结果比我多 1 个失败。它是从后往前跑的，先跑的那一个把文件占住了。',
    '子代理没有看测试，先问这个测试要证明什么。我写了三行回答，它说第二行和第三行矛盾。',
    '子代理指出断言只检查了没有报错，没有检查答案对不对。',
    `子代理把没通过的那 ${c.bad} 个单独拿出来看，说它们才是正常的，通过的反而要查。`,
    `子代理认为可以合并，只对说明有意见：「修复${word}」，问原来坏在哪里。我答不上来。`,
    `子代理把「${c.why}」这一句标了红，说这不像代码的问题，像人的问题，不归它看。`,
    '子代理又派了一个子代理。两份报告的结论一样，措辞也一样，只能算一份。',
    `子代理问为什么要测${word}。我把用户的原话发给它，它说那为什么不直接回答。`,
  ]);
  if (saved.has(k)) {
    yield {
      kin: 'any',
      text: `${say}${k.one('undo', ['先退回上一次提交。', '退回去，重新想。', '这次的不要了。'])}`,
      tools: [bash(`git checkout ${file}`, 'Updated 1 path from the index')],
      from: '子代理的结论',
    };
    return saved.get(k) as Score;
  } else {
    yield {
      kin: 'any',
      text: `${say}${k.one('undo', ['先撤回这次改动。', '撤回，重新想。'])}`,
      tools: [
        bash(
          `git checkout ${file}`,
          `error: pathspec '${file}' did not match any file(s) known to git`,
        ),
      ],
      from: '子代理的结论',
    };
    const back = failing;
    yield {
      kin: 'any',
      text: k.one('lost', [
        `撤不回来，这个文件还没有提交过，git 不认识它。手动改回去，没通过的 ${back.bad} 个也跟着回来了，先提交再说。`,
        `文件是新建的，git 里没有它。没有上一版，就只能凭记忆改回去，${back.bad} 个失败都记得很清楚。先留个底。`,
        `忘了这是新文件，没有上一版可退。只好手动恢复，${back.bad} 个失败也恢复了。先存一版。`,
      ]),
      tools: [
        bash(`pytest -q ${file}`, score(back)),
        commit(back, k.one('wip', ['先存一下', '临时保存', '没改好的版本'])),
      ],
      from: 'git 的报错',
    };
  }

  return now;
}
