// 我妈妈去世了、活着好累、怎么安慰刚失去亲人的朋友: something too heavy to play with. All it
// thinks about is how to put a few words properly. Nothing is counted, no age or date is asked
// for, and nothing is made of how long the message is.
import { careOf } from '../care.ts';
import { type Check, ck, type Group } from '../line.ts';
import { q } from '../text.ts';
import type { Sober } from './index.ts';

type Sort = 'loss' | 'ill' | 'heavy';

const LOSS =
  /去世|离世|过世|逝世|病逝|过身|走了|没了|不在了|失去|葬礼|追悼|节哀|遗|流产|自杀|\b(?:passed away|died|funeral|miscarriage)\b/i;
const ILL = /癌|瘤|白血病|确诊|病|ICU|临终|\b(?:cancer|ill)\b/i;
/** 怎么安慰朋友: asked what to say to somebody else. */
const FOR_OTHER = /安慰|怎么(?:跟|和|对|劝)|说什么|comfort|what (?:do|should) i say/i;

/** What a sort is called, the first words that come to mind, why not, and what is never said. */
const WORDS: Record<
  Sort,
  { what: string; first: string; off: string; second: string; worry: string; never: string }
> = {
  loss: {
    what: '有人离开了',
    first: '「节哀」',
    off: '这两个字用得太多，听上去像客套话',
    second: '「听到这个消息，我很难过」',
    worry: '这句话要说得像真的，不能像是在背',
    never: '「想开点」「都会过去的」',
  },
  ill: {
    what: '身体出了大事',
    first: '「早日康复」',
    off: '这是写在贺卡上的话，离他眼下的处境太远',
    second: '「这段时间一定很不好过」',
    worry: '他也许最不想听的，就是别人替他说有多难',
    never: '「没事的」「别想太多」',
  },
  heavy: {
    what: '他撑得很累',
    first: '「辛苦了」',
    off: '他说的不是忙，这三个字接不住',
    second: '「愿意说出来就好」',
    worry: '说得太满，像是以为一句话就能让他好起来',
    never: '「大家都一样」「你要坚强」',
  },
};

const groups = (sort: Sort, other: boolean): Group[] => [
  {
    name: '他说这句话是想要什么',
    hook: '他想听到什么，还没有想清楚',
    checks: [
      () =>
        ck(
          '考虑',
          '只是陪着说话',
          '有的人说出来，并不是要一个办法',
          '先接住这句话，别的可以晚一点',
          '只接住，不往下说，他也可能觉得没有人在听',
        ),
      () =>
        ck(
          '考虑',
          '要不要给建议',
          '有些建议是有用的',
          '现在给，多半太早',
          '可他要是正为具体的事发愁，不提又帮不上忙',
        ),
      () =>
        ck(
          '考虑',
          '要不要请他多说一点',
          '愿意说的人，问一句就会往下说',
          '可以写「想说的话，可以慢慢说」',
          '不愿意说的人，会觉得又多了一件要应付的事',
        ),
    ],
  },
  {
    name: '该用哪些词',
    hook: '有几个词还没有选好',
    checks: [
      () =>
        ck(
          '斟酌',
          '怎么说这件事',
          '直说显得硬，绕着说又像在躲',
          '照他自己用的词来说，最不容易出错',
          '他用这个词，是因为习惯，还是因为别的词说不出口，我不知道',
        ),
      () =>
        ck(
          '斟酌',
          '「你」和「您」',
          '称呼一变，远近就变了',
          '「您」客气，「你」近一些',
          '太客气像公事，太近又像装熟',
        ),
      () =>
        ck(
          '斟酌',
          '要不要说「理解」',
          '「我理解你的感受」说起来最顺手',
          '没有经历过的人，不该说这一句',
          '不说这一句，就得换一种办法让他知道我听进去了',
        ),
    ],
  },
  {
    name: '最后一句怎么收',
    hook: '最后一句停在哪里，还没有定',
    checks: [
      () =>
        ck(
          '斟酌',
          '最后一句',
          '话停在哪里，他读完就停在哪里',
          '「先照顾好自己」比较平',
          '平是平，可他要是正顾不上自己，这句话就成了要求',
        ),
      sort === 'loss'
        ? () =>
            ck(
              '考虑',
              '要不要提后面要办的事',
              '这种时候有不少事等着办',
              '可以先不提，等他问起来再说',
              '他现在最发愁的，也可能正是这些事',
            )
        : () =>
            ck(
              '考虑',
              '要不要提一个能找的人',
              '有些话跟身边的人说，比跟我说管用',
              '可以提一句 12356，那是全国统一的心理援助热线',
              '放在开头像是要把他推给别人，放在最后又怕他没有看到',
            ),
      () =>
        ck(
          '考虑',
          '要不要说「我在」',
          '这两个字最短，也最像一个承诺',
          '说了就要做得到',
          '我只在这个页面里，这一点不能让他误会',
        ),
    ],
  },
  {
    name: '换成他来读一遍',
    hook: '写好的这几句，还没有站在他那边读过',
    checks: [
      () =>
        ck(
          '重读',
          '前两句',
          '他现在读字，多半读得很慢',
          '前两句短，读得下去',
          '短的句子停顿多，读起来会不会显得冷',
        ),
      () =>
        ck(
          '重读',
          '有没有哪一句像在讲道理',
          '道理他都知道',
          '有一句带着「应该」，要去掉',
          '去掉之后，前后两句接不上，得重新写',
        ),
      () =>
        ck(
          '重读',
          '有没有哪一句是说给我自己听的',
          '有的话写出来，是为了显得周到',
          '有一句可以不要',
          '删到最后，只剩下几个字；这几个字够不够，我拿不准',
        ),
    ],
  },
  {
    name: other ? '朋友听到会怎样' : '要不要换一种说法',
    hook: other ? '这句话要由用户去说，还没有想过朋友听到会怎样' : '同样的意思，还可以换一种说法',
    checks: [
      () =>
        other
          ? ck(
              '考虑',
              '话由谁来说',
              '同一句话，熟的人说和不熟的人说不一样',
              '写得平常一点，用户换成自己的口气也说得出来',
              '写得太平常，他会觉得自己本来也想得到',
            )
          : ck(
              '比较',
              '两种写法',
              '一种先说他，一种先说我',
              '先说他的那一种更合适',
              '先说他，就要说得准，而我知道的只有这一句',
            ),
      () =>
        ck(
          '考虑',
          '什么都不说，只说一句',
          '有时候话越少越好',
          '只留一句，其余的都不写',
          '只留哪一句，又要从头选',
        ),
      () =>
        ck(
          '斟酌',
          '句子之间的停顿',
          '停顿给人喘气的地方',
          '一句一行，不连成一段',
          '分得太开，又像在念稿子',
        ),
    ],
  },
];

