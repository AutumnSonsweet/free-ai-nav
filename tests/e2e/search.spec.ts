// The sidebar's search on ChatGPT and Claude: it finds chats by name and by what was sent in them,
// opens one, and closes as a dialog does. Also ChatGPT's name at the top left and the terminal's
// welcome.
import { expect, type Page, test } from '@playwright/test';
import { type Id, openChat, PAGES, rect, send, stop, think, watch } from './pages.ts';

const OPEN: Record<'chatgpt' | 'claude', string> = {
  chatgpt: '.gpt-stools [aria-label="搜索"]',
  claude: '.cl-low .cl-nav:has-text("搜索")',
};
const HOSTILE = '<img src=x onerror="document.title=1">';

/** Sends `texts` in one chat, stopping each, then starts a new chat with `fresh`. */
async function chat(page: Page, id: Id, texts: string[], fresh = PAGES[id].fresh as string) {
  for (const text of texts) {
    await send(page, id, text);
    await think(page, 8_000);
    await stop(page, id);
  }
  await page.locator(fresh).first().click();
}

for (const id of ['chatgpt', 'claude'] as const) {
  test(`${id}: the sidebar's search finds chats by name and by message`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const problems = watch(page);
    await openChat(page, id);
    await chat(page, id, ['北京明天下雨吗', '顺便讲讲 Rust 的借用检查']);
    await chat(page, id, ['帮我写一首关于秋天的诗']);

    const dialog = page.locator('.sd');
    const rows = dialog.locator('.sd-row');
    const input = dialog.locator('.sd-input');
    await page.locator(OPEN[id]).click();
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    // Nothing typed: every chat, newest first; ChatGPT starts with “新聊天” and heads them by day.
    if (id === 'chatgpt') {
      await expect(rows).toHaveText(['新聊天', '帮我写一首关于秋天的诗', '北京明天下雨吗']);
      await expect(dialog.locator('.sd-sec')).toHaveText(['今天']);
    } else {
      await expect(rows.locator('.sd-title')).toHaveText([
        '帮我写一首关于秋天的诗',
        '北京明天下雨吗',
      ]);
      await expect(rows.first().locator('.sd-ago')).toHaveText(/刚刚|分钟前/);
    }

    // By name.
    await input.fill('秋天');
    await expect(rows.locator('.sd-title')).toHaveText(['帮我写一首关于秋天的诗']);
    await expect(rows.locator('.sd-snip')).toHaveCount(0);
    // By a later message, case aside: the chat is named after its first one.
    await input.fill('rust');
    await expect(rows.locator('.sd-title')).toHaveText(['北京明天下雨吗']);
    await expect(rows.locator('.sd-snip mark')).toHaveText('Rust');
    await expect(rows.locator('.sd-snip')).toHaveText('顺便讲讲 Rust 的借用检查');
    // Nothing found; what is typed stays text.
    await input.fill(HOSTILE);
    await expect(dialog.locator('.sd-none')).toBeVisible();
    await expect(rows).toHaveCount(0);
    expect(await page.locator('#stage img[src="x"]').count()).toBe(0);

    // Esc closes; Ctrl+K opens again; Enter opens the marked chat.
    await input.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.keyboard.press('Control+k');
    await expect(input).toBeFocused();
    await input.fill('下雨');
    await input.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator(PAGES[id].user)).toHaveText([
      '北京明天下雨吗',
      '顺便讲讲 Rust 的借用检查',
    ]);

    // A click beside the box closes it; the close button too.
    await page.locator(OPEN[id]).click();
    await page.mouse.click(20, 880);
    await expect(dialog).toHaveCount(0);
    await page.locator(OPEN[id]).click();
    await dialog.locator('.sd-close').click();
    await expect(dialog).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test(`${id}: on a phone the search fills the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const problems = watch(page);
    await openChat(page, id);
    // The sidebar is a drawer here: a new chat from the head of the page.
    await chat(page, id, ['今天好累啊'], PAGES[id].lead?.fresh);
    await expect(page.locator(PAGES[id].user)).toHaveCount(0);
    await page.locator(PAGES[id].lead?.open as string).click();
    await page.locator(OPEN[id]).click();
    const box = await rect(page, '.sd');
    expect(box).toMatchObject({ x: 0, y: 0, w: 390, h: 844 });
    await expect(page.locator('.sd-row').filter({ hasText: '今天好累啊' })).toBeVisible();
    await page.locator('.sd-row').filter({ hasText: '今天好累啊' }).click();
    await expect(page.locator('.sd')).toHaveCount(0);
    await expect(page.locator(PAGES[id].user)).toHaveText(['今天好累啊']);
    expect(problems).toEqual([]);
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test(`chatgpt: the top left of the sidebar is the name and a down arrow, no mark (${scheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1440, height: 900 });
    await openChat(page, 'chatgpt');
    const brand = page.locator('.gpt-stop .gpt-brand');
    await expect(brand).toHaveText('ChatGPT');
    await expect(brand).toHaveAttribute('href', './');
    const name = await rect(page, '.gpt-name');
    const caret = await rect(page, '.gpt-caret svg');
    const side = await rect(page, '.gpt-side');
    if (!name || !caret || !side) throw new Error('no name, arrow or sidebar');
    expect(name.x - side.x).toBeLessThan(24);
    expect(name.y).toBeLessThan(40);
    expect(caret.w).toBe(16);
    expect(caret.h).toBe(16);
    expect(caret.x).toBeGreaterThanOrEqual(name.right);
    expect(caret.x - name.right).toBeLessThan(8);
    const look = await brand.evaluate((a) => {
      const none = (v: string) => !v || v === 'none';
      const painted = [a, ...a.querySelectorAll('*')].filter((e) => {
        const s = getComputedStyle(e);
        return (
          !none(s.backgroundImage) || !none(s.maskImage || s.getPropertyValue('-webkit-mask-image'))
        );
      });
      const name = getComputedStyle(a.querySelector('.gpt-name') as Element);
      return {
        children: [...a.children].map((e) => e.className),
        pictures: a.querySelectorAll('img, svg, picture, canvas').length,
        painted: painted.length,
        weight: name.fontWeight,
        size: name.fontSize,
        arrow: getComputedStyle(a.querySelector('.gpt-caret svg') as Element).color,
        ink: getComputedStyle(a.closest('.gpt') as Element).color,
      };
    });
    // The name in bold, then the arrow in the text colour; no image, mask or background mark.
    expect(look.children).toEqual(['gpt-name', 'ico gpt-caret']);
    expect(look.pictures).toBe(1);
    expect(look.painted).toBe(0);
    expect(look.weight).toBe('600');
    expect(look.size).toBe('20px');
    expect(look.arrow).toBe(look.ink);
  });
}

test('claudecode: the welcome is the name, the version and the model, nothing more', async ({
  page,
}) => {
  await openChat(page, 'claudecode');
  const text = await page.locator('.cc-welcome').innerText();
  expect(text.trim().split('\n')).toEqual([
    'Claude Code v2.1.346',
    expect.stringMatching(/ · ~\/projects\/demo$/),
  ]);
  expect(text).not.toContain('浏览器');
});
