// The click-through audit: each chat page, at window sizes from a phone to a desktop (short
// windows included), light and dark, used the way people use it, with positions measured.
// With AUDIT_OUT set, the measurements are added to that file, one JSON line per run.
import { appendFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  HOUR,
  IDS,
  openChat,
  overflow,
  PAGES,
  reachable,
  rect,
  running,
  stageText,
  stop,
  think,
  watch,
} from './pages.ts';

const SIZES = [
  [1440, 900],
  [1280, 720],
  [1280, 560],
  [1024, 768],
  [820, 1180],
  [390, 844],
  [360, 640],
] as const;

/** The sidebar's search, on the pages that have one. */
const SEARCH: Partial<Record<string, string>> = {
  chatgpt: '.gpt-stools [aria-label="搜索"]',
  claude: '.cl-low .cl-nav:has-text("搜索")',
};
/** Where the sidebar turns into a drawer. */
const DRAWER: Record<string, number> = { chatgpt: 768, claude: 900, gemini: 768, deepseek: 768 };
/** The sidebars whose width drags, as on the real pages, and the column the input centres in. */
const DRAG: Partial<
  Record<string, { side: string; prop: string; column: string; min: number; max: number }>
> = {
  chatgpt: { side: '.gpt-side', prop: '--gpt-side-w', column: '.gpt-center', min: 240, max: 520 },
  claude: { side: '.cl-side', prop: '--cl-side-w', column: '.cl-main', min: 232, max: 420 },
};
const round = (x: number | undefined) => Math.round((x ?? Number.NaN) * 10) / 10;

