// What the Gemini page says. This is the Chinese; on an English page ./en.ts puts the English in
// its place before anything is drawn.

export const W = {
  closeSidebar: '收起边栏',
  addFiles: '添加文件',
  openSidebar: '打开边栏',
  newChat: '发起新对话',
  images: '图片',
  settings: '设置',
  hello: '嗨，我是 Gemini。需要我为你做些什么？',
  ask: '问问 Gemini',
  stop: '停止回答',
  send: '发送',
  mic: '语音输入',
  showThinking: '显示思路',
  plan: (done: number, total: number) => `研究方案 · 已完成 ${done} / ${total}`,
  planDone: (n: number) => `前 ${n} 步已完成`,
  planRest: (n: number) => `另有 ${n} 步`,
  folded: (n: number) => `较早的 ${n} 步思路已收起`,
  stopped: '你已让系统停止这条回答',
  redo: '重新生成',
  recent: '对话',
};
