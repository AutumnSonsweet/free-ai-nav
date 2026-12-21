// What Claude Code finds out about the message by treating it as a file: every figure it prints is
// what the command would print.
import { cpLen } from '../../engine/text.ts';
import { is, type Kit, type Step } from '../kit.ts';
import { type Look, looking } from '../parts.ts';
import { MAKING, type Reading } from '../read.ts';
import { bash, py, tool } from './tools.ts';

type Said = [text: string, ...tools: NonNullable<Step['tools']>];

const FILE = 'question.txt';
const count = (s: string, c: RegExp) => (s.match(c) ?? []).length;
/** The bytes of a text before its first character that is not ASCII. */
const ascii = (s: string) => /^[\p{ASCII}]*/u.exec(s)?.[0].length ?? 0;

const asks = (r: Reading): Look<Said>[] => {
  const t = r.ask.replace(/\n/g, ' ');
  const topic = r.topic && `「${r.topic}」`;
  const thing =
    topic ||
    (MAKING.test(r.want) ? '这个要求' : is(r, 'tell', 'greet', 'noise') ? '这句话' : '这个问题');
  // What has a quote or a dollar in it would not go through the shell as it stands.
  const plain = !/["'$`\\]/.test(t);
  return [
    () => [
      `把原话存成文件，数一下，${cpLen(t)} 个字符，加上换行是 ${cpLen(t) + 1}。没有验收标准，先把长度当标准：回答不能比它短。`,
      tool('Write', FILE, `Wrote 1 line to ${FILE}`),
      bash(`wc -m ${FILE}`, `${cpLen(t) + 1} ${FILE}`),
    ],
    () => [
      count(t, /[？?]/g)
        ? `原话里有${count(t, /[？?]/g) > 1 ? '不止一个' : '一个'}问号，按提问处理。回答里一个问号都不能有，不然就成了两个人互相问。`
        : `原话里没有问号。${topic}可能是提问，也可能是通知。两种要走的流程不一样，先按提问建分支。`,
      bash(`grep -c "[？?]" ${FILE}`, count(t, /[？?]/g) ? '1' : '0'),
    ],
    () =>
      /[^\p{ASCII}]/u.test(t)
        ? [
            `检查编码，转成 ASCII 在第 ${ascii(t)} 个字节就停了。原话是中文，回答也用中文，变量名还是用英文，这样两边都不完整。`,
            bash(`iconv -t ascii ${FILE}`, `iconv: illegal input sequence at position ${ascii(t)}`),
          ]
        : undefined,
    () =>
      cpLen(t) > 3 && cpLen(t) < 30
        ? [
            '倒着读一遍，看看有没有藏着别的意思。没有。正着读也只读出一个意思，那就按这一个做。',
            bash(`rev ${FILE}`, [...t].reverse().join('')),
          ]
        : undefined,
    () =>
      /必须|不要|只能|不能/.test(t)
        ? undefined
        : [
            '搜一下限制条件，「必须」「不要」「只能」一个都没有。没有限制，就是做成什么样都算对，也就是没有办法证明做对了。',
            bash(`grep -E "必须|不要|只能" ${FILE}`, '(No output)'),
          ],
    () => [
      `查一下${thing}以前有没有人提过。没有提交记录，是新的。新的不会有人写过做法，也不会有人写过不要做。`,
      bash(`git log --oneline -- ${FILE} | wc -l`, '0'),
    ],
    () => {
      const kinds = new Set(t).size;
      return plain && cpLen(t) > 3
        ? [
            `看一下原话的信息量：${cpLen(t)} 个字符，去重以后 ${kinds} 个。${kinds === cpLen(t) ? '没有一个重复，他写得比我的代码干净。' : `重复的 ${cpLen(t) - kinds} 个先留着，说不定是有意的。`}`,
            py(`s='${t}'; print(len(s), len(set(s)))`, `${cpLen(t)} ${kinds}`),
          ]
        : undefined;
    },
    (_p, w) => [
      `把「${w}」加进标签，方便以后找同类的。现在这个标签下面只有一条，点进去还是它。`,
      tool('Update', 'tags.txt', 'Updated tags.txt with 1 addition', `+ ${w}`),
      bash(`grep -c "${w}" ${FILE}`, '1'),
    ],
    ({ clauses }) => [
      `在原话下面补一行「完成的标准」。「${clauses[0]}」要到什么程度算完成，写了三个字又删掉了，先留一个 TODO。`,
      tool('Update', FILE, `Updated ${FILE} with 1 addition`, '+ TODO: 完成的标准'),
    ],
    () => [
      `把原话设成只读，免得改着改着，把${topic || '要求'}改成自己会做的。设完才想起来，「完成的标准」也没有地方可以写了。`,
      bash(`chmod 444 ${FILE} && ls -l ${FILE} | cut -c1-10`, '-r--r--r--'),
    ],
    () => [
      `给${thing}开一个分支。分支名用原话太长，用拼音看不懂，用编号，过几天就不知道是哪一个。先用编号。`,
      bash('git switch -c issue-1', "Switched to a new branch 'issue-1'"),
    ],
    () => [
      `看一下文件类型，是文本。没有附件，也没有截图，${topic ? `${topic}能用的信息` : '能用的信息'}都在这一行里了。这一行我已经看过了。`,
      bash(
        `file ${FILE}`,
        `${FILE}: ${/[^\p{ASCII}]/u.test(t) ? 'Unicode text, UTF-8 text' : 'ASCII text'}`,
      ),
    ],
    () => [
      `备份一份原话，比一下，两份一样。以后要是发现做的不是${thing}，可以确定不是它变了，是我变了。`,
      bash(`cp ${FILE} ${FILE}.bak && cmp ${FILE} ${FILE}.bak`, '(No output)'),
    ],
    () => [
      `估一下${topic && `${topic}的`}工作量，原话只有 1 行，按行数算是最小的任务。按行数估不太准，可是手边没有别的可以数。`,
      bash(`wc -l ${FILE}`, `1 ${FILE}`),
    ],
    (_p, w) => [
      `按惯例先写计划。第一项是弄清楚「${w}」，第二项是动手，第三项是检查第一项。列完发现第一项就是用户在问的。`,
      { name: 'Update Todos', out: [`☐ 弄清楚「${w}」`, '☐ 动手', `☐ 检查「${w}」弄清楚没有`] },
    ],
  ];
};

export const asker = (r: Reading, k: Kit) =>
  looking(k, r.grave ? [] : asks(r), ([text, ...tools]) => ({ text, tools }), 'ask', 5);
