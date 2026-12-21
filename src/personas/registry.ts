// All five at once, for what goes through them all; a page loads only its own.
import { ENTRY_IDS, type EntryId } from '../data/ids.ts';
import type { Mind } from '../engine/run.ts';
import { ownTopics } from '../topics/own.ts';
import { chatgpt as chatgptWay } from '../ways/chatgpt/index.ts';
import { claude as claudeWay } from '../ways/claude/index.ts';
import { claudecode as claudecodeWay } from '../ways/claudecode/index.ts';
import { deepseek as deepseekWay } from '../ways/deepseek/index.ts';
import { gemini as geminiWay } from '../ways/gemini/index.ts';
import { chatgpt } from './chatgpt.ts';
import { claude } from './claude.ts';
import { claudecode } from './claudecode.ts';
import { deepseek } from './deepseek.ts';
import { gemini } from './gemini.ts';

export const PERSONAS = { chatgpt, claude, gemini, deepseek, claudecode } satisfies Record<
  EntryId,
  unknown
>;

const WAYS = {
  chatgpt: chatgptWay,
  claude: claudeWay,
  gemini: geminiWay,
  deepseek: deepseekWay,
  claudecode: claudecodeWay,
};

export const mindOf = (id: EntryId): Mind => ({
  way: WAYS[id],
  topics: ownTopics(id),
  turn: ENTRY_IDS.indexOf(id),
});
