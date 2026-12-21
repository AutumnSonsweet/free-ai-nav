// A program for what is in no list: a function named after the request, one line for each thing the
// request names, and the faults those lines have. A query is written with the words of the request.
import { through } from '../gate.ts';
import { type Snippet, type Trap, trap } from './snippet.ts';

type Word = [on: RegExp, name: string];

/** What is done, and what it is done to: the two halves of a function's name. */
const VERBS: Word[] = [
  [/统计|计数|多少个/, 'count'],
  [/排序|排名|排列/, 'sort'],
  [/去重/, 'dedupe'],
  [/倒序|反转|翻转/, 'reverse'],
  [/合并|拼接|汇总/, 'merge'],
  [/拆分|分割|切分/, 'split'],
  [/筛选|过滤|挑出/, 'pick'],
  [/转换|转成|转为|转化|换成|改成/, 'convert'],
  [/解析|提取|抽取|识别/, 'parse'],
  [/抓取|爬取|爬虫|爬/, 'fetch'],
  [/下载/, 'download'],
  [/上传/, 'upload'],
  [/备份/, 'backup'],
  [/压缩/, 'compress'],
  [/加密/, 'encrypt'],
  [/解密/, 'decrypt'],
  [/重命名|改名/, 'rename'],
  [/删除|清理|去掉/, 'remove'],
  [/替换/, 'replace'],
  [/发送|群发|推送|提醒|通知|发/, 'send'],
  [/监控|监听|检测/, 'watch'],
  [/登录|登陆/, 'login'],
  [/注册/, 'sign_up'],
  [/点击|点按/, 'click'],
  [/启动|运行/, 'start'],
  [/定时|每隔/, 'run_every'],
  [/画|绘制/, 'draw'],
  [/计算|算/, 'calc'],
  [/判断|检查|校验|验证/, 'check'],
  [/查询|查找|查|搜索|找/, 'find'],
  [/获取|读取|读|取/, 'get'],
  [/导出|写入|保存/, 'save'],
  [/生成|做|实现|写/, 'make'],
];
const NOUNS: Word[] = [
  [/csv/i, 'csv'],
  [/excel|xlsx?|表格/i, 'sheet'],
  [/json/i, 'json'],
  [/pdf/i, 'pdf'],
  [/图片|照片|截图|图像/, 'images'],
  [/视频/, 'video'],
  [/音频|录音/, 'audio'],
  [/文件名/, 'names'],
  [/文件夹|目录/, 'folder'],
  [/文件/, 'files'],
  [/邮件|邮箱/, 'mail'],
  [/订单/, 'orders'],
  [/库存|商品/, 'stock'],
  [/工资|薪/, 'pay'],
  [/成绩|分数/, 'scores'],
  [/价格|价钱/, 'price'],
  [/时间戳|时间/, 'time'],
  [/日期|生日/, 'date'],
  [/天气|温度/, 'weather'],
  [/坐标|位置|经纬度/, 'position'],
  [/地址/, 'address'],
  [/昵称|姓名|名字/, 'names'],
  [/验证码/, 'captcha'],
  [/密码|签名/, 'key'],
  [/用户|会员/, 'users'],
  [/颜色/, 'color'],
  [/单词|词/, 'words'],
  [/字符串|文本|文字/, 'text'],
  [/列表|数组/, 'items'],
  [/接口|api/i, 'api'],
  [/网页|网站|页面/, 'page'],
  [/日志/, 'log'],
  [/数据/, 'data'],
];
/** What a thing the request names brings with it: a line of the program, and how that line fails. */
interface Part {
  on: RegExp;
  arg: string;
  line: string;
  traps: Trap[];
}

