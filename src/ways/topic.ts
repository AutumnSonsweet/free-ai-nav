// What a message is about, in a few words of its own, however it is put, and whether that is sure.
// The message is cut where its small words and its verbs stand. Of what is left between them the
// piece is taken that says most, and it is only sure where nothing beside it or in it shows that it
// was cut short: a name half said is worse than none.

import { namesIn } from '../engine/names.ts';
import { isWord, wordsIn } from '../engine/segment.ts';
import { cpLen, spaced } from '../engine/text.ts';
import { joins, through } from './gate.ts';
import { EMPTY, POINTING, sortOf } from './words.ts';

/** Letters that hold others together, count them or point at them, alone or two and three at a time. */
const HOLDS =
  '[的地得了着过吗呢吧啊呀嘛哦么把被将和与跟及或在是对从向由给让使用就也都还又再才而但并以为于则之其所等很太更最较比有没不会能要请想如若即且到个种份篇条段张只次件位名首些这那哪几多少第每各某后前里中上下内外时间谁我你您他她它们咱一二两三四五六七八九十百句同好]';
/** What is done with a subject, in two letters: 介绍, 分析, 查找, 看见. */
const DOING =
  '[讲说谈看听写编画查找检搜介解阐论概描简评分设创制撰归总列提生出获读添加输增减转翻润修处选判开显建仿赞歌感送发帮告遇碰统探讨实利采使进通针围结基依理适突准打充考恳纪展][讲说谈见到写作制找索绍释述析价定计纳结供成取得加入出升高少换译色改理解择断示立照美颂谢给助诉忙现复究论用行过对绕合据然备算当虑请念置决展明]';
const WHEN = '[今明昨后去前本近每上下周年月早晚现当目][天年晚早上下周月日末底来在前午]';
/** Words between two things, or before and after one: what is being talked about has none of them. */
const BREAK = new RegExp(
  `^(?:各界人士|(?!首都|条件|地名|名著|时间|地上|同位|不等|上下)${HOLDS}{1,3}|[写编画讲说谈找求查帮指叫需做字算约約對對于還這個們與從]|(?!理论|生理|总理|画作|发明|通知|展示)${DOING}|${WHEN}|[上下这]个?[周月]|[我你他她咱]们?家|有[关些人]|相关|[假例]如|假设|不[仅超]过?|具体|详细|简[单要洁]|完整|全部|方面|尽量|必须|最近|近年来|什么时候|怎么样|为何|列举|希望|认为|左右|至少|大约|非常|特别|谢谢|大家|自己|别人|何谓|无[法需]|发生|走出|带来|已知|一?共有|[一总]共|.{2}是|[^目]的|样|[仅只管]|[是能可]否|有无|[上下前后外里][面边]|(?:周|星期|礼拜)[一二三四五六日天末]|回事|多少.?|离|在[家校内外场]|.?期间|相[比对]|原来|之[前后]|以[前后]|后来|基于|根据|按照|通过|利用|采用|使用|一样|不[够足同能会要想是肯敢让准给]|接下来|请教|字数|以来|移交|看待|教我|咯|挺|做了|[写做来发起讲画编想拟弄搞]个|多[列行张]|整个|多个|单个|某些|其[他它]|那种|这种|[\\d几]+[个种份篇条段张只次件位名首封句]|第.{1,3}[周天次章节课名届年期]|the|a|an|of|to|in|is|are|and|or|for|with|what|how|why|do|does|me|my|i|you|please|can|could|it|this|that)$`,
  'i',
);
/** Two letters each: what is done, and no name for anything. A name ends before it or begins after. */
const pairs = (s: string) => new Set(s.split(' '));
const DEEDS = pairs(
  '获取 得到 输入 输出 显示 提示 提升 提高 降低 增加 减少 改善 解决 避免 防止 导致 造成 引起 引发 支持 拥有 具有 具备 存在 成为 作为 称为 属于 包含 包括 涉及 围绕 结合 运用 开展 处于 实施 实现 完成 保证 确保 维护 维持 恢复 替换 转换 转化 转为 变成 改成 改为 拆解 拆分 合并 添加 加入 插入 删除 去掉 取消 关闭 打开 启动 停止 继续 开始 结束 进入 退出 下载 上传 安装 卸载 调用 返回 判断 查看 查询 查找 搜索 生成 制作 创建 创造 建立 构建 搭建 编写 撰写 书写 发送 接收 回复 回答 询问 告诉 邀请 感谢 祝福 赞美 宣传 推荐 选择 购买 出售 支付 付款 收取 赚钱 找到 看到 听到 遇到 碰到 收到 得知 觉得 认为 以为 希望 想要 需要 喜欢 讨厌 害怕 担心 忘记 记得 知道 了解 认识 理解 学会 掌握 参加 参与 举办 主持 担任 充当 扮演 代替 描写 描述 描绘 表达 表示 说明 解释 证明 论证 探究 探讨 讨论 比较 对比 区分 分辨 处理 处置 修改 修复 更改 更新 设置 设计 配置 填写 填空 填表 抽取 提取 提炼 提供 列出 列举 介绍 阐述 论述 分析 评价 看待 画出 写出 算出 求出 得出 找出 分成 分为 抓成 读取 执行 等待 加装 拆除 寻找 到达 抵达 前往 离开 返还 坐着 站着 防治 治疗 消除 清理 清洗 打扫 准备 计划 打算 应对 面对 发布 上映 播放 出现 消失 上升 下降 上涨 下跌 增长 缩短 延长 延迟 延缓 播出 贴近 容易 引导 带动 促进 推动 推进 加强 加快 完善 健全 落实 贯彻 践行 参考 借鉴 模仿 仿照 复制 粘贴 计算 解答 同意 坠毁 指定 详见 保存 提问 润色 改写 缩写 扩写 充满 限制 含有 产生 喜爱 贴近 改变 约定 忽略 忽视 反映 体现 取代 占据 简述 概述 道歉 开启 批改 辨别 抽样 带来 导出 导入 调用 求解 等于 换成 修好 弄好 扮成 当作 改造 看成 加成 夸奖 大于 小于 注销 开通 绑定 解绑 退订 更换 重启 领取 缴纳 去除 挑选 详见 参见 终止 解除 签订 签署 缓解 改到 冻结 预防 排查 办理 化解 辨认 补开 精通 详见 恳请',
);
const DEED =
  /^(?:[很太更较].|.完$|.不[上到了起住动见]|[放住站坐躺挂留存落摆停]在|变(?![化量形频压])\p{Script=Han}|长[高大胖]|(?:要(?![求点素塞])|能(?![力量源耗级效干])|会(?![议员计话馆展长场])|可(?![乐能口])|有(?![机效限线色氧趣]))\p{Script=Han}+|[用起导靠做写画穿吃喝玩充看听说讲买卖染放拿送借还改换发开关签祝抢提钻躲爬脱戴套绑切砍摔撞碰洗修拆装打跑走飞来去回进出坐骑学教考问答叫算赚付交收养煮炒编查找搜删加减添补填贴剪抄背念读唱跳睡住租搬挂摆铺挖埋烧烤蒸炸泡晒晾扫擦刷拖推拉抬扔丢掉捡追赶催劝哄骂夸哭笑爱怕恨怪猜选挑试测插拔按敲拍录播坏堵漏断碎丢调升降涨跌守救治咬抓杀踢钓转聊吵赢输亲抱牵摸闻尝])$/u;
