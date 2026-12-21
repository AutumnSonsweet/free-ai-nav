// Any message no other kind takes.
import type { Kind } from './index.ts';

export const other: Kind = { id: 'other', takes: () => true };
