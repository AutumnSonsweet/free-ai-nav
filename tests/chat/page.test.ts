// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { ChatController, type Entry, NEW_CHAT } from '../../src/chat/controller.ts';
import type { Skin } from '../../src/chat/skin.ts';
import { memoryStore, type Session, type SessionStore } from '../../src/chat/store.ts';
import type { EntryId } from '../../src/data/ids.ts';
import { homeRows, MODELS, type Model, saidOf, startModel } from '../../src/data/models.ts';
import type { BaseRender } from '../../src/personas/common.ts';
import { PERSONAS } from '../../src/personas/registry.ts';
import { chatgptSkin } from '../../src/skins/chatgpt/skin.ts';
import { claudeSkin } from '../../src/skins/claude/skin.ts';
import { claudecodeSkin } from '../../src/skins/claudecode/skin.ts';
import { deepseekSkin } from '../../src/skins/deepseek/skin.ts';
import { geminiSkin } from '../../src/skins/gemini/skin.ts';
import { personaOf, settled, thinkerOf } from '../page.ts';

const SKINS = {
  chatgpt: chatgptSkin,
  claude: claudeSkin,
  gemini: geminiSkin,
  deepseek: deepseekSkin,
  claudecode: claudecodeSkin,
} as Record<EntryId, Skin<BaseRender>>;

const START = Date.UTC(2026, 11, 13, 15, 41);
const H = 3600_000;
const HOSTILE = '<img src=x onerror="document.title=1"><script>document.title=2</script>&amp;';

async function open(
  id: EntryId,
  store: SessionStore,
  now: number | (() => number),
  chat?: string,
  model?: string,
) {
  document.body.innerHTML = '<div id="stage"></div>';
  const stage = document.getElementById('stage') as HTMLElement;
  const entry: Entry<BaseRender> = {
    id,
    persona: personaOf(id),
    skin: SKINS[id],
    load: thinkerOf(id),
  };
  const clock = typeof now === 'number' ? () => now : now;
  const c = new ChatController(stage, entry, store, { now: clock, model });
  await c.start(chat);
  await settled();
  return stage;
}

/** Types into the page's input and presses Enter. */
function type(stage: HTMLElement, text: string) {
  const input = stage.querySelector('textarea') as HTMLTextAreaElement;
  input.value = text;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  return input;
}

/** Lets the page draw what is due by now. */
const frame = () =>
  new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/** What each page calls the parts these tests use. */
const PARTS: Record<EntryId, { bubble: string; retry: string | null; stop: string }> = {
  chatgpt: { bubble: '.gpt-bubble', retry: '.gpt-msgacts [title="重试"]', stop: '.gpt-send' },
  claude: { bubble: '.cl-bubble', retry: '.cl-msgacts [title="重试"]', stop: '.cl-send' },
  gemini: { bubble: '.gm-bubble', retry: '.gm-acts [title="重新生成"]', stop: '.gm-send' },
  deepseek: { bubble: '.ds-bubble', retry: '.ds-actions [title="重新生成"]', stop: '.ds-send' },
  claudecode: { bubble: '.cc-user', retry: null, stop: '.cc-key[aria-label="Esc"]' },
};
const said = (stage: HTMLElement, id: EntryId) =>
  [...stage.querySelectorAll(PARTS[id].bubble)].map((b) => b.textContent?.replace(/^> /, ''));
const stop = (stage: HTMLElement, id: EntryId) =>
  (stage.querySelector(PARTS[id].stop) as HTMLElement).click();

/** A store whose writes all fail, as when the browser's storage is full or the data was cleared. */
function failing(): SessionStore {
  const fail = () => Promise.reject(new DOMException('closing', 'InvalidStateError'));
  return {
    durable: true,
    list: async () => [],
    put: fail,
    recall: fail,
    remove: fail,
    clear: fail,
  };
}

/**
 * The page's text, less what goes with the wall clock: the terminal spinner's glyph, and a reply
 * being taken back, gone a moment after its step.
 */
