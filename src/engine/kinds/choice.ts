// 租房还是买房哪个好、推荐一部电影: picking one for the user.
import type { Kind } from './index.ts';

/** 吃了药还是头疼、我还是想去北京: 还是 says “still” here, and offers no choice. */
function still(head: string): boolean {
  const m = head.match(/([^，,。？?\n]{1,20}?)还是([^，,。？?\n]{1,16})/);
  const [a, b] = [m?.[1] ?? '', m?.[2] ?? ''];
  if (!a || !b) return false;
  // 吃过了还是没吃: the same word on both sides is a choice after all.
  if ([...a].some((ch) => !/[我你他她了的]/.test(ch) && b.includes(ch))) return false;
  return (
    /了|过|[\d一两二三几]+[遍次天年]/.test(a) ||
    /^[我你他她它咱]们?$/.test(a) ||
    /^(?:很|好|没|不|老是|总是|会|觉得|想|有点|报错)/.test(b)
  );
}

/** 租房还是买房: two things set against each other. */
function pair(head: string): boolean {
  if (!/(还是|哪个|哪种|谁更|vs|怎么选|怎么挑|\bor\b)/i.test(head) || still(head)) return false;
  const m = head.match(
    /(.{1,12}?)(还是|和|跟|与|vs\.?|VS|\sor\s)(.{1,12}?)(?:[学买选吃用看去]?哪个|哪种|谁|更|比较|好|应?该?怎么[选挑]|\sfor\s|[？?]|$)/,
  );
  const a = (m?.[1] ?? '')
    .replace(/^.*[，,]/, '')
    .replace(/^(我们|我|你|咱)?(到底|应该|该|是|要)?/, '')
    .trim();
  return a !== '' && (m?.[3] ?? '').replace(/(哪个|哪种|谁).*$/, '').trim() !== '';
}

/** 今晚吃什么、周末去哪玩、送男朋友什么礼物好: asked to pick, without the word 推荐. */
const PICK = [
  /吃(?:点)?什么|吃啥/,
  /去哪(?:儿|里)?玩|去哪(?:儿|里)?逛|玩什么/,
  /什么礼物|送\S{0,6}什么|送点啥/,
  /看什么|看啥|有(?:什么|啥)好看的/,
  /有(?:什么|啥|哪些)好玩的/,
  /有(?:什么|啥|哪些)好吃的/,
  /听什么|听啥/,
  /穿什么|穿啥/,
  /买什么|买啥/,
  /\bwhat (?:should|can|do|to) (?:i |we )?(?:eat|cook|order)\b/i,
  /\bwhat (?:should|can|do|to) (?:i |we )?(?:watch|read)\b/i,
  /\bwhat (?:should|can|do|to) (?:i |we )?wear\b/i,
];

/** 推荐一部电影、蓝牙耳机推荐、大学选什么专业好: something is asked for, and it is named. */
function wanted(head: string): boolean {
  if (PICK.some((re) => re.test(head)) && !/怎么|为什么|是什么/.test(head)) return true;
  const en = head.match(
    /\b(?:recommend|suggest)\s+(?:me\s+)?(?:a|an|some|one|two|three|a few)?\s*(?:good|great|nice|new|fun)?\s*([a-z]+)/i,
  );
  if (en && !/^(?:me|you|it|that|this)$/i.test(en[1] as string)) return true;
  const m = head.match(
    /推荐(?:一下|下)?\s*(?:([一二两三几\d]+\s*[个部本首款家种条些])|[个部本首款家种条些](?=\S))?\s*(?:好看的|好用的|好听的|好吃的|好的)?([^，。？?！!\s]{1,12})/,
  );
  if (m) return (m[2] as string).replace(/[吧呗啊呀]$/, '') !== '';
  return (
    /^(?:求|有没有)?\s*([^，,。？?！!\s]{2,12}?)推荐/.test(head) ||
    /[选报学买送用]什么([^，,。？?\s]{1,6}?)(?:比较|最|更)?(?:好|合适)[呢啊？?。]*$/.test(head)
  );
}

export const choice: Kind = { id: 'choice', takes: (f) => pair(f.head) || wanted(f.head) };
