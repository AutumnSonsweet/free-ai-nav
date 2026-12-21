// The same small program in the language a message names. What it does is said in its first line, in
// the words of the request; the rest of it is how that language goes through what it is given.
import { type Snippet, trap } from './snippet.ts';

interface Tongue {
  on: RegExp;
  ext: string;
  called: string;
  /** How its functions are written: doIt, do_it, DoIt. */
  as: 'camel' | 'snake' | 'pascal';
  /** The program, {f} its name and {what} what it is for. */
  lines: string[];
  /** What an empty input brings, and the line that meets it, put in under the line it follows. */
  empty: [got: string, fix: string, under: number];
  /** Where its tests are kept, {F} the name of the file, and what runs them. */
  test: [file: string, run: string];
}

/** One to a block: how it is named, the test, the empty input, then the program. */
const t = (
  on: RegExp,
  [ext, called, as]: [string, string, Tongue['as']],
  test: Tongue['test'],
  empty: Tongue['empty'],
  program: string,
): Tongue => ({ on, ext, called, as, test, empty, lines: program.trim().split('\n') });

const TONGUES: Tongue[] = [
  t(
    /(?<![a-z])java(?!script)/i,
    ['java', '方法', 'camel'],
    ['src/test/java/{F}Test.java', 'mvn -q test'],
    ['NullPointerException', '    if (items == null) return List.of();', 1],
    `
// {what}
static List<String> {f}(List<String> items) {
    List<String> out = new ArrayList<>();
    for (String x : items) out.add(x);
    return out;
}`,
  ),
  t(
    /\bvue/i,
    ['vue', '组件', 'pascal'],
    ['test/{F}.test.js', 'npx vitest run'],
    ['一片空白', '  <p v-if="!items.length">这里还没有内容</p>', 1],
    `
<!-- {what} -->
<template>
  <p v-for="x in items" :key="x">{{ x }}</p>
</template>`,
  ),
  t(
    /javascript|typescript|\b[jt]s\b|angular|node|jquery|react|小程序/i,
    ['js', '函数', 'camel'],
    ['test/{F}.test.js', 'npx vitest run'],
    ['TypeError: items is not iterable', '  if (!items) return [];', 1],
    `
// {what}
function {f}(items) {
  const out = [];
  for (const x of items) out.push(x);
  return out;
}`,
  ),
  t(
    /c\+\+|\bcpp\b|\bqt\b|\bmfc\b/i,
    ['cpp', '函数', 'snake'],
    ['tests/{F}_test.cpp', 'ctest'],
    ['Segmentation fault', '    if (items.empty()) return {};', 1],
    `
// {what}
std::vector<std::string> {f}(const std::vector<std::string>& items) {
    std::vector<std::string> out;
    for (const auto& x : items) out.push_back(x);
    return out;
}`,
  ),
  t(
    /c#|\.net|unity|winform/i,
    ['cs', '方法', 'pascal'],
    ['Tests/{F}Tests.cs', 'dotnet test'],
    ['NullReferenceException', '    if (items == null) return new List<string>();', 1],
    `
// {what}
static List<string> {f}(List<string> items) {
    var result = new List<string>();
    foreach (var x in items) result.Add(x);
    return result;
}`,
  ),
  t(
    /(?<![a-z])c\s?语言|(?<![A-Za-z+#])C(?=\s*(?:的)?(?:程序|代码|函数|写|实现|编))|单片机|stm32|嵌入式/i,
    ['c', '函数', 'snake'],
    ['tests/{F}_test.c', 'make test'],
    ['Segmentation fault', '    if (items == NULL) return 0;', 1],
    `
/* {what} */
int {f}(const int *items, int n) {
    int done = 0;
    for (int i = 0; i < n; i++) done += items[i] != 0;
    return done;
}`,
  ),
  t(
    /shell|bash|\bsh\b|批处理|命令行脚本|linux/i,
    ['sh', '脚本', 'snake'],
    ['tests/{F}.bats', 'bats tests'],
    ['什么都没有输出', '[ $# -gt 0 ] || echo "没有传东西进来"', 1],
    `
# {what}
#!/bin/sh
for x in "$@"; do
  echo "$x"
done`,
  ),
  t(
    /\bsql\b|mysql|oracle|数据库|查询语句/i,
    ['sql', '查询', 'snake'],
    ['tests/{F}.sql', 'mysql < tests/{F}.sql'],
    ['一行都没有', 'WHERE 条件 = 1 OR 条件 IS NULL;', 3],
    `
-- {what}
SELECT *
FROM 表
WHERE 条件 = 1;`,
  ),
];

const PYTHON = /python|\bpy\b|django|flask|pandas|numpy/i;
/** Languages there is no program for: nothing is written in another one instead. */
const OTHER =
  /golang|\bgo\b|\bphp\b|laravel|\brust\b|\bcss\b|matlab|octave|\br\s?语言|\bvba\b|宏代码|applescript|kotlin|swift|\blua\b|perl|scala|verilog|vhdl|stata|\bruby\b|汇编|fortran|\bdart\b|flutter|delphi|易语言|haskell/i;

/** The language a message wants it in: one of these, 'py' where none is named, or none of ours. */
export const tongueOf = (s: string): Tongue | 'py' | undefined =>
  PYTHON.test(s) ? 'py' : (TONGUES.find((x) => x.on.test(s)) ?? (OTHER.test(s) ? undefined : 'py'));

/** How a message about one language is tested, where that is not Python. */
export function testsOf(s: string): Tongue['test'] | undefined {
  const g = tongueOf(s);
  return g === 'py' ? undefined : (g?.test ?? ['test/{F}', 'make test']);
}

/** 统计订单 as count_orders, in the way of the language. */
const named = (fn: string, as: Tongue['as']) =>
  as === 'snake'
    ? fn
    : fn
        .replace(/_(\w)/g, (_, c: string) => c.toUpperCase())
        .replace(/^\w/, (c) => (as === 'pascal' ? c.toUpperCase() : c));

/** `x`, written for Python, as a program of another language: what it is for stays. */
export function inTongue(x: Snippet, g: Tongue): Snippet {
  const fn = named(x.fn, g.as);
  const put = (s: string) =>
    s.replace(/\{f\}/g, fn).replace('{what}', x.name).replace(/\{F\}/g, fn);
  const lines = g.lines.map(put);
  const [got, fix, under] = g.empty;
  const first = lines[under] as string;
  const remark = (s: string) => (g.lines[0] as string).replace('{what}', s);
  const frame = x.on.source === '$^' && !/^\[/.test(x.good[0]?.[0] ?? '[');
  return {
    on: x.on,
    name: x.name,
    fn,
    file: fn,
    made: [g.ext, g.called],
    test: [put(g.test[0]), put(g.test[1])],
    lines,
    // A frame says what it is for in its first line whatever it is written in.
    idea: frame ? x.idea : `第 1 行写明是用来${x.name}的，下面先写最常见的那种情况`,
    good: frame ? x.good : [['一份最普通的输入', `${x.name}的结果`]],
    traps: [
      trap(
        '空的输入',
        '什么都没有的一份',
        got,
        '空的结果',
        '没有东西进来的时候，也得有个交代',
        first,
        fix,
        '空着算不算错，没有人规定',
      ),
      trap(
        '重复的输入',
        '同一条出现两次的一份',
        '两条都留着',
        '待定',
        '重复的算一条还是两条，写的时候没有想过',
        first,
        remark('重复的先都留着'),
        '多了可以再删，少了找不回来，所以先都留着',
      ),
      trap(
        '很长的输入',
        '一百万条',
        '内存用完了',
        '跑完',
        '一次全部读进来，条数一多就放不下',
        first,
        remark('一次最多 1000 条'),
        '为什么是 1000 条，注释里没有写',
      ),
      // A frame does nothing yet: of what goes wrong, only what it does with nothing.
    ].slice(0, frame ? 1 : 3),
  };
}
