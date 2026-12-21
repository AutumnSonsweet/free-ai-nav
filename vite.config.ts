import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { isEntryId } from './src/data/ids.ts';
import { topicsModule } from './src/topics/own.ts';

/**
 * What the built pages may load: their own scripts, styles and images, and nothing else. The
 * site sends no requests of its own (`connect-src 'none'`) and has no forms that post anywhere.
 * The dev server injects inline scripts and styles, so it goes without.
 */
const CONTENT_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function contentPolicy(): Plugin {
  return {
    name: 'free-ai-nav-csp',
    transformIndexHtml: {
      order: 'pre',
      handler: (html, { server }) =>
        html.replace(
          '<!--csp-->',
          server ? '' : `<meta http-equiv="Content-Security-Policy" content="${CONTENT_POLICY}" />`,
        ),
    },
  };
}

/** The licences of what the pages are made with go along with them, as those licences ask. */
function notices(): Plugin {
  const fileName = 'THIRD_PARTY_NOTICES.md';
  return {
    name: 'free-ai-nav-notices',
    apply: 'build',
    generateBundle() {
      const source = readFileSync(resolve(import.meta.dirname, fileName), 'utf8');
      this.emitFile({ type: 'asset', fileName, source });
    },
  };
}

/** What each page knows, as a module of its own: see src/topics/own.ts. */
function topics(): Plugin {
  const prefix = 'virtual:topics/';
  return {
    name: 'free-ai-nav-topics',
    resolveId: (id) => (id.startsWith(prefix) ? `\0${id}` : undefined),
    load(id) {
      const entry = id.slice(prefix.length + 1);
      return id.startsWith(`\0${prefix}`) && isEntryId(entry) ? topicsModule(entry) : undefined;
    },
  };
}

/** The port for `npm run dev` and `npm run preview`. */
export const DEV_PORT = 5190;

export default defineConfig({
  // Relative, so the built site works from any folder or path.
  base: './',
  appType: 'mpa',
  plugins: [contentPolicy(), notices(), topics()],
  build: {
    target: ['es2022', 'safari16', 'chrome100', 'firefox115', 'edge100'],
    cssTarget: ['safari16', 'chrome100', 'firefox115', 'edge100'],
    // The polyfill would fetch() modules, which the content policy forbids.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        chat: resolve(import.meta.dirname, 'chat.html'),
        'en/home': resolve(import.meta.dirname, 'en/index.html'),
        'en/chat': resolve(import.meta.dirname, 'en/chat.html'),
      },
    },
  },
  server: { port: DEV_PORT, strictPort: true },
  preview: { port: DEV_PORT, strictPort: true },
});