for (const id of IDS)
  for (const [w, h] of SIZES)
    for (const scheme of ['light', 'dark'] as const)
      test(`${id} ${w}×${h} ${scheme}`, async ({ page, browserName }) => {
        const s = PAGES[id];
        const m: Record<string, unknown> = { id, w, h, scheme, browser: browserName };
        await page.setViewportSize({ width: w, height: h });
        await page.emulateMedia({ colorScheme: scheme });
        const problems = watch(page);
        await openChat(page, id);

        // The empty page: nothing wider than the window, the input inside it, the greeting
        // centred over the input, and the cursor already in the input.
        expect(await overflow(page)).toBeLessThanOrEqual(0);
        const box0 = await rect(page, s.box);
        if (!box0) throw new Error('no input box');
        expect(box0.x).toBeGreaterThanOrEqual(0);
        expect(box0.right).toBeLessThanOrEqual(w + 0.5);
        expect(box0.bottom).toBeLessThanOrEqual(h + 0.5);
        m.box0 = [round(box0.x), round(box0.y), round(box0.w), round(box0.h)];
        if (s.hero) {
          const hero = await rect(page, s.hero);
          m.heroOff = round((hero?.cx ?? 0) - box0.cx);
          expect(Math.abs((hero?.cx ?? 0) - box0.cx)).toBeLessThanOrEqual(1);
          expect(hero?.y).toBeGreaterThanOrEqual(0);
          expect(hero?.bottom).toBeLessThanOrEqual(box0.y + 1);
        }
        if (s.send) expect(await reachable(page, s.send)).toBe(true);
        await expect(page.locator(s.input)).toBeFocused();

        // Send: the message shows, thinking starts, the input stays where it is.
        await page.keyboard.type('只回一个好字，别加标点');
        await page.keyboard.press('Enter');
        await page.clock.runFor(700);
        await expect(page.locator(s.user)).toHaveCount(1);
        expect(await running(page, id)).toBe(true);
        const box1 = await rect(page, s.box);
        const shown1 = (await stageText(page)).length;
        await think(page, 20_000);
        const box2 = await rect(page, s.box);
        expect((await stageText(page)).length).toBeGreaterThan(shown1);
        if (!box1 || !box2) throw new Error('input box gone');
        if (id !== 'claudecode') {
          expect(Math.abs(box1.y - box2.y)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(box1.h - box2.h)).toBeLessThanOrEqual(0.5);
        }
        // Typing a letter and taking it out again moves nothing.
        await page.locator(s.input).click();
        await page.keyboard.type('x');
        const typed = await rect(page, s.box);
        await page.keyboard.press('Backspace');
        const cleared = await rect(page, s.box);
        m.jump = [round((typed?.y ?? 0) - box2.y), round((cleared?.y ?? 0) - box2.y)];
        m.grow = [round((typed?.h ?? 0) - box2.h), round((cleared?.h ?? 0) - box2.h)];
        for (const b of [typed, cleared]) {
          expect(Math.abs((b?.y ?? 0) - box2.y)).toBeLessThanOrEqual(0.5);
          expect(Math.abs((b?.h ?? 0) - box2.h)).toBeLessThanOrEqual(0.5);
        }
        // The thinking shows without a click, except ChatGPT's panel on a phone; no clock runs
        // beside it, except the terminal's spinner.
        const steps = {
          chatgpt: '.gpt-step',
          claude: '.cl-tbody p',
          gemini: '.gm-step',
          deepseek: '.ds-content',
          claudecode: '.cc-say',
        }[id];
        const visible = await page.locator(steps).first().isVisible();
        m.thinkingShown = visible;
        expect(visible).toBe(id !== 'chatgpt' || w >= 768);
        if (id === 'chatgpt') expect(await page.locator('.gpt-ptitle').innerText()).toBe('活动');
        if (id === 'claude') {
          const head = await page.locator('.cl-thead').innerText();
          expect(head).not.toMatch(/\d+ ?秒|\d+s/);
        }
        expect(box2.bottom).toBeLessThanOrEqual(h + 0.5);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
        if (s.send) {
          expect(await page.getAttribute(s.send, 'aria-label')).toMatch(/停止/);
          expect(await reachable(page, s.send)).toBe(true);
        }

        // A message sent while it thinks shows at once; thinking goes on.
        await page.locator(s.input).click();
        await page.keyboard.type('快点');
        if (s.send) expect(await page.getAttribute(s.send, 'aria-label')).toMatch(/发送/);
        await page.keyboard.press('Enter');
        await page.clock.runFor(500);
        await expect(page.locator(s.user)).toHaveCount(2);
        expect(await running(page, id)).toBe(true);

        // 13 hours on, the page holds only the last few dozen steps.
        await page.clock.fastForward(13 * HOUR);
        await page.clock.runFor(500);
        expect(await page.locator('#stage *').count()).toBeLessThan(1500);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
        expect(await running(page, id)).toBe(true);

        // Stop.
        await stop(page, id);
        expect(await running(page, id)).toBe(false);
        await expect(page.locator(s.stopped).first()).toBeVisible();

        // Retry, where the product has it: the same question, thought about again in its place, and
        // the answer it had can be turned back to.
        if (s.retry) {
          await page.locator(s.retry).last().click();
          await page.clock.runFor(1000);
          await expect(page.locator(s.user)).toHaveCount(1);
          expect(await running(page, id)).toBe(true);
          await stop(page, id);
          expect(await running(page, id)).toBe(false);
          await expect(page.locator('.pager-n')).toHaveText('2/2');
          await page.locator('.pager [title="上一个回答"]').click();
          await expect(page.locator('.pager-n')).toHaveText('1/2');
          await expect(page.locator(s.user)).toHaveCount(2);
          expect(await overflow(page)).toBeLessThanOrEqual(0);
        }

        // Another model, where the product has a picker.
        if (s.picker) {
          const before = await page.locator(s.picker.model).innerText();
          for (const sel of s.picker.open) await page.locator(sel).click();
          await page.locator('.menu button:not(.on)').first().click();
          await expect(page.locator(s.picker.model)).not.toHaveText(before);
          await page.keyboard.press('Escape');
        }

        // Where the sidebar's edge drags: wider, then narrower, within its bounds, and the input
        // stays in the middle of what is left; nothing spills out of the window.
        const drag = DRAG[id];
        if (drag && w >= (DRAWER[id] ?? 0)) {
          const before = await rect(page, drag.side);
          if (!before) throw new Error('no sidebar');
          const widths: number[] = [];
          const offs: number[] = [];
          for (const dx of [400, -600]) {
            const handle = await rect(page, `${drag.side} > .rs`);
            if (!handle) throw new Error('no sidebar handle');
            await page.mouse.move(handle.cx, h / 2);
            await page.mouse.down();
            await page.mouse.move(handle.cx + dx / 2, h / 2, { steps: 4 });
            await page.mouse.move(handle.cx + dx, h / 2, { steps: 4 });
            await page.mouse.up();
            const side = await rect(page, drag.side);
            const box = await rect(page, s.box);
            const col = await rect(page, drag.column);
            widths.push(round(side?.w));
            offs.push(round((box?.cx ?? 0) - (col?.cx ?? 0)));
            expect(await overflow(page)).toBeLessThanOrEqual(0);
          }
          m.drag = { from: round(before.w), widths, offs };
          const most = Math.min(drag.max, id === 'chatgpt' ? w - 320 : drag.max);
          expect(widths[0]).toBeCloseTo(Math.max(drag.min, Math.min(most, before.w + 400)), 0);
          expect(widths[1]).toBe(drag.min);
          for (const o of offs) expect(Math.abs(o)).toBeLessThanOrEqual(1);
          // Back to where it was, for what follows: the width kept is read again for a new chat.
          await page.evaluate(
            ({ prop, px }) => {
              localStorage.clear();
              (document.querySelector('.app') as HTMLElement).style.setProperty(prop, px);
            },
            { prop: drag.prop, px: `${before.w}px` },
          );
        }

        // Narrow: the sidebar is a drawer from the left edge, over the page, closed by a tap
        // beside it; the chat is in it.
        const drawer = DRAWER[id];
        if (s.lead && drawer && w < drawer) {
          await expect(page.locator(s.fresh as string).first()).toBeHidden();
          await page.locator(s.lead.open).click();
          // It slides in over 0.2 s of real time, which the test's clock does not move.
          await expect.poll(async () => (await rect(page, 'aside'))?.x).toBe(0);
          const side = await rect(page, 'aside');
          m.drawer = [round(side?.x), round(side?.w)];
          expect(side?.x).toBe(0);
          expect(side?.right).toBeLessThanOrEqual(w - 47.5);
          await expect(page.locator('.sl-row')).toHaveCount(1);
          expect(await reachable(page, '.sl-row')).toBe(true);
          await page.mouse.click(w - 20, h / 2);
          await page.clock.runFor(400);
          await expect(page.locator(s.fresh as string).first()).toBeHidden();
        }

        // New chat: back to the empty page, the input where it first was.
        if (s.fresh) {
          const button = s.lead && drawer && w < drawer ? s.lead.fresh : s.fresh;
          await page.locator(button).first().click();
          await page.clock.runFor(300);
          await expect(page.locator(s.user)).toHaveCount(0);
          const box3 = await rect(page, s.box);
          m.back = [round((box3?.x ?? 0) - box0.x), round((box3?.y ?? 0) - box0.y)];
          expect(Math.abs((box3?.y ?? 0) - box0.y)).toBeLessThanOrEqual(0.5);
          expect(Math.abs((box3?.x ?? 0) - box0.x)).toBeLessThanOrEqual(0.5);
          await expect(page.locator('.sl-row')).toHaveCount(1);
        }

        // Search, where the sidebar has it: a box inside the window with the cursor in it, the
        // chat found by a word of its message; Esc closes it.
        const find = SEARCH[id];
        if (find) {
          if (s.lead && drawer && w < drawer) {
            await page.locator(s.lead.open).click();
            await expect.poll(async () => (await rect(page, 'aside'))?.x).toBe(0);
          }
          if (id === 'chatgpt') {
            // The arrow follows the name on its middle line; there is no mark before it.
            const name = await rect(page, '.gpt-name');
            const caret = await rect(page, '.gpt-caret');
            if (!name || !caret) throw new Error('no name or arrow');
            const off = caret.y + caret.h / 2 - (name.y + name.h / 2);
            m.caret = [round(name.x), round(caret.x - name.right), round(off)];
            expect(Math.abs(off)).toBeLessThanOrEqual(0.5);
            expect(caret.x).toBeGreaterThanOrEqual(name.right);
            await expect(page.locator('.gpt-brand img, .gpt-logo')).toHaveCount(0);
          }
          await page.locator(find).click();
          const sd = await rect(page, '.sd');
          if (!sd) throw new Error('no search box');
          m.search = [round(sd.x), round(sd.y), round(sd.w), round(sd.h)];
          expect(sd.x).toBeGreaterThanOrEqual(0);
          expect(sd.y).toBeGreaterThanOrEqual(0);
          expect(sd.right).toBeLessThanOrEqual(w + 0.5);
          expect(sd.bottom).toBeLessThanOrEqual(h + 0.5);
          await expect(page.locator('.sd-input')).toBeFocused();
          await page.keyboard.type('好字');
          await expect(page.locator('.sd-row')).toHaveCount(1);
          expect(await reachable(page, '.sd-row')).toBe(true);
          expect(await overflow(page)).toBeLessThanOrEqual(0);
          await page.keyboard.press('Escape');
          await expect(page.locator('.sd')).toHaveCount(0);
        }
        expect(problems).toEqual([]);
        if (process.env.AUDIT_OUT) appendFileSync(process.env.AUDIT_OUT, `${JSON.stringify(m)}\n`);
      });