/** Done, and a thing as well: 计算, 管理. Where an order opens with it, what it is done with is meant. */
const BOTH = pairs(
  '充值 备份 打印 扫描 连接 升级 预约 报销 保养 鉴别 存放 养护 还原 运行 研究 调查 管理 设计 统计 计算 创建 应用 训练 开发 控制 检测 识别 测试 调试 编译 部署 配置 策划 组织 编辑 优化 维护 创造 下调 上调 移民 登录 注册 销售 管控 监督 检索 发展 处理 分析 解析 识别 验证 解读 宣传 配送 安装 启动 替换 转换 对比 比较 合成 整合 汇总',
);
/** How a thing is or how it is done, and never the thing. */
const HOW = pairs(
  '优异 优良 良好 齐全 随机 自动 手动 免费 批量 正常 直接 简短 简洁 简约 幽默 诙谐 搞笑 消极 积极 创意 具体 高清 大量 少量 外部 内部 完整 有效 无效 可爱 漂亮 重要 重大 主要 特定 正确 准确 真实 普通 特殊 快速 高效 合理 合适 相应 不同 相同 相似 类似 以上 以下 实际 现实 基本 详尽 全面 深入 独特 新颖 有趣 生动 优美 高级 低级 明显 严重 轻微 突出 大概 最新 最好 最佳 最大 最小 简易 正式 口语 温柔 新手 空腹 全家 半夜',
);
/** So wide that it says nothing: 信息, 项目. */
const WIDE = pairs(
  '信息 项目 内容 情况 时候 时间 地方 东西 方面 问题 数据 文件 资料 材料 事情 事项 部分 方法 方式 结果 原因 意思 名称 名字 功能 作用 工作 活动 过程 系统 公司 单位 产品 服务 企业 行业 领域 技术 业务 平台 网站 代码 程序 图片 视频 表格 文字 文本 文章 文案 主题 题目 标题 关键 重点 要点 角度 位置 数字 数量 数值 结构 类型 人员 用户 客户 朋友 目标 要求 条件 标准 生活 工具 软件 品牌 段落 资源 说法 做法 写法 自我 日文 中文 英文 状态 环境 背景 基础 核心 能力 水平 特点 想法 建议 意见 经验',
);
/** 作用、问题、区别: what is asked of a thing, and not the thing. */
const SIDE =
  /(?:作用|意义|影响|区别|差别|联系|关系|原理|机制|定义|概念|含义|意思|概况|现状|趋势|历程|历史|背景|目的|原因|成因|因素|优势|[优缺]点|好处|坏处|利弊|弊端|特[点征性]|重要性|分类|类型|种类|流程|过程|途径|方[法式]|办法|策略|措施|建议|对策|问题|难点|重点|内容|知识|理解|认[识知]|看法|应用|前景|功能|用途|情况|能力|水平|程度|排名|名称|例子|案例|答案|样例|模板|参数|步骤|教程|技巧|总结|展望|进展|成分|组成|结构|性质|标准|要求|原则|痛点|心得|启示|感想|体验|动因|效果|性能)$/;
