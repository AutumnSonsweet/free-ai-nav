// 帮我修一下登录页面的 bug、跑一下测试、解释一下这个项目的结构: work on a project's code.
import { hasCode } from '../says.ts';
import type { Kind } from './index.ts';

const REPO = /项目|代码库|仓库|工程|codebase|\brepo(?:sitory)?\b|\bproject\b/i;
const TESTS = /测试|用例|\btests?\b|\bspecs?\b/i;
const FILE = /[\w\-./\\]+\.(?:[jt]sx?|py|go|rs|java|c|cpp|rb|php|vue|css|html)\b/i;
/** 登录页面、支付接口: a part of a program, which is fixed in its code. */
const PART =
  /([\p{Script=Han}A-Za-z]{0,6}(?:页面|接口|功能|模块|组件|按钮|表单|首页|后台|登录|注册|支付|搜索))/u;
/** To cover with tests, to fix, to run, to be shown round, to rework, to add to, to speed up. */
const JOBS: ((s: string) => boolean)[] = [
  (s) =>
    /(?:加|补|写|添加|增加|\badd|\bwrite)[^，。]{0,12}(?:单元测试|单测|测试|用例|\btests?\b)/i.test(
      s,
    ),
  (s) =>
    /(?:修复?|改(?!成|为)|解决|排查|\bfix|\bdebug)[^，。]{0,16}(?:bug|错误|报错|问题|失败|测试|代码|用例|failing|tests?\b|issue|typos?|拼写|错别字)/i.test(
      s,
    ) &&
    (/\bREADME\b/i.test(s) ||
      TESTS.test(s) ||
      PART.test(s) ||
      FILE.test(s) ||
      REPO.test(s) ||
      /bug/i.test(s)),
  (s) => /(?:跑|运行|执行|\brun)[^，。]{0,8}(?:测试|用例|\btests?\b|\bspecs?\b)/i.test(s),
  (s) =>
    REPO.test(s) &&
    /解释|介绍|讲|看看|看一下|分析|结构|干什么|做什么|是什么|怎么跑|explain|describe|what does|walk me|overview/i.test(
      s,
    ),
  (s) =>
    /重构|整理|refactor|clean up/i.test(s) &&
    (FILE.test(s) || REPO.test(s) || /代码|模块|函数/.test(s)),
  // 给登录接口加上验证码
  (s) => /(?:给|在|往)[^，。]{1,16}(?:加上?|增加|添加|补上|接入)/.test(s) && PART.test(s),
  (s) =>
    /优化|提速|太慢|speed up|optimi[sz]e/i.test(s) &&
    (/加载|首屏|性能|页面|首页|接口|查询|代码/.test(s) || FILE.test(s) || REPO.test(s)),
];

export const project: Kind = {
  id: 'project',
  takes: (f) =>
    f.n <= 200 &&
    !hasCode(f) &&
    !/写\S{0,12}(?:报告|论文|方案|计划书|描述)/.test(f.head) &&
    JOBS.some((is) => is(f.head)),
};