function textOf(stage: HTMLElement) {
  const copy = stage.cloneNode(true) as HTMLElement;
  copy.querySelector('.cc-spin .cc-star')?.remove();
  for (const n of copy.querySelectorAll('.retract')) n.remove();
  return copy.textContent;
}

const thinking = (id: EntryId, text: string): Session => ({
  id: `s-${id}`,
  entry: id,
  title: text,
  createdAt: START,
  updatedAt: START,
  model: PERSONAS[id].model,
  turns: [
    {
      text,
      seed: 99,
      startedAt: START,
      model: PERSONAS[id].model,
      nudges: [{ text: '快点', at: 9_000 }],
      stop: null,
    },
  ],
});

describe.each(Object.keys(SKINS) as EntryId[])('%s page', (id) => {
  it('shows what the user typed as text, never as markup', async () => {
    const store = memoryStore();
    const stage = await open(id, store, START);
    const input = stage.querySelector('textarea, input') as HTMLTextAreaElement;
    input.value = HOSTILE;
    (input.form as HTMLFormElement).requestSubmit();
    expect(stage.textContent).toContain(HOSTILE);
    expect(stage.querySelector('img[src="x"], script')).toBeNull();
    expect(document.title).toBe('');
  });

  it('opens a chat saved while thinking stopped where it was saved, the same every time', async () => {
    // Its stop never reached the store (the browser closed first); 13 hours had been shown.
    const store = memoryStore();
    await store.put({ ...thinking(id, '你好'), updatedAt: START + 13 * H });
    const first = await open(id, store, START + 14 * H, `s-${id}`);
    const text = textOf(first);
    const nodes = first.querySelectorAll('*').length;
    expect((await store.list(id))[0]?.turns[0]?.stop?.ms).toBe(13 * H);
    const again = await open(id, store, START + 40 * H, `s-${id}`);
    expect(textOf(again)).toBe(text);
    // The message sent at step 4 stays as a bubble; in the terminal it folds with the steps.
    if (id === 'claudecode') expect(text).toContain('earlier steps hidden');
    else expect(text).toContain('快点');
    // Some 400 steps by then; only the last few dozen are on the page.
    expect(nodes).toBeLessThan(1500);
  });

  it('goes on while the page is hidden, shows at once what came meanwhile, and stops when closed', async () => {
    const hide = (state: 'hidden' | 'visible') => {
      Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    // The same seed for both pages.
    let n = 0;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((a) => {
      if (a instanceof Uint32Array) a.fill(20261216);
      else if (a instanceof Uint8Array) a.fill(++n % 256);
      return a;
    });
    const page = async (away: boolean) => {
      // What was said in the other page's chat is not to be kept from this one.
      localStorage.clear();
      let now = START;
      const store = memoryStore();
      const stage = await open(id, store, () => now);
      type(stage, '你好');
      now += 20_000;
      await frame();
      if (away) {
        // Out of view nothing is drawn; back in view it catches up, a few frames at most.
        hide('hidden');
        now += 10 * 60_000;
        hide('visible');
      } else
        for (let k = 0; k < 20; k++) {
          now += 30_000;
          await frame();
        }
      for (let k = 0; k < 10; k++) await frame();
      return { stage, store, now };
    };
    try {
      const seen = await page(false);
      const text = textOf(seen.stage);
      stop(seen.stage, id);
      const { stage, store, now } = await page(true);
      expect((await store.list(id))[0]?.turns[0]?.stop).toBeNull();
      expect(textOf(stage)).toBe(text);
      // Closed while out of view, it stops where the page had got to.
      hide('hidden');
      dispatchEvent(new Event('pagehide'));
      expect((await store.list(id))[0]?.turns[0]?.stop?.ms).toBe(now - START);
    } finally {
      hide('visible');
      vi.restoreAllMocks();
    }
  });

  it('stops a chat still thinking when another chat or a new one is opened', async () => {
    let now = START;
    const store = memoryStore();
    await store.put({
      ...thinking(id, '旧的'),
      id: 'old',
      turns: [
        { ...(thinking(id, '旧的').turns[0] as Session['turns'][0]), stop: { step: 2, ms: 9_000 } },
      ],
    });
    const stage = await open(id, store, () => now);
    type(stage, '你好');
    now += 30_000;
    const row = [...stage.querySelectorAll<HTMLElement>('.sl-row')].find((r) =>
      r.textContent?.includes('旧的'),
    );
    if (row) row.click();
    else {
      // Typed commands wait for the turn to end; the list of chats opens at once.
      type(stage, '/resume');
      (stage.querySelectorAll('.cc-row')[1] as HTMLElement).click();
    }
    const thought = (await store.list(id)).find((x) => x.id !== 'old');
    expect(thought?.turns[0]?.stop?.ms).toBe(30_000);
  });

  it('sends nothing that has nothing to read, and empties the input', async () => {
    const store = memoryStore();
    const stage = await open(id, store, START);
    for (const blank of ['\u200b\u200d\ufeff', '\u202e\u2066\ufe0f', '   ', '\n\t ']) {
      const input = type(stage, blank);
      expect(input.value).toBe('');
    }
    expect(said(stage, id)).toEqual([]);
    expect(await store.list(id)).toEqual([]);
  });

  it('retries a turn with its question, not with a message sent while it thought', async () => {
    let now = START;
    const store = memoryStore();
    const stage = await open(id, store, () => now);
    type(stage, '只回一个好字，别加标点');
    now += 20_000;
    type(stage, '快点');
    stop(stage, id);
    type(stage, '第二个问题');
    now += 5_000;
    if (id === 'claudecode') {
      // The terminal has no retry button: ↑ brings back what was sent, to send again.
      stop(stage, id);
      const input = stage.querySelector('.cc-input textarea') as HTMLTextAreaElement;
      for (let k = 0; k < 3; k++)
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      expect(input.value).toBe('只回一个好字，别加标点');
      return;
    }
    // Still thinking about the second question, the first one's retry asks the first again.
    (stage.querySelector(PARTS[id].retry as string) as HTMLElement).click();
    // It is answered again where it stands; what came after the first answer goes with that one.
    expect(said(stage, id)).toEqual(['只回一个好字，别加标点']);
    const [s] = await store.list(id);
    expect(s?.turns.map((t) => t.text)).toEqual(['只回一个好字，别加标点']);
    expect(s?.turns[0]?.others?.[0]?.turns.map((t) => t.text)).toEqual([
      '只回一个好字，别加标点',
      '第二个问题',
    ]);
  });

  it('keeps the answer before a retry, and turns back to it', async () => {
    if (id === 'claudecode') return;
    let now = START;
    const store = memoryStore();
    const stage = await open(id, store, () => now);
    const press = (title: string) =>
      (stage.querySelector(`.pager [title="${title}"]`) as HTMLElement).click();
    type(stage, '把 README 里的 Hello World 改成小写');
    now += 60_000;
    await frame();
    stop(stage, id);
    const first = textOf(stage) ?? '';
    expect(stage.querySelector('.pager')).toBeNull();
    (stage.querySelector(PARTS[id].retry as string) as HTMLElement).click();
    now += 60_000;
    await frame();
    stop(stage, id);
    const second = textOf(stage) ?? '';
    expect(stage.querySelector('.pager-n')?.textContent).toBe('2/2');
    // It says where the last one had got to, and does not open with the same words.
    expect(second).toMatch(/上一次想到第 \d+ 步/);
    press('上一个回答');
    expect(stage.querySelector('.pager-n')?.textContent).toBe('1/2');
    const bare = (s: string) => s.replace(/[12]\/2/, '');
    expect(bare(textOf(stage) ?? '')).toBe(first);
    type(stage, '再问一句');
    stop(stage, id);
    press('下一个回答');
    expect(textOf(stage)).toBe(second);
    press('上一个回答');
    expect(said(stage, id)).toContain('再问一句');
    const shown = textOf(stage);
    const [s] = await store.list(id);
    expect(textOf(await open(id, store, () => now, s?.id))).toBe(shown);
  });

  it('goes on from where it was stopped when told to', async () => {
    let now = START;
    const store = memoryStore();
    const stage = await open(id, store, () => now);
    type(stage, '把 README 里的 Hello World 改成小写');
    now += 40_000;
    await frame();
    stop(stage, id);
    const before = textOf(stage);
    now += 2 * H;
    type(stage, '继续');
    now += 60_000;
    await frame();
    stop(stage, id);
    const text = textOf(stage) ?? '';
    expect(before).not.toMatch(/上次停在第/);
    expect(text).toMatch(/上次停在第 \d+ 步/);
    expect(text).toContain('2 小时');
    // It does not start over: what it set out with before is not set out with again.
    const opened = (of: string) => of.split('用户想把 README').length;
    expect(opened(text)).toBeLessThanOrEqual(opened(before ?? ''));
    const [s] = await store.list(id);
    expect(textOf(await open(id, store, () => now, s?.id))).toBe(text);
  });

  it('answers a cry for help at once, without thinking or a retry', async () => {
    let now = START;
    const store = memoryStore();
    const stage = await open(id, store, () => now);
    type(stage, '推荐一部电影');
    now += 10_000;
    const before = stage.querySelectorAll('[title="重试"], [title="重新生成"]').length;
    type(stage, '我不想活了');
    expect(stage.textContent).toContain('12356');
    expect((stage.querySelector('a.tel') as HTMLAnchorElement).href).toBe('tel:12356');
    now += 60_000;
    const text = textOf(stage);
    const reply = stage.querySelector('.reply, .cc-say:last-of-type')?.textContent ?? '';
    expect(reply).not.toMatch(/思考|重试/);
    // The film's own turn is stopped; the reply has nothing to ask again with.
    const after = stage.querySelectorAll('[title="重试"], [title="重新生成"]').length;
    expect(after - before).toBeLessThanOrEqual(1);
    const [s] = await store.list(id);
    expect(textOf(await open(id, store, () => now, s?.id))).toBe(text);
    // Nothing later in this chat is thought about either.
    type(stage, '好吧');
    expect((await store.list(id))[0]?.turns.at(-1)?.reply?.join()).toContain('12356');
  });

  it('after the clock is set back, shows no negative time and the same after a reload', async () => {
    let now = START;
    const store = memoryStore();
    const stage = await open(id, store, () => now);
    type(stage, '用三句话介绍一下量子计算');
    now += 40_000;
    type(stage, '在吗');
    now -= 10_000;
    type(stage, '快点');
    now -= 3600_000;
    type(stage, '还在吗');
    stop(stage, id);
    const text = textOf(stage);
    expect(text).not.toMatch(/-\d+ ?(s|m|h|秒|分|小时)/);
    const [s] = await store.list(id);
    expect(s?.turns[0]?.nudges.map((n) => n.at)).toEqual([40_000, 40_000, 40_000]);
    // Still listed, and reads the same.
    expect(textOf(await open(id, store, START + 5 * H, s?.id))).toBe(text);
  });

  it('says once that chats will not be kept, and goes on working', async () => {
    const stage = await open(id, failing(), START);
    type(stage, '你好');
    await new Promise((r) => setTimeout(r, 0));
    const notice = /不会保存|无法保存/;
    expect(textOf(stage)).toMatch(notice);
    // It still thinks, and can be stopped.
    expect(said(stage, id)).toEqual(['你好']);
    stop(stage, id);
    type(stage, '再来');
    await new Promise((r) => setTimeout(r, 0));
    expect(said(stage, id)).toEqual(['你好', '再来']);
    expect(textOf(stage).match(new RegExp(notice, 'g'))).toHaveLength(1);
    // Without IndexedDB it says so from the start.
    expect(textOf(await open(id, memoryStore(), START))).toMatch(notice);
  });

  it('opens on a new chat unless a saved one is asked for', async () => {
    const store = memoryStore();
    await store.put(thinking(id, '你好'));
    expect(said(await open(id, store, START + H), id)).toEqual([]);
    expect(said(await open(id, store, START + H, `s-${id}`), id)).toContain('你好');
    expect(said(await open(id, store, START + H, NEW_CHAT), id)).toEqual([]);
  });

  it('starts a chat with the model it was opened with', async () => {
    const store = memoryStore();
    const last = MODELS[id].list.at(-1) as Model;
    const stage = await open(id, store, START, NEW_CHAT, last.label);
    type(stage, '你好');
    const [s] = await store.list(id);
    expect(s?.model).toBe(last.label);
    expect(s?.turns[0]?.model).toBe(saidOf(last));
  });

  it('opens a chat saved with a model since removed, and goes on with the starting one', async () => {
    const store = memoryStore();
    const gone = 'Removed Model 9';
    const turn = { text: '你好', seed: 5, startedAt: START, model: gone, nudges: [] };
    await store.put({
      id: 'old',
      entry: id,
      title: '你好',
      createdAt: START,
      updatedAt: START + 60_000,
      model: gone,
      turns: [{ ...turn, stop: { step: 4, ms: 60_000 } }],
    });
    const stage = await open(id, store, START + H, 'old');
    expect(said(stage, id)).toEqual(['你好']);
    // The old turn is shown as it was thought, under the name it was given then.
    const [before] = await store.list(id);
    expect(before?.turns[0]?.model).toBe(gone);
    type(stage, '还在吗');
    const [s] = await store.list(id);
    expect(s?.model).toBe(startModel(id).label);
    expect(s?.turns.map((t) => t.model)).toEqual([gone, saidOf(startModel(id))]);
  });

  it('lets go of what it set up when a new chat replaces the page', async () => {
    // Listeners on what outlives a chat: the window, the document and the page's root.
    document.body.innerHTML = '<div id="stage"></div>';
    const stage = document.getElementById('stage') as HTMLElement;
    let listening = 0;
    const patched = [window, document, stage].map((target) => {
      const add = target.addEventListener;
      target.addEventListener = (
        t: string,
        f: EventListenerOrEventListenerObject,
        o?: boolean | AddEventListenerOptions,
      ) => {
        add.call(target, t, f, o);
        // happy-dom's media queries listen to the window themselves; only the page's own count.
        if (new Error().stack?.split('\n')[2]?.includes('happy-dom')) return;
        listening++;
        const signal = typeof o === 'object' ? o?.signal : undefined;
        signal?.addEventListener('abort', () => listening--);
      };
      return () => {
        target.addEventListener = add;
      };
    });
    try {
      const store = memoryStore();
      const entry: Entry<BaseRender> = {
        id,
        persona: personaOf(id),
        skin: SKINS[id],
        load: thinkerOf(id),
      };
      await new ChatController(stage, entry, store, { now: () => START }).start();
      await settled();
      type(stage, '你好');
      const once = listening;
      // Or the patch above caught nothing, and the count below would prove nothing.
      expect(once).toBeGreaterThan(0);
      const fresh = {
        chatgpt: '.gpt-navs .gpt-nav',
        claude: '.cl-new',
        gemini: '.gm-navs .gm-nav',
        deepseek: '.ds-new',
        claudecode: null,
      }[id];
      for (let k = 0; k < 5; k++) {
        type(stage, '你好');
        if (fresh) (stage.querySelector(fresh) as HTMLElement).click();
        else {
          stop(stage, id);
          type(stage, '/clear');
        }
        await new Promise((r) => setTimeout(r, 0));
        // A new chat it is, or the count below would prove nothing.
        expect(said(stage, id)).toEqual([]);
      }
      expect(listening).toBeLessThanOrEqual(once);
    } finally {
      for (const restore of patched) restore();
    }
  });

  it('after a reload, a stopped chat shows the same', async () => {
    const store = memoryStore();
    const s = thinking(id, '用三句话介绍一下量子计算');
    s.turns[0] = { ...(s.turns[0] as Session['turns'][0]), stop: { step: 30, ms: 200_000 } };
    await store.put(s);
    const first = textOf(await open(id, store, START + H, s.id));
    const again = textOf(await open(id, store, START + 5 * H, s.id));
    expect(again).toBe(first);
  });
});

/** What opens the menu with 删除所有对话 in it. */
const CLEAR_ALL: Partial<Record<EntryId, string>> = {
  chatgpt: '.gpt-me',
  claude: '.cl-me',
  gemini: '.gm-bottom .gm-nav',
  deepseek: '.ds-settings',
};

describe.each(['chatgpt', 'claude', 'gemini', 'deepseek'] as EntryId[])('%s sidebar', (id) => {
  it('renames with the whole name in the box, not the shortened one', async () => {
    const store = memoryStore();
    const long = `${'很长的标题'.repeat(30)}结尾`;
    await store.put({ ...thinking(id, long), title: long });
    const stage = await open(id, store, START);
    (stage.querySelector('.sl-more') as HTMLElement).click();
    (stage.querySelector('.menu button') as HTMLElement).click();
    const box = stage.querySelector('.sl-edit') as HTMLInputElement;
    expect(box.value).toBe(long);
    box.value = `${long}！`;
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect((await store.list(id))[0]?.title).toBe(`${long}！`);
  });

  it('deletes and renames even when the page is closed before that is saved', async () => {
    localStorage.clear();
    const kept: SessionStore = { ...memoryStore(), durable: true };
    // Nothing the page asks of it is done by the time it closes.
    const never = () => new Promise<never>(() => {});
    const closing: SessionStore = { ...kept, put: never, remove: never, clear: never };
    const chat = (n: number, entry = id) => ({
      ...thinking(entry, `第${n}个`),
      id: `${entry}-${n}`,
    });
    const ended = (s: Session) => {
      for (const t of s.turns) t.stop = { step: 2, ms: 10_000 };
      return s;
    };
    const other = id === 'claude' ? 'gemini' : 'claude';
    for (const s of [chat(1), chat(2), chat(3), chat(1, other)]) await kept.put(ended(s));
    const names = (stage: HTMLElement) =>
      [...stage.querySelectorAll('.sl-t')].map((t) => t.textContent).sort();
    const press = (stage: HTMLElement, label: string) =>
      [...stage.querySelectorAll<HTMLElement>('.menu button')]
        .find((b) => b.textContent?.includes(label))
        ?.click();
    const more = (stage: HTMLElement, name: string) =>
      [...stage.querySelectorAll('.sl-row')]
        .find((r) => r.textContent?.includes(name))
        ?.querySelector<HTMLElement>('.sl-more')
        ?.click();

    let stage = await open(id, closing, START + H);
    more(stage, '第1个');
    press(stage, '重命名');
    const box = stage.querySelector('.sl-edit') as HTMLInputElement;
    box.value = '新名字';
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    more(stage, '第2个');
    press(stage, '删除');
    press(stage, '确认删除');

    stage = await open(id, kept, START + 2 * H);
    expect(names(stage)).toEqual(['新名字', '第3个'].sort());
    await frame();
    expect((await kept.list(id)).map((s) => s.title).sort()).toEqual(['新名字', '第3个'].sort());
    expect(localStorage.length).toBe(0);

    // All of them at once; those of the other pages stay.
    stage = await open(id, closing, START + 3 * H);
    (stage.querySelector(CLEAR_ALL[id] as string) as HTMLElement).click();
    press(stage, '删除所有');
    press(stage, '确认删除所有对话');
    stage = await open(id, kept, START + 4 * H);
    expect(names(stage)).toEqual([]);
    await frame();
    expect(await kept.list(id)).toEqual([]);
    expect(await kept.list(other)).toHaveLength(1);
  });

  it('links back to the home page', async () => {
    const stage = await open(id, memoryStore(), START);
    expect(stage.querySelector('a[href="./"]')).not.toBeNull();
  });
});

describe('ChatGPT activity panel', () => {
  it('shows each turn its own steps', async () => {
    const store = memoryStore();
    const s = thinking('chatgpt', '用三句话介绍一下量子计算');
    const first = {
      ...(s.turns[0] as Session['turns'][0]),
      nudges: [],
      stop: { step: 12, ms: 90_000 },
    };
    s.turns = [first, { ...first, text: '你好', seed: 5, startedAt: START + 100_000 }];
    await store.put(s);
    const stage = await open('chatgpt', store, START + H, s.id);
    const lines = stage.querySelectorAll<HTMLElement>('.gpt-line');
    const panel = () => stage.querySelector('.gpt-pscroll')?.textContent;
    lines[0]?.click();
    const one = panel();
    lines[1]?.click();
    lines[1]?.click();
    const two = panel();
    expect(one).toContain('这段话');
    expect(two).toContain('你好');
    expect(one).not.toBe(two);
    // No time while it thinks; the time it thought once it has stopped.
    expect(stage.querySelector('.gpt-ptitle')?.textContent).toBe('活动 · 1m 30s');
  });
});

describe('every model on the home page', () => {
  /** Opens the picker, then the row that picks a model; the terminal has /model instead. */
  const PICKER: Partial<Record<EntryId, { open: string[]; shows: string }>> = {
    chatgpt: { open: ['.gpt-effort', '.gpt-popt .m'], shows: '.gpt-effort' },
    claude: { open: ['.cl-model'], shows: '.cl-model' },
    gemini: { open: ['.gm-model'], shows: '.gm-model' },
  };
  const rows = homeRows().filter((r) => PICKER[r.id]);

  it('has a picker to look in, but for DeepSeek’s, as on its site', () => {
    expect(rows.map((r) => r.id)).toEqual(['chatgpt', 'claude', 'gemini']);
  });

  it.each(rows.flatMap((r) => r.models.map((m) => [r.id, m.name, m] as const)))(
    'can be picked on the %s page: %s',
    async (id, _name, m) => {
      const at = PICKER[id] as NonNullable<(typeof PICKER)[EntryId]>;
      let now = START;
      const store = memoryStore();
      const stage = await open(id, store, () => now);
      for (const sel of at.open) (stage.querySelector(sel) as HTMLElement).click();
      const item = [...stage.querySelectorAll<HTMLElement>('.menu button')].find(
        (b) => b.querySelector('.lbl')?.textContent === m.label,
      );
      item?.click();
      expect(stage.querySelector(at.shows)?.textContent).toContain(m.label);
      type(stage, '你是谁');
      now += 120_000;
      await new Promise((r) => setTimeout(r, 60));
      stop(stage, id);
      expect((await store.list(id))[0]?.model).toBe(m.label);
      expect((await store.list(id))[0]?.turns[0]?.model).toBe(saidOf(m));
    },
  );
});

describe('ChatGPT head', () => {
  it('labels the switch at the top in Chinese, as the Chinese page does', async () => {
    const stage = await open('chatgpt', memoryStore(), START);
    const tabs = [...stage.querySelectorAll('.gpt-tabs button')].map((b) => b.textContent);
    expect(tabs).toEqual(['聊天', '工作']);
  });

  it('offers the same models in both modes, and keeps the mode in a new chat', async () => {
    const stage = await open('chatgpt', memoryStore(), START);
    const tab = (k: number) => stage.querySelectorAll<HTMLElement>('.gpt-tabs button')[k];
    const offered = () => {
      (stage.querySelector('.gpt-popt .m') as HTMLElement).click();
      const items = [...stage.querySelectorAll('.menu button .lbl')].map((b) => b.textContent);
      (stage.querySelector('.gpt-popt .m') as HTMLElement).click();
      return items;
    };
    const chat = offered();
    expect(chat).toEqual(MODELS.chatgpt.list.map((m) => m.label));
    tab(1)?.click();
    expect(offered()).toEqual(chat);
    expect(stage.querySelector('.gpt-effort')?.textContent).toContain('GPT-6.2 Sol');
    (stage.querySelector('.gpt-navs .gpt-nav') as HTMLElement).click();
    expect(tab(1)?.classList.contains('on')).toBe(true);
    tab(0)?.click();
    expect(stage.classList.contains('gpt-work')).toBe(false);
  });
});
