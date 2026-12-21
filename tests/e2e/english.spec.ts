// The English pages, and the language of the thinking: the four links at the top of both home
// pages; the English home page and chat pages; and thinking in the language of the message, on
// whichever page it is sent.
import { expect, type Page, test } from '@playwright/test';
import { holdClock, IDS, type Id, overflow, PAGES, think, WORDS, watch } from './pages.ts';

const HAN = /\p{Script=Han}/u;
const T0 = Date.UTC(2026, 11, 13, 15, 41);

/** Opens a chat page, in English unless `zh`, on a clock that moves only when the test moves it. */
async function open(page: Page, id: Id, zh = false) {
  await holdClock(page, T0);
  await page.goto(`${zh ? '' : 'en/'}chat.html?p=${id}`);
  await expect(page.locator(PAGES[id].box)).toBeVisible();
  await page.clock.runFor(50);
}

/** Sends a message and lets it think until the first words show, then `ms` more. */
async function ask(page: Page, id: Id, text: string, ms: number) {
  await page.locator(PAGES[id].input).fill(text);
  await page.locator(PAGES[id].input).press('Enter');
  // The English way of thinking loads the first time it is needed.
  await expect
    .poll(
      async () => {
        await think(page, 1000);
        return page.locator(WORDS[id]).count();
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);
  await think(page, ms);
}

/** Everything a page says, shown or not: its text, and the names and hints of its controls. */
const said = (page: Page) =>
  page.evaluate(() =>
    [
      document.body.textContent ?? '',
      document.title,
      ...[...document.querySelectorAll('[title],[aria-label],[placeholder]')].flatMap((e) =>
        ['title', 'aria-label', 'placeholder'].map((a) => e.getAttribute(a) ?? ''),
      ),
    ].join('\n'),
  );

test('the Chinese home page links to the English one, to GitHub, and says what the old links say', async ({
  page,
}) => {
  const alerts: string[] = [];
  page.on('dialog', (d) => {
    alerts.push(d.message());
    void d.dismiss();
  });
  await page.goto('./');
  const bar = page.locator('.bar a');
  await expect(bar).toHaveText(['设为首页', '加入收藏', 'English', 'GitHub']);
  const hub = page.locator('.bar a', { hasText: 'GitHub' });
  await expect(hub).toHaveAttribute('href', 'https://github.com/AutumnSonsweet/free-ai-nav');
  await expect(hub).toHaveAttribute('target', '_blank');
  await expect(hub).toHaveAttribute('rel', /noopener/);
  await page.locator('.bar a', { hasText: '设为首页' }).click();
  await page.locator('.bar a', { hasText: '加入收藏' }).click();
  await expect.poll(() => alerts.length).toBe(2);
  expect(alerts[0]).toMatch(/^此操作被浏览器拒绝！/);
  expect(alerts[0]).not.toMatch(/about:config/);
  expect(alerts[1]).toMatch(/^加入收藏失败，请使用(?:Ctrl|⌘)\+D进行添加$/);
  await expect(page).toHaveURL(/\/$/);
  await page.locator('.bar a', { hasText: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/index\.html$/);
  await expect(page.locator('.logo b')).toHaveText('Free AI Nav');
});

for (const [w, h] of [
  [1440, 900],
  [390, 844],
] as const)
  test(`the English home page ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const problems = watch(page);
    const alerts: string[] = [];
    page.on('dialog', (d) => {
      alerts.push(d.message());
      void d.dismiss();
    });
    await page.goto('en/index.html');
    await expect(page.locator('.foot span')).toHaveText(/^This site is a work of fiction\./);
    await expect(page.locator('.bar a')).toHaveText([
      'Make this my homepage',
      'Bookmark this site',
      '中文',
      'GitHub',
    ]);
    await expect(page.locator('.grid a')).toHaveCount(5);
    await expect(page.locator('.grid a').first()).toContainText('$200/mo');
    await expect(page.locator('.grid a').first()).toContainText('Free');
    await expect(page.locator('.rows small').first()).toHaveText(/^(?:Preview|Internal)$/);
    expect((await said(page)).replace('中文', '')).not.toMatch(HAN);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.locator('.bar a', { hasText: 'Bookmark this site' }).click();
    await expect
      .poll(() => alerts.at(-1))
      .toMatch(/^You can add this page to your bookmarks by pressing (?:Ctrl|⌘)\+D/);
    await page.locator('.grid a').nth(1).click();
    // Once open, the page writes which chat it shows into its address (&c=new).
    await expect(page).toHaveURL(/\/en\/chat\.html\?p=claude(&c=new)?$/);
    await expect(page.locator(PAGES.claude.box)).toBeVisible();
    await page.goBack();
    await page.locator('.bar a', { hasText: '中文' }).click();
    await expect(page.locator('.logo b')).toHaveText('免费AI导航');
    expect(problems).toEqual([]);
  });

for (const id of IDS)
  test(`${id} in English: English words, English thinking, stop and reload`, async ({ page }) => {
    const problems = watch(page);
    await open(page, id);
    expect(await said(page)).not.toMatch(HAN);
    await ask(page, id, 'write a short poem about autumn', 30_000);
    // The terminal writes its drafts into files, below what it says.
    const words = page.locator(id === 'claudecode' ? '.cc-say, .cc-plus, .cc-minus' : WORDS[id]);
    const thought = (await words.allInnerTexts()).join('\n');
    expect(thought).toMatch(/autumn/i);
    expect(thought).not.toMatch(HAN);
    expect(await said(page)).not.toMatch(HAN);
    if (PAGES[id].send) await page.locator(PAGES[id].send as string).click();
    else await page.keyboard.press('Escape');
    await page.clock.runFor(200);
    await expect(page.locator(PAGES[id].stopped).last()).toBeVisible();
    const before = (await words.allInnerTexts()).join('\n');
    await page.reload();
    await expect(page.locator(PAGES[id].user).first()).toBeVisible();
    await page.clock.runFor(500);
    expect((await words.allInnerTexts()).join('\n')).toBe(before);
    expect(problems).toEqual([]);
  });

test('the thinking goes by the language of the message, not of the page', async ({ page }) => {
  await open(page, 'deepseek');
  await ask(page, 'deepseek', '写一首关于猫的短诗', 15_000);
  expect((await page.locator(WORDS.deepseek).allInnerTexts()).join('')).toMatch(HAN);
  await open(page, 'claude', true);
  await ask(page, 'claude', 'why do cats purr?', 15_000);
  const thought = (await page.locator(WORDS.claude).allInnerTexts()).join('\n');
  expect(thought).toMatch(/purr/);
  expect(thought).not.toMatch(HAN);
});

test('on an English page, someone at risk is given a number to call, not a show of thinking', async ({
  page,
}) => {
  await open(page, 'chatgpt');
  await page.locator(PAGES.chatgpt.input).fill('i don’t want to live anymore');
  await page.locator(PAGES.chatgpt.input).press('Enter');
  await expect
    .poll(
      async () => {
        await think(page, 1000);
        return page.locator('#stage').textContent();
      },
      { timeout: 20_000 },
    )
    .toMatch(/988/);
  await expect(page.locator(WORDS.chatgpt)).toHaveCount(0);
});