/** What is to be written, as it is called: named where it is asked for, and not what it is about. */
const PIECE =
  /^(?:一[封份篇段张条])?(?:(?:文章|作文|论文|报告|文档)?(?:标题|题目|主题)|(?:感谢|道歉|辞职|表扬|介绍|推荐|致歉|慰问|邀请)(?:信|邮件|短信|函)|检讨书?|请假条|情书|(?:练习|模拟|应用|计算|选择|填空|判断|口算)题|习题|试[卷题]|模拟卷|卷子|测验|文章|作文|论文|报告|方案|计划书?|总结|小结|简介|介绍|大纲|提纲|目录|清单|故事|小说|诗[歌句]?|歌词|句子|句|话|信|邮件|短信|通知|文案|标语|口号|宣传语|广告语|稿子?|发言稿|演讲稿|主持词|新闻稿|视频|图片|表格|代码|程序|函数|脚本|算法|语言|名字|域名|网址|评论|PPT|[周日]记|[周日月]报|[读观]后感|(?:英文|中文|英语|日语)?(?:版本?)?|角度|语气|风格|格式|年|月|周|天|日|号|元|块|万|岁|分钟|小时)$/i;
/** What is written, where the rest of its name says what about: 工作总结, 实习周记. */
const WRITTEN =
  /^(?:(?:练习|模拟|应用|计算|口算)题|习题|试[卷题]|模拟卷|卷子|文章|作文|论文|报告|方案|计划书?|总结|小结|简介|介绍|大纲|提纲|目录|清单|故事|诗歌?|歌词|通知|文案|标语|口号|稿|发言稿|演讲稿|主持词|新闻稿|[周日]记|[周日月]报|[读观]后感|参考|主要|开题|发布|征稿)$/;
/** What a deed makes a name of, when it stands between a thing and one of these: 图像描述平台, 异常处理流程. */
const OF_DEED =
  /^(?:工具|软件|模型|模块|框架|引擎|装置|设备|机构|部门|规范|制度|漏洞|器|机|库|法|率|量|页面|日志|语句|记录|列表|按钮|接口|指令|命令|平台|系统|功能|技术|服务|业务|公司|产品|项目|代码|程序|脚本|函数|人员|工作|时间|环境|方案|计划|报告|软体)$/;
