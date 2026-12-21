// What the end-to-end tests need to know about each chat page, and small measuring helpers.
import { expect, type Page } from '@playwright/test';

export type Id = 'chatgpt' | 'claude' | 'gemini' | 'deepseek' | 'claudecode';
export const IDS: Id[] = ['chatgpt', 'claude', 'gemini', 'deepseek', 'claudecode'];

interface PageInfo {
  input: string;
  /** The send button, which turns into a stop button; the terminal has none. */
  send: string | null;
  /** “New chat”, in the sidebar. */
  fresh: string | null;
  /** The buttons at the head of the page where the sidebar is collapsed or a drawer. */
  lead: { open: string; fresh: string } | null;
  /** The empty page's greeting. */
  hero: string | null;
  box: string;
  user: string;
  stopped: string;
  retry: string | null;
  /** Opens the model picker; then `model` shows the picked one. */
  picker: { open: string[]; model: string } | null;
  /** Opens the menu that deletes every chat. */
  clearAll: string | null;
}

export const PAGES: Record<Id, PageInfo> = {
  chatgpt: {
    input: '.gpt-input textarea',
    send: '.gpt-send',
    fresh: '.gpt-navs .gpt-nav',
    lead: { open: '.gpt-lead [aria-label="打开边栏"]', fresh: '.gpt-lead [aria-label="新聊天"]' },
    hero: '.gpt-hero',
    box: '.gpt-input',
    user: '.gpt-bubble',
    stopped: '.gpt-msgacts',
    retry: '.gpt-msgacts [title="重试"]',
    picker: { open: ['.gpt-effort', '.gpt-popt .m'], model: '.gpt-popt .m' },
    clearAll: '.gpt-me',
  },
  claude: {
    input: '.cl-input textarea',
    send: '.cl-send',
    fresh: '.cl-new',
    lead: { open: '.cl-lead [aria-label="打开边栏"]', fresh: '.cl-lead [aria-label="新建"]' },
    hero: '.cl-greet',
    box: '.cl-input',
    user: '.cl-bubble',
    stopped: '.cl-msgacts',
    retry: '.cl-msgacts [title="重试"]',
    picker: { open: ['.cl-model'], model: '.cl-model .lbl' },
    clearAll: '.cl-me',
  },
  gemini: {
    input: '.gm-input textarea',
    send: '.gm-send',
    fresh: '.gm-navs .gm-nav',
    lead: { open: '.gm-lead [aria-label="打开边栏"]', fresh: '.gm-lead [aria-label="发起新对话"]' },
    hero: '.gm-hello',
    box: '.gm-input',
    user: '.gm-bubble',
    stopped: '.gm-answer.stopped',
    retry: '.gm-acts [title="重新生成"]',
    picker: { open: ['.gm-model'], model: '.gm-model .lbl' },
    clearAll: '.gm-bottom .gm-nav',
  },
  deepseek: {
    input: '.ds-input textarea',
    send: '.ds-send',
    fresh: '.ds-new',
    lead: { open: '.ds-open', fresh: '.ds-fresh' },
    hero: '.ds-greet',
    box: '.ds-input',
    user: '.ds-bubble',
    stopped: '.ds-actions',
    retry: '.ds-actions [title="重新生成"]',
    picker: null,
    clearAll: '.ds-settings',
  },
  claudecode: {
    input: '.cc-input textarea',
    send: null,
    fresh: null,
    lead: null,
    hero: null,
    box: '.cc-input',
    user: '.cc-user',
    stopped: '.cc-err',
    retry: null,
    picker: null,
    clearAll: null,
  },
};

/** Where each page puts the words of its thinking. */
export const WORDS = {
  chatgpt: '.gpt-step',
  claude: '.cl-tbody',
  gemini: '.gm-step',
  deepseek: '.ds-steps',
  claudecode: '.cc-say',
} as const;

/** 2026-12-13 23:41 in Shanghai. Every test starts its clock here. */
const T0 = Date.UTC(2026, 11, 13, 15, 41);
export const HOUR = 3600_000;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  right: number;
  bottom: number;
}

