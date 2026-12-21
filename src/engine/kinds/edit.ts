// 把 README 里的 Hello World 改成小写: a change to a named file.
import { chore } from '../tech.ts';
import type { Kind } from './index.ts';

/** A file named in the message: README.md, src/app.py, .gitignore. */
const fileIn = (head: string, files: string[]) =>
  files[0] ??
  head.match(
    /(?:^|[\s「"'`在往给])(\.[A-Za-z][\w.-]*|[\w\-./\\]*[\w-]\.[A-Za-z]{1,6})(?![\w])/,
  )?.[1];
const ROW = /第\s*(?:\d+|[一二三四五六七八九十])\s*行/;
const CHANGE = '(?:改成|改为|换成|替换成|替换为|变成)';
const BA = new RegExp(
  `[把将]\\s*(?:(.+?)\\s*(?:里面|里|中)的?\\s*)?(.+?)\\s*${CHANGE}\\s*(.+?)(?=[，,。；;！!]|$)`,
);
const BARE = new RegExp(
  `^\\s*(\\S*?\\.\\w+|[A-Za-z]+)\\s*(?:里面|里|中)?的?\\s*(.+?)\\s*${CHANGE}\\s*(.+?)(?=[，,。；;！!]|$)`,
);

/** 把 README 里的 Hello World 改成小写、change the port in app.py to 3000. */
function swaps(head: string, files: string[]): boolean {
  if (
    /\b(?:change|set)\s+(?:the\s+)?(.+?)\s+in\s+(\S+\.\w+)\s+to\s+(.+?)\s*$/i.test(head) ||
    /\b(?:change|replace|rename)\s+(?:the\s+)?(.+?)\s+(?:to|with)\s+(.+?)\s+in\s+(\S+\.\w+)\s*$/i.test(
      head,
    )
  )
    return true;
  let from = ((head.match(BA) ?? head.match(BARE))?.[2] ?? '')
    .trim()
    .replace(/\s*(?:全部|全都|全|都)$/, '');
  // 把 config.json 的 port 换成 3000: the file and what is in it run together.
  if (files[0] && from.startsWith(files[0])) from = from.slice(files[0].length).trim();
  return (
    from.replace(/^(?:里面|里|中)?的\s*/, '').replace(new RegExp(`^${ROW.source}的?\\s*`), '') !==
    ''
  );
}

/** 删掉 utils.py 第 12 行那个 print、删除第 40 到 45 行、remove the console.log in utils.js. */
function cuts(head: string, files: string[]): boolean {
  if (
    /\b(?:remove|delete|drop)\s+(?:the\s+|all\s+(?:the\s+)?)?(.+?)\s+(?:in|from)\s+(\S+\.\w+)/i.test(
      head,
    )
  )
    return true;
  if (!/删掉|删除|删了|去掉|去除|移除/.test(head) || !fileIn(head, files)) return false;
  if (ROW.test(head) || /第\s*\d+\s*(?:到|至|-|~)\s*(?:第\s*)?\d+\s*行|\blines?\s+\d+/i.test(head))
    return true;
  const target =
    head.match(
      /(?:那个|那行|这行|那段|里的|中的|行的)\s*([^，,。；;\s]+?)\s*(?:全都|全部|都|全)?\s*(?:删掉|删除|删了|去掉|$)/,
    )?.[1] ??
    head.match(
      /(?:删掉|删除|去掉|移除)\s*(?:\S+\.\w+\s*(?:里|中)?的?\s*)?(?:那个|那行|这行)?\s*([^，,。\s第]+?)\s*$/,
    )?.[1] ??
    '';
  return target.replace(/^(?:那个|那行)/, '') !== '';
}

/** 在 .gitignore 里加上 node_modules、add a .env line to .gitignore. */
function adds(head: string, files: string[]): boolean {
  if (/\badd\s+(?:a\s+line\s+)?(.+?)\s+(?:to|in)\s+(\S+\.\w+|\.\w+)\s*$/i.test(head)) return true;
  const m = head.match(
    /(?:在|往|给)\s*(\S+?)\s*(?:里面|里|中|末尾|结尾|开头|最后)*\s*(?:加上|加一行|添加|增加|插入|写上|加)\s*(.+?)\s*$/,
  );
  const what = (m?.[2] ?? '').replace(/^(?:一行|一个|一条|一句|个|条|行)\s*/, '');
  // 给 utils.ts 加单元测试 is work on a project, not a line to put in.
  if (!m || !what || /测试|单测|\btests?\b/i.test(what)) return false;
  return !!(fileIn(m[1] as string, files) ?? fileIn(head, files));
}

export const edit: Kind = {
  id: 'edit',
  takes: (f) =>
    (f.files.length > 0 || !chore(f.head)) && [swaps, cuts, adds].some((is) => is(f.head, f.files)),
};
