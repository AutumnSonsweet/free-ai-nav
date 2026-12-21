// Things that went wrong once, checked where they can only be seen in a browser: scrolling,
// sizes, the clipboard, the sidebar, a phone's keyboard, and storage failing under the page.
import { expect, test } from '@playwright/test';
import {
  IDS,
  openChat,
  PAGES,
  reachable,
  rect,
  running,
  send,
  stop,
  think,
  WORDS,
  watch,
} from './pages.ts';

test('claude: a thinking block scrolled up stays there, and follows again at the end', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openChat(page, 'claude');
  await send(page, 'claude', '为什么天空是蓝色的？');
  await think(page, 240_000, 5000);
  const body = page.locator('.cl-tbody');
  const fits = await body.evaluate((b) => b.scrollHeight > b.clientHeight + 100);
  expect(fits).toBe(true);
  await body.evaluate((b) => {
    b.scrollTop = 0;
    b.dispatchEvent(new Event('scroll'));
  });
  await think(page, 120_000, 5000);
  expect(await body.evaluate((b) => b.scrollTop)).toBe(0);
  await body.evaluate((b) => {
    b.scrollTop = b.scrollHeight;
    b.dispatchEvent(new Event('scroll'));
  });
  await think(page, 120_000, 5000);
  expect(await body.evaluate((b) => b.scrollHeight - b.scrollTop - b.clientHeight)).toBeLessThan(2);
});

test('chatgpt at 1024: the panel shows the thinking without covering the input', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await openChat(page, 'chatgpt');
  await send(page, 'chatgpt', '你好');
  await think(page, 20_000);
  await expect(page.locator('.gpt-step').first()).toBeVisible();
  const panel = await rect(page, '.gpt-panel');
  const box = await rect(page, '.gpt-input');
  expect(panel?.bottom).toBeLessThanOrEqual((box?.y ?? 0) + 0.5);
  expect(await reachable(page, '.gpt-send')).toBe(true);
  expect(await reachable(page, '.gpt-input textarea')).toBe(true);
});

for (const id of IDS.filter((i) => i !== 'claudecode'))
  test(`${id}: copy puts the stopped turn's thinking on the clipboard`, async ({
    page,
    browserName,
    context,
  }) => {
    if (browserName === 'chromium')
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 1440, height: 900 });
    const problems = watch(page);
    await openChat(page, id);
    await send(page, id, '只回一个好字，别加标点');
    await think(page, 20_000);
    await stop(page, id);
    const copy = page.locator('[title="复制"]').last();
    const icon = await copy.locator('svg').innerHTML();
    await copy.click();
    await page.clock.runFor(100);
    // Copied, or told plainly that it was not.
    await expect(page.locator('[title="已复制"], .toast').first()).toBeVisible();
    const done = page.locator('[title="已复制"]');
    if (await done.count()) expect(await done.locator('svg').innerHTML()).not.toBe(icon);
    if (browserName === 'chromium') {
      await expect(done).toHaveCount(1);
      const first = await page.locator(`${WORDS[id]} p`).first().innerText();
      expect(first.length).toBeGreaterThan(8);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(first);
      // And back to what it was a moment later.
      await page.clock.runFor(2500);
      expect(await page.locator('[title="复制"]').last().locator('svg').innerHTML()).toBe(icon);
    }
    expect(problems).toEqual([]);
  });

for (const id of IDS.filter((i) => i !== 'claudecode'))
  test(`${id}: the sidebar collapses, stays so for a new chat, and opens again`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const s = PAGES[id];
    const lead = s.lead as NonNullable<typeof s.lead>;
    await openChat(page, id);
    const before = await rect(page, s.box);
    // Gemini's collapses to a rail of icons, 52 wide; the others go.
    const rail = id === 'gemini' ? 52 : 0;
    const shut = async () => {
      if (rail) expect((await rect(page, '.app > aside:first-child'))?.w).toBe(rail);
      else await expect(page.locator('.app > aside:first-child')).toBeHidden();
    };
    await page.locator('[aria-label="收起边栏"], [aria-label="隐藏侧边栏"]').click();
    await shut();
    await send(page, id, '你好');
    await page
      .locator(rail ? '.gm-navs .gm-nav' : lead.fresh)
      .first()
      .click();
    await page.clock.runFor(300);
    await shut();
    // With the sidebar gone, the empty page is centred in what is left of the window.
    const wide = await rect(page, s.box);
    expect(Math.abs((wide?.cx ?? 0) - (rail + (1280 - rail) / 2))).toBeLessThanOrEqual(1);
    if (rail) {
      await page.locator('.gm-top .gm-ib').click();
      expect((await rect(page, s.box))?.x).toBe(before?.x);
      return;
    }
    await page.locator(lead.open).click();
    await expect(page.locator('.app > aside:first-child')).toBeVisible();
    const after = await rect(page, s.box);
    expect(after?.x).toBe(before?.x);
  });

