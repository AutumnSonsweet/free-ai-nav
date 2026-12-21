// The terminal on an English page: Claude Code is in English already, so only what this site says
// in its own words changes, and /init asks in English as the real one does.
import type { Persona } from '../../personas/common.ts';
import { T } from './text.ts';

Object.assign(T, {
  placeholder: 'Try "change Hello World in README to lowercase"',
  placeholderShort: 'Try "make Hello World lowercase"',
  unsaved:
    '⚠ Browser storage is unavailable. This conversation won’t be saved and will be lost when you refresh or close the page.',
  keyNames: { up: 'Previous', down: 'Next', slash: 'Commands' },
} satisfies Partial<typeof T>);

/** What /init sends, as Claude Code's own /init asks it. */
const INIT = 'Please analyze this codebase and create a CLAUDE.md file';

export const persona: Partial<Persona<never>> = {
  expand: (text) => (text.trim() === '/init' ? INIT : text),
};
