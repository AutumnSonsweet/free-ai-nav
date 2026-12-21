// TypeError: x is not a function、运行报错了: something broke in the user's code.
import type { Kind } from './index.ts';

const NAMED = /\b([A-Z][A-Za-z]*(?:Error|Exception))\b/;
const SIGNS =
  /Traceback|空指针|数组越界|栈溢出|内存溢出|段错误|报错|报了个错|出错了|运行不了|跑不起来|编译不过|编译失败|崩溃|闪退|undefined is not|Cannot read|is not defined|is not a function|segmentation fault|panic:|fatal:|exit code|ENOENT|EACCES|npm ERR|stack overflow|(?<![\d.])(?:404|500|502|503)(?![\d.])\s*(?:错误|error|not found|(?!\s*(?:左右|以上|以内|多|个|[字元块米克万千人条次斤度天页句毫平公]))(?=\P{L}|$|了))|rejected|被拒绝|拒绝连接|refused|超时|timed out|ETIMEDOUT|CORS|already (?:in use|allocated)|(?:install|build|npm|pip|docker|git|编译|打包|构建|安装|服务|容器)[^，,。\n]{0,10}(?:卡住|不动|失败|没反应)|报\s*[A-Z]\w+Error/iu;

export const error: Kind = {
  id: 'error',
  takes: (f) => NAMED.test(f.head) || SIGNS.test(f.head),
};
