// The home page: an old-school link directory, in Chinese at / and in English at en/. The five
// sites and the model rows come from the data files; everything else is in the page's HTML. A
// model's link opens a new chat with that model.
import { LANG } from '../chat/lang.ts';
import { chatHref, ENTRIES, type EntryInfo } from '../data/entries.ts';
import { badgeIn, homeRows } from '../data/models.ts';
import './home.css';

const EN = LANG === 'en';
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

/**
 * What the two old links say once clicked. Such sites called window.external.AddFavorite and
 * setHomePage, which no browser has any more; what is left is their message for a browser that
 * refused. The Chinese is the widely copied snippet's (as at developer.aliyun.com/article/392279),
 * the English that of gist.github.com/naemazam/913b0c1180c3a7407560f5a3b9abdd03. Neither sends
 * anyone to about:config to loosen their browser's security, as the old snippet did.
 */
const SAY = EN
  ? {
      home: 'This action was rejected by your browser!\nTo make this your homepage, set it in your browser’s settings.',
      bookmark: `You can add this page to your bookmarks by pressing ${isMac ? '⌘+D' : 'Ctrl+D'} on your keyboard.`,
    }
  : {
      home: '此操作被浏览器拒绝！\n请在浏览器的设置里手动设置首页。',
      bookmark: `加入收藏失败，请使用${isMac ? '⌘+D' : 'Ctrl+D'}进行添加`,
    };
for (const [id, text] of Object.entries(SAY))
  document.getElementById(id)?.addEventListener('click', (e) => {
    e.preventDefault();
    alert(text);
  });

const link = (href: string, text?: string) => {
  const a = document.createElement('a');
  a.href = href;
  if (text) a.textContent = text;
  return a;
};
const tag = <K extends keyof HTMLElementTagNameMap>(name: K, text: string, cls?: string) => {
  const n = document.createElement(name);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const makerOf = (e: EntryInfo) => (EN && e.makerEn) || e.maker;

const sites = document.getElementById('sites') as HTMLElement;
for (const e of ENTRIES) {
  const a = link(chatHref(e.id));
  const img = document.createElement('img');
  img.src = e.icon;
  img.width = 40;
  img.height = 40;
  img.alt = '';
  const price = document.createElement('em');
  if (e.listPrice) price.append(tag('s', `$${e.listPrice}/${EN ? 'mo' : '月'}`));
  price.append(EN ? 'Free' : '免费');
  a.append(img, tag('b', e.name, 'yh'), tag('small', makerOf(e)), price);
  sites.append(a);
}

// Every model the chat pages' pickers offer, in their order; one not out yet says so.
const models = document.getElementById('models') as HTMLElement;
for (const { id, models: list } of homeRows()) {
  const row = document.createElement('div');
  const dd = document.createElement('dd');
  for (const m of list) {
    const a = link(chatHref(id, m.label), m.name);
    if (m.badge) a.append(tag('small', badgeIn(m.badge, LANG)));
    dd.append(a);
  }
  row.append(tag('dt', makerOf(ENTRIES.find((e) => e.id === id) as EntryInfo)), dd);
  models.append(row);
}
