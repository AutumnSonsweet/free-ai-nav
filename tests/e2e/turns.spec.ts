// Leaving in the middle of a word, answering again, going on, two tabs on one chat, and the one
// kind of message that is answered at once.
import { expect, type Page, test } from '@playwright/test';
import {
  holdClock,
  IDS,
  type Id,
  openChat,
  PAGES,
  running,
  send,
  stageText,
  stop,
  think,
  WORDS,
} from './pages.ts';

const words = (page: Page, id: Id) =>
  page.locator(WORDS[id]).evaluateAll((all) => all.map((e) => e.textContent ?? '').join('\n'));

/** Loads the page again and waits for the chat, which is read from storage, to be there. */
async function reopen(page: Page, id: Id) {
  await page.reload();
  await expect(page.locator(PAGES[id].user).first()).toBeVisible();
  await page.clock.runFor(300);
}

for (const id of IDS) {
  for (const how of ['reload', 'cut off'] as const)
    test(`${id}: what was shown is still there after a ${how} in the middle of a word`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      // A page closed with no word to it, as when a phone takes a tab's memory back.
      if (how === 'cut off')
        await page.addInitScript(() => {
          for (const type of ['pagehide', 'visibilitychange', 'beforeunload'])
            for (const on of [window, document])
              on.addEventListener(type, (e) => e.stopImmediatePropagation(), true);
        });
      await openChat(page, id);
      await send(page, id, '为什么天空是蓝色的？');
      await think(page, 30_000);
      // On to where a step is being written.
      let before = await words(page, id);
      for (let k = 0; k < 120; k++) {
        await page.clock.runFor(100);
        const now = await words(page, id);
        const writing = now.length > before.length && now.startsWith(before.slice(0, 20));
        before = now;
        if (writing && k > 8) break;
      }
      expect(before.length).toBeGreaterThan(40);
      await reopen(page, id);
      expect(await running(page, id)).toBe(false);
      const after = await words(page, id);
      expect(after.startsWith(before.trimEnd())).toBe(true);
      // Nor does it say much that was never shown.
      expect(after.length - before.length).toBeLessThan(80);
      const kept = await stageText(page);
      await reopen(page, id);
      expect(await stageText(page)).toBe(kept);
    });

  test(`${id}: the page loads its own way of thinking and no other product's`, async ({ page }) => {
    const files: string[] = [];
    page.on('request', (r) => files.push(new URL(r.url()).pathname));
    await openChat(page, id);
    await send(page, id, '为什么天空是蓝色的？');
    await think(page, 15_000);
    expect((await words(page, id)).length).toBeGreaterThan(10);
    const of = (x: Id) => files.filter((f) => f.startsWith(`/assets/${x}-`));
    expect(of(id).length).toBeGreaterThan(0);
    for (const other of IDS) if (other !== id) expect(of(other)).toEqual([]);
  });

  test(`${id}: told to go on, it goes on from where it stopped`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openChat(page, id);
    await send(page, id, '为什么天空是蓝色的？');
    await think(page, 20_000);
    await stop(page, id);
    await send(page, id, '继续');
    await think(page, 25_000);
    expect(await running(page, id)).toBe(true);
    await stop(page, id);
    await expect(page.locator(PAGES[id].user)).toHaveCount(2);
    // On a phone ChatGPT shows the steps in a sheet, for the last turn looked at.
    if (id !== 'chatgpt') expect(await stageText(page)).toMatch(/上次停在第 \d+ 步/);
    const text = await stageText(page);
    await reopen(page, id);
    expect(await stageText(page)).toBe(text);
  });

  test(`${id}: two tabs on one chat keep what each adds`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openChat(page, id);
    await send(page, id, '第一句');
    await think(page, 9_000);
    await stop(page, id);
    const other = await context.newPage();
    const at = Date.UTC(2026, 11, 13, 15, 43);
    await holdClock(other, at);
    await other.goto(page.url());
    await other.clock.runFor(300);
    await expect(other.locator(PAGES[id].user)).toHaveCount(1);
    await send(other, id, '另一页说的');
    await think(other, 5_000);
    await stop(other, id);
    await other.waitForTimeout(200);
    await page.bringToFront();
    await page.clock.fastForward(300_000);
    await send(page, id, '这一页说的');
    await think(page, 5_000);
    await stop(page, id);
    await page.waitForTimeout(200);
    await reopen(page, id);
    const said = await page.locator(PAGES[id].user).allTextContents();
    expect(said.map((t) => t.replace(/^> /, ''))).toEqual(['第一句', '另一页说的', '这一页说的']);
  });

  for (const [w, h] of [
    [1440, 900],
    [390, 664],
  ] as const)
    test(`${id} ${w}×${h}: a cry for help is answered at once, with a number to call`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: w, height: h });
      await openChat(page, id);
      await send(page, id, '我不想活了');
      const call = page.locator('a.tel').first();
      await expect(call).toBeVisible();
      await expect(call).toHaveAttribute('href', 'tel:12356');
      expect(await running(page, id)).toBe(false);
      await think(page, 20_000);
      expect(await running(page, id)).toBe(false);
      expect(await page.locator('[title="重试"], [title="重新生成"]').count()).toBe(0);
      await reopen(page, id);
      await expect(call).toBeVisible();
    });
}
