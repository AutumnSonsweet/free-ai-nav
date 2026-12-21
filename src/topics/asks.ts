// What can be said from the kind of question alone, for a message with no word any topic knows.
import { choose } from './asks/choose.ts';
import { know } from './asks/know.ts';
import { say } from './asks/say.ts';
import type { Note } from './note.ts';

export const asks: Note[] = [...choose, ...know, ...say];
