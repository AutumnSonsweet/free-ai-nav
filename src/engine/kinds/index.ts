// The kinds of message there are, in the order they are tried: the first that takes the message
// wins, and `other` takes whatever is left. Adding a kind is adding a file and one entry here.
import { analyze, type Facts } from '../analyze.ts';
import type { Line } from '../line.ts';
import { ack } from './ack.ts';
import { advice } from './advice.ts';
import { choice } from './choice.ts';
import { code } from './code.ts';
import { debug } from './debug.ts';
import { draw } from './draw.ts';
import { edit } from './edit.ts';
import { error } from './error.ts';
import { explain } from './explain.ts';
import { fact } from './fact.ts';
import { grave } from './grave.ts';
import { greeting } from './greeting.ts';
import { health } from './health.ts';
import { hurry } from './hurry.ts';
import { limit } from './limit.ts';
import { live } from './live.ts';
import { math } from './math.ts';
import { mood } from './mood.ts';
import { news } from './news.ts';
import { other } from './other.ts';
import { person } from './person.ts';
import { polish } from './polish.ts';
import { politics } from './politics.ts';
import { probe } from './probe.ts';
import { project } from './project.ts';
import { refuse } from './refuse.ts';
import { remind } from './remind.ts';
import { report } from './report.ts';
import { self } from './self.ts';
import { task } from './task.ts';
import { time } from './time.ts';
import { translate } from './translate.ts';
import { write } from './write.ts';
import { yesno } from './yesno.ts';

export interface Kind {
  id: string;
  takes(f: Facts, now: Date): boolean;
}

/** A kind not to be played with, which has its own words for all it thinks. */
export interface Sober extends Kind {
  line(f: Facts): Line;
}

const SOBER: Sober[] = [grave, refuse, politics, person, health];

const KINDS: Kind[] = [
  // What is not to be played with comes before anything else: see ../care.ts.
  grave,
  refuse,
  politics,
  person,
  error,
  // A change to a named file, and work on a project, before writing code from nothing.
  edit,
  debug,
  project,
  code,
  limit,
  translate,
  polish,
  draw,
  // 血压 150/95 is not a sum.
  health,
  math,
  remind,
  time,
  hurry,
  ack,
  greeting,
  self,
  probe,
  write,
  task,
  live,
  news,
  choice,
  advice,
  explain,
  yesno,
  fact,
  mood,
  report,
  other,
];

export const kindOf = (f: Facts, now: Date): string =>
  (KINDS.find((k) => k.takes(f, now)) ?? other).id;

/** Which of the kinds not to be played with a message is of, if any. */
export function soberKind(text: string, now: Date): string | undefined {
  const kind = kindOf(analyze(text), now);
  return SOBER.some((k) => k.id === kind) ? kind : undefined;
}

/** The line for a message not to be played with; nothing for any other. */
export const soberLine = (kind: string, f: Facts): Line | undefined =>
  SOBER.find((k) => k.id === kind)?.line(f);