test('claudecode on a phone: keys for what the keyboard lacks, and no zoom on the input', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  const problems = watch(page);
  await openChat(page, 'claudecode');
  const size = await page
    .locator('.cc-input textarea')
    .evaluate((i) => Number.parseFloat(getComputedStyle(i).fontSize));
  expect(size).toBeGreaterThanOrEqual(16);
  await expect(page.locator('.cc-key')).toHaveText(['esc', 'tab', '↑', '↓', '/']);
  await send(page, 'claudecode', '你好');
  await think(page, 10_000);
  expect(await running(page, 'claudecode')).toBe(true);
  await page.locator('.cc-key', { hasText: 'esc' }).click();
  await page.clock.runFor(100);
  expect(await running(page, 'claudecode')).toBe(false);
  await expect(page.locator('.cc-err', { hasText: 'Interrupted' })).toBeVisible();
  // ↑ brings back what was sent; sent again, it thinks again.
  await page.locator('.cc-key', { hasText: '↑' }).click();
  await expect(page.locator('.cc-input textarea')).toHaveValue('你好');
  await page.locator('.cc-input textarea').press('Enter');
  await page.clock.runFor(200);
  expect(await running(page, 'claudecode')).toBe(true);
  expect(problems).toEqual([]);
});

for (const id of IDS)
  test(`${id}: storage closed under the page: it says so and goes on`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const problems = watch(page);
    await openChat(page, id);
    await send(page, id, '你好');
    await think(page, 5_000);
    await stop(page, id);
    // What the browser does to an open page when its site data is cleared.
    await page.evaluate(() => {
      IDBDatabase.prototype.transaction = () => {
        throw new DOMException('The database connection is closing.', 'InvalidStateError');
      };
    });
    await send(page, id, '再问一次');
    await think(page, 3_000);
    expect(await running(page, id)).toBe(true);
    await expect(page.locator('.unsaved, .cc-warn')).toHaveCount(1);
    await expect(page.locator('.unsaved, .cc-warn')).toBeVisible();
    expect(problems).toEqual([]);
  });

test('claude, collapsed: the left edge brings the sidebar out over the page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openChat(page, 'claude');
  const box = await rect(page, PAGES.claude.box);
  await page.locator('.cl-side [aria-label="收起边栏"]').click();
  await expect(page.locator('.cl-side')).toBeHidden();
  const shut = await rect(page, PAGES.claude.box);
  await page.mouse.move(3, 450);
  await expect(page.locator('.cl-side')).toBeVisible();
  // It slides in over 0.2 s of real time.
  await expect.poll(async () => (await rect(page, '.cl-side'))?.x).toBe(8);
  // Over the page: the input stays where it was.
  expect((await rect(page, PAGES.claude.box))?.x).toBe(shut?.x);
  await page.mouse.move(900, 450);
  await expect(page.locator('.cl-side')).toBeHidden();
  await page.locator('.cl-lead [aria-label="打开边栏"]').click();
  expect((await rect(page, PAGES.claude.box))?.x).toBe(box?.x);
});

test('gemini below 960 wide: a rail of icons that opens over the page', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await openChat(page, 'gemini');
  expect((await rect(page, '.gm-side'))?.w).toBe(52);
  const box = await rect(page, PAGES.gemini.box);
  await page.locator('.gm-top .gm-ib').click();
  await expect.poll(async () => (await rect(page, '.gm-side'))?.w).toBe(288);
  expect((await rect(page, PAGES.gemini.box))?.x).toBe(box?.x);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await rect(page, '.gm-side'))?.w).toBe(52);
  // Wide, collapsing it leaves the same rail.
  await page.setViewportSize({ width: 1440, height: 900 });
  expect((await rect(page, '.gm-side'))?.w).toBe(288);
  await page.locator('.gm-top .gm-ib').click();
  expect((await rect(page, '.gm-side'))?.w).toBe(52);
});

for (const id of IDS)
  test(`${id}: what the empty box says is never cut off`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await openChat(page, id);
    for (const width of [1280, 768, 601, 600, 390, 360]) {
      await page.setViewportSize({ width, height: 720 });
      await page.clock.runFor(100);
      const spare = await page.locator(PAGES[id].input).evaluate((box: HTMLTextAreaElement) => {
        const { font, paddingLeft, paddingRight } = getComputedStyle(box);
        const pen = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
        pen.font = font;
        const room =
          box.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
        return room - pen.measureText(box.placeholder).width;
      });
      expect(spare, `at ${width} wide`).toBeGreaterThan(0);
    }
  });
