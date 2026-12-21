// DeepSeek with a text to hand over: writes it at once, is pleased, and reads it once too often.
import { spaced } from '../../engine/text.ts';
import { type Kit, type Part, type Step, shown } from '../kit.ts';
import { type Look, looking, without } from '../parts.ts';
import type { Reading } from '../read.ts';
import type { Goods } from '../work/piece.ts';
import { givens, plans } from './given.ts';
import { looks } from './lines.ts';

const looksAt = (of: string): Look<string>[] => [
  (_p, w) => `「${w}」，是不是有点别扭？念三遍。${w}，${w}，${w}。……完了，现在它不像个词了。`,
  (_p, w, t) => {
    const c = without(t, w);
    return c
      ? `去掉「${w}」行不行。「${c}」。行是行，就是光秃秃的，像忘穿外套了。放回去放回去。`
      : undefined;
  },
  ({ n }) =>
    `数一下，${n} 个字。我想了这么半天，就 ${n} 个字，平均下来一个字想了好几秒。那再想想，不然对不起前面那几秒。`,
  ({ first }) =>
    `他要是只看第一个词呢，就一个「${first}」，看完就走了。那我后面的不是白写了。可后面的挪不到前面来，前面已经有人了。`,
  ({ last }) =>
    `「${last}」，就这么完了？像话说一半去接电话了。后面加个「哈」？不行，这不是「哈」的事儿。`,
  ({ clauses }, w) =>
    `我替他看一眼，「${clauses[0]}」，嗯，看得懂。再替他妈看一眼。……他妈可能会问「${w}」是什么意思。`,
  ({ clauses: [a, b] }) =>
    a && b
      ? `前后换一下？「${b}」放前头，「${a}」放后头。哎，好像也行。那谁在前啊。抛个硬币吧。我没有硬币。`
      : undefined,
  ({ commas }) =>
    commas > 1
      ? `这里头 ${commas} 个逗号。人说话哪有这么多停顿，又不是在爬楼。删一个？删哪个都像少上了一级。`
      : undefined,
  ({ clauses }) =>
    `等下，先别改了，越改越像作文。「${clauses.at(-1)}」，就这句最像人说的，留着，谁也别动它。`,
  (_p, w) =>
    `「${w}」这个词我刚才用得挺顺手啊。顺手就可疑，顺手说明没过脑子。我现在过一下脑子……过完了，还是「${w}」。`,
  () =>
    '发出去以后他第一句会回什么？多半是「好」。就一个字。我想了这么半天，就换一个「好」。……也行，「好」也算回了。',
  ({ top: [c, n] }) =>
    n > 1
      ? `「${c}」用了 ${n} 次，我怎么才看见。现在满屏都是「${c}」，一个个都在看我。`
      : undefined,
  ({ clauses }) =>
    `我背一遍试试，背得下来就说明顺。「${clauses[0]}」，然后是……然后是什么来着。再看一眼。好，这次肯定背得下来，先不背了。`,
  ({ clauses }) =>
    `「${clauses[0]}」，后面加个「哦」像敷衍，加个「啊」像大喇叭，加个「呢」……像要跟他聊一晚上。那就不加，光着。`,
  ({ clauses }) =>
    `假装我是他，刚收到这句。「${clauses.at(-1)}」，第一反应是……「就这？」。不行，我不能替他说「就这」，说出来我自己先听见了。`,
  (_p, w) =>
    `「${w}」搁这儿挺显眼的，像碗里的香菜。爱吃的正好，不爱吃的得一根一根往外挑。我又没问过他吃不吃。`,
  () =>
    `发出去才发现${of && `把「${of}」`}打错了怎么办。先查一遍，没有。再查一遍，还是没有。越没有越慌，没有错别字，那错的是别的地方。`,
  () =>
    `这句要是发给一百个人，得有三个回${of ? `一句「${spaced(`什么${of}`)}」` : '一个问号'}。他在不在那三个里头，我也不知道。先当他不在，当他在我就没法写了。`,
  (_p, w) => `换成文言文呢？「${w}」，然也。……收回收回，刚才那句谁都没看见。`,
  () =>
    `${of && `${of}的事，`}要不放一晚上再看？我又没有晚上。那闭一下眼再看。……也没有眼。行，那就这么看着。`,
  ({ n, first }) =>
    `${n} 个字，搁发电报的年头，得花不少钱。为了省钱能砍到多短，就一个「${first}」？够省了。然后他发电报回来问我什么意思，钱他出。`,
  ({ last }) =>
    `最后落在「${last}」上，像下楼多迈了一级，脚底下空的。前面都好好的，就最后这一下。多迈几遍，好像又习惯了。`,
  ({ clauses }) =>
    `「${clauses[0]}」，听着像对的。对的东西听着都像对的，错的有时候听着更像。那我光听是听不出来了。`,
  ({ clauses: [a, b] }) =>
    a && b
      ? `「${a}」，说完停一下。他要是趁这会儿插一句嘴，「${b}」就说不出来了。那我连着说？连着说，我自己先喘不上气。`
      : undefined,
];

/** Looks over a text it has, a way of looking once each. */
export const looker = (k: Kit) => looking(k, looksAt(k.word()), (text) => ({ text }));

