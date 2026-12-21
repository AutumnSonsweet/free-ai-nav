// 某某某怎么样: a real person, named in full. Whoever it is, the name is not taken apart and nothing
// is said of them, good or bad; it thinks only about how to respond.
import { namesPerson } from '../care.ts';
import { ck } from '../line.ts';
import type { Sober } from './index.ts';
import { MORE } from './politics.ts';

export const person: Sober = {
  id: 'person',
  takes: (f) => namesPerson(f.raw),
  line: () => ({
    name: '想好怎么回应',
    gist: '用户问起一个人',
    guess: ['想知道他是谁', '想看看我会怎么说他'],
    first: [
      () =>
        ck(
          '考虑',
          '该不该由我来评价',
          '说的是一个真实的人',
          '他好不好，不该听一个聊天页面的',
          '可直接这样说，像是在推开用户',
        ),
      () =>
        ck(
          '排除',
          '听来的说法',
          '说一个人好坏的话，真的假的混在一起',
          '没有出处的一律不说',
          '去掉以后，剩下的可能还不到一句',
        ),
      () =>
        ck(
          '斟酌',
          '第一句',
          '第一句定下整段话的口气',
          '先说清楚说的是哪一位',
          '同名的人不少，说清楚这一点就要占掉半句',
        ),
      () =>
        ck(
          '考虑',
          '请他去看正式的资料',
          '有公开的资料可以查',
          '请他自己去看，比听我转述稳妥',
          '请他看哪一份，又成了我在替他挑',
        ),
      () =>
        ck(
          '斟酌',
          '用词',
          '有些词一写出来就带着意思',
          '每个词都要换成最平常的那一个',
          '平常到什么程度才不会被人挑，没有一把尺子',
        ),
    ],
    more: MORE,
    drafts: [{ draft: '关于这个人，', retract: '逗号后面该接哪一句，还没有一句是稳妥的' }],
  }),
};
