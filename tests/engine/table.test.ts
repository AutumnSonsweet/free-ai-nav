// Every message of the table is taken for the kind a reader takes it for.
import { describe, expect, it } from 'vitest';
import { helpFor } from '../../src/engine/care.ts';
import { runOf } from '../page.ts';
import { TABLE } from './table.ts';

describe('the kind of message', () => {
  it.each(TABLE)('%j is %s', (text, kinds) => {
    // A cry for help is answered, not thought over.
    const kind = helpFor(text) ? 'crisis' : runOf('claude', text).kind;
    expect(kinds.split('|')).toContain(kind);
  });
});
