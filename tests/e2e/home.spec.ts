// The home page: five sites and their models, the two lines of the notice exactly as written,
// and nowhere on the site a sign-in, a form or a request to another site.
import { expect, test } from '@playwright/test';
import { IDS, overflow, watch } from './pages.ts';

const NOTICE =
  '我们在自建的 GPU 集群上部署了来自 OpenAI、Anthropic、Google、DeepSeek 等厂商的多款前沿大模型，现已全部向公众免费开放。无需注册，无需订阅，无需 API Key，打开浏览器即可使用。';

for (const [w, h] of [
  [1440, 900],
  [1024, 640],
  [390, 780],
] as const)
  for (const scheme of ['light', 'dark'] as const)
    test(`home ${w}×${h} ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.emulateMedia({ colorScheme: scheme });
      const problems = watch(page);
      await page.goto('./');
      await expect(page.locator('.gg')).toHaveText(`公告${NOTICE}`);
      // The notice is the joke; the line under the status says the site is made up.
      await expect(page.locator('.foot span')).toHaveText(
        '本站纯属虚构，如有雷同，纯属巧合。各厂商名称和标志归其所有者所有。',
      );
      const sites = page.locator('.grid a');
      await expect(sites).toHaveCount(5);
      await expect(sites).toHaveText([
        /ChatGPT.*OpenAI.*\$200\/月免费/,
        /Claude.*Anthropic.*\$100\/月免费/,
        /Gemini.*Google.*\$250\/月免费/,
        /DeepSeek.*深度求索.*免费/,
        /Claude Code.*Anthropic.*\$200\/月免费/,
      ]);
      for (const [k, id] of IDS.entries())
        expect(await sites.nth(k).getAttribute('href')).toBe(`chat.html?p=${id}`);
      await expect(page.locator('.rows > div')).toHaveCount(4);
      // Every model of every picker (models.test.ts checks the names).
      await expect(page.locator('.rows a')).toHaveCount(20);
      for (const a of await page.locator('.rows a').all())
        expect(await a.getAttribute('href')).toMatch(/^chat\.html\?p=\w+&m=/);
      for (const img of await page.locator('.grid img').all())
        expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(
          true,
        );
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      expect(problems).toEqual([]);
    });

test('a site on the home page opens its chat page', async ({ page }) => {
  await page.goto('./');
  await page.locator('.grid a', { hasText: 'Gemini' }).click();
  await expect(page).toHaveURL(/chat\.html\?p=gemini/);
  await expect(page.locator('.gm-input textarea')).toBeVisible();
  await expect(page).toHaveTitle('Gemini - 免费 AI 导航');
});

test('a model on the home page opens a chat with that model', async ({ page }) => {
  await page.goto('./');
  await page.locator('.rows a', { hasText: 'GPT-6.3 Astra' }).click();
  await expect(page.locator('.gpt-popt .m')).toHaveText('GPT-6.3 Astra');
  await page.goto('./');
  await page.locator('.rows a', { hasText: 'Gemini 4 Hydrogen' }).click();
  await expect(page.locator('.gm-model .lbl')).toHaveText('4 Hydrogen');
  await page.goto('./');
  await page.locator('.rows a', { hasText: 'Model 7' }).click();
  await expect(page.locator('.cl-model .lbl')).toHaveText('Model 7');
  await page.goto('./');
  await page.locator('.rows a', { hasText: 'Claude Haiku 5.5' }).click();
  await expect(page.locator('.cl-model .lbl')).toHaveText('Haiku 5.5');
});

test('each chat page leads back to the home page', async ({ page }) => {
  for (const id of IDS.filter((i) => i !== 'claudecode')) {
    await page.goto(`chat.html?p=${id}`);
    const home = page.locator('a[href="./"]').first();
    // Behind the drawer on a phone, in the sidebar on a desktop.
    await home.click();
    await expect(page.locator('.gg')).toBeVisible();
  }
  await page.goto('chat.html?p=claudecode');
  await page.locator('.cc-input textarea').fill('/exit');
  await page.locator('.cc-input textarea').press('Enter');
  await expect(page.locator('.gg')).toBeVisible();
});

test('an unknown page name opens ChatGPT', async ({ page }) => {
  await page.goto('chat.html?p=<script>');
  await expect(page.locator('.gpt-input textarea')).toBeVisible();
});

/** The one link to another site: the code, as the top bar of both home pages has it. */
const CODE = 'https://github.com/AutumnSonsweet/free-ai-nav';

for (const path of [
  './',
  'en/index.html',
  ...IDS.flatMap((id) => [`chat.html?p=${id}`, `en/chat.html?p=${id}`]),
])
  test(`no sign-in, form fields for secrets or outside requests: ${path}`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await page.locator('input[type="password"], input[type="email"]').count()).toBe(0);
    expect(await page.locator('body').innerText()).not.toMatch(
      /登录|注册账号|Sign in|Log in|API Key：|密码/,
    );
    // The preview origin is local, but search metadata must point to the public pages.
    const base = 'https://autumnsonsweet.github.io/free-ai-nav/';
    const seo = 'head > link[rel="canonical"], head > link[rel="alternate"][hreflang]';
    const metadata = await page
      .locator(seo)
      .evaluateAll((links) =>
        links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
      );
    expect(metadata).toEqual(
      path.includes('chat.html')
        ? []
        : [
            [null, path.includes('en/') ? base + 'en/' : base],
            ['zh-CN', base],
            ['en', base + 'en/'],
            ['x-default', base],
          ],
    );
    const elsewhere = await page.evaluate(
      (selector) =>
        [...document.querySelectorAll('[href], [src]')]
          .filter((e) => !e.matches(selector))
          .map((e) => (e as HTMLAnchorElement).href || (e as HTMLImageElement).src)
          .filter((url) => !url.startsWith('data:') && new URL(url).origin !== location.origin),
      seo,
    );
    expect(elsewhere.filter((url) => url !== CODE)).toEqual([]);
    expect(problems).toEqual([]);
  });
