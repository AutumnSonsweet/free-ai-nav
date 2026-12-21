// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { clampWidth, resizer, type Span } from '../../src/chat/kit.ts';

const SIDEBAR: Span = { min: 240, max: () => Math.min(520, innerWidth - 320), start: 340 };

describe('a width one can drag', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it('stays within its bounds, which follow the window', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    expect(clampWidth(100, SIDEBAR)).toBe(240);
    expect(clampWidth(380.6, SIDEBAR)).toBe(381);
    expect(clampWidth(9000, SIDEBAR)).toBe(520);
    expect(clampWidth(Number.NaN, SIDEBAR)).toBe(340);
    Object.defineProperty(window, 'innerWidth', { value: 700, configurable: true });
    expect(clampWidth(500, SIDEBAR)).toBe(380);
    // A window too narrow for even the least: the least.
    Object.defineProperty(window, 'innerWidth', { value: 400, configurable: true });
    expect(clampWidth(500, SIDEBAR)).toBe(240);
  });

  it('moves by keys, is kept in the browser, and shows less of itself in a narrow window', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    const make = () => {
      const root = document.createElement('div');
      const panel = document.createElement('aside');
      root.append(panel);
      document.body.append(root);
      const h = resizer({
        root,
        panel,
        edge: 'right',
        prop: '--w',
        span: SIDEBAR,
        key: 'test:side',
        label: '调整边栏宽度',
        signal: new AbortController().signal,
      });
      panel.append(h);
      return { root, h };
    };
    const { root, h } = make();
    expect(root.style.getPropertyValue('--w')).toBe('340px');
    expect(h.getAttribute('role')).toBe('separator');
    for (let k = 0; k < 20; k++)
      h.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(root.style.getPropertyValue('--w')).toBe('520px');
    for (let k = 0; k < 40; k++)
      h.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(root.style.getPropertyValue('--w')).toBe('240px');
    h.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(localStorage.getItem('test:side')).toBe('256');
    // Opened again, it comes back at that width.
    expect(make().root.style.getPropertyValue('--w')).toBe('256px');
    // Kept wide, then the window narrows: it shows what fits, and all of it once wider again.
    localStorage.setItem('test:side', '500');
    const wide = make();
    Object.defineProperty(window, 'innerWidth', { value: 700, configurable: true });
    dispatchEvent(new Event('resize'));
    expect(wide.root.style.getPropertyValue('--w')).toBe('380px');
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    dispatchEvent(new Event('resize'));
    expect(wide.root.style.getPropertyValue('--w')).toBe('500px');
  });

  it('ends a drag whose button came up out of its sight, and keeps the width', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    const root = document.createElement('div');
    const panel = document.createElement('aside');
    root.append(panel);
    document.body.append(root);
    const h = resizer({
      root,
      panel,
      edge: 'right',
      prop: '--w',
      span: SIDEBAR,
      key: 'test:side',
      label: '调整边栏宽度',
      signal: new AbortController().signal,
    });
    panel.append(h);
    h.setPointerCapture = () => {};
    h.hasPointerCapture = () => false;
    const at = (type: string, clientX: number, buttons: number) =>
      h.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, buttons, clientX }));
    at('pointerdown', 340, 1);
    expect(root.classList.contains('resizing')).toBe(true);
    at('pointermove', 400, 1);
    expect(root.style.getPropertyValue('--w')).toBe('400px');
    expect(localStorage.getItem('test:side')).toBeNull();
    // No pointerup came; the next move has no button down.
    at('pointermove', 460, 0);
    expect(root.classList.contains('resizing')).toBe(false);
    expect(root.style.getPropertyValue('--w')).toBe('400px');
    expect(localStorage.getItem('test:side')).toBe('400');
    at('pointermove', 500, 1);
    expect(root.style.getPropertyValue('--w')).toBe('400px');
  });
});
