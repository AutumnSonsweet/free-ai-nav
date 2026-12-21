// The topics, in no order; a new one is a file and a line here.
import { ai } from './ai.ts';
import { animals } from './animals.ts';
import { art } from './art.ts';
import { asks } from './asks.ts';
import { body } from './body.ts';
import { computer } from './computer.ts';
import { everyday } from './everyday/index.ts';
import { festival } from './festival.ts';
import { food } from './food.ts';
import { history } from './history.ts';
import { home } from './home.ts';
import { life } from './life.ts';
import { love } from './love.ts';
import { money } from './money.ts';
import type { Pack, Topics } from './note.ts';
import { numbers } from './numbers.ts';
import { phone } from './phone.ts';
import { picks } from './picks.ts';
import { plants } from './plants.ts';
import { school } from './school.ts';
import { sea } from './sea.ts';
import { sky } from './sky.ts';
import { sleep } from './sleep.ts';
import { sorts } from './sorts.ts';
import { space } from './space.ts';
import { traffic } from './traffic.ts';
import { travel } from './travel.ts';
import { wear } from './wear.ts';
import { words } from './words.ts';
import { work } from './work.ts';

const packs: Pack[] = [
  sky,
  space,
  sea,
  plants,
  animals,
  food,
  body,
  sleep,
  wear,
  home,
  love,
  life,
  work,
  school,
  money,
  phone,
  computer,
  ai,
  numbers,
  words,
  art,
  history,
  festival,
  travel,
  traffic,
];

/** All that is known. A page is given only what its own way asks for: see own.ts. */
export const TOPICS: Topics = {
  packs,
  everyday: [...picks, ...everyday],
  common: [...sorts, ...asks],
};
