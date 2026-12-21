// Thinking in English, for a message written in English, on any page. It loads apart from the
// Chinese, the first time such a message is sent, so a page that only ever sees Chinese never
// downloads it. Each product's page shows these steps the way it shows its Chinese ones: only the
// words its persona adds of its own (the status line, what goes wrong) are put in English here.
import type { EntryId } from '../data/ids.ts';
import type { Beat, GlitchKind, Run, RunOptions } from '../engine/run.ts';
import type { BaseRender, Persona } from '../personas/common.ts';
import { createEnglishRun } from './run.ts';
import { chatgpt } from './ways/chatgpt.ts';
import { claude } from './ways/claude.ts';
import { claudecode } from './ways/claudecode.ts';
import { deepseek } from './ways/deepseek.ts';
import type { Voice } from './ways/flow.ts';
import { gemini } from './ways/gemini.ts';

const VOICES: Record<EntryId, Voice> = { chatgpt, claude, gemini, deepseek, claudecode };

/** What goes wrong, as each product says it in English. Claude Code's are English already. */
const GLITCH: Partial<Record<EntryId, Record<GlitchKind, string>>> = {
  chatgpt: {
    timeout: 'Network connection lost. Attempting to reconnect…',
    busy: 'Lots of requests right now. Waiting in line…',
    limit: 'Still thinking. This one is taking a while.',
  },
  claude: {
    timeout: 'Connection lost. Retrying…',
    busy: 'Due to unexpected capacity constraints, Claude is unable to respond right now. Retrying shortly.',
    limit: 'This is taking longer than usual. Claude is still working.',
  },
  gemini: {
    timeout: 'Something went wrong. Retrying…',
    busy: 'Waiting for available capacity…',
    limit: 'The research is taking longer than usual. Still working.',
  },
  deepseek: {
    timeout: 'Network error. Retrying…',
    busy: 'The server is busy. Please try again later.',
    limit: 'Still thinking…',
  },
};

/** The status line where a persona writes it in Chinese of its own. */
const STATUS: Partial<Record<EntryId, (title: string) => string>> = {
  chatgpt: (title) => title,
  deepseek: () => 'Thinking...',
};

export const createRun = (id: EntryId, opts: RunOptions): Run =>
  createEnglishRun({ ...opts, voice: VOICES[id] });

/** The persona's renderer, for a run in English. */
export function direct<R extends BaseRender, S>(
  p: Persona<R, S>,
  run: Run,
  text: string,
): (b: Beat) => R {
  const store = p.init(run.seed, text);
  const id = p.id as EntryId;
  return (b) => {
    const r = p.render(b, store);
    const status = b.type === 'thought' ? STATUS[id]?.(b.step.title ?? 'Thinking') : undefined;
    const said = r.glitch && GLITCH[id]?.[r.glitch.kind];
    return {
      ...r,
      ...(status && { status }),
      ...(said && { glitch: { kind: (r.glitch as { kind: GlitchKind }).kind, text: said } }),
    };
  };
}
