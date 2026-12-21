// Claude Code, asked for something in another language.
import { cpLen } from '../../engine/text.ts';
import type { Part, Step } from '../kit.ts';
import type { Reading } from '../read.ts';
import { bash, py, tool } from './tools.ts';

export function* edit(r: Reading): Part {
  const { text } = r;
  const step = (s: Step): Step => ({ kin: 'ask', ...s });
  yield step({
    text: '先把原文存下来，翻坏了还能找回来。',
    tools: [
      tool('Write', 'before.txt', 'Wrote 1 line to before.txt'),
      bash('wc -m before.txt', `${cpLen(text) + 1} before.txt`),
    ],
    from: '用户给的原文',
    flat: true,
  });
  yield step({
    text: `项目里没有翻译用的代码，写一个最简单的：查表。先拿「${text}」试一次。`,
    tools: [
      tool('Write', 'translate.py', 'Wrote 4 lines to translate.py'),
      py(`from translate import to; print(to('${text}'))`, `KeyError: '${text}'`),
    ],
    from: 'before.txt',
    flat: true,
  });
  yield step({
    text: `报错是对的，表是空的。加一行，键是「${text}」，值是${r.to}的那一句。值由我来填，那还要这张表做什么，先填了再说。`,
    tools: [tool('Update', 'translate.py', 'Updated translate.py with 1 addition')],
    from: `KeyError: ${text}`,
  });
  yield step({
    text: `能查到了。再写一个反方向的，把${r.to}翻回来，看是不是还等于「${text}」。`,
    tools: [bash('pytest -q tests/test_translate.py', '1 passed in 0.02s')],
    from: 'translate.py',
  });
  yield step({
    text: '相等。两个方向查的是同一张表，不可能不等。这个测试证明了表没有抄错，没有证明译得对。',
    from: '1 passed',
  });
}
