// A note for every question of a kind, whatever it is about.
import type { Want } from '../../ways/read.ts';
import { type Hook, note, type Use, type Uses } from '../note.ts';

const of =
  (want: Want[], mood?: 'good' | 'bad' | 'plain') =>
  <A extends Use>(as: A, what: Uses[A] & Partial<Hook>) =>
    note(as, what.on ?? /[\s\S]/, mood ? { ...what, want, mood } : { ...what, want });

export const pick = of(['pick']);
export const versus = of(['versus']);
export const yes = of(['is']);
export const should = of(['should']);
export const how = of(['how']);
export const why = of(['why']);
export const what = of(['what', 'fact']);
export const fact = of(['fact']);
export const write = of(['write']);
export const bad = of(['tell'], 'bad');
export const good = of(['tell'], 'good');
export const tell = of(['tell']);
export const hi = of(['greet', 'noise']);
