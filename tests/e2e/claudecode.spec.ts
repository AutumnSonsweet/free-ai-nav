// Claude Code in a real browser: the keys a browser has uses of its own for, the mouse, a phone,
// and dialogs that fit every window. What each command does is in tests/chat/claudecode.test.ts.
import { expect, type Page, test } from '@playwright/test';
import { openChat, overflow, PAGES, running, send, stoppedChat, watch } from './pages.ts';

const BOX = PAGES.claudecode.input;
const press = async (page: Page, ...keys: string[]) => {
  for (const k of keys) {
    await page.keyboard.press(k);
    await page.clock.runFor(50);
  }
};
const run = (page: Page, line: string) => send(page, 'claudecode', line);

test('claudecode: /model with the keys, with the mouse, and kept for the next visit', async ({
  page,
}) => {
  const problems = watch(page);
  await openChat(page, 'claudecode');
  await run(page, '/model');
  await expect(page.locator('.cc-row')).toHaveCount(8);
  await expect(page.locator('.cc-row.on')).toContainText('Opus 5.5');
  await press(page, 'ArrowRight', 'ArrowDown', 'Enter');
  await expect(page.locator('.cc-dialog')).toHaveCount(0);
  await expect(page.locator('.cc-hint')).toContainText('Sonnet 5.5 · high');
  await expect(page.locator(BOX)).toBeFocused();
  await run(page, '/model');
  await page.locator('.cc-row', { hasText: 'Mythos 5.2' }).click();
  await expect(page.locator('.cc-hint')).toContainText('Mythos 5.2');
  await page.goto('chat.html?p=claudecode');
  await page.clock.runFor(300);
  await expect(page.locator('.cc-welcome')).toContainText('Mythos 5.2');
  expect(problems).toEqual([]);
});

test('claudecode: the keys a browser also uses do what the terminal does', async ({ page }) => {
  const problems = watch(page);
  await openChat(page, 'claudecode');
  await stoppedChat(page, 'claudecode', '把 README 里的 Hello World 改成小写');
  const url = page.url();
  const box = page.locator(BOX);
  await press(page, 'Control+o');
  await expect(page.locator('.cc-full-text')).toContainText('> 把 README');
  await press(page, 'Control+o');
  await press(page, 'Control+r');
  await page.keyboard.type('README');
  await expect(box).toHaveValue('把 README 里的 Hello World 改成小写');
  await press(page, 'Escape');
  await press(page, 'Control+s');
  await expect(box).toHaveValue('');
  await press(page, 'Control+s');
  await expect(box).toHaveValue('把 README 里的 Hello World 改成小写');
  await box.fill('第一行\\');
  await press(page, 'Enter');
  await page.keyboard.type('第二行');
  await press(page, 'Control+j');
  await expect(box).toHaveValue('第一行\n第二行\n');
  // ↑ moves the caret until the first row, and only then goes to the history.
  await press(page, 'ArrowUp');
  await expect(box).toHaveValue('第一行\n第二行\n');
  await press(page, 'ArrowUp', 'ArrowUp');
  await expect(box).toHaveValue('快点');
  await box.fill('');
  await press(page, 'Alt+p');
  await expect(page.locator('.cc-dialog')).toContainText('Select model');
  await press(page, 'Escape', 'Control+d');
  await expect(page.locator('.cc-hint')).toContainText('Press Ctrl-D again to exit');
  expect(page.url()).toBe(url);
  expect(problems).toEqual([]);
});

test('claudecode: a dialog keeps the focus and the keys, and gives them back', async ({ page }) => {
  await openChat(page, 'claudecode');
  await run(page, '/config');
  await page.keyboard.type('x');
  await press(page, 'Tab', 'Tab', 'Tab', 'Tab', 'Tab');
  await page.locator('.cc-panel').click({ position: { x: 300, y: 200 } });
  expect(await page.evaluate(() => !!document.activeElement?.closest('.cc-dialog'))).toBe(true);
  await expect(page.locator(BOX)).toHaveValue('');
  await press(page, 'Escape');
  await page.keyboard.type('好');
  await expect(page.locator(BOX)).toHaveValue('好');
});

test('claudecode: a compacted chat, its name and its transcript outlast a reload', async ({
  page,
}) => {
  const problems = watch(page);
  await openChat(page, 'claudecode');
  await stoppedChat(page, 'claudecode', '你好');
  await run(page, '/rename 打招呼');
  await run(page, '/compact');
  await page.clock.runFor(10_000);
  await page.reload();
  await page.clock.runFor(300);
  await expect(page.locator('.cc-rule')).toContainText('Conversation compacted');
  await expect(page.locator('.cc-name')).toHaveText('打招呼');
  await page.locator('.cc-rule').click();
  await expect(page.locator('.cc-full-text')).toContainText('> 你好');
  expect(problems).toEqual([]);
});

test('claudecode: /export saves a file', async ({ page }) => {
  await openChat(page, 'claudecode');
  await stoppedChat(page, 'claudecode', '你好');
  const saved = page.waitForEvent('download');
  await run(page, '/export notes');
  expect((await saved).suggestedFilename()).toBe('notes.txt');
});

const DIALOGS = [
  '/model',
  '/effort',
  '/theme',
  '/config',
  '/status',
  '/usage',
  '/stats',
  '/help',
  '/resume',
  '/rewind',
  '/permissions',
  '/memory',
  '/export',
];

for (const [w, h] of [
  [1440, 900],
  [1024, 480],
  [390, 780],
] as const)
  test(`claudecode: every dialog fits ${w}×${h}, and its hints can be clicked`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    const problems = watch(page);
    await openChat(page, 'claudecode');
    await stoppedChat(page, 'claudecode', '把 README 里的 Hello World 改成小写');
    for (const name of DIALOGS) {
      await run(page, name);
      const box = page.locator('.cc-dialog');
      await expect(box, name).toBeVisible();
      expect(await overflow(page), name).toBeLessThanOrEqual(0);
      const esc = page.locator('.cc-tip', { hasText: 'Esc' });
      const at = await esc.boundingBox();
      expect((at?.y ?? h) + (at?.height ?? 0), name).toBeLessThanOrEqual(h);
      await esc.click();
      await expect(box, name).toHaveCount(0);
    }
    expect(problems).toEqual([]);
  });

test('claudecode on a phone: a whole round with taps alone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  const problems = watch(page);
  await openChat(page, 'claudecode');
  const key = (name: string) => page.locator('.cc-key', { hasText: name }).click();
  await key('/');
  await page.locator('.cc-cmd', { hasText: '/effort' }).click();
  await page.locator(BOX).press('Enter');
  await page.locator('.cc-stop', { hasText: 'high' }).first().click();
  await page.locator('.cc-tip', { hasText: 'Enter' }).click();
  await expect(page.locator('.cc-res', { hasText: 'Set effort level to high' })).toBeVisible();
  await page.locator('.cc-hint > span').first().click();
  await expect(page.locator('.cc-hint')).toContainText('accept edits on');
  await run(page, '! git status');
  await expect(page.locator('.cc-res', { hasText: 'working tree clean' })).toBeVisible();
  expect(await running(page, 'claudecode')).toBe(true);
  await key('esc');
  expect(await running(page, 'claudecode')).toBe(false);
  expect(problems).toEqual([]);
});