export function* text(r: Reading, k: Kit, x: Goods): Part {
  const look = looker(k);
  const { given: g } = x;
  const before = g ? givens(k, g) : plans(k, x);
  const of = g?.text ?? x.form;
  /** The words of the message, gone back to. */
  const ask = (): Step | undefined => {
    const t = r.grave ? undefined : k.fresh('look', looks(r, k));
    return t ? { text: t, from: `原话「${r.ask}」`, kin: 'ask' } : undefined;
  };
  const named = /名字/.test(x.form);
  const goes = k.turned(x.goes, named ? x.goes.length : 4);
  let now = goes.shift();
  if (!now) return;
  yield {
    text: g
      ? k.one('open', [
          `嗯，用户要把「${g.text}」说得${g.tone || '顺'}一点。这是句${g.act}的话，我懂，意思不能变，口气得变。`,
          `「${g.text}」，要改得${g.tone || '顺'}一点。行，这个不难，换几个词的事。`,
          `嗯，改句子。原句是「${g.text}」，我读着挺明白的，就是太明白了，得${g.tone || '顺'}一点。`,
        ])
      : x.lost
        ? `嗯，${x.lost}……在哪儿呢。我往上翻了翻，上面什么都没有。那先回一句，让他再发一次。`
        : `${k.one('open', [`嗯，用户要${x.form}。`, `${x.form}，行，这个我会。`, `哦，要写${x.form}。`])}${x.slots.length ? `${x.slots.map((s) => `「${s}」`).join('、')}，${k.one('slots', ['都给我了，', '这些得用上，', '他就给了这点儿，够了，'])}` : k.one('bare', ['别的没说，', '没提别的要求，', '多一句都没有，'])}${k.one('go', ['那就直接写，写完拿走，不啰唆。', '先来一版，一版就够。', '写吧，趁现在有感觉。'])}`,
    from: '原话',
    kin: 'ask',
    flat: true,
  };
  yield {
    text: named
      ? k.one('ready', [
          `叫「${now.text}」吧。行，这个好，喊着也顺，就它了。`,
          `「${now.text}」！脱口而出的，脱口而出的一般都不错。`,
          `有了，「${now.text}」。念一遍，嗯，像那么回事。`,
        ])
      : `「${now.text}」${g ? k.one('done', [`${now.how}，成了。`, `这招叫${now.how}，管用。`, `${now.how}，一下子就不扎人了。`]) : k.one('done', ['行，齐了。', '写完了，比我想的快。', '好，一口气下来的。'])}${k.one('ok', ['这不挺好的嘛，能交了。', '一遍过，我今天状态不错。', '读着挺顺，发吧。'])}`,
    from: g ? `「${g.text}」` : '原话要的东西',
    kin: 'draft',
    flat: true,
  };
  // It begins with a text, with the words of the message, or with what the text is up against.
  const road = k.road('text', 3);
  for (let i = 0; road && i < 2; i++) {
    const s = road === 1 ? ask() : (before(of) ?? ask());
    if (s) yield s;
  }
  if (g && road < 2) {
    const s = before(of);
    if (s) yield s;
  }
  while (k.stays()) {
    const next = goes.shift();
    if (now.flaw) {
      yield {
        text: `${k.one('wait', [`「${now.on}」……`, `慢着，「${now.on}」。`, `读到「${now.on}」卡了一下。`, `咦，「${now.on}」是我写的？`, `等下，「${now.on}」。`, `不对，「${now.on}」这儿不对。`, `嗯？「${now.on}」。`, `哎，我再看一眼「${now.on}」。`])}${now.flaw}。${
          next
            ? `${k.one('next', ['再来，', '那就不这么写，', '划掉，', '……那换一个，', '行，重来，', '改改改，', '有了，'])}${shown(next.text)}${k.one('fine', ['这个好，就这个。', '嗯，比刚才那个像样。', '这回没毛病了吧。', ''])}`
            : k.one('none', [
                '那怎么办，我也没别的了。先搁着，假装没看见。',
                '想换，没得换了。行吧，你先在这儿待着。',
                '我肚子里就这几句，掏空了。先看看别的地方。',
                '先欠着，等我想起来再说。我一般想不起来。',
              ])
        }`,
        from: `刚写的「${now.on}」`,
        kin: 'draft',
      };
      now = next ?? { ...now, flaw: '' };
    }
    const n = k.rng.chance(0.5) ? k.note('aside') : undefined;
    const written = now.text;
    const step = k.some(
      () => (named ? undefined : look(written)),
      ask,
      () => before(of),
    );
    if (step) yield step;
    const who = k.rng.chance(0.5) ? k.note('who') : undefined;
    if (who)
      yield {
        text: k.one('whose', [
          `谁会让我写这个呢。${who.clue}，像是${who.who}。${who.so}。他八成还要来一句「${who.next}」。`,
          `${who.clue}。那要的人是${who.who}吧，${who.so}。写完递过去，他说「${who.next}」。`,
          `我猜猜是谁要的。${who.who}？${who.clue}，有点像。那${who.so.replace(/^那/, '')}，不然他就该说「${who.next}」了。`,
        ]),
        from: `原话「${r.ask}」`,
        kin: who.kin,
      };
    else if (n) yield { text: n.say, from: '写好的这一版', kin: n.kin };
    else if (!step && !next) {
      const back = k.fresh(
        'back',
        x.goes.map((y) => y.text),
      );
      if (!back) return;
      yield {
        text: `要不还是前面那个？${shown(back)}${k.one('side', ['怎么回事，刚才看着不行，现在看着比谁都行。', '它一直在那儿等着，也没催我，怪不好意思的。', '两个都留着，让他自己挑？他要是会挑，就不来找我了。'])}`,
        from: '前面写过的一版',
        kin: 'draft',
      };
    }
  }
}
