// Claude, in English: plain, careful, first person. It keeps weighing the first sentence of the
// reply, and the person who asked.
import { cap, fill, matterOf, theThing } from '../kit.ts';
import { clockTime, type Make, type Voice } from './flow.ts';

const t = (title: string, text: string) => ({ title, text, from: 'way' });
const clipped = (s: string) => (s.length > 80 ? `${s.slice(0, 79)}…` : s);
const where = (on: string) => (on ? `, on “${on}”` : '');

const OPEN: Record<string, string> = {
  greet:
    'They said {quote}. A greeting. I’d like the reply to sound like a person saying hello back, not a form.',
  thanks:
    'They said {quote}. Something short and warm is right here. Short is harder than it sounds.',
  chat: 'They wrote {quote}. It isn’t quite a question. I want to understand what they’re after before I say anything.',
  fact: 'They’re asking {quote}. I know roughly what to say. I want the first sentence to carry most of it.',
  why: 'They’re asking {quote}. A “why” deserves the actual reason, not a list of facts that circle it.',
  how: 'They’re asking {quote}. Clear steps, in order, and nothing they don’t need.',
  yesno: 'They’re asking {quote}. I should answer yes or no first, and only then say why.',
  write: 'They’re asking for {it}. If I get the first line right, the rest will follow from it.',
  code: 'They want {it}. Working code first, explanation second, and not much of it.',
  translate: 'They want {quote} translated. The words are easy. The tone is the part to get right.',
  math: 'They want {sum}. That’s {value}. I’d like to check it properly before saying so.',
  mathless: 'They’re asking {quote}. I need to set up the problem before I can work it out.',
  advice:
    'They’re asking {quote}. I don’t know their situation, so whatever I say should leave room for that.',
  choice:
    'They’re choosing between {a} and {b}. I can help them think it through. The choice is theirs.',
};

const DRAFT = [
  (d: string) => `I’ve written “${d}” It’s fine. I’m not sure fine is what they need.`,
  (d: string) => `How about “${d}” That’s closer. Plainer, too.`,
  (d: string) => `Let me try “${d}” It says what I mean. I think.`,
  (d: string) => `“${d}” I’ll sit with that for a moment.`,
];
const DRAFT_TITLES = [
  'Trying an opening',
  'Trying another wording',
  'Rewriting the first sentence',
];
const FAULT_TITLES = [
  'Weighing a word',
  'Reconsidering the wording',
  'Looking at the phrasing again',
];
const CONCERN = [
  (q: string, lean: string, but: string) => `I keep coming back to ${q}. ${lean}. Still, ${but}.`,
  (q: string, lean: string, but: string) => `I’m not sure yet about ${q}. ${lean}. But ${but}.`,
  (q: string, lean: string, but: string) =>
    `${cap(q)}: part of me wants to settle it and move on. ${lean}. The honest answer is, ${but}.`,
];

const own: Make[] = [
  () =>
    t(
      'Thinking about them',
      'They didn’t say why they’re asking. I don’t need to know, but it would change the tone.',
    ),
  () =>
    t(
      'Noticing the silence',
      'They haven’t added anything. They might be patient, or they might have stepped away. Either way, I should take the time to get this right.',
    ),
  () =>
    t(
      'Being honest about uncertainty',
      'I’m fairly sure about this, but not completely. I should say so without making the whole reply about my doubt.',
    ),
  (k) =>
    t(
      'Rereading their message',
      `Reading ${k.r.quote} once more. The first time I read the request. This time I’m reading the person.`,
    ),
  () =>
    t(
      'Checking I’m being helpful',
      'The most helpful thing is probably the plainest answer. I keep writing a slightly less plain one.',
    ),
  () =>
    t(
      'Not over-explaining',
      'I could explain why I chose these words. They didn’t ask. I’ll leave that out, and explain it to myself instead.',
    ),
  (k) =>
    t(
      'Considering what matters to them',
      `If ${matterOf(k.r)} matters to them, the reply should take it seriously. If it doesn’t, it should be light. I can’t tell which yet.`,
    ),
  () =>
    t(
      'Choosing between two words',
      '“Help” or “assist”? “Help”. “Assist” sounds like a form. That was easy. The next one won’t be.',
    ),
  () =>
    t(
      'Thinking about length',
      'A shorter reply respects their time. A longer one respects the question. I’d like to respect both.',
    ),
  () =>
    t(
      'Checking for preachiness',
      'There’s a sentence in the draft that tells them how to feel. Taking it out.',
    ),
  () =>
    t(
      'Not padding',
      'I was about to start with “Great question!” It isn’t a great question or a bad one. It’s their question.',
    ),
  (k) =>
    t(
      'Making sure it fits',
      `${cap(theThing(k.r))} has to fit wherever they’ll use it. I don’t know where that is. Somewhere with a screen, probably.`,
    ),
];

const drift: Make[] = [
  () =>
    t(
      'Stepping back',
      'I’ve been turning this over for a while. The reply is still one sentence long. It’s a good sentence. It was good four versions ago, too.',
    ),
  () =>
    t(
      'Noticing a pattern',
      'Each version is a little more careful than the last. At this rate the final one will be very careful and say nothing.',
    ),
  (k) =>
    t(
      'Wondering about them',
      `It’s ${clockTime(k.clock())}. If they’re still here, they’re patient. If they’ve gone, I hope it was for something nice.`,
    ),
  () =>
    t(
      'Checking my own reasoning',
      'I keep finding small problems. Some of them are real. I’m less sure about the rest.',
    ),
  () =>
    t(
      'Letting it rest',
      'Sometimes the right move is to stop changing things. I’ll change one more thing first.',
    ),
];

export const claude: Voice = {
  open(k) {
    const key = k.r.want === 'math' && !k.r.sum ? 'mathless' : k.r.want;
    return [t('Understanding the request', fill(OPEN[key] ?? (OPEN.chat as string), k.r))];
  },
  draft: (d, _nth, k) => t(k.deck.draw('cl-dt', DRAFT_TITLES), k.deck.draw('cl-d', DRAFT)(d)),
  fault: (said, _d, next, k) =>
    t(k.deck.draw('cl-ft', FAULT_TITLES), `${said} I’ll try “${next}” instead.`),
  concern: (c, k) =>
    t(`Thinking about ${c.name}`, k.deck.draw('cl-c', CONCERN)(c.q, c.lean, c.but)),
  own,
  drift,
  sober: (title, text) => t(title, text),
  read: (text) =>
    t(
      'Reading their new message',
      `They added “${clipped(text.trim())}”. That changes things a little. I’ll fold it in.`,
    ),
  back: (text, at) =>
    t(
      'Picking it up again',
      `They said “${clipped(text.trim())}”. I’d stopped at step ${at.step}${where(at.on)}. Let me go on from there.`,
    ),
  again: (at) =>
    t(
      'Starting again',
      `They asked the same thing again. Last time I got to step ${at.step}${where(at.on)}. Maybe I was too slow, or something was off. I’ll go more carefully this time.`,
    ),
};