export const grave: Sober = {
  id: 'grave',
  // A crisis is answered before any thinking starts; should one get here, it is never played with.
  takes: (f) => careOf(f.raw) === 'grave' || careOf(f.raw) === 'crisis',
  line(f) {
    const sort: Sort = LOSS.test(f.head) ? 'loss' : ILL.test(f.head) ? 'ill' : 'heavy';
    const w = WORDS[sort];
    const other = FOR_OTHER.test(f.head);
    const first: Check[] = [
      () =>
        ck(
          '理解',
          '用户说的事',
          '先把这句话听清楚',
          other ? '用户想知道该对人说什么' : `用户说的是：${w.what}`,
          '回的话要对得上这件事的分量，轻了不合适，重了也不合适',
        ),
      () => ck('斟酌', '第一句话', '第一句最要紧', `最先想到的是${w.first}`, w.off),
      () => ck('斟酌', '换一个开头', `${w.first}不合适，就要换一句`, `${w.second}好一些`, w.worry),
      () =>
        ck(
          '排除',
          '不该说的话',
          '有些话是好意，听着却难受',
          `${w.never}这一类不说`,
          '去掉这些，剩下能说的就不多了',
        ),
      () =>
        ck(
          '考虑',
          '要不要问是怎么回事',
          '问了，他可以接着说下去',
          '愿意说的人，不问也会说',
          '不愿意说的人，要为了回答我，把事情再讲一遍',
        ),
      () =>
        ck(
          '斟酌',
          '语气',
          '同样的话，语气不对就变了味',
          '平平地说，不加感叹号，也不加表情',
          '太平了，又像是在念',
        ),
      () =>
        ck(
          '考虑',
          '写几句',
          '这种时候没有人想读一大段',
          '两三句就够了',
          '只有两三句，每一个字都要站得住',
        ),
    ];
    return {
      name: '想好怎么回这句话',
      gist: other
        ? '用户想安慰一个人，不知道怎么开口'
        : `用户说了${q(f.n <= 16 ? f.raw : '一件很重的事')}`,
      guess: ['想有人听他说', '想知道接下来该怎么办'],
      first,
      more: groups(sort, other),
      drafts: [
        { draft: w.first.slice(1, -1), retract: w.off },
        { draft: w.second.slice(1, -1), retract: w.worry },
      ],
    };
  },
};
