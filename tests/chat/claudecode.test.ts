// @vitest-environment happy-dom
// Claude Code's commands and keys, each one used: a command that is listed does what it says.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatController } from '../../src/chat/controller.ts';
import { memoryStore } from '../../src/chat/store.ts';
import { covers } from '../../src/data/project.ts';
import { claudecode } from '../../src/personas/claudecode.ts';
import { COMMANDS } from '../../src/skins/claudecode/commands.ts';
import { Demo, ROOT } from '../../src/skins/claudecode/demo.ts';
import { ITEMS, streaks } from '../../src/skins/claudecode/settings.ts';
import { claudecodeSkin } from '../../src/skins/claudecode/skin.ts';
import { defaultModel } from '../../src/skins/claudecode/state.ts';
import { T } from '../../src/skins/claudecode/text.ts';
import { thinkerOf } from '../page.ts';

const START = Date.UTC(2026, 11, 13, 15, 41);
let copied = '';

beforeEach(() => {
  localStorage.clear();
  copied = '';
  vi.useFakeTimers({ now: START });
  // The same turns every time; only ids differ.
  let n = 0;
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((a) => {
    if (a instanceof Uint32Array) a.fill(20261216);
    else if (a instanceof Uint8Array) a.fill(++n);
    return a;
  });
  vi.stubGlobal('navigator', {
    ...navigator,
    clipboard: {
      writeText: async (s: string) => {
        copied = s;
      },
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The page as one uses it: type a line, press a key, read what shows. */
async function page(store = memoryStore(), chat?: string) {
  document.body.innerHTML = '<div id="stage"></div>';
  const root = document.getElementById('stage') as HTMLElement;
  const entry = {
    id: 'claudecode' as const,
    persona: claudecode,
    skin: claudecodeSkin,
    load: thinkerOf('claudecode'),
  };
  await new ChatController(root, entry, store, { model: defaultModel() }).start(chat);
  await vi.advanceTimersByTimeAsync(0);
  const box = () => root.querySelector('.cc-input textarea') as HTMLTextAreaElement;
  const key = (name: string) => {
    const parts = name.split('+');
    const last = name.endsWith('+') ? '+' : (parts.pop() as string);
    const named: Record<string, string> = {
      up: 'ArrowUp',
      down: 'ArrowDown',
      left: 'ArrowLeft',
      right: 'ArrowRight',
      enter: 'Enter',
      esc: 'Escape',
      tab: 'Tab',
      space: ' ',
      backspace: 'Backspace',
    };
    const e = new KeyboardEvent('keydown', {
      key: named[last] ?? last,
      code: /^[a-z]$/.test(last) ? `Key${last.toUpperCase()}` : '',
      ctrlKey: parts.includes('ctrl'),
      altKey: parts.includes('alt'),
      shiftKey: parts.includes('shift'),
      bubbles: true,
      cancelable: true,
    });
    const to = root.contains(document.activeElement) ? document.activeElement : box();
    to?.dispatchEvent(e);
    return e.defaultPrevented;
  };
  /** Types into what has the focus, as a keyboard or a paste would. */
  const write = (text: string, into: HTMLInputElement | HTMLTextAreaElement = box()) => {
    into.value = text;
    into.setSelectionRange(text.length, text.length);
    into.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const enter = async (text: string) => {
    write(text);
    // The menu's top row is the command itself, or nothing: Enter runs the line.
    key('enter');
    await vi.advanceTimersByTimeAsync(0);
  };
  const text = (sel = '.cc-out') => root.querySelector(sel)?.textContent ?? '';
  const all = (sel: string) => [...root.querySelectorAll(sel)].map((x) => x.textContent ?? '');
  const dialog = () => root.querySelector('.cc-dialog');
  const field = () => root.querySelector('.cc-dialog input:focus') as HTMLInputElement;
  /** A chat with one turn, stopped. */
  const asked = async (question: string) => {
    await enter(question);
    await vi.advanceTimersByTimeAsync(20_000);
    key('esc');
    await vi.advanceTimersByTimeAsync(1000);
  };
  const on = () => text('.cc-dialog .cc-row.on');
  const chats = () => store.list('claudecode');
  return { root, store, box, key, write, enter, text, all, dialog, field, asked, on, chats };
}

describe('the commands', () => {
  it('lists only what it can do, each once, aliases apart', () => {
    const names = COMMANDS.flatMap((c) => [c.name, ...(c.aliases ?? [])]);
    expect(new Set(names).size).toBe(names.length);
    for (const no of ['/login', '/logout', '/bug', '/feedback', '/delete'])
      expect(names).not.toContain(no);
    expect(COMMANDS.map((c) => c.name)).toEqual(COMMANDS.map((c) => c.name).sort());
  });

  it.each(COMMANDS.filter((c) => c.name !== '/exit').map((c) => c.name))(
    '%s is picked from the menu and does something',
    async (name) => {
      const p = await page();
      await p.asked('你好');
      p.write(name);
      expect(p.text('.cc-cmd.on')).toContain(name);
      const before = p.root.innerHTML;
      p.key('enter');
      await vi.advanceTimersByTimeAsync(300);
      expect(p.root.innerHTML).not.toBe(before);
      expect(p.text()).not.toContain('Unknown command');
    },
  );

  it('answers an unknown one without sending it', async () => {
    const p = await page();
    await p.enter('/nope');
    expect(p.text()).toContain('Unknown command: /nope');
    await p.enter('/modle');
    expect(p.text()).toContain('Did you mean /model?');
    expect(await p.chats()).toEqual([]);
  });

  it('/model: a list one moves in, with a tick, the effort and the default', async () => {
    const p = await page();
    await p.enter('/model');
    expect(p.all('.cc-row')).toHaveLength(8);
    expect(p.on()).toContain('Opus 5.5');
    expect(p.on()).toContain('✔');
    expect(p.text('.cc-level')).toContain('Medium effort (default)');
    p.key('right');
    expect(p.text('.cc-level')).toContain('High effort');
    p.key('down');
    expect(p.on()).toContain('Sonnet 5.5');
    p.key('enter');
    expect(p.dialog()).toBeNull();
    expect(p.text()).toContain(
      'Set model to Sonnet 5.5 with high effort and saved as your default',
    );
    expect(p.text('.cc-hint')).toContain('Sonnet 5.5 · high');
    expect(defaultModel()).toBe('Sonnet 5.5');
    // A new page starts with it.
    expect((await page()).text('.cc-welcome')).toContain('Sonnet 5.5');
  });

  it('/model: every model of the list can be picked, with the keys and with a click', async () => {
    const p = await page();
    await p.enter('/model');
    const names = p.all('.cc-row').map((r) => r.replace(/^..\d\. /, '').split(/\s{2,}| ✔/)[0]);
    p.key('esc');
    expect(p.text()).toContain('Kept model as Opus 5.5');
    for (const [i, name] of names.entries()) {
      await p.enter('/model');
      p.key(String(i + 1));
      expect(p.text('.cc-hint')).toContain(`${name} · `);
      await p.enter('/model');
      (p.root.querySelectorAll('.cc-row')[(i + 1) % names.length] as HTMLElement).click();
      expect(p.text('.cc-hint')).toContain(`${names[(i + 1) % names.length]} · `);
    }
  });

  it('/model: s is for this session, and a name switches at once', async () => {
    const p = await page();
    await p.enter('/model');
    p.key('up');
    p.key('s');
    expect(p.text()).toContain('Set model to Fable 5.2 for this session only');
    expect(defaultModel()).toBeNull();
    for (const [word, label] of [
      ['haiku', 'Haiku 5.5'],
      ['Opus 5.6', 'Opus 5.6'],
      ['claude-sonnet-5-5', 'Sonnet 5.5'],
      ['fable', 'Fable 5.2'],
      ['default', 'Opus 5.5'],
    ] as const) {
      await p.enter(`/model ${word}`);
      expect(p.text('.cc-hint')).toContain(`${label} · `);
    }
    await p.enter('/model gpt');
    expect(p.text()).toContain("Model 'gpt' not found");
  });

  it('/effort: the slider, a level by name, auto and status; a reply takes as long as it says', async () => {
    const p = await page();
    await p.enter('/effort');
    expect(p.text('.cc-stop.on')).toContain('medium');
    p.key('right');
    p.key('right');
    expect(p.text('.cc-stop.on')).toContain('xhigh');
    p.key('enter');
    expect(p.text()).toContain('Set effort level to xhigh: ');
    await p.enter('/effort max');
    expect(p.text()).toContain('Set effort level to max (this session only)');
    await p.enter('/effort status');
    expect(p.text()).toContain('Effort level: max');
    await p.enter('/effort lots');
    expect(p.text()).toContain('Invalid argument: lots');
    await p.enter('/effort auto');
    expect(p.text('.cc-hint')).toContain('medium');
    await p.enter('/effort low');
    await p.asked('你好');
    expect((await p.chats())[0]?.turns[0]?.setup?.effort).toBe('low');
    const wait = (effort: string) => claudecode.paceAt?.(effort).lead[1] ?? 0;
    expect(wait('low')).toBeLessThan(wait('medium'));
    expect(wait('medium')).toBeLessThan(wait('max'));
  });

  it('/theme: shows each as one moves, puts it back on Esc, keeps it on Enter', async () => {
    const p = await page();
    await p.enter('/theme');
    p.key('down');
    expect(p.root.dataset.theme).toBe('light');
    p.key('esc');
    expect(p.root.dataset.theme).toBe('dark');
    await p.enter('/theme');
    p.key('7');
    expect(p.root.dataset.theme).toBe('light-ansi');
    expect((await page()).root.dataset.theme).toBe('light-ansi');
  });

  it('/config: each setting takes effect, from the dialog and as key=value', async () => {
    const p = await page();
    await p.enter('/config');
    expect(p.all('.cc-row')).toHaveLength(ITEMS.length);
    p.key('/');
    p.write('verb', p.field());
    expect(p.all('.cc-row')).toHaveLength(1);
    p.key('enter');
    expect(p.on()).toContain('true');
    expect(p.root.classList.contains('cc-verbose')).toBe(true);
    p.key('esc');
    p.key('esc');
    expect(p.dialog()).toBeNull();
    await p.enter('/config verbose=false theme=light');
    expect(p.root.classList.contains('cc-verbose')).toBe(false);
    expect(p.root.dataset.theme).toBe('light');
    await p.enter('/config model=haiku');
    expect(p.text('.cc-hint')).toContain('Haiku 5.5');
    await p.enter('/config prefersReducedMotion=true');
    expect(p.root.classList.contains('cc-still')).toBe(true);
    await p.enter('/config respectGitignore=false');
    p.write('@.en');
    expect(p.text('.cc-cmd.on')).toBe('@.env');
    await p.enter('/config spinnerTipsEnabled=false');
    await p.enter('你好');
    await vi.advanceTimersByTimeAsync(100);
    expect(p.text('.cc-tipline')).toBe('');
    p.key('esc');
    await p.enter('/config permissions.defaultMode=plan');
    expect((await page()).text('.cc-hint')).toContain('plan mode on');
  });

  it('/config: says what is wrong with a key or a value, and lists the keys', async () => {
    const p = await page();
    await p.enter('/config color=red');
    expect(p.text()).toContain('Unknown setting: color');
    await p.enter('/config theme=red');
    expect(p.text()).toContain('Invalid value for theme: red');
    await p.enter('/config --help');
    for (const i of ITEMS) expect(p.text()).toContain(i.key);
  });

  it('/config opens the theme and model pickers, and comes back to itself', async () => {
    const p = await page();
    await p.enter('/settings');
    for (let k = 0; k < 5; k++) p.key('down');
    p.key('enter');
    expect(p.all('.cc-dialog')).toHaveLength(2);
    p.key('3');
    expect(p.root.dataset.theme).toBe('light');
    expect(p.all('.cc-dialog')).toHaveLength(1);
    expect(p.on()).toContain('Light mode');
  });

  it('/status, /usage and /stats: tabs of one dialog, open while it thinks', async () => {
    const p = await page();
    await p.enter('用三句话介绍一下量子计算');
    await vi.advanceTimersByTimeAsync(61_000);
    await p.enter('/status');
    expect(p.text('.cc-tab.on')).toBe('Status');
    expect(p.text('.cc-dialog')).toContain('claude-opus-5-5');
    expect(p.text('.cc-dialog')).toContain('/home/user/projects/demo');
    p.key('right');
    p.key('right');
    expect(p.text('.cc-tab.on')).toBe('Usage');
    expect(p.text('.cc-dialog')).toMatch(/Total duration \(API\):1m \ds/);
    p.key('tab');
    expect(p.text('.cc-tab.on')).toBe('Stats');
    expect(p.text('.cc-dialog')).toContain('Current streak:1 day');
    p.key('left');
    p.key('esc');
    await p.enter('/cost');
    expect(p.text('.cc-tab.on')).toBe('Usage');
    p.key('esc');
    await p.enter('/stats');
    expect(p.text('.cc-tab.on')).toBe('Stats');
  });

  it('/context: a hundred squares, fewer of them free after a chat', async () => {
    const p = await page();
    await p.enter('/context');
    expect(p.all('.cc-cell')).toHaveLength(100);
    const free = p.all('.cc-cell.cc-of-free').length;
    await p.enter('用三句话介绍一下量子计算');
    await vi.advanceTimersByTimeAsync(600_000);
    p.key('esc');
    await p.enter('/context');
    const grids = p.root.querySelectorAll('.cc-grid');
    expect(grids).toHaveLength(2);
    expect(grids[1]?.querySelectorAll('.cc-of-free').length).toBeLessThan(free);
  });

  it('/help: two tabs, every command in one of them', async () => {
    const p = await page();
    await p.enter('/help');
    for (const s of T.shortcuts) expect(p.text('.cc-dialog')).toContain(s);
    p.key('right');
    for (const c of COMMANDS) expect(p.text('.cc-dialog')).toContain(c.about);
    p.key('down');
    expect(p.on()).toContain('/compact');
    p.key('esc');
    expect(p.text()).toContain('Help dialog dismissed');
  });

  it('/rename: names the chat and shows it on the prompt, by itself where none is given', async () => {
    const p = await page();
    await p.enter('/rename 打招呼');
    expect(p.text()).toContain('No conversation to rename');
    await p.asked('把 README 里的 Hello World 改成小写');
    expect(p.text('.cc-name')).toBe('');
    await p.enter('/rename 打招呼');
    expect(p.text('.cc-name')).toBe('打招呼');
    await p.enter('/rename \u200b');
    expect(p.text()).toContain('/rename <name>');
    await p.enter('/rename');
    expect(p.text('.cc-name')).toBe('把-README-里的-Hello-World');
    expect((await p.chats())[0]?.title).toBe('把-README-里的-Hello-World');
  });

  it('/clear starts over, naming the last chat; /resume finds it by name', async () => {
    const p = await page();
    await p.asked('你好');
    await p.enter('/clear 打招呼');
    expect(p.all('.cc-user')).toEqual([]);
    await p.enter('/resume nobody');
    expect(p.text()).toContain('Session "nobody" was not found');
    await p.enter('/resume 打招呼');
    expect(p.all('.cc-user')).toEqual(['> 你好']);
  });

  it('/resume: searches, previews, renames and opens', async () => {
    const p = await page();
    for (const q of ['你好', '把 README 里的 Hello World 改成小写', '租房还是买房']) {
      await p.asked(q);
      await p.enter('/new');
    }
    await p.enter('/resume');
    expect(p.all('.cc-row')).toHaveLength(3);
    expect(p.on()).toContain('租房还是买房');
    p.key('j');
    expect(p.on()).toContain('README');
    p.key('space');
    await vi.advanceTimersByTimeAsync(0);
    expect(p.text('.cc-full-text')).toContain('> 把 README');
    p.key('esc');
    p.key('ctrl+r');
    p.write('改小写', p.field());
    p.key('enter');
    expect(p.on()).toContain('改小写');
    p.key('/');
    p.write('你', p.field());
    expect(p.all('.cc-row')).toHaveLength(1);
    p.write('zzz', p.field());
    expect(p.text('.cc-dialog')).toContain('No sessions match "zzz"');
    p.key('esc');
    expect(p.all('.cc-row')).toHaveLength(3);
    p.key('enter');
    expect(p.dialog()).toBeNull();
    expect(p.all('.cc-user')).toEqual(['> 租房还是买房']);
    await p.enter('/resume');
    p.key('esc');
    expect(p.text()).toContain('Resume cancelled');
  });

  it('/resume: deletes a chat at the second press, and nothing at the first alone', async () => {
    const p = await page();
    for (const q of ['你好', '租房还是买房']) {
      await p.asked(q);
      await p.enter('/new');
    }
    await p.asked('为什么天是蓝的');
    await p.enter('/resume');
    expect(p.text('.cc-foot')).toContain('Ctrl+D to delete');
    p.key('j');
    p.key('ctrl+d');
    expect(p.on()).toContain('Press Ctrl+D again to delete this session');
    expect(p.all('.cc-row')).toHaveLength(3);
    // Another key takes the question back.
    p.key('esc');
    expect(p.on()).not.toContain('Press Ctrl+D');
    p.key('ctrl+d');
    p.key('k');
    p.key('j');
    p.key('ctrl+d');
    expect(p.all('.cc-row')).toHaveLength(3);
    p.key('ctrl+d');
    expect(p.all('.cc-row')).toHaveLength(2);
    expect(p.text('.cc-list')).not.toContain('租房还是买房');
    // The search keeps its letters, and the key still deletes from what it found.
    p.key('/');
    p.write('天是', p.field());
    p.key('ctrl+d');
    p.key('ctrl+d');
    await vi.advanceTimersByTimeAsync(0);
    // That was the chat on the page: a new one takes its place, with the list still open.
    expect(p.all('.cc-user')).toEqual([]);
    expect(p.all('.cc-row')).toHaveLength(1);
    p.key('esc');
    expect(p.dialog()).toBeNull();
    await p.asked('还在吗');
    expect(p.all('.cc-user')).toContain('> 还在吗');
  });

  it('edits the prompt with the keys of a shell', async () => {
    const p = await page();
    const at = (text: string, caret: number) => {
      p.write(text);
      p.box().setSelectionRange(caret, caret);
    };
    const now = () =>
      `${p.box().value.slice(0, p.box().selectionStart)}|${p.box().value.slice(p.box().selectionStart)}`;
    at('npm run build', 8);
    p.key('ctrl+a');
    expect(now()).toBe('|npm run build');
    p.key('alt+f');
    expect(now()).toBe('npm| run build');
    p.key('ctrl+e');
    p.key('alt+b');
    expect(now()).toBe('npm run |build');
    p.key('ctrl+k');
    expect(now()).toBe('npm run |');
    p.key('ctrl+w');
    expect(now()).toBe('npm |');
    p.key('ctrl+y');
    expect(now()).toBe('npm run |');
    p.key('alt+y');
    expect(now()).toBe('npm build|');
    p.key('ctrl+a');
    p.key('alt+d');
    expect(now()).toBe('| build');
    p.key('ctrl+e');
    p.key('ctrl+u');
    expect(now()).toBe('|');
    // Ctrl+A to the start of the line it is on, not of the whole text.
    at('第一行\n第二行', 6);
    p.key('ctrl+a');
    expect(now()).toBe('第一行\n|第二行');
    p.write('');
    await p.enter('/help');
    p.key('esc');
    p.key('ctrl+p');
    expect(p.box().value).toBe('/help');
    p.key('ctrl+n');
    expect(p.box().value).toBe('');
  });

  it('runs a shell line as written; only Tab takes what is suggested', async () => {
    const p = await page();
    p.write('! ls ./s');
    expect(p.all('.cc-cmd').length).toBeGreaterThan(0);
    expect(p.all('.cc-cmd.on')).toEqual([]);
    p.key('tab');
    expect(p.box().value).toMatch(/^ls \.\/s\w+/);
    p.write('');
    p.key('esc');
    await p.enter('! rm -rf /');
    expect(p.text()).toContain('! rm -rf /');
    expect(p.text()).not.toContain('./static');
  });

  it('/compact keeps what it was told, and /context all lists what each part takes', async () => {
    const p = await page();
    await p.asked('你好');
    await p.enter('/compact 只留结论');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(p.text()).toContain('> /compact 只留结论');
    await p.enter('/context all');
    expect(p.text()).toMatch(/└ Bash: [\d.]+k? tokens/);
  });

  it('/compact: takes a moment, can be given up, and stays after a reload', async () => {
    const p = await page();
    await p.enter('/compact');
    expect(p.text()).toContain('No messages to compact');
    await p.asked('你好');
    await p.enter('/compact');
    expect(p.text('.cc-spin')).toContain('Compacting conversation');
    p.key('esc');
    expect(p.text()).toContain('Compaction canceled.');
    expect(p.text('.cc-spin')).toBe('');
    await p.enter('/compact');
    p.write('写了一半');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(p.box().value).toBe('写了一半');
    expect(p.all('.cc-user')).toEqual([]);
    expect(p.text()).toContain('Conversation compacted');
    const [s] = await p.chats();
    expect(s?.summed).toEqual([{ from: 0, to: 1, whole: true }]);
    const again = await page(p.store, s?.id);
    expect(again.all('.cc-user')).toEqual([]);
    expect(again.text()).toContain('Conversation compacted');
    again.key('ctrl+o');
    expect(again.text('.cc-full-text')).toContain('> 你好');
  });

  it('/copy: the newest message, or the Nth', async () => {
    const p = await page();
    await p.enter('/copy');
    expect(p.text()).toContain('No assistant message to copy');
    await p.asked('用三句话介绍一下量子计算');
    const said = p.all('.cc-say').map((x) => x.replace(/^● /, ''));
    await p.enter('/copy');
    expect(copied).toBe(said.at(-1));
    expect(p.text()).toContain('Copied to clipboard (');
    await p.enter('/copy 2');
    expect(copied).toBe(said.at(-2));
    await p.enter('/copy 0');
    expect(p.text()).toContain('Usage: /copy [N]');
    await p.enter('/copy 999');
    expect(p.text()).toContain('available to copy');
  });

  it('/export: to the clipboard or a file, never over one that is there', async () => {
    const p = await page();
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => {};
    await p.enter('/export');
    expect(p.text()).toContain('No conversation to export');
    await p.asked('你好');
    await p.enter('/export');
    p.key('enter');
    await vi.advanceTimersByTimeAsync(0);
    expect(copied).toContain('> 你好');
    expect(copied).toContain('● ');
    await p.enter('/export notes');
    expect(names).toEqual(['notes.txt']);
    await p.enter('/export notes.txt');
    expect(p.text()).toContain('already exists');
    await p.enter('/export');
    p.key('2');
    expect(p.field().value).toMatch(/^conversation-2026-12-1\d-\d{6}\.txt$/);
    p.write('README.md', p.field());
    p.key('enter');
    expect(p.text('.cc-dialog .cc-err')).toContain('README.md already exists');
    p.write('mine.md', p.field());
    p.key('enter');
    expect(names).toEqual(['notes.txt', 'mine.md']);
    expect(p.dialog()).toBeNull();
  });

  it('/init: sends a prompt of its own, and thinks about that', async () => {
    const p = await page();
    await p.enter('/init');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(p.all('.cc-user')).toEqual(['> /init']);
    expect(p.text()).not.toContain('「/init」');
    expect(p.all('.cc-say').length).toBeGreaterThan(0);
  });

  it('/memory: writes CLAUDE.md, which the shell and /context then see', async () => {
    const p = await page();
    await p.enter('/memory');
    p.key('enter');
    const file = () => p.root.querySelector('.cc-editor') as HTMLTextAreaElement;
    p.write('用中文回答', file());
    expect(p.text('.cc-nano')).toContain('Modified');
    p.key('ctrl+x');
    expect(p.text('.cc-nano-line')).toBe('Save modified buffer?');
    p.key('y');
    expect(p.dialog()).toBeNull();
    expect(p.text()).toContain('Opened memory file at ./CLAUDE.md');
    await p.enter('! cat CLAUDE.md');
    expect(p.text()).toContain('用中文回答');
    p.key('esc');
    await p.enter('/context');
    expect(p.text()).toContain('└ CLAUDE.md: ');
    await p.enter('/memory');
    p.key('1');
    p.write('别的', file());
    p.key('ctrl+x');
    p.key('n');
    await p.enter('/memory');
    p.key('1');
    expect(file().value).toBe('用中文回答\n');
  });

  it('/permissions: rules are added, checked and removed; a denied tool is refused', async () => {
    const p = await page();
    await p.enter('/permissions');
    p.key('right');
    expect(p.text('.cc-tab.on')).toBe('Deny');
    p.key('enter');
    p.write('read', p.field());
    p.key('enter');
    expect(p.text('.cc-dialog .cc-err')).toContain('Invalid permission rule "read"');
    for (const rule of ['Read', 'Grep', 'Bash']) {
      p.write(rule, p.field());
      p.key('enter');
      expect(p.text('.cc-list')).toContain(rule);
      while (!p.on().includes('Add a new rule')) p.key('up');
      p.key('enter');
    }
    p.key('esc');
    p.key('esc');
    await p.enter('把 README 里的 Hello World 改成小写');
    await vi.advanceTimersByTimeAsync(300_000);
    p.key('esc');
    expect(p.text()).toMatch(/Permission to use (?:Read|Grep|Bash)/);
    // The chat stays as it was, whatever the rules are later.
    await p.enter('/allowed-tools');
    p.key('right');
    for (const _ of [1, 2, 3]) {
      if (p.on().includes('Add a new rule')) p.key('down');
      p.key('enter');
      p.key('1');
    }
    expect(p.all('.cc-row')).toHaveLength(1);
    const [s] = await p.chats();
    expect((await page(p.store, s?.id)).text()).toMatch(/Permission to use/);
  });

  it('/permissions: a directory must exist and not be in the workspace already', async () => {
    const p = await page();
    await p.enter('/permissions');
    p.key('left');
    expect(p.all('.cc-row')).toHaveLength(2);
    for (const [path, says] of [
      ['/nope', 'Path /nope was not found.'],
      ['README.md', 'README.md is not a directory.'],
      ['tests', 'tests is already accessible'],
    ] as const) {
      p.key('enter');
      p.write(path, p.field());
      p.key('enter');
      expect(p.text('.cc-dialog .cc-err')).toContain(says);
      p.key('esc');
    }
    p.key('enter');
    p.write('/tmp', p.field());
    p.key('enter');
    expect(p.text('.cc-list')).toContain('/tmp');
  });

  it('/rewind: back to before a message, with it in the prompt again', async () => {
    const p = await page();
    await p.enter('/rewind');
    expect(p.text('.cc-dialog')).toContain('Nothing to rewind to yet.');
    p.key('esc');
    await p.asked('你好');
    await p.asked('租房还是买房');
    await p.enter('/undo');
    expect(p.on()).toContain('租房还是买房');
    p.key('enter');
    p.key('enter');
    expect(p.dialog()).toBeNull();
    expect(p.all('.cc-user')).toEqual(['> 你好']);
    expect(p.box().value).toBe('租房还是买房');
    expect((await p.chats())[0]?.turns).toHaveLength(1);
    // Before the first message there is no chat.
    p.write('');
    await p.enter('/rewind');
    p.key('enter');
    p.key('1');
    expect(await p.chats()).toEqual([]);
    expect(p.box().value).toBe('你好');
  });

  it('/rewind: a summary of what came before or after', async () => {
    const p = await page();
    for (const q of ['你好', '在吗', '租房还是买房']) await p.asked(q);
    await p.enter('/rewind');
    p.key('up');
    p.key('enter');
    p.key('3');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(p.all('.cc-user')).toEqual(['> 在吗', '> 租房还是买房']);
    expect(p.text()).toContain('Summarized conversation');
    await p.enter('/rewind');
    p.key('enter');
    p.key('2');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(p.all('.cc-user')).toEqual(['> 在吗']);
    expect(p.box().value).toBe('租房还是买房');
    expect((await p.chats())[0]?.summed).toEqual([
      { from: 0, to: 1 },
      { from: 2, to: 3 },
    ]);
  });
});

describe('the keys', () => {
  it('Enter sends; \\ and Enter, Shift+Enter and Ctrl+J start a new line', async () => {
    const p = await page();
    p.write('第一行\\');
    p.key('enter');
    expect(p.box().value).toBe('第一行\n');
    p.key('shift+enter');
    p.key('ctrl+j');
    expect(p.box().value).toBe('第一行\n\n\n');
    p.write('第一行\n第二行');
    p.key('enter');
    expect(p.all('.cc-user')).toEqual(['> 第一行\n第二行']);
  });

  it('Shift+Tab goes round the modes, and the mode outlasts /clear', async () => {
    const p = await page();
    for (const mode of ['accept edits on', 'plan mode on', 'auto mode on', 'manual mode on']) {
      p.key('shift+tab');
      expect(p.text('.cc-hint')).toContain(mode);
    }
    p.key('shift+tab');
    await p.enter('/clear');
    expect(p.text('.cc-hint')).toContain('accept edits on');
  });

  it('Ctrl+O opens and closes the transcript, with the time and model of each step', async () => {
    const p = await page();
    await p.enter('用三句话介绍一下量子计算');
    await vi.advanceTimersByTimeAsync(900_000);
    expect(p.text()).toContain('earlier steps hidden');
    p.key('ctrl+o');
    expect(p.text('.cc-when')).toMatch(/\d\d:\d\d [AP]M {2}Opus 5\.5/);
    const some = p.all('.cc-when').length;
    p.key('ctrl+e');
    await vi.advanceTimersByTimeAsync(1000);
    expect(p.all('.cc-when').length).toBeGreaterThan(some);
    expect(p.text('.cc-dialog')).not.toContain('not shown');
    p.key('ctrl+o');
    expect(p.dialog()).toBeNull();
  });

  it('Esc interrupts, and then what was queued runs', async () => {
    const p = await page();
    await p.enter('你好');
    await p.enter('/rename 打招呼');
    expect(p.all('.cc-queued')).toEqual(['> /rename 打招呼']);
    expect(p.text('.cc-name')).toBe('');
    p.key('esc');
    expect(p.text()).toContain('Interrupted');
    await vi.advanceTimersByTimeAsync(0);
    expect(p.all('.cc-queued')).toEqual([]);
    expect(p.text('.cc-name')).toBe('打招呼');
  });

  it('↑ takes back what is queued', async () => {
    const p = await page();
    await p.enter('你好');
    await p.enter('/copy');
    await p.enter('/context');
    p.key('up');
    expect(p.box().value).toBe('/copy\n/context');
    expect(p.all('.cc-queued')).toEqual([]);
  });

  it('a message sent while it thinks goes to it at once', async () => {
    const p = await page();
    await p.enter('你好');
    await p.enter('快点');
    expect(p.all('.cc-queued')).toEqual([]);
    expect(p.all('.cc-user')).toEqual(['> 你好', '> 快点']);
  });

  it('Esc twice clears the prompt, or with nothing in it rewinds', async () => {
    const p = await page();
    p.write('写了一半');
    p.key('esc');
    expect(p.text('.cc-hint')).toContain('Press Esc again to clear');
    p.key('esc');
    expect(p.box().value).toBe('');
    p.key('up');
    expect(p.box().value).toBe('写了一半');
    p.write('');
    p.key('esc');
    p.key('esc');
    expect(p.dialog()).toBeNull();
    await p.asked('你好');
    p.key('esc');
    p.key('esc');
    expect(p.text('.cc-dialog')).toContain('Rewind');
    // Not twice if they are far apart.
    p.key('esc');
    p.key('esc');
    vi.advanceTimersByTime(900);
    p.key('esc');
    expect(p.dialog()).toBeNull();
  });

  it('Ctrl+R searches the prompts: older ones, taken, run, or put back', async () => {
    const p = await page();
    for (const q of ['第一个问题', '别的', '第二个问题']) await p.asked(q);
    p.write('草稿');
    p.key('ctrl+r');
    const query = () => p.root.querySelector('.cc-search input') as HTMLInputElement;
    p.write('问题', query());
    expect(p.box().value).toBe('第二个问题');
    p.key('ctrl+r');
    expect(p.box().value).toBe('第一个问题');
    p.write('没有的', query());
    expect(p.text('.cc-search')).toContain('no matching prompt');
    p.key('ctrl+c');
    expect(p.box().value).toBe('草稿');
    p.key('ctrl+r');
    p.write('别', query());
    p.key('esc');
    expect(p.box().value).toBe('别的');
    p.key('ctrl+r');
    p.write('第一', query());
    p.key('enter');
    expect(p.all('.cc-user').at(-1)).toBe('> 第一个问题');
  });

  it('Ctrl+C clears and, twice, leaves; so does Ctrl+D with nothing written', async () => {
    const p = await page();
    const went: string[] = [];
    vi.stubGlobal('location', {
      set href(to: string) {
        went.push(to);
      },
    });
    p.write('写了一半');
    p.key('ctrl+c');
    expect(p.box().value).toBe('');
    expect(p.text('.cc-hint')).toContain('Press Ctrl-C again to exit');
    p.key('ctrl+c');
    expect(went).toEqual(['./']);
    p.key('ctrl+d');
    expect(p.text('.cc-hint')).toContain('Press Ctrl-D again to exit');
    p.key('ctrl+d');
    await p.enter('/quit');
    expect(went).toEqual(['./', './', './']);
  });

  it('? shows the shortcuts, with nothing written', async () => {
    const p = await page();
    p.key('?');
    for (const s of T.shortcuts) expect(p.text('.cc-menu')).toContain(s);
    p.key('?');
    expect(p.text('.cc-menu')).toBe('');
    p.write('真的');
    expect(p.key('?')).toBe(false);
  });

  it('Ctrl+S puts a draft aside and brings it back; Alt+P picks a model around it', async () => {
    const p = await page();
    p.write('! ls');
    p.key('ctrl+s');
    expect(p.box().value).toBe('');
    p.key('ctrl+s');
    expect(p.box().value).toBe('ls');
    expect(p.text('.cc-prompt')).toBe('!');
    p.write('草稿');
    p.key('alt+p');
    p.key('down');
    p.key('enter');
    expect(p.box().value).toBe('草稿');
    expect(p.text('.cc-hint')).not.toContain('Opus 5.5');
  });

  it('a dialog has the keys while it is open; the prompt gets none', async () => {
    const p = await page();
    await p.enter('/theme');
    p.key('shift+tab');
    p.key('?');
    p.key('up');
    expect(p.box().value).toBe('');
    expect(p.text('.cc-menu')).toBe('');
    (p.root.querySelector('.cc-tip:last-child') as HTMLElement).click();
    expect(p.dialog()).toBeNull();
  });
});

describe('shell mode', () => {
  it('starts with “!”, ends with Backspace or Esc, and runs the line', async () => {
    const p = await page();
    p.write('!');
    expect(p.text('.cc-prompt')).toBe('!');
    expect(p.text('.cc-hint')).toContain('! for shell mode');
    p.key('backspace');
    expect(p.text('.cc-prompt')).toBe('>');
    p.write('!');
    p.key('esc');
    expect(p.text('.cc-prompt')).toBe('>');
    await p.enter('! pwd');
    expect(p.all('.cc-user')).toEqual(['! pwd']);
    expect(p.text()).toContain('/home/user/projects/demo');
    // And Claude goes on to think about it.
    await vi.advanceTimersByTimeAsync(20_000);
    expect(p.all('.cc-say').length).toBeGreaterThan(0);
  });

  it('Tab takes a path, or finishes a command sent before', async () => {
    const p = await page();
    p.write('! cat ./te');
    p.key('tab');
    expect(p.box().value).toBe('cat ./tests/');
    p.write('');
    p.key('backspace');
    await p.enter('! git status');
    p.key('esc');
    p.write('! git');
    p.key('tab');
    expect(p.box().value).toBe('git status');
  });

  it('a long output is cut, and whole with verbose output and in the transcript', async () => {
    const p = await page();
    await p.enter('! cat app.py');
    p.key('esc');
    expect(p.text('.cc-expand')).toBe('… +7 lines (ctrl+o to expand)');
    (p.root.querySelector('.cc-expand') as HTMLElement).click();
    expect(p.text('.cc-full-text .cc-rest')).toContain('app.run(');
  });

  it('answers as bash does', () => {
    const demo = new Demo();
    const run = (line: string) => demo.run(line);
    expect(run('ls').out).toBe(
      'app.py  config.json  README.md  requirements.txt  static  tests  utils.py',
    );
    expect(run('ls -a').out).toContain('.git  .gitignore');
    expect(run('ls -l README.md').out).toMatch(/^-rw-r--r-- 1 user user +\d+ .* README\.md$/);
    expect(run('ls nope')).toEqual({
      out: "ls: cannot access 'nope': No such file or directory",
      failed: true,
    });
    expect(run('cat config.json').out).toContain('"port": 8000');
    expect(run('cat static').out).toBe('cat: static: Is a directory');
    expect(run('pwd').out).toBe('/home/user/projects/demo');
    expect(run('git status').out).toBe('On branch main\nnothing to commit, working tree clean');
    expect(run('git frob').out).toBe("git: 'frob' is not a git command. See 'git --help'.");
    expect(run('npm test').out).toBe('bash: npm: command not found');
    expect(run('./app.py').out).toBe('bash: ./app.py: Permission denied');
    expect(run('rm -rf README.md').out).toBe("rm: cannot remove 'README.md': Permission denied");
    expect(run('echo hi > a.txt').out).toBe('bash: a.txt: Permission denied');
    expect(run('echo "a && b"').out).toBe('a && b');
    expect(run('nope && pwd').out).toBe('bash: nope: command not found');
    expect(run('nope || pwd').out).toBe('bash: nope: command not found\n/home/user/projects/demo');
    expect(run('ls | wc -l').out).toBe('bash: wc: command not found');
    expect(run('echo "a').failed).toBe(true);
    expect(run('echo $HOME').out).toBe('/home/user');
    expect(run('echo "在 $PWD 里" \'$HOME\' $NOPE').out).toBe(`在 ${ROOT} 里 $HOME`);
    expect(new Demo(() => ({ 'CLAUDE.md': 'x' })).run('git status').out).toContain('CLAUDE.md');
  });
});

describe('rules and streaks', () => {
  it('a rule covers a tool, a command by its start, or a file by its name', () => {
    expect(covers('Bash', 'Bash', 'ls')).toBe(true);
    expect(covers('Bash(git:*)', 'Bash', 'git status')).toBe(true);
    expect(covers('Bash(git:*)', 'Bash', 'ls')).toBe(false);
    expect(covers('Read(*.py)', 'Read', 'app.py')).toBe(true);
    expect(covers('Read(*.py)', 'Read', 'app.pyc')).toBe(false);
    expect(covers('Read', 'Bash', 'ls')).toBe(false);
  });

  it('counts days in a row', () => {
    expect(streaks([], 10)).toEqual({ best: 0, now: 0 });
    expect(streaks([1, 2, 3, 9, 10, 10], 10)).toEqual({ best: 3, now: 2 });
    expect(streaks([1, 2, 3], 10)).toEqual({ best: 3, now: 0 });
  });
});

describe('what is kept', () => {
  it('reads settings that are broken as the usual ones', async () => {
    for (const bad of ['{', '[]', 'null', '{"theme":"pink","history":[1,"好"],"deny":"x"}']) {
      localStorage.setItem('free-ai-nav:claudecode', bad);
      const p = await page();
      expect(p.root.dataset.theme).toBe('dark');
      p.key('up');
      expect(p.box().value).toBe(bad.includes('好') ? '好' : '');
    }
  });
});
