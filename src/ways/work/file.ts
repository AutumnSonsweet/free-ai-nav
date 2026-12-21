// A change to a file of the demo project: where the thing to change really is, what the line says
// now and would say after, who else writes the same, and what the tests make of it.
import { Demo } from '../../skins/claudecode/demo.ts';
import type { Reading } from '../read.ts';

export type Op = 'swap' | 'add' | 'drop' | 'fix';

export interface Site {
  /** As it is called in the project, or as the message has it when there is no such file. */
  file: string;
  exists: boolean;
  lines: string[];
  op: Op;
  /** The line, from 1; 0 when what the message names is not in the file. */
  at: number;
  old: string;
  now: string;
  /** What the message calls it: 端口. */
  what: string;
  /** What stands there, and what is to stand there: 8000, 3000. */
  was: string;
  to: string;
  /** Other lines of the project that say the same, as grep prints them. */
  others: string[];
  /** Lines that read it. */
  users: string[];
  /** What pytest prints after the change. */
  tests: string[];
  /** The file it may have meant, when there is none of that name. */
  near: string;
  /** Why it is another file than the one named, when it is. */
  via: string;
  /** The line closest to what was asked, when nothing is called that. */
  like: string;
}

const demo = new Demo();
const files = demo.list(false).filter((f) => !f.endsWith('/'));
const text = (f: string) => demo.run(`cat ${f}`).out.split('\n');

/** Lines of the project that hold a text, as grep prints them. */
export const grep = (what: string): string[] =>
  what
    ? files.flatMap((f) =>
        text(f).flatMap((l, i) => (l.includes(what) ? [`${f}:${i + 1}:${l}`] : [])),
      )
    : [];

