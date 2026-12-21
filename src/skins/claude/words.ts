// What the Claude page says. This is the Chinese; on an English page ./en.ts puts the English in
// its place before anything is drawn.

export const W = {
  hello(h: number): string {
    return h < 5 ? '夜深了' : h < 11 ? '早上好' : h < 13 ? '中午好' : h < 18 ? '下午好' : '晚上好';
  },
  closeSidebar: '收起边栏',
  chatsTab: '聊天',
  codeTab: '代码',
  openSidebar: '打开边栏',
  newChat: '新建',
  search: '搜索',
  searchChats: '搜索聊天',
  noChats: '没有找到匹配的聊天',
  projects: '项目',
  library: '资料库',
  explore: '探索',
  addFiles: '添加文件、连接器等',
  project: '项目',
  auto: '自动',
  permission: '权限模式：自动',
  resizeSidebar: '调整侧边栏宽度',
  stop: '停止回复',
  send: '发送消息',
  voice: '语音模式',
  reply: '回复 Claude…',
  thinking: '思考中',
  folded: (n: number) => `较早的 ${n} 条进度已收起`,
  stopped: '已停止',
  interrupted: 'Claude 的回复已被中断。',
  retry: '重试',
  recents: '最近',
  viewAll: '显示全部',
};
