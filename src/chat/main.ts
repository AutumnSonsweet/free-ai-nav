// The chat page: chat.html?p=<entry> draws that entry's product (any other value means ChatGPT);
// &c=<chat> is the chat on the page, so a reload brings it back (any other value: a new chat);
// &m=<model> starts a new chat with that model, as the home page's model links do.
// A product's skin and styles load only on its own page, and so does its way of thinking, after them.
import { entryInfo } from '../data/entries.ts';
import { ENTRY_IDS, type EntryId, isEntryId } from '../data/ids.ts';
import type { BaseRender, Persona } from '../personas/common.ts';
import type { Topics } from '../topics/note.ts';
import type { Way } from '../ways/kit.ts';
import { ChatController, NEW_CHAT, type Thinker } from './controller.ts';
import { thrice } from './english.ts';
import { LANG } from './lang.ts';
import type { Skin } from './skin.ts';
import { openStore } from './store.ts';
import type { AnyPersona } from './turn.ts';
import './chat.css';

const query = new URLSearchParams(location.search);
const param = query.get('p');
const id: EntryId = param && isEntryId(param) ? param : 'chatgpt';
const stage = document.getElementById('stage') as HTMLElement;
document.title = `${entryInfo(id).name} - ${LANG === 'en' ? 'Free AI Nav' : '免费 AI 导航'}`;

interface Product<R extends BaseRender> {
  persona: AnyPersona<R>;
  skin: Skin<R>;
  /** The model a new chat starts with, where the address names none. */
  model?: string | null;
}

/** A skin's English: it puts its words in place, and has the persona's own to put over the Chinese. */
type English = () => Promise<{ persona: Partial<Persona<never>> }>;

async function start<R extends BaseRender>(
  look: Promise<Product<R>>,
  mind: () => Promise<[way: Way, { TOPICS: Topics }]>,
  english: English,
) {
  // On an English page the words go in before anything is drawn. Where they cannot be loaded,
  // the page works in Chinese.
  const [product, en] = await Promise.all([
    look,
    LANG === 'en'
      ? thrice(() => Promise.all([import('./en.ts'), english()])).then(
          ([, m]) => m.persona,
          () => null,
        )
      : null,
  ]);
  const { skin, model = null } = product;
  const persona = en ? { ...product.persona, ...en } : product.persona;
  const store = await openStore();
  const onOpen = (chat: string | null) => {
    const url = new URL(location.href);
    url.searchParams.set('c', chat ?? NEW_CHAT);
    if (url.href !== location.href) history.replaceState(null, '', url);
  };
  const load = async (): Promise<Thinker> => {
    const [{ TurnPlayer, remake, warmUp }, [way, { TOPICS }]] = await Promise.all([
      import('./player.ts'),
      mind(),
    ]);
    const ready = { way, topics: TOPICS, turn: ENTRY_IDS.indexOf(id) };
    void warmUp(ready);
    return { TurnPlayer, remake, mind: ready };
  };
  await new ChatController(stage, { id, persona, skin, load }, store, {
    onOpen,
    model: query.get('m') ?? model,
  }).start(query.get('c'));
}

const pages: Record<EntryId, () => Promise<void>> = {
  chatgpt: () =>
    start(
      Promise.all([import('../personas/chatgpt.ts'), import('../skins/chatgpt/skin.ts')]).then(
        ([p, s]) => ({ persona: p.chatgpt, skin: s.chatgptSkin }),
      ),
      () =>
        Promise.all([
          import('../ways/chatgpt/index.ts').then((m) => m.chatgpt),
          import('virtual:topics/chatgpt'),
        ]),
      () => import('../skins/chatgpt/en.ts'),
    ),
  claude: () =>
    start(
      Promise.all([import('../personas/claude.ts'), import('../skins/claude/skin.ts')]).then(
        ([p, s]) => ({ persona: p.claude, skin: s.claudeSkin }),
      ),
      () =>
        Promise.all([
          import('../ways/claude/index.ts').then((m) => m.claude),
          import('virtual:topics/claude'),
        ]),
      () => import('../skins/claude/en.ts'),
    ),
  gemini: () =>
    start(
      Promise.all([import('../personas/gemini.ts'), import('../skins/gemini/skin.ts')]).then(
        ([p, s]) => ({ persona: p.gemini, skin: s.geminiSkin }),
      ),
      () =>
        Promise.all([
          import('../ways/gemini/index.ts').then((m) => m.gemini),
          import('virtual:topics/gemini'),
        ]),
      () => import('../skins/gemini/en.ts'),
    ),
  deepseek: () =>
    start(
      Promise.all([import('../personas/deepseek.ts'), import('../skins/deepseek/skin.ts')]).then(
        ([p, s]) => ({ persona: p.deepseek, skin: s.deepseekSkin }),
      ),
      () =>
        Promise.all([
          import('../ways/deepseek/index.ts').then((m) => m.deepseek),
          import('virtual:topics/deepseek'),
        ]),
      () => import('../skins/deepseek/en.ts'),
    ),
  claudecode: () =>
    start(
      Promise.all([
        import('../personas/claudecode.ts'),
        import('../skins/claudecode/skin.ts'),
        import('../skins/claudecode/state.ts'),
      ]).then(([p, s, { defaultModel }]) => ({
        persona: p.claudecode,
        skin: s.claudecodeSkin,
        model: defaultModel(),
      })),
      () =>
        Promise.all([
          import('../ways/claudecode/index.ts').then((m) => m.claudecode),
          import('virtual:topics/claudecode'),
        ]),
      () => import('../skins/claudecode/en.ts'),
    ),
};
void pages[id]();