/** What people call the things in these files, and where each stands. */
const KEYS: [RegExp, RegExp][] = [
  [/端口号?|port/i, /port["']?\s*[:=]\s*(\d+)/i],
  [/问候|招呼|欢迎|你好|greeting|hello/i, /["']?(Hello[^"'\n]*)["']?$/],
  [/(?:用户|项目|应用)?名(?:字|称)|name/i, /name["']?\s*[:=]\s*"([^"]+)"/],
  [/标题|题目|title/i, /(?:<title>|^# |<h1>)([^<]+)/],
  [/函数|方法/, /^\s*def (\w+)/],
  [/flask/i, /^flask==([\d.]+)/],
  [/版本号?/, /==([\d.]+)/],
  [/依赖|安装包|第三方|库/, /^(\w+==[\d.]+)/],
  [/字体|font/i, /font-family:\s*([\w-]+)/],
  [/边距|间距|留白|margin/i, /margin:\s*(\w+)/],
  [/调试|debug/i, /DEBUG=(\w+)/],
  [/路由|网址|地址|路径|route/i, /route\("([^"]+)"\)/],
  [/断言|测试|用例|状态码/, /assert (.+)$/],
  [/样式|css/i, /href="([^"]+)"/],
  [/介绍|简介|说明|描述/, /^(A small .+)$/],
  [/命令|启动|运行/, /^\s+(python .+)$/],
  [/变量/, /^(\w+) = /],
];
const keyOf = (what: string) => KEYS.find(([k]) => k.test(what));

/** The words of the project, for when they are to be put into Chinese. */
const CHINESE: [RegExp, string][] = [
  [/Hello,? ?(?=\{)/, '你好，'],
  [/Hello,? ?World/, '你好，世界'],
  [/Hello/, '你好'],
  [/World/, '世界'],
  [/^demo$/, '演示'],
  [/A small web app\.?/, '一个小网站。'],
];
const meant = (to: string, was: string) =>
  /^(?:中文|汉语|汉字)的?$/.test(to) ? CHINESE.reduce((s, [a, b]) => s.replace(a, b), was) : to;

function resolve(named: string): string {
  const n = named.toLowerCase();
  return (
    files.find((f) => f.toLowerCase() === n) ??
    files.find((f) => f.toLowerCase().endsWith(`/${n}`)) ??
    files.find((f) => f.toLowerCase().replace(/\.\w+$/, '') === n) ??
    ''
  );
}

/** What the two tests of the project say once a line has become another. */
function tests(file: string, old: string, now: string): string[] {
  const ok = ['2 passed in 0.21s'];
  if (file === 'utils.py' && /Hello/.test(old) && !/Hello \{name\}/.test(now))
    return [
      `E   AssertionError: assert '${now.match(/f"([^"]*)"/)?.[1]?.replace('{name}', 'World') ?? ''}' == 'Hello World'`,
      '1 failed, 1 passed in 0.23s',
    ];
  if (file === 'config.json' && /"name"/.test(old) && !/"name"/.test(now))
    return ["E   KeyError: 'name'", '1 failed, 1 passed in 0.24s'];
  return ok;
}

/** The file something is in, when the message does not say: 端口 is in config.json. */
function holding(what: string): string {
  if (!what) return '';
  const key = keyOf(what)?.[1];
  return (
    files.find((f) => text(f).some((l) => l.includes(what))) ??
    (key && files.find((f) => text(f).some((l) => key.test(l)))) ??
    ''
  );
}

/** Where something new would go, by what it is, when no file is named. */
const PLACES: [RegExp, string][] = [
  [/测试|用例/, 'tests/test_app.py'],
  [/文档|说明|readme|教程/i, 'README.md'],
  [/按钮|页面|样式|链接|输入框|图标|菜单|弹窗|标题|图片|颜色|动画|主题|模式/, 'static/index.html'],
  [/配置|开关|参数/, 'config.json'],
  [/./, 'app.py'],
];

/** The line most like what was asked for: the one that has most of its letters. */
function closest(lines: string[], what: string): string {
  const has = (l: string) => [...new Set(what)].filter((c) => l.includes(c)).length;
  const full = lines.filter((l) => l.trim().length > 3);
  return [...full].sort((a, b) => has(b) - has(a))[0]?.trim() ?? '';
}

/** Where the change goes. */
export function locate(r: Reading): Site | undefined {
  if (r.want !== 'edit') return undefined;
  const op = r.op || 'swap';
  const place = /add|fix/.test(op) && PLACES.find(([on]) => on.test(r.from))?.[1];
  const named = r.file ? resolve(r.file) : holding(r.from) || (place ? resolve(place) : '');
  if (!r.file && !named) return undefined;
  const ext = (r.file || named).split('.').pop() ?? '';
  const re = keyOf(r.from)?.[1];
  const has = (f: string) => text(f).some((l) => (r.from && l.includes(r.from)) || re?.test(l));
  // 问候语 of app.py: it only calls greet, and the words are in utils.py.
  const near = (f: string) =>
    text(named).some((l) => l.includes(f.replace(/\.\w+$/, '')))
      ? 2
      : /\.(?:py|html|json)$/.test(f)
        ? 1
        : 0;
  const file =
    named && /swap|drop/.test(op) && !has(named)
      ? ([...files].filter(has).sort((a, b) => near(b) - near(a))[0] ?? named)
      : named;
  const lines = file ? text(file) : [];
  const base: Site = {
    file: file || r.file,
    exists: file !== '',
    lines,
    op,
    at: 0,
    old: '',
    now: '',
    what: r.from || r.act || '要改的地方',
    was: r.from,
    to: r.to,
    others: [],
    users: [],
    tests: ['2 passed in 0.21s'],
    near: file || files.find((f) => f.endsWith(`.${ext}`)) || 'README.md',
    via: '',
    like: closest(lines, r.from),
  };
  if (!file) return base;
  if (op === 'add' || op === 'fix') {
    // Something is to be added or mended: at the first thing the file defines.
    const at = Math.max(lines.findIndex((l) => /^(?:def |body|\s+"|##? |<h1)/.test(l)) + 1, 1);
    return { ...base, at, old: lines[at - 1] as string, now: lines[at - 1] as string };
  }
  const plain = lines.findIndex((l) => r.from && l.includes(r.from)) + 1;
  const at = plain || (re ? lines.findIndex((l) => re.test(l)) + 1 : 0);
  if (!at) return base;
  const old = lines[at - 1] as string;
  const was = plain ? r.from : (old.match(re as RegExp)?.[1] as string);
  const to = meant(r.to, was);
  const now = op === 'drop' ? '' : old.replace(was, to);
  const key = keyOf(base.what)?.[0].source.match(/[a-z]+$/)?.[0] ?? '';
  return {
    ...base,
    at,
    old,
    now,
    was,
    to,
    others: grep(was).filter((h) => !h.startsWith(`${file}:${at}:`) && was.length > 2),
    users: key ? grep(`["${key}"]`) : [],
    tests: tests(file, old, now),
    via:
      file === named
        ? ''
        : `${named} 里没有直接写${base.what}，它用的是 ${file} 里的，在第 ${at} 行`,
  };
}