const PARTS: Part[] = [
  {
    on: /csv|excel|xlsx?|表格/i,
    arg: 'path',
    line: '    rows = open(path).read().splitlines()',
    traps: [
      trap(
        '表头',
        '第一行是列名的表',
        '列名也算进了数据',
        '跳过第一行',
        '第一行写的是列名，不是数据',
        '    rows = open(path).read().splitlines()',
        '    rows = open(path).read().splitlines()[1:]',
        '有没有表头，要打开那张表才知道',
      ),
      trap(
        '中文',
        '从 Excel 另存出来的表',
        'UnicodeDecodeError',
        '正常读出中文',
        'Windows 上另存的 CSV 常常是 GBK 编码，不是 UTF-8',
        '    rows = open(path).read().splitlines()[1:]',
        "    rows = open(path, encoding='gbk').read().splitlines()[1:]",
        '换一台电脑存的又可能是 UTF-8',
      ),
    ],
  },
  {
    on: /文件夹|目录|所有.{0,4}文件|批量|每个文件/,
    arg: 'folder',
    line: "    paths = list(Path(folder).glob('*'))",
    traps: [
      trap(
        '子文件夹',
        '里面还有一层的文件夹',
        '只处理了最外面一层',
        '里面的也处理',
        'glob 只看一层，子文件夹里的文件没有动',
        "    paths = list(Path(folder).glob('*'))",
        "    paths = [p for p in Path(folder).rglob('*') if p.is_file()]",
        '要不要管子文件夹，原话没有写',
      ),
    ],
  },
  {
    on: /图片|照片|截图|图像|视频|音频|pdf/i,
    arg: 'path',
    line: '    data = Path(path).read_bytes()',
    traps: [
      trap(
        '扩展名',
        '名字是 .jpg、内容是 PNG 的文件',
        '打不开',
        '按内容认',
        '扩展名是人起的，和里面的格式可以不一样',
        '    data = Path(path).read_bytes()',
        "    kind = 'png' if data[:4] == b'\\x89PNG' else 'other'",
        '格式有十几种，这里只认了一种',
      ),
    ],
  },
  {
    on: /接口|api|网页|网站|爬|抓取|下载|上传|天气|请求|发送|推送|邮件/i,
    arg: 'url',
    line: '    page = urlopen(url).read()',
    traps: [
      trap(
        '网络断开',
        '断网的时候',
        'URLError',
        '提示没有连上',
        '网络断开的时候，整个程序会停在这一行',
        '    page = urlopen(url).read()',
        '    page = urlopen(url, timeout=10).read()',
        '等 10 秒还是 30 秒，要看对方的网站快不快',
      ),
    ],
  },
  {
    on: /定时|每隔|每天|自动|监控|提醒/,
    arg: 'seconds',
    line: '    time.sleep(seconds)',
    traps: [
      trap(
        '上一次还没有跑完',
        '间隔 1 分钟，一次要跑 3 分钟',
        '越拖越晚',
        '按整点开始',
        '睡眠的时间是从跑完以后才开始数的',
        '    time.sleep(seconds)',
        '    time.sleep(seconds - time.time() % seconds)',
        '上一次没有跑完，下一次是跳过还是排队，原话没有写',
      ),
    ],
  },
  {
    on: /最[高大多贵早新长]|第一/,
    arg: 'items',
    line: '    top = max(items)',
    traps: [
      trap(
        '并列第一',
        '两个一样大的',
        '只给了一个',
        '两个都给',
        '并列的时候，max 只拿第一个遇到的',
        '    top = max(items)',
        '    top = [x for x in items if x == max(items)]',
        '并列算一个还是都算，原话没有写',
      ),
    ],
  },
  {
    on: /平均|占比|百分比|比例/,
    arg: 'items',
    line: '    rate = sum(items) / len(items)',
    traps: [
      trap(
        '一条都没有',
        '[]',
        'ZeroDivisionError',
        '0',
        '一条数据都没有的时候，个数是 0，不能拿来除',
        '    rate = sum(items) / len(items)',
        '    rate = sum(items) / len(items) if items else 0',
        '没有数据和平均是 0，写出来是一样的',
      ),
    ],
  },
  {
    on: /排序|排名/,
    arg: 'items',
    line: '    items = sorted(items)',
    traps: [
      trap(
        '数字是文字',
        "['10', '9']",
        "['10', '9']",
        "['9', '10']",
        '按文字排，10 在 9 前面',
        '    items = sorted(items)',
        '    items = sorted(items, key=float)',
        '里面要是混了一个不是数字的，又会报错',
      ),
    ],
  },
  {
    on: /时间|日期|几点|小时|生日/,
    arg: 'text',
    line: "    when = datetime.strptime(text, '%Y-%m-%d')",
    traps: [
      trap(
        '另一种写法',
        "'2026/12/17'",
        'ValueError',
        '认得出来',
        '日期有人用横线写，有人用斜线写',
        "    when = datetime.strptime(text, '%Y-%m-%d')",
        "    when = datetime.strptime(text.replace('/', '-'), '%Y-%m-%d')",
        '「12 月 17 日」这种写法还是认不出来',
      ),
    ],
  },
  {
    on: /登录|登陆|注册|验证码|密码/,
    arg: 'name',
    line: '    ok = saved.get(name) == password',
    traps: [
      trap(
        '没有这个人',
        "name = 'nobody', password = None",
        'True',
        'False',
        '没有这个人，取出来是 None，和空密码正好相等',
        '    ok = saved.get(name) == password',
        '    ok = name in saved and saved[name] == password',
        '密码是照原样存的，正式用的时候要先加密',
      ),
    ],
  },
  {
    on: /随机|昵称|抽/,
    arg: 'words',
    line: '    picked = random.choice(words)',
    traps: [
      trap(
        '抽到一样的',
        '连着抽 10 次',
        '有 2 个重复',
        '10 个都不同',
        '每次都从全部里面抽，抽过的还会再抽到',
        '    picked = random.choice(words)',
        '    picked = random.sample(words, 10)',
        '词不到 10 个的时候会报错',
      ),
    ],
  },
  {
    on: /替换|重命名|改名|删除/,
    arg: 'text',
    line: '    text = text.replace(old, new)',
    traps: [
      trap(
        '多换了一处',
        "把 'cat' 换成 'dog'，原文有 'category'",
        "'dogegory'",
        "'category'",
        '别的词里面也有这几个字母，跟着一起换了',
        '    text = text.replace(old, new)',
        "    text = re.sub(r'\\b' + old + r'\\b', new, text)",
        '中文没有空格，这个办法管不到',
      ),
    ],
  },
];

