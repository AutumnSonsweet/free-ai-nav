// Saved chats: a reload shows the same; leaving the page stops the thinking, which stays stopped,
// and hiding it does not; chats can be continued, renamed, deleted and cleared.
import { expect, test } from '@playwright/test';
import {
  HOUR,
  IDS,
  openChat,
  PAGES,
  running,
  send,
  stageText,
  stoppedChat,
  think,
  watch,
} from './pages.ts';

const FOLD = /已折叠|已收起|earlier steps hidden/;
const HOSTILE = '<img src=x onerror="document.title=1"><i id="xss">斜体</i>';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

for (const id of IDS) {
  test(`${id}: a reload shows the same chat, word for word`, async ({ page }) => {
    const problems = watch(page);
    await openChat(page, id);
    await stoppedChat(page, id, HOSTILE);
    await expect(page.locator(PAGES[id].user).first()).toContainText(HOSTILE);
    expect(await page.locator('#stage img[src="x"], #xss').count()).toBe(0);
    const before = await stageText(page);
    expect(page.url()).toMatch(/[?&]c=/);
    await page.reload();
    await expect(page.locator(PAGES[id].user).first()).toBeVisible();
    await page.clock.runFor(300);
    const after = await stageText(page);
    let k = 0;
    while (k < before.length && before[k] === after[k]) k++;
    expect(
      after,
      `differs at ${k}: …${before.slice(k - 80, k + 80)}… / …${after.slice(k - 80, k + 80)}…`,
    ).toBe(before);
    expect(await running(page, id)).toBe(false);
    expect(problems).toEqual([]);
  });

  test(`${id}: left for another page, it stops there and is still stopped 13 hours later`, async ({
    page,
  }) => {
    const problems = watch(page);
    await openChat(page, id);
    await send(page, id, '你好');
    await think(page, 20_000);
    const before = await stageText(page);
    const url = page.url();
    await page.goto('about:blank');
    await page.clock.fastForward(13 * HOUR);
    await page.goto(url);
    await expect(page.locator(PAGES[id].user).first()).toBeVisible();
    await page.clock.runFor(500);
    expect(await running(page, id)).toBe(false);
    const text = await stageText(page);
    expect(text).not.toMatch(FOLD);
    if (id === 'claudecode') expect(text).not.toMatch(/\(13h/);
    // What had been shown is still there: the steps of those 20 seconds.
    expect(text.length).toBeGreaterThan(before.length * 0.6);
    expect(problems).toEqual([]);
  });

  test(`${id}: a hidden tab goes on, and shows at once what came meanwhile`, async ({ page }) => {
    const problems = watch(page);
    await openChat(page, id);
    await send(page, id, '你好');
    await think(page, 10_000);
    const hide = (state: string) =>
      page.evaluate((v) => {
        Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);
    await hide('hidden');
    expect(await running(page, id)).toBe(true);
    const text = await stageText(page);
    // Ten minutes away, with nothing drawn meanwhile: the first frame back has all of them due.
    await page.clock.fastForward(10 * 60_000);
    await hide('visible');
    await think(page, 2_000);
    expect(await running(page, id)).toBe(true);
    const back = await stageText(page);
    expect(back).not.toBe(text);
    expect(back).toMatch(FOLD);
    expect(problems).toEqual([]);
  });

  test(`${id}: left open, the page stays small over 500 steps`, async ({ page }) => {
    test.slow();
    await openChat(page, id);
    await send(page, id, '为什么天空是蓝色的？');
    let most = 0;
    // Twenty hours, three minutes at a time: some 600 steps, a few at a time early on (several
    // fall due in three minutes), one or two at a time later.
    for (let minute = 0; minute < 20 * 60; minute += 3) {
      await page.clock.fastForward(180_000);
      await page.clock.runFor(32);
      if (minute % 60 === 0) most = Math.max(most, await page.locator('#stage *').count());
    }
    expect(await stageText(page)).toMatch(FOLD);
    expect(most).toBeLessThan(1500);
  });
}

for (const id of IDS.filter((i) => i !== 'claudecode')) {
  test(`${id}: chats can be continued, renamed, deleted and cleared`, async ({ page }) => {
    // Four chats thought through a second at a time: about 45 s in WebKit, near the usual limit.
    test.slow();
    const s = PAGES[id];
    const problems = watch(page);
    await openChat(page, id);
    for (const text of ['第一个', '第二个', '第三个']) {
      await stoppedChat(page, id, text);
      await page
        .locator(s.fresh as string)
        .first()
        .click();
    }
    const rows = page.locator('.sl-row');
    await expect(rows).toHaveCount(3);
    await expect(rows.first()).toContainText('第三个');

    // Continue the oldest: it moves to the top and keeps both turns after a reload.
    await rows.filter({ hasText: '第一个' }).click();
    await expect(page.locator(s.user)).toHaveCount(2);
    await stoppedChat(page, id, '接着问');
    await expect(page.locator(s.user)).toHaveCount(4);
    await expect(rows.first()).toContainText('第一个');
    await page.reload();
    await page.clock.runFor(300);
    await expect(page.locator(s.user)).toHaveCount(4);

    // Rename.
    await rows.first().hover();
    await rows.first().locator('.sl-more').click();
    await page.locator('.menu button', { hasText: '重命名' }).click();
    await page.locator('.sl-edit').fill('改过的名字');
    await page.locator('.sl-edit').press('Enter');
    await expect(rows.first()).toHaveText('改过的名字');
    await page.reload();
    await page.clock.runFor(300);
    await expect(rows.first()).toHaveText('改过的名字');

    // Delete one: it asks once more.
    const second = rows.nth(1);
    await second.hover();
    await second.locator('.sl-more').click();
    await page.locator('.menu button', { hasText: '删除' }).click();
    await expect(rows).toHaveCount(3);
    await page.locator('.menu button', { hasText: '确认删除' }).click();
    await expect(rows).toHaveCount(2);

    // Clear all: back to an empty page, and nothing comes back on reload.
    await page.locator(s.clearAll as string).click();
    await page.locator('.menu button', { hasText: '删除所有' }).click();
    await page.locator('.menu button', { hasText: '确认删除所有对话' }).click();
    await expect(rows).toHaveCount(0);
    await expect(page.locator(s.user)).toHaveCount(0);
    await page.reload();
    await page.clock.runFor(300);
    await expect(rows).toHaveCount(0);
    expect(problems).toEqual([]);
  });
}

test('claudecode: Tab completes commands and files, Shift+Tab cycles modes, Esc and Ctrl+C twice', async ({
  page,
}) => {
  const problems = watch(page);
  await openChat(page, 'claudecode');
  const input = page.locator(PAGES.claudecode.input);
  const left = page.locator('.cc-hint > span').first();
  // At the start: the top match highlighted; the arrows move it, Tab takes it.
  await input.pressSequentially('/re');
  await expect(page.locator('.cc-cmd.on')).toHaveText(/\/rename/);
  await input.press('ArrowDown');
  await expect(page.locator('.cc-cmd.on')).toHaveText(/\/resume/);
  await input.press('Tab');
  await expect(input).toHaveValue('/resume ');
  await input.fill('/zz');
  await expect(page.locator('.cc-menu')).toHaveText('No commands match "/zz"');
  // Mid-prompt: the rest grey at the caret, with how many more match.
  await input.fill('');
  await input.pressSequentially('然后 /re');
  await expect(page.locator('.cc-ghost')).toHaveText('name +3');
  await input.fill('');
  await input.pressSequentially('然后 /cle');
  await input.press('Tab');
  await expect(input).toHaveValue('然后 /clear ');
  // Files after @.
  await input.pressSequentially('@READ');
  await expect(page.locator('.cc-cmd.on')).toHaveText('@README.md');
  await input.press('Tab');
  await expect(input).toHaveValue('然后 /clear @README.md ');
  // Esc twice clears, and ↑ brings it back.
  await input.press('Escape');
  await expect(left).toHaveText('Press Esc again to clear');
  await input.press('Escape');
  await expect(input).toHaveValue('');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('然后 /clear @README.md ');
  // Shift+Tab: the modes in the CLI's order, back to manual.
  for (const mode of ['accept edits on', 'plan mode on', 'auto mode on', 'manual mode on']) {
    await input.press('Shift+Tab');
    await expect(left).toContainText(mode);
  }
  // Ctrl+C clears the input; a second one leaves.
  await input.press('Control+c');
  await expect(input).toHaveValue('');
  await expect(left).toHaveText('Press Ctrl-C again to exit');
  await input.press('Control+c');
  await expect(page).toHaveURL(/\/(index\.html)?$/);
  expect(problems).toEqual([]);
});
