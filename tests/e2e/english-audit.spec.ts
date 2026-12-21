// The English pages beside the Chinese ones, at a desktop, a small window and a phone, light and
// dark: nothing wider than the window, no label cut off, and the controls where the Chinese page
// has them. With EN_SHOTS set to a folder, each step is also saved there as a picture; with
// AUDIT_OUT set, the measurements are added to that file, one JSON line per page.
import { appendFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { holdClock, IDS, overflow, PAGES, rect, think, WORDS, watch } from './pages.ts';

const SIZES = [
  [1440, 900],
  [1100, 700],
  [390, 844],
] as const;
const T0 = Date.UTC(2026, 11, 13, 15, 41);
const HAN = /\p{Script=Han}/u;

/** Visible labels whose words do not fit their box: text cut off, or running out of it. */
const cut = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, label, [role="button"], .lbl, h1, h2')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width || !e.textContent?.trim()) return false;
        const s = getComputedStyle(e);
        return (
          s.visibility !== 'hidden' && e.scrollWidth > e.clientWidth + 1 && s.overflow !== 'visible'
        );
      })
      .map((e) => e.textContent?.trim().slice(0, 40)),
  );

/**
 * Saves a picture, where asked to. In WebKit, taking one adds a style sheet to the page that its
 * CSP turns away; that complaint is the test's own, and is not counted as the page's.
 */
async function shot(page: Page, name: string, problems: string[]) {
  const dir = process.env.EN_SHOTS;
  if (!dir) return;
  const before = problems.length;
  await page.screenshot({ path: `${dir}/${name}.png` });
  const mine = (p: string) => p.startsWith('console: Refused to apply a stylesheet');
  problems.splice(before, Infinity, ...problems.slice(before).filter((p) => !mine(p)));
}

for (const [w, h] of SIZES)
  for (const scheme of ['light', 'dark'] as const)
    test(`English pages ${w}×${h} ${scheme}`, async ({ page, browserName }) => {
      test.setTimeout(300_000);
      await page.setViewportSize({ width: w, height: h });
      await page.emulateMedia({ colorScheme: scheme });
      const problems = watch(page);
      page.on('dialog', (d) => void d.dismiss());
      const tag = `${browserName}-${w}x${h}-${scheme}`;
      const out: Record<string, unknown>[] = [];

      await page.goto('en/index.html');
      await expect(page.locator('.grid a')).toHaveCount(5);
      const bar = await page
        .locator('.bar a')
        .evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
      out.push({
        page: 'home',
        overflow: await overflow(page),
        cut: await cut(page),
        barTops: [...new Set(bar)],
      });
      await shot(page, `${tag}-home`, problems);

      for (const id of IDS) {
        // The same empty page in each language, to compare where the controls sit.
        const at: Record<string, unknown> = {};
        for (const lang of ['zh', 'en'] as const) {
          await holdClock(page, T0);
          await page.goto(`${lang === 'en' ? 'en/' : ''}chat.html?p=${id}`);
          await expect(page.locator(PAGES[id].box)).toBeVisible();
          await page.clock.runFor(50);
          at[lang] = await rect(page, PAGES[id].box);
          if (lang === 'en') {
            expect((await page.locator('#stage').textContent()) ?? '').not.toMatch(HAN);
            out.push({
              page: id,
              step: 'empty',
              overflow: await overflow(page),
              cut: await cut(page),
            });
            await shot(page, `${tag}-${id}-1-empty`, problems);
          }
        }
        const zh = at.zh as { x: number; w: number; bottom: number };
        const en = at.en as { x: number; w: number; bottom: number };
        const shift = Math.max(
          Math.abs(zh.x - en.x),
          Math.abs(zh.w - en.w),
          Math.abs(zh.bottom - en.bottom),
        );
        await page.locator(PAGES[id].input).fill('write a short poem about autumn');
        await page.locator(PAGES[id].input).press('Enter');
        await expect
          .poll(
            async () => {
              await think(page, 1000);
              return page.locator(WORDS[id]).count();
            },
            { timeout: 20_000 },
          )
          .toBeGreaterThan(0);
        await think(page, 20_000);
        out.push({
          page: id,
          step: 'thinking',
          overflow: await overflow(page),
          cut: await cut(page),
          boxShift: shift,
        });
        await shot(page, `${tag}-${id}-2-thinking`, problems);
        if (PAGES[id].send) await page.locator(PAGES[id].send as string).click();
        else await page.keyboard.press('Escape');
        await page.clock.runFor(300);
        await expect(page.locator(PAGES[id].stopped).last()).toBeVisible();
        const retry = PAGES[id].retry?.replace(/\[title="[^"]+"\]/, '[title]');
        if (retry) {
          await page.locator(retry).last().click();
          await think(page, 3000);
        }
        out.push({
          page: id,
          step: 'stopped',
          overflow: await overflow(page),
          cut: await cut(page),
        });
        await shot(page, `${tag}-${id}-3-again`, problems);
      }
      if (process.env.AUDIT_OUT)
        appendFileSync(process.env.AUDIT_OUT, `${JSON.stringify({ tag, out })}\n`);
      for (const m of out) {
        expect(m.overflow, JSON.stringify(m)).toBeLessThanOrEqual(0);
        expect(m.cut, JSON.stringify(m)).toEqual([]);
        expect((m.boxShift as number | undefined) ?? 0, JSON.stringify(m)).toBeLessThanOrEqual(1);
      }
      expect(problems).toEqual([]);
    });