/** What each sort of argument can be that nobody thinks of. */
const ODD: Record<string, Trap> = {
  items: trap(
    '什么都不传',
    'None',
    'TypeError',
    '[]',
    '什么都没有传的时候，None 不能一个一个取',
    '    return True',
    '    if not items: return []',
    '没有传和传了空的，现在看起来是一样的',
  ),
  path: trap(
    '文件名打错',
    "'没有这个.txt'",
    'FileNotFoundError',
    '说清楚哪个文件没有',
    '名字打错一个字，文件就找不到了',
    '    return True',
    "    if not Path(path).exists(): return '没有这个文件'",
    '是没有这个文件，还是放在别的文件夹里，程序分不出来',
  ),
  folder: trap(
    '空文件夹',
    '里面什么都没有的文件夹',
    'True',
    '说一声里面是空的',
    '一个文件都没有处理，也报告说做完了',
    '    return True',
    '    return len(paths)',
    '空文件夹是正常，还是路径写错了，看不出来',
  ),
  url: trap(
    '少了 https',
    "'example.com'",
    'ValueError',
    '自己补上',
    '从地址栏里抄下来的网址，前面常常没有 https://',
    '    return True',
    "    url = url if '://' in url else 'https://' + url",
    '只支持 http 的老网站，补上 https 反而打不开',
  ),
  seconds: trap(
    '间隔写成负数',
    '-1',
    'ValueError',
    '不许这样填',
    '间隔是负数的时候，sleep 会报错',
    '    return True',
    '    seconds = max(seconds, 1)',
    '最短隔几秒才合适，原话没有写',
  ),
  text: trap(
    '空的文字',
    "''",
    'True',
    '说一声是空的',
    '什么都没有处理，也报告说做完了',
    '    return True',
    '    return bool(text)',
    '空的算对还是算错，原话没有写',
  ),
  name: trap(
    '名字前后的空格',
    "'lily '",
    'False',
    'True',
    '从别处复制来的名字，后面常常带一个空格',
    '    return True',
    '    name = name.strip()',
    '名字中间的空格要不要管，原话没有写',
  ),
  words: trap(
    '一个词都没有',
    '[]',
    'IndexError',
    '说一声没有词了',
    '从空的列表里抽不出东西',
    '    return True',
    "    if not words: return ''",
    '词从哪里来，原话没有写',
  ),
};
/** A string where a list was meant. */
const QUERY = /sql|数据库|数据表|查询语句/i;

const cutter = new Intl.Segmenter('zh', { granularity: 'word' });

