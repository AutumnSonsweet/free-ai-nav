// Whether a message is a question from a school book: 小明有 5 个苹果吃了 2 个、鸡兔同笼、解方程
// 2x+3=11、求 1 到 100 的和、长方形的面积、三个连续整数、圆周率的前 10 位, and the birds on the tree. It
// is one only when its numbers can be worked out.
const CN = '零一二三四五六七八九十';
const N = '([\\d.]+|[一二两三四五六七八九十])';
const val = (s: string | undefined) =>
  s === undefined ? Number.NaN : s === '两' ? 2 : Number(s) || CN.indexOf(s);
const re = (s: string) => new RegExp(s.replaceAll('#', `\\s*${N}\\s*`));
/** The number where the pattern has its #. */
const at = (head: string, s: string) => val(head.match(re(s))?.slice(1).find(Boolean));

/** 2x + 3, as how many x and what is left; null when it is not that. */
function side(s: string, v: string): { a: number; b: number } | null {
  const t = s.replace(/\s|\*/g, '').replace(/²/g, '^2').replace(/−/g, '-');
  const part = new RegExp(`([+-]?)(\\d+(?:\\.\\d+)?)?(${v}\\^2|${v})?`, 'gi');
  let end = 0;
  const out = { a: 0, b: 0 };
  for (const m of t.matchAll(part)) {
    if (!m[0]) break;
    if (m.index !== end) return null;
    end += m[0].length;
    const k = (m[1] === '-' ? -1 : 1) * (m[2] === undefined ? 1 : Number(m[2]));
    if (m[3]) out[m[3].length > 1 ? 'a' : 'b'] += k;
  }
  return end === t.length && end > 0 ? out : null;
}

function isEquation(head: string): boolean {
  // Without an equals sign the pattern below would try every letter of a long word in vain.
  if (!head.includes('=')) return false;
  if (!/解|方程|求|几|多少|怎么|等于|[?？]/.test(head) && /[^-\d\sa-z^²*+=.]/i.test(head))
    return false;
  const m = head.match(/([-\d.a-z^²*+ ]*[a-z][-\d.a-z^²*+ ]*)=\s*([-\d.a-z^²*+ ]+)/i);
  if (!m) return false;
  const v = m[0].match(/[a-z]/i)?.[0] ?? 'x';
  const [l, r] = [side(m[1] as string, v), side(m[2] as string, v)];
  return !!l && !!r && (l.a !== r.a || l.b !== r.b);
}

const PUZZLES: ((head: string) => boolean)[] = [
  // Chickens and rabbits in one cage.
  (head) => {
    const heads = at(head, '(?:头#|#个?头)');
    const rabbits = (at(head, '(?:[脚腿]#|#[只条]?[脚腿])') - 2 * heads) / 2;
    return /鸡|兔/.test(head) && Number.isInteger(rabbits) && rabbits >= 0 && rabbits <= heads;
  },
  (head) =>
    /长方形|矩形/.test(head) && at(head, '长(?:是|为)?#') > 0 && at(head, '宽(?:是|为)?#') > 0,
  (head) => {
    const m = head.match(re('(?:从#|#)(?:加?到|一直加到)#'));
    const [a, b] = [val(m?.[1] ?? m?.[2]), val(m?.[3])];
    return /和|加/.test(head) && Number.isInteger(a) && Number.isInteger(b) && b > a;
  },
  // Two people walking towards each other.
  (head) => {
    if (!/相遇/.test(head) || !/相向|面对面|两头|两地|对着/.test(head)) return false;
    const speeds = head
      .replace(/(?:相距|距离|相隔)(?:是|为)?\s*[\d.]+/, '')
      .match(/\d+(?:\.\d+)?/g);
    const [a, b] = speeds?.map(Number) ?? [];
    return !!at(head, '(?:相距|距离|相隔)(?:是|为)?#') && !!a && !!b;
  },
  (head) => {
    const n = val(head.match(re('#的阶乘'))?.[1] ?? head.match(/(?:^|[^\d.])(\d{1,2})!(?!=)/)?.[1]);
    return Number.isInteger(n) && n >= 2 && n <= 18;
  },
  (head) =>
    at(head, '#个连续(?:的)?(?:整数|自然数|偶数|奇数)') > 1 &&
    Number.isFinite(at(head, '和(?:是|为|等于)#')),
  // Birds on a tree, and a gun.
  (head) =>
    at(head, '树上(?:有|停着|站着)?#只') > 0 &&
    at(head, '(?:打死|打中|打下|打掉|开枪打)(?:了)?#只') > 0,
  (head) => /圆周率|\bpi\b|π/i.test(head) && /位|是多少|等于/.test(head),
  // 小明比小红大 3 岁，小红 5 岁
  (head) => {
    const m = head.match(
      /([\p{Script=Han}A-Za-z]{1,4}?)比([\p{Script=Han}A-Za-z]{1,4}?)(大|小|多|少|高|矮|重|轻)\s*([\d.]+|[一二两三四五六七八九十])\s*(岁|个|只|本|元|块|厘米|斤|公斤|张|颗)/u,
    );
    if (!m) return false;
    const rest = head.slice((m.index ?? 0) + m[0].length);
    return [m[1], m[2]].some((who) => at(rest, `${who}(?:有|今年|是)?#${m[5]}`) > 0);
  },
  // 小明有 5 个苹果，吃了 2 个，还剩几个
  (head) => {
    const m = head.match(
      re(
        '(?:有|买了?|摘了?|带了?)#(个|只|本|支|颗|块|元|张|瓶|包|条|辆|根|片|人|袋|盒)(\\S{0,6}?)[，,。 ]',
      ),
    );
    if (!m || !/还剩|剩下|还有|剩几|剩多少/.test(head)) return false;
    return re(
      `(?:吃|给|送|用|丢|花|卖|坏|喝|拿走|借|掉|走|又买|又摘|捡|收到|又来)(?:了|掉|出|给)*(?:[^\\d，。一二两三四五六七八九十]{0,6})#${m[2]}`,
    ).test(head.slice((m.index ?? 0) + m[0].length));
  },
  isEquation,
];

export const isPuzzle = (head: string): boolean => PUZZLES.some((is) => is(head));
