// mysql 删除索引、qt 获取行间距: the name of a tool and something to be done with it, which people
// type as they would into a search box. It asks for the code, though nothing in it says so.

/** Languages, tools, libraries and formats. */
const TOOL =
  /python|java(?:script)?|typescript|applescript|node\.?js|\bphp\b|\bruby\b|golang|\brust\b|kotlin|\bswift\b|delphi|matlab|c\+\+|c#|\bc\s?语言|\.net|net core|\bshell\b|\bbash\b|powershell|linux|centos|ubuntu|docker|\bk8s\b|nginx|\bgit\b|(?:my|postgre|no)?sql|oracle|redis|mongodb|excel|\bvba\b|\bpbi\b|power ?bi|vue|react|angular|echarts|uniapp|canvas|\bcss\b|\bhtml5?\b|jquery|django|flask|spr(?:i|o)nt?g?\s?boot|spring|mybatis|\bqt\b|pyqt|opencv|openssl|ffmpeg|unity|unreal|android|\bios\b|flutter|glsl|opengl|pytorch|tensorflow|pandas|numpy|selenium|\bstruct\b|unordered_map|协程|\b[A-Z][a-z]*(?:[A-Z][a-z]+){2,}\b|\b\w+(?:\.\w+|\[\w+\]){2,}/i;
const CHORE =
  /获取|取得|输出|新增|确定|取消|生成|删除|添加|增加|插入|转换|转成|转为|转化|统计|查询|查找|设置|修改|读取|写入|解析|实现|自定义|判断|计算|排序|去重|分组|聚类|遍历|调用|连接|导[出入]|下载|上传|抽取|提取|替换|合并|拆分|拼接|解密|加密|签名|点击|对调|反转|显示|隐藏|画出|绘制|抓[成取]|爬取|监听|启动|安装|部署|作为\S{0,24}key|写一[个段]/;
/** A question about it, or a heading over it: those are told, not coded. */
const ASKED =
  /怎么|如何|怎样|为什么|为何|为啥|什么|哪|吗|多少|能不能|是否|返回.{0,8}还是|[？?]|(?:作用|原理|区别|意义|含义|定义|概念|介绍|能力|描述|迁移|教程|异常|错乱|失败|报错)[。\s]*$/;

export const chore = (s: string): boolean =>
  !ASKED.test(s) &&
  ((TOOL.test(s) && CHORE.test(s)) || /^[^，。]*[A-Za-z]{3}[^，。]*代码$/.test(s));