/** 查出每个部门工资最高的人: the columns are called what the request calls them. */
function query(s: string): Snippet | undefined {
  const each = QUERY.test(s) && s.match(/(?:每一?个?|各个?)(\p{Script=Han}{2,16})/u)?.[1];
  if (!each) return undefined;
  const words = [...cutter.segment(each)].map((w) => w.segment);
  const by = words[0] as string;
  const after = words
    .slice(1)
    .join('')
    .replace(/^(?:里面?|中|的|内|有)+/, '');
  const [, of = '', how = '', who = ''] =
    after.match(/^(\p{Script=Han}{1,5}?)最([高大多贵早新长低小少便晚短]宜?)的(.{0,4})/u) ?? [];
  if (of) {
    const f = /[高大多贵新长晚]/.test(how) ? 'MAX' : 'MIN';
    return {
      on: /$^/,
      name: `查每个${by}${of}最${how}的${who}`,
      fn: 'top_of_each',
      file: 'top_of_each',
      lines: [
        'SELECT * FROM 表',
        `WHERE (${by}, ${of}) IN (`,
        `  SELECT ${by}, ${f}(${of}) FROM 表 GROUP BY ${by}`,
        ');',
      ],
      idea: `先按${by}分组，找出最${how}的${of}，再把对上的那几行取出来`,
      good: [[`两个${by}、各三行的表`, '每组一行']],
      traps: [
        trap(
          '并列',
          `同一个${by}里有两行的${of}一样`,
          '两行都查出来了',
          '一行',
          `${of}一样的时候，两行都是最${how}的`,
          ');',
          `) GROUP BY ${by};`,
          '并列的算一个还是都算，原话没有写',
        ),
        trap(
          `没有写${by}的行`,
          `${by}是 NULL 的一行`,
          '查不到',
          '单独列出',
          `NULL 和谁比都不成立，没有写${by}的那几行不在结果里`,
          `WHERE (${by}, ${of}) IN (`,
          `WHERE ${by} IS NULL OR (${by}, ${of}) IN (`,
          `没有${by}的要不要单独算一组，原话没有写`,
        ),
      ],
    };
  }
  const what = after.replace(/(?:的?(?:数量|个数|人数|总数)|有?多少.*)$/, '');
  return {
    on: /$^/,
    name: `数每个${by}${what ? `的${what}` : '有几行'}`,
    fn: 'count_by',
    file: 'count_by',
    lines: [`SELECT ${by}, COUNT(*) AS 个数`, 'FROM 表', `GROUP BY ${by};`],
    idea: `按${by}分组，数每一组有几行`,
    good: [[`两个${by}、各三行的表`, '两行，都是 3']],
    traps: [
      trap(
        '一行都没有的',
        `表里一行都没有的${by}`,
        '结果里没有它',
        '0',
        '分组只看得到表里有的，一行都没有的不会出现',
        'FROM 表',
        `FROM ${by}表 LEFT JOIN 表 USING (${by})`,
        `所有的${by}写在哪张表里，原话没有说`,
      ),
      trap(
        '重复的行',
        '同一行记了两次',
        '数成 2',
        '数成 1',
        'COUNT(*) 数的是行，不管是不是同一个',
        `SELECT ${by}, COUNT(*) AS 个数`,
        `SELECT ${by}, COUNT(DISTINCT 编号) AS 个数`,
        '哪一列能认出是同一个，要看表是怎么建的',
      ),
    ],
  };
}