export const rect = (page: Page, sel: string) =>
  page.evaluate((q) => {
    const e = document.querySelector(q);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return {
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
      cx: r.x + r.width / 2,
      right: r.right,
      bottom: r.bottom,
    };
  }, sel) as Promise<Box | null>;

/** How far the page is wider than the window. */
export const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/** Whether the element is on screen, inside the window and not covered at its centre. */
export const reachable = (page: Page, sel: string) =>
  page.evaluate((q) => {
    const e = document.querySelector(q);
    if (!e) return false;
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5) return false;
    if (r.bottom > innerHeight + 0.5) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit !== null && (hit === e || e.contains(hit));
  }, sel);

/** Whether it is thinking, as the page shows it: a stop button, or the terminal's spinner. */
export async function running(page: Page, id: Id): Promise<boolean> {
  const send = PAGES[id].send;
  if (!send) return /esc to interrupt/.test(await page.locator('.cc-spin').innerText());
  const input = page.locator(PAGES[id].input);
  if (await input.inputValue()) return false;
  return /停止/.test((await page.getAttribute(send, 'aria-label')) ?? '');
}

/** Sets a page's clock a second past `at`, to move only when the test moves it. */
export async function holdClock(page: Page, at: number) {
  // Installed, it runs with the real time until it is paused, which can take a while: it starts a
  // minute early, as it cannot be paused at a time gone by.
  await page.clock.install({ time: at - 60_000 });
  await page.clock.pauseAt(at + 1000);
}

/** Opens a chat page on a clock that only moves when the test moves it. */
export async function openChat(page: Page, id: Id, query = '', at = T0) {
  await holdClock(page, at);
  await page.goto(`chat.html?p=${id}${query}`);
  await expect(page.locator(PAGES[id].box)).toBeVisible();
  await page.clock.runFor(50);
}

/**
 * Lets `ms` pass `step` at a time (a second by default), with a few frames each step: steps show
 * and type out as they come, without drawing every frame (which takes WebKit minutes). A longer
 * step catches up several at once.
 */
export async function think(page: Page, ms: number, step = 1000) {
  for (let left = ms; left > 0; left -= step) {
    await page.clock.fastForward(Math.min(step, left) - 48);
    await page.clock.runFor(48);
  }
}

export async function send(page: Page, id: Id, text: string) {
  await page.locator(PAGES[id].input).fill(text);
  await page.locator(PAGES[id].input).press('Enter');
  await page.clock.runFor(50);
}

/** Stops it as a user would: the stop button; in the terminal Esc, or its key on a phone. */
export async function stop(page: Page, id: Id) {
  const sel = PAGES[id].send;
  const key = page.locator('.cc-key[aria-label="Esc"]');
  if (sel) await page.locator(sel).click();
  else if (await key.isVisible()) await key.click();
  else await page.keyboard.press('Escape');
  await page.clock.runFor(50);
}

/** Text on the chat page, less what moves with the wall clock (the terminal's spinner glyph). */
export const stageText = (page: Page) =>
  page.evaluate(() => {
    const copy = document.getElementById('stage')?.cloneNode(true) as HTMLElement;
    copy.querySelector('.cc-spin .cc-star')?.remove();
    return copy.textContent;
  });

/**
 * Firefox reports a font download cut short by the test moving on to another page as an error
 * (status 2152398850, NS_BINDING_ABORTED). That is the test's doing, not the page's.
 */
const abortedFont = (text: string) =>
  text.includes('downloadable font: download failed') && text.includes('status=2152398850');

/** Fails the test on console errors, uncaught exceptions and requests leaving the site. */
export function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !abortedFont(m.text())) problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith('data:') && new URL(url).hostname !== '127.0.0.1')
      problems.push(`request: ${url}`);
  });
  return problems;
}

/** Starts a chat, sends a message while it thinks, and stops it. */
export async function stoppedChat(page: Page, id: Id, text: string) {
  await send(page, id, text);
  await think(page, 30_000);
  await send(page, id, '快点');
  await think(page, 15_000);
  await stop(page, id);
}
