// What the DeepSeek page says. This is the Chinese; on an English page ./en.ts puts the English in
// its place before anything is drawn.

export const W = {
  /** 今天 / 昨天 / 7 天内 / 30 天内, then by month, as chat-demo groups them; `days` ago. */
  group: (days: number): string =>
    days <= 0 ? '今天' : days <= 1 ? '昨天' : days < 7 ? '7 天内' : days < 30 ? '30 天内' : '',
  closeSidebar: '收起边栏',
  attach: '上传附件',
  openSidebar: '打开边栏',
  newChat: '开启新对话',
  settings: '设置',
  untitled: '新对话',
  greet: '嗨！今天想聊些什么？',
  deepThink: '深度思考',
  deepThinkTip: '先思考后回答，解决推理问题',
  search: '智能搜索',
  searchTip: '按需搜索网页',
  stop: '停止生成',
  send: '发送',
  thinking: '正在思考',
  thoughtFor: (s: number) => `已思考（用时 ${s} 秒）`,
  searched: (n: number) => `搜索到 ${n} 个网页`,
  folded: (n: number) => `较早的 ${n} 段思考已收起`,
  stopped: '已停止',
  regenerate: '重新生成',
  unsaved: '对话无法保存到本机，关闭或刷新页面后将丢失',
};