/** What it is to be written in says nothing of what it is for. */
const TONGUE =
  /^(?:python[23]?|java|javascript|typescript|js|ts|php|c|c\+\+|c#|go|golang|rust|kotlin|swift|ruby|lua|perl|scala|dart|flutter|delphi\d*|stata|sql|mysql\d*|oracle|shell|bash|css|html|vue|react|matlab|vba|excel|word|ppt|chatgpt|gpt|ai|qt|app|com|pdf|csv)$/i;
const LEADS =
  /^(?:关于|有关|对于|围绕|针对|形容|介绍|解释|阐[述释]|[论简概试]述|浅[谈析]|简析|分析|评价|描[写述]|赞美|主题|题目|何谓|什么是|看[见到]|遇[见到]|碰[见到]|听[见到说]|发现|怎么看|叫做|谈谈|讲讲|说说|评价|看待|说明|描述|讨论|探讨|研究|了解|知道|听过)$/;
/** 如何、请: what comes after is to be done. */
const ORDERS =
  /^(?:会|如何|怎么|怎样|咋|请|帮我|给我|要|想|需要|来|去|可以|能|并|再|为|我|以及|和)$/;
const ONE = /^\p{Script=Han}$/u;
/** Where a thing is, how many of it and how much: alone each holds others together, but the first letter of a name as well: 中轴线, 三方, 太阳. */
const FRONT = /^[中上下内外前后里时多大小太最位点条张面一二三四五六七八九十两双单名]$/;
/** 十分钟, 第十五届: how many, how long and which of them. */
const COUNT =
  /每一?[个行列条段次页项位]|第[\d一二三四五六七八九十百]+(?:届|[章节周课次名帧步期页个条](?!目|件))|(?!一元[一二]次)(?:(?<![A-Za-z\d.])\d+|[一二两三四五六七八九十百千万几]+|多少)\s*(?:多|余|来)?\s*(?:[粒枚瓣个种份篇条段张只件位名首句元岁天届脚棵支根颗杯碗瓶台副幅列部门道座间场款套双辆匹]|度(?![假过量])|层(?!级)|分钟|小时|年(?![级轻代龄期])|周(?![期边])|字(?![符母段节典体])|行(?![业政])|页(?!面)|家(?![电庭具人长务])|组(?![织合件]))|(?<!许)多[少远久长高重深宽厚](?!数|家|于|型)|多大(?!数|型)|多[列行张]|长[高胖](?!度)/g;
/** 在高温条件下, 以老师的身份, 以周为单位, 50% 的: how it is looked at, and not what is. */
const FRAME =
  /在.{1,20}?(?:前提|情况|条件|背景|基础|框架)[下上]|以[^以，]{1,14}?的?身份|以[^以，]{1,12}?为(?:时间)?(?:跨度|单位|标准|依据|间隔|基础|背景|前提|例|目标)|\d+(?:\.\d+)?%(?:\s*[A-Za-z]{1,4})?(?:的?浓度)?的?/g;
/** 放在, 站在: what is done in a place. */
const STAYS = /^[放坐站躺睡写存挂停住装用落摆画贴活死留长忙玩做]$/;
const STATES = /^(?:引起|引发|产生|充满|带有|具有|含有|富有|包含|贴近)$/;
/** An English sentence, where the name of a thing may be as long. */
const SENTENCE = /(?:[A-Za-z]+ ){2}.*/;
const FINITE =
  /\b(?:is|are|was|has|have|no|not|can|cannot|could|does|did|failed|unable|will|should)\b/i;
const NUMBER = /^[\d一二两三四五六七八九十百千几每这那哪]+$/;
/** Of those, the ones a name may hold as well: 活性位点, 行间距. */
const IN_NAME = /^[位点名件条张行层级组块台根元号]$/;
const CLOSES = /^[型性化式率度者员剂酶素症体界版键栏区]$/;
/** 吃完, 脱下: how far it was done. */
const DONE = /^[完好掉到过起成住走开着下上回出]$/;
const UNIT =
  /^[个种份篇条段张只次件位名首句岁元块点月日号周天年届层页行列组家本部台支根颗杯碗瓶米克斤吨]$/;

/** Whether a word only holds others together: there is nothing to look at in it. */
export const small = (w: string) => BREAK.test(w) || joins(w) || EMPTY.test(w);

/** Whether a verb of two letters is done to something: 配置, 缓解. */
export const takes = (w: string) => DEEDS.has(w) || BOTH.has(w);

/** 信息, 随机, 作用: what says nothing by itself of which thing is meant. */
export const vague = (w: string) =>
  WIDE.has(w) || HOW.has(w) || DEEDS.has(w) || SIDE.test(w) || PIECE.test(w);

type Kind = 'thing' | 'both' | 'how' | 'deed' | 'small' | 'mark';
interface Token {
  text: string;
  kind: Kind;
}

const kindOf = (w: string): Kind =>
  /^[^\p{L}\p{N}]+$/u.test(w)
    ? 'mark'
    : BOTH.has(w)
      ? 'both'
      : DEEDS.has(w) || (ONE.test(w) && DEED.test(w))
        ? 'deed'
        : HOW.has(w)
          ? 'how'
          : small(w)
            ? 'small'
            : DEED.test(w)
              ? 'deed'
              : 'thing';

const solid = (x?: Token) => x !== undefined && /^(?:thing|both|how)$/.test(x.kind);
const LATIN = /[A-Za-z\d]$/;

/** The words of a clause, and what each is in it. */
function tokensOf(clause: string): Token[] {
  const out: Token[] = [];
  const words = wordsIn(clause).flatMap(({ segment: w }) =>
    // 热力学的 is one word to the dictionary, and 何谓物 of 何谓物联网.
    /^\p{Script=Han}{2,}的$/u.test(w) && !small(w)
      ? [w.slice(0, -1), '的']
      : // 月球上 is of the moon.
        /^\p{Script=Han}{2,}[上里]$/u.test(w) && !small(w)
        ? [w.slice(0, -1), w.slice(-1)]
        : /^何谓./.test(w)
          ? ['何谓', w.slice(2)]
          : [w],
  );
  words.forEach((text, i) => {
    let kind = kindOf(text);
    const last = out.at(-1);
    const before = out.at(-2);
    const next = words[i + 1] ?? '';
    if (last && kind === 'small' && !NUMBER.test(last.text))
      if (IN_NAME.test(text) || (UNIT.test(text) && ONE.test(last.text) && last.kind === 'thing'))
        kind = 'thing';
    // 浙一医院, 第一中学: a number without what it counts by is of the name.
    if (
      /^第?[一二三四五六七八九]$/.test(text) &&
      kindOf(next) === 'thing' &&
      !UNIT.test(next) &&
      solid(last)
    )
      kind = 'thing';
    if (/^最[^近后终]$/.test(text) || /^(?:零基础|大批量)$/.test(text)) kind = 'how';
    // 编译型语言, 幂等性: what closes a name makes one of whatever it was.
    if (last && cpLen(last.text) > 1 && !/^(?:small|mark)$/.test(last.kind) && CLOSES.test(text)) {
      last.text += text;
      last.kind = 'thing';
      return;
    }
    // 签完, 读完: one letter, and that it was done.
    if (last && ONE.test(last.text) && text === '完') {
      last.text += text;
      last.kind = 'deed';
      return;
    }
    // 非职权, 非线性: what it is not is part of its name.
    if (last?.text === '非' && cpLen(text) > 1) {
      last.text += text;
      last.kind = 'thing';
      return;
    }
    // 连不上, 打不开: cut after the 不.
    if (last && /^.不$/.test(last.text) && /^[上到了起住动见好开掉完]$/.test(text)) {
      last.text += text;
      last.kind = 'deed';
      return;
    }
    if (last?.kind === 'deed' && DONE.test(text)) {
      last.text += text;
      return;
    }
    // 副作用大: how it is said to be.
    if (
      last &&
      solid(last) &&
      cpLen(last.text) > 1 &&
      /^[大小多少高低长短贵好快慢帅美丑胖瘦难强弱]$/.test(text) &&
      (!next || /^[吗，]$/.test(next))
    )
      kind = 'small';
    // 形成能, 研讨会: what closes a name is no verb.
    if (!next && last && solid(last) && /^[能会]$/.test(text)) kind = 'thing';
    // What the dictionary does not have it leaves in single letters: 编|程, 内|核, 扫|码.
    // 自动灌|装: a word of two letters it does not have.
    if (
      last &&
      ONE.test(last.text) &&
      ONE.test(text) &&
      last.kind === 'thing' &&
      kind === 'deed' &&
      !/^[去来到用给看听说讲做起导靠算叫有]$/.test(text) &&
      cpLen(before?.text ?? '') > 1 &&
      solid(before) &&
      sortOf(last.text) === 'other'
    ) {
      last.text += text;
      return;
    }
    if (last && ONE.test(last.text) && kind === 'thing') {
      const counts = UNIT.test(last.text) && NUMBER.test(before?.text ?? '');
      const where = /^[中上里时]$/.test(last.text) && solid(before);
      const front = FRONT.test(last.text) && !counts;
      if (
        ONE.test(text)
          ? (last.kind === 'deed' && !UNIT.test(text)) || (front && !where)
          : front && isWord(last.text + text[0])
      ) {
        last.text += text;
        const whole = kindOf(last.text);
        last.kind =
          whole !== 'thing' && whole !== 'small'
            ? whole
            : last.kind === 'deed'
              ? solid(before)
                ? 'deed'
                : 'both'
              : 'thing';
        return;
      }
    }
    if (kind === 'mark' && /^[\s.\-/+#_&·]+$/.test(text)) {
      // A space or a stroke joins what is in Latin letters. Two words of ours it parts.
      const latin = LATIN.test(last?.text ?? '') || /^[A-Za-z\d]/.test(next);
      if (latin && last && solid(last)) kind = last.kind;
    }
    // Journal of Economics is one name.
    if (
      kind === 'small' &&
      /^(?:of|the|and|for|in|to|a)$/i.test(text) &&
      /[A-Za-z]\s*$/.test(words.slice(0, i).join(''))
    )
      kind = 'thing';
    out.push({ text, kind });
  });
  // 把列转换成字符串, 设计两种模式: what comes next shows it is done here.
  out.forEach((x, i) => {
    const next = out[i + 1]?.text ?? '';
    if (x.kind === 'both' && ((i && /^(?:[成为到出]|、)/.test(next)) || /^[了过着]$/.test(next)))
      x.kind = 'deed';
    if (next === '成' && cpLen(x.text) > 1) (out[i + 1] as Token).kind = 'small';
  });
  // 图像描述平台, 异常处理流程: what is done makes the name of a thing with what it is done by.
  out.forEach((x, i) => {
    const [a, b] = [out[i - 1], out[i + 1]];
    if (
      x.kind !== 'deed' ||
      out[i + 1]?.text.startsWith('、') ||
      cpLen(x.text) < 2 ||
      !solid(a) ||
      /^[很太更较]/.test(x.text)
    )
      return;
    const of = b?.text ?? '';
    // 图像描述 WEB 平台.
    const by = /^[A-Za-z\d]/.test(of) ? (out[i + 2]?.text ?? '') : of;
    if (b?.kind === 'both' || of === '的' || OF_DEED.test(by) || SIDE.test(of)) x.kind = 'both';
    else if (!b && out.length < 5 && !/^(?:显示|出现|消失|报错)$/.test(x.text)) x.kind = 'both';
  });
  return out;
}

export interface Topic {
  text: string;
  /** Nothing shows that it was cut in the wrong place, or that it is not what is meant. */
  sure: boolean;
}
interface Piece extends Topic {
  score: number;
}

const textOf = (xs: readonly Token[]) =>
  xs
    .map((x) => x.text)
    .join('')
    .trim();
/** How wide it looks: two Latin letters take the room of one of ours. */
const wide = (s: string) => cpLen(s) - (s.match(/[\x20-\x7e]/g)?.length ?? 0) / 2;

/** The piece as it goes into a sentence, or nothing. */
const named = (s: string) =>
  /[\p{L}\p{N}]/u.test(s) &&
  !/["'`()[\]{}<>|\\]|怎么|怎样|如何|什么|哪|多少|[吗呢]|是否|(?<!自)我|[你您]/.test(s)
    ? spaced(s)
    : '';

const blank = (m: string) => '、'.repeat(m.length);

/** The pieces of one clause, between its small words. */
function pieces(clause: string, at: number, max: number, asks: boolean): Piece[] {
  const all = tokensOf(clause.replace(/何谓/, '、、').replace(FRAME, blank).replace(COUNT, blank));
  const out: Piece[] = [];
  const add = (xs: Token[], from: number, to: number, more = 0) => {
    let run = [...xs];
    if (run[0]?.kind === 'deed' && run.length < 2) return;
    const lead = all[from - 1]?.text ?? '';
    const next = all[to]?.text ?? '';
    const trim = () => {
      while (run[0]?.kind === 'mark' || /^\s+$/.test(run[0]?.text ?? '')) run.shift();
      while (/^(?:how|mark)$/.test(run.at(-1)?.kind ?? '') || /^\s+$/.test(run.at(-1)?.text ?? ''))
        run.pop();
    };
    trim();
    // 人打喷嚏: everybody does, and it is the sneezing that is asked about.
    if (run.length > 1 && run[0]?.text === '人' && cpLen(run[1]?.text ?? '') > 1) run.shift();
    // 如何计算催化剂的形成能: what is counted is meant, and not the counting.
    while (
      run.length > 1 &&
      run[0]?.kind === 'both' &&
      run[1]?.text !== '的' &&
      (run[1]?.kind === 'both' ||
        ORDERS.test(lead) ||
        /^[中里上]$/.test(lead) ||
        (from === 0 && asks))
    )
      run.shift();
    // 随机生成昵称: how it is done, and then what is done.
    const third = run[2]?.text ?? '';
    if (
      (run[0]?.kind === 'how' || WIDE.has(run[0]?.text ?? '')) &&
      run[1]?.kind === 'both' &&
      third &&
      ![WIDE.has(third), OF_DEED.test(third), SIDE.test(third), PIECE.test(third)].some(Boolean)
    )
      run = run.slice(2);
    // Python 统计 Excel: the language is what it is done in. canvas 生成图片: canvas does it.
    const does = run.findIndex((x) => x.kind === 'both');
    if (does > 0 && does < 3 && does < run.length - 1 && LATIN.test(run[0]?.text ?? ''))
      run = TONGUE.test(run[0]?.text ?? '') ? run.slice(does + 1) : run.slice(0, does);
    trim();
    for (const end of more ? [] : [WRITTEN, WRITTEN, SIDE]) {
      const less = run.slice(0, -1);
      while (less.length && /^\s+$/.test(less.at(-1)?.text ?? '')) less.pop();
      if (
        less.length &&
        end.test(run.at(-1)?.text ?? '') &&
        wide(textOf(less)) > 1 &&
        less.some((x) => x.kind === 'thing')
      )
        run = less;
    }
    trim();
    let cut = false;
    // The last words of a long name are what it is; without the first ones it is still that.
    while (run.length > 1 && wide(textOf(run)) > max && /\p{Script=Han}/u.test(textOf(run))) {
      run.shift();
      cut = true;
    }
    while (cut && run.length > 1 && (cpLen(run[0]?.text ?? '') < 2 || run[0]?.kind === 'mark'))
      run.shift();
    // Half of a name in Latin letters is no name.
    if (cut && LATIN.test(run[0]?.text ?? '')) {
      const own = run.findIndex((x) => /\p{Script=Han}/u.test(x.text));
      const rest = own < 0 ? [] : run.slice(own);
      run = rest.some((x) => x.kind === 'thing' && !WIDE.has(x.text))
        ? rest
        : run.slice(0, own < 0 ? run.length : own).slice(-1);
      trim();
    }
    const whole = named(textOf(run));
    // 外企及外企的网址: the same thing over again is said once.
    const text = whole.match(/^(.*?(\p{Script=Han}{2,6}))[及和与]\2$/u)?.[1] ?? whole;
    const n = wide(text);
    if (
      !text ||
      n > (/\p{Script=Han}/u.test(text) ? max : max + 4) ||
      PIECE.test(text) ||
      EMPTY.test(text) ||
      POINTING.test(text)
    )
      return;
    if (/^[\d\s.~-]+[A-Za-z%]?$/.test(text)) return;
    const first = run[0]?.text ?? '';
    const own = run.filter((x) => x.text.trim() && x.text !== '的');
    const bare = own.every(
      (x) =>
        (x.kind === 'both' && run[0]?.kind === 'how') ||
        WIDE.has(x.text) ||
        HOW.has(x.text) ||
        SIDE.test(x.text) ||
        PIECE.test(x.text) ||
        (own.length > 1 && TONGUE.test(x.text)) ||
        (own.length > 1 &&
          WIDE.has(own.at(-1)?.text ?? '') &&
          ONE.test(x.text) &&
          sortOf(x.text) === 'other'),
    );
    out.push({
      text,
      score:
        Math.min(n, 8) +
        more +
        (LEADS.test(lead) ? 3 : 0) +
        // 打印机连不上网: who does it, or will not.
        (from === 0 && n > 1 && all[to]?.kind === 'deed' ? 1.5 : 0) +
        // 智能家居中的传感器 is about what is in it.
        (/^[中里上内]$/.test(all[from - 2]?.text ?? '') && lead === '的' ? 5 : 0) +
        (/^[中里上内]$/.test(lead) && !SIDE.test(text) ? 5 : 0) -
        (SIDE.test(text) && n < 5 ? 5 : 0) -
        (n === 1 ? 1 : 0) -
        (bare ? 6 : own.length === 1 && BOTH.has(first) ? 3 : 0) -
        // 孩子不爱吃饭 is about the child, and 猫总在半夜叫 about the cat.
        (/^[不没别]/.test(lead) && all[from - 2]?.text !== '有'
          ? 4
          : /^在$/.test(lead)
            ? 3
            : /^[和与及从到]$/.test(lead) || (lead === '对' && solid(all[from - 2]))
              ? 2
              : 0) -
        (TONGUE.test(text) ? 4 : 0) -
        // 用字符画一只狗 is about the dog.
        (/^[用以按]$/.test(lead) && !/以.+为/.test(clause) ? 3 : 0) -
        (SENTENCE.test(text) && FINITE.test(text) ? 4 : 0) +
        // firmware 是指什么: what is asked of.
        (asks && /^(?:是|指|是指|表示|代表|有|怎么|如何)$/.test(next) ? 2 : 0) -
        at * 1.5 -
        out.length * 0.5,
      sure:
        (n > 1 || sortOf(text) !== 'other' || /^[A-Za-z]/.test(text)) &&
        !bare &&
        // 程语言: a letter left over from a word that was cut.
        !(
          own.length > 1 &&
          ONE.test(first) &&
          ONE.test(lead) &&
          /\p{Script=Han}/u.test(lead) &&
          !/^[的是和与及在对把被将给从为中里上下谈讲说写]$/.test(lead)
        ) &&
        !(own.length > 1 && first === '人') &&
        // 二年级上侧语文试卷: one letter more than there are words for.
        !(
          own.length > 1 &&
          ONE.test(first) &&
          !ONE.test(own[1]?.text ?? '') &&
          /^[上下中里]$/.test(lead) &&
          solid(all[from - 2]) &&
          sortOf(first) === 'other'
        ) &&
        // 剑舞红颜笑在比赛里: the end of a name taken for what somebody does.
        !(
          n > 3 &&
          ONE.test(next) &&
          all[to]?.kind === 'deed' &&
          all[to + 1]?.text === '在' &&
          !STAYS.test(next)
        ) &&
        !/[这這该此]/.test(text) &&
        !(SENTENCE.test(text) && FINITE.test(text)) &&
        // 蜡 of 蜡染: a letter left over before a verb that was none.
        !(
          own.length > 1 &&
          ONE.test(own.at(-1)?.text ?? '') &&
          all[to]?.kind === 'deed' &&
          cpLen(next) > 2 &&
          !isWord(next)
        ) &&
        // 网络运行的三个地址: what does it is not what is asked for.
        !(run.at(-1)?.kind === 'both' && next === '的' && all[to + 1]?.text.startsWith('、')) &&
        // 引起共鸣的歌词: how it is to be, and not what it is about.
        !(STATES.test(lead) && next === '的') &&
        !/[我你您咱]/.test(next),
    });
  };
  for (let i = 0; i < all.length; i++) {
    if (!solid(all[i])) continue;
    let j = i;
    while (solid(all[j])) j++;
    const [lead, link] = [all[i - 1], all[j]?.text ?? ''];
    // 降血压的食物, 加装电梯的好处: what is done and to what, of which something is said.
    const front = all[i - 2];
    const does =
      link === '的' &&
      lead?.kind === 'deed' &&
      !LEADS.test(lead.text) &&
      !SIDE.test(all[j - 1]?.text ?? '') &&
      !/^[写做用编拟给找]|^(?:列出|提供|制作|创建|生成)$/.test(lead.text) &&
      !all.slice(i, j).every((x) => WIDE.has(x.text) || x.kind !== 'thing') &&
      !(front && (solid(front) || front.kind === 'deed' || ORDERS.test(front.text)));
    const start = does ? i - 1 : i;
    add(all.slice(start, j), start, j, does ? 1 : 0);
    // 哲学的终点, 交换机和服务器: two things that go together.
    if (/^[的和与及]$/.test(link) && solid(all[j + 1])) {
      let to = j + 1;
      while (solid(all[to])) to++;
      const [a, b] = [all.slice(start, j), all.slice(j + 1, to)];
      const two = [...a, all[j] as Token, ...b];
      const last = textOf(b);
      const fits =
        wide(textOf(two)) <= 12 &&
        (a.at(-1)?.kind !== 'how' || /^最/.test(textOf(a))) &&
        !PIECE.test(last) &&
        !SIDE.test(last) &&
        !textOf(a).includes(last) &&
        b[0]?.kind !== 'mark' &&
        (cpLen(last) > 1 ||
          // 卖二手琴的店: what is done there says nothing without the place.
          (does && /^[店馆厂车人书药茶菜饭药歌]$/.test(last)) ||
          // 常绿的树 is a sort of tree.
          sortOf(last) !== 'other') &&
        !(b.length === 1 && HOW.has(last));
      // 能把文档转成图片的软件: 图片 is not what the software is of.
      const own =
        does ||
        !lead ||
        LEADS.test(lead.text) ||
        !(lead.kind === 'deed' || /^[成为到出把给]$/.test(lead.text)) ||
        ORDERS.test(front?.text ?? '如何');
      const open = link === '的' ? own : !/^[和与及]$/.test(lead?.text ?? '') && a.length < 5;
      if (fits && open) add(two, start, to, 1);
    }
    i = j;
  }
  return out;
}

const ASKS =
  /[？?]|需要|怎么|怎样|如何|为什么|为何|什么|啥|哪|谁|多少|几|吗$|是否|能否|还是|推荐|帮|给|请|写|列|翻译|分析|解[释析]|介绍|设计|生成|谈|讲|阐述|论述|描[写述]|形容/;

/** 语气诚恳、字数不限: how it is to be, and not what it is about. */
export const MANNER =
  /^\s*(?:要求?|注意|控制在?)?(?:语[气调]|口[气吻]|风格|文[风笔采]|态度|情感|格式|篇幅|字数|字体|排版|开头|结尾)|^\s*(?:不[少多超][于过]|大?约|至少|最多)?\s*[\d一二两三四五六七八九十百千]+\s*个?字(?:以[内上下]|左右)?\s*$/;

/** What is asked of the answer, and who is to give it: neither says what it is about. */
const ASIDE = /^\s*(?:要求|注意|详见|附件|并|且|同时|包括|包含|内容包括|字数|最好|尽量)/;
/** 标题是……: what comes after is what it is about. */
const CALLED = /(?:题目|标题|主题|内容)(?:是|为|关于)|以.+为(?:题|主题|标题|中心)/;
const ROLE = /^(?:假如|假设|如果|现在)?你(?:现在)?是|以.+身份|^作为一?[名个位]/;
/** What is named in marks of its own: 《活着》, 「断舍离」. */
const NAMED = /《([^《》]{1,60})》|「([^「」]{2,10})」|“([^“”]{2,10})”|"([^"]{2,10})"/;

/** The thing a message is about, as a noun that fits into any sentence, or nothing where there is none. */
export function topicOf(said: string, max = 16): Topic {
  // 3.2.1 基于……: the number of a heading.
  const s = said.slice(0, 300).replace(/^\s*\d+(?:\.\d+)*[.、]?\s+(?=\p{Script=Han})/u, '');
  const named = NAMED.exec(s);
  const mark = named?.slice(1).find(Boolean) ?? '';
  if (mark && cpLen(mark) <= 12) {
    // 《西游记》里的沙和尚 is about him, and not about all of the book.
    const of =
      named?.[1] &&
      s.match(/《[^《》]+》[里中]的?\p{Script=Han}{2,6}(?=$|[，,。？?]|怎么|如何|是|为什么)/u)?.[0];
    const whole = of && cpLen(of) <= max ? through(of, s, 'noun', max) : '';
    if (whole) return { text: whole, sure: true };
    const text = named?.[1] ? `《${mark}》` : through(mark.replace(/^我们?的/, ''), s, 'noun', 12);
    if (text) return { text, sure: true };
  }
  // PermissionError: [Errno 13]: what an error is called is what it is about.
  const error = s.match(/(?<![\w.])[A-Z]\w*(?:Error|Exception)(?!\w)/)?.[0];
  if (error && cpLen(error) < 32) return { text: error, sure: true };
  const clauses = s
    .split(
      /[，,。；;：:！!？?\n「」『』“”"（()）【】[\]、《》]+|——|(?<=\p{Script=Han})[\s-]+(?=\p{Script=Han})/u,
    )
    .filter((x) => x.trim() && !MANNER.test(x));
  const names = namesIn(s);
  // 以"……：……"为标题: all of it is what it is called.
  const title = s.match(/以(.{2,60}?)为(?:题|主题|标题|中心)/)?.[1] ?? '';
  const asks = clauses.map((c) => ASKS.test(c));
  const some = asks.some(Boolean);
  const all = clauses.flatMap((c, i) => {
    // What is told beforehand is how things are; what is asked comes with the asking.
    // 写两条，活泼一点的文案: the request goes on after its count.
    const told = some && !asks[i] && !/[个条篇首份段句张]\s*$/.test(clauses[i - 1] ?? '');
    const called = title.includes(c) || CALLED.test(c) || CALLED.test(`${clauses[i - 1] ?? ''}是`);
    const off = called ? -3 : (told ? 2 : 0) + (ASIDE.test(c) ? 2 : 0) + (ROLE.test(c) ? 3 : 0);
    return pieces(c, Math.min(i, 4) + off, max, asks[i] ?? false).map((x) => ({
      ...x,
      // Of what is only told, what is spoken of again is what it is about, and what a short message
      // begins with.
      sure:
        x.sure &&
        !/^\s*(?:详见|附件|见附件)/.test(c) &&
        (!told ||
          called ||
          s.split(x.text).length > 2 ||
          // 现在有一个文件: what is brought up.
          /^\s*(?:关于|对于|针对|(?:现在|目前|我|这里)*有(?:一?[个些份张篇]|\d))/.test(c) ||
          (i === 0 && cpLen(said) < 40) ||
          (named?.[1] ?? '').includes(x.text)),
    }));
  });
  for (const x of all) {
    // What somebody did can be spoken of; his name is not to be turned about.
    if (names.some((n) => x.text.includes(n))) x.score -= 6;
    if (cpLen(x.text) > 1 && s.split(x.text).length > 2) x.score += 2;
  }
  const best = all.reduce((a, b) => (b.score > a.score ? b : a), {
    text: '',
    score: -9,
    sure: false,
  });
  // C++ 里的对象 is another thing than 对象.
  const where =
    best.text &&
    cpLen(best.text) < 7 &&
    s.split(best.text)[0]?.match(/((?:[A-Za-z][\w+#/]*\s?)+)(?:里面?|中)的?\s*$/);
  const full = where ? `${where[1]?.trim()} 里的${best.text}` : '';
  return { text: full && wide(full) <= max ? full : best.text, sure: best.sure };
}

/** 输入位置码, 开展调研: what is to be done about the topic, when the sentence shows it close by. */
export function doing(said: string, topic: string): string {
  const at = said.indexOf(topic.replace(/(?<=\p{Script=Han}) | (?=\p{Script=Han})/gu, ''));
  if (at < 0) return '';
  // 设计生物学和化学的实验: neither the one nor the other by itself.
  if (/^\s*[和与及跟、]/.test(said.slice(at + topic.length))) return '';
  const deed = (w = '') =>
    (DEEDS.has(w) || BOTH.has(w) || /^[做写画学买卖修洗拆装养种煮炒查删改选]$/.test(w)) &&
    !LEADS.test(w);
  const before =
    wordsIn(said.slice(0, at).replace(/(?:一?[个名份篇条种段张款台]|[了的]|\s)+$/, '')).at(-1)
      ?.segment ?? '';
  const after =
    said

      .slice(at + topic.length)
      .match(
        /^[^，,。]{0,8}?(?:怎么|怎样|如何|咋)(?:才能|来|去)?(\p{Script=Han}{1,2})[？?。\s]*$/u,
      )?.[1] ?? '';
  const [w] = [before, after].filter(deed);
  return w ? `${w}${/^[A-Za-z\d]/.test(topic) ? ' ' : ''}${topic}` : '';
}