/** What the request wants done, as it can follow 用来. */
function taskOf(s: string): string {
  // 写一个 JavaScript 函数，把驼峰命名转成下划线: the doing may be in any clause.
  const clauses = s.split(/[，,。；;：:]/);
  for (const c of clauses) {
    const task = taskIn(c, s);
    if (task) return task;
  }
  // 把数组倒过来, 实现一个栈: in the words of the message where no known doing is in it.
  for (const c of clauses) {
    const t = c.replace(/(?:用|使用|基于)\s*[A-Za-z+#.]+\s*\d*(?:语言)?(?:来)?/i, '').trim();
    const said =
      t.match(/^把\p{Script=Han}{1,8}?(?:[成为]\p{Script=Han}{1,6}|\p{Script=Han}{2,4})$/u)?.[0] ??
      t.match(/^(?:实现|写|做)(?:一个|一份)?\p{Script=Han}{1,8}$/u)?.[0];
    if (said && !/(?:函数|脚本|程序|代码)$/.test(said)) return said;
  }
  return '';
}

function taskIn(c: string, s: string): string {
  const t = c
    .replace(/^(?:请|帮我|帮忙|给我|麻烦|你|能不能|可以|我想|我要|需要)+/, '')
    .replace(/(?:用|使用|基于)\s*[A-Za-z+#.]+\s*\d*(?:语言)?(?:来|，)?/i, '')
    .replace(/^用(?:小程序|网页|代码|脚本|程序)(?:来|去)?(?=[做写实开])/, '')
    .replace(/^\s*(?:写|编写|编|做|搞|来|实现|给)(?:出|一下)?\s*(?:[一两]?[个段份条些])?\s*/, '')
    .replace(
      /^(?:[A-Za-z][\w+#. ]*\s*)?(?:语言|脚本|程序|函数|爬虫|代码)?\s*(?=\p{Script=Han})/u,
      '',
    )
    .replace(
      /(?:的)?\s*(?:python|js|java|c|shell|小)?\s*(?:函数|脚本|程序|代码|算法|功能|工具)$/i,
      '',
    )
    .replace(/[.\s]+$/, '')
    .trim();
  const said = through(t, s, 'verb', 20);
  // 在表格中 says where and not what: without a doing in it, it is no task.
  const task =
    VERBS.some(([on]) => on.test(said)) && !/(?:方法|方式|[中里上])$/.test(said) ? said : '';
  // 登录页面 is a thing to be made, and no act.
  return /(?:页面|网页|界面|按钮|系统|软件|工具|网站|app|插件|机器人|组件|控件|弹窗|菜单|表单)$/i.test(
    task,
  )
    ? `做${task}`
    : task;
}

/** A program that fits the words of the request, with the faults its parts bring. */
export function skeleton(s: string, topic = ''): Snippet {
  const sql = query(s);
  if (sql) return sql;
  const [does, thing] = [VERBS, NOUNS].map((words) => words.find(([on]) => on.test(s)));
  const fn = `${does?.[1] ?? 'make'}_${thing?.[1] ?? 'it'}`;
  const parts = PARTS.filter((p) => p.on.test(s)).slice(0, 2);
  const args = [...new Set(parts.map((p) => p.arg))];
  // The first words of the request that name the doing and the thing: 发 and 邮件.
  const short = [does, thing].map((w) => w && s.match(w[0])?.[0]).join('');
  const name = taskOf(s) || (topic && `做${topic}`) || (thing ? short : '') || '做这件事';
  // Where nothing known goes into it, it is a frame with the task written in, and an example of
  // the task: 一份文本 in, 统计好的结果 out.
  const done = does && does[1] !== 'make' ? s.match(does[0])?.[0].replace(/(?<=.)[成为]$/, '') : '';
  // Json of ProtoMessageToJson is a piece of a name, and nothing to be handed in.
  const met = thing ? s.match(thing[0]) : null;
  const what =
    met && !(/^[A-Za-z]/.test(met[0]) && /[A-Za-z]$/.test(s.slice(0, met.index))) ? met[0] : '';
  return {
    on: /$^/,
    name,
    fn,
    file: fn,
    lines: [
      `def ${fn}(${args.join(', ') || 'items'}):`,
      ...(parts.length
        ? [...parts.map((p) => p.line), '    return True']
        : [`    # ${name}`, '    result = []', '    return result']),
    ],
    idea: !parts.length
      ? '先把架子搭起来，要做的事写在第一行注释里，中间一步一步补'
      : /path|folder|url/.test(args[0] as string)
        ? '先读进来，再一步一步处理'
        : '先把最要紧的一步写出来，别的后面再补',
    good: parts.length
      ? [['一份最普通的输入', 'True']]
      : [[what ? `一份${what}` : '一个最小的例子', done ? `${done}好的结果` : '想要的结果']],
    traps: parts.length
      ? [
          ...parts.flatMap((p) => p.traps),
          // It goes in under the first line; nothing is taken out for it.
          { ...(ODD[args[0] ?? 'items'] as Trap), old: `def ${fn}():` },
        ].slice(0, 3)
      : [
          trap(
            '还空着的中间',
            '随便一份输入',
            '[]',
            'NotImplementedError',
            '中间还空着，传什么进去都拿回一个空列表，看不出是没写完',
            '    result = []',
            `    raise NotImplementedError('${name}')`,
            '没写完就直接报错，不会悄悄地交回一个空的',
          ),
        ],
  };
}
