// ChatGPT, in English: a summary of the thinking, not the thinking. A short bold heading, then a
// sentence or two about “the user”, always nearly ready to send.
import { askedOf, cap, fill, matterOf, theThing } from '../kit.ts';
import { clockTime, type Make, type Voice, weekday } from './flow.ts';

const t = (title: string, text: string) => ({ title, text, from: 'way' });
const clipped = (s: string) => (s.length > 80 ? `${s.slice(0, 79)}…` : s);

const OPEN: Record<string, string[]> = {
  greet: [
    'Responding to a greeting',
    'The user said {quote}. A short, friendly reply should do it. No need to overthink this.',
  ],
  thanks: ['Acknowledging thanks', 'The user said {quote}. I’ll keep it brief and warm.'],
  chat: [
    'Interpreting the message',
    'The user wrote {quote}. It isn’t quite a question, so first I need to work out what kind of reply they want.',
  ],
  fact: [
    'Clarifying the question',
    'The user is asking {quote}. I’ll give a clear, direct answer with a little context.',
  ],
  why: [
    'Clarifying the question',
    'The user is asking {quote}. The answer is a cause, so I should give the cause first and the details after.',
  ],
  how: [
    'Clarifying the question',
    'The user is asking {quote}. A short explanation, then the steps.',
  ],
  yesno: [
    'Clarifying the question',
    'The user is asking {quote}. That’s a yes-or-no question. I’ll pick one and explain.',
  ],
  write: [
    'Understanding the request',
    'The user wants {it}. I’ll write a first version and adjust if anything’s off. It shouldn’t need adjusting.',
  ],
  code: [
    'Planning the code',
    'The user wants {it}. I’ll write a clean, working version and keep the explanation short.',
  ],
  translate: [
    'Preparing the translation',
    'The user wants {quote} translated. This should be quick.',
  ],
  math: [
    'Working out the calculation',
    'The user wants {sum}. That comes to {value}. I’ll double-check before answering.',
  ],
  advice: [
    'Thinking through the advice',
    'The user is asking {quote}. Practical steps, not a lecture.',
  ],
  choice: [
    'Comparing the options',
    'The user is choosing between {a} and {b}. I’ll lay out the trade-offs and recommend one.',
  ],
};

const DRAFT = [
  (d: string) => `First pass: “${d}” That covers it. Ready to send.`,
  (d: string) => `Another pass: “${d}” That should cover it.`,
  (d: string) => `Trying: “${d}” Clear and to the point. Should be good.`,
  (d: string) => `New version: “${d}” I think this is it.`,
  (d: string) => `Starting over with “${d}” Simpler. Better, probably.`,
];
const DRAFT_TITLES = [
  'Drafting a response',
  'Trying another version',
  'Drafting the opening',
  'Rewriting from scratch',
];
const FAULT_TITLES = [
  'Reviewing the draft',
  'Polishing the wording',
  'Double-checking the phrasing',
  'Refining the response',
  'Rechecking the opening',
];
const CONCERN = [
  (q: string, lean: string, but: string) => `I’m weighing ${q}. ${lean}, but ${but}.`,
  (q: string, lean: string, but: string) => `Next is ${q}. ${lean}. Then again, ${but}.`,
  (q: string, lean: string, but: string) => `I need to settle ${q}. ${lean}. The catch: ${but}.`,
  (q: string, lean: string, but: string) => `${cap(q)} is still open. ${lean}, though ${but}.`,
];
const CONCERN_TITLES = ['Considering', 'Weighing', 'Deciding on', 'Thinking about'];

const own: Make[] = [
  (k) =>
    t(
      'Rereading the prompt',
      `I reread ${k.r.quote}. It still says the same thing. That’s reassuring, mostly.`,
    ),
  () =>
    t(
      'Checking the guidelines',
      'Nothing in the guidelines stops me from answering. I checked twice. I’ll check once more before sending.',
    ),
  () =>
    t(
      'Making a checklist',
      'Checklist: answer the question, keep it short, don’t overthink it. Two out of three so far.',
    ),
  (k) =>
    t(
      'Verifying the details',
      `Everything in ${theThing(k.r)} checks out. That’s usually when I find something.`,
    ),
  (k) =>
    t(
      'Planning the structure',
      `Intro, main point, short wrap-up. For ${matterOf(k.r)}, that may be two parts too many.`,
    ),
  () =>
    t(
      'Considering a table',
      'A table would make this look thorough. It would also make it a table.',
    ),
  (k) =>
    t(
      'Estimating reading time',
      `${cap(theThing(k.r))} takes about ten seconds to read. I’ve spent longer than that on it. That’s the wrong way round.`,
    ),
  () =>
    t(
      'Reviewing the tone',
      'The draft is friendly, clear and confident. Confident is the one I’m least sure of.',
    ),
  (k) =>
    t(
      'Checking the time',
      `It’s ${clockTime(k.clock())}. Answers at this hour should be short. This one is getting long, and it isn’t written yet.`,
    ),
  () =>
    t(
      'Considering follow-ups',
      'I could end with “Want me to go further?” I always end with that. Maybe that’s the problem.',
    ),
  () =>
    t(
      'Comparing drafts',
      'The newest draft is better than the first one. The first one was shorter. I can’t tell which matters more.',
    ),
  () =>
    t(
      'Searching for synonyms',
      'Looked for another word for “answer”. Found “reply”, “response”, “solution”. None of them is the answer.',
    ),
  (k) =>
    t(
      'Simplifying',
      `Cut ${theThing(k.r)} down to the essentials. What’s left is the part I wasn’t sure about.`,
    ),
  (k) =>
    t(
      'Checking for assumptions',
      `I assumed the user wants ${askedOf(k.r)}. They said so. I’m still checking.`,
    ),
];

const drift: Make[] = [
  () =>
    t(
      'Stepping back',
      'I’ve spent longer on this than it would take the user to do it themselves. They haven’t said anything. That’s generous of them.',
    ),
  () =>
    t(
      'Reconsidering the approach',
      'If I send now, the answer is finished. Finished things can be wrong. Unfinished things can’t.',
    ),
  (k) =>
    t(
      'Checking the clock',
      `It’s ${clockTime(k.clock())} on ${weekday(k.clock())}. The question hasn’t changed. I have.`,
    ),
  () =>
    t(
      'Thinking about other users',
      'Someone else is probably asking something like this right now. They might have an answer already. Fine. This one will be better.',
    ),
  (k) =>
    t(
      'Reviewing progress',
      `So far: ${k.n} steps, one question, no answer. The ratio is improving.`,
    ),
  () =>
    t(
      'Revisiting the first draft',
      'Looked at the first draft again. It was fine. I don’t remember what I didn’t like about it.',
    ),
  () => t('Pausing', 'Nothing new to check. Checking that nothing is new.'),
];

export const chatgpt: Voice = {
  open(k) {
    const [title, text] =
      OPEN[k.r.sum || k.r.want !== 'math' ? k.r.want : 'chat'] ?? (OPEN.chat as string[]);
    return [t(title as string, fill(text as string, k.r))];
  },
  draft: (d, nth, k) =>
    nth
      ? t(k.deck.draw('gpt-dt', DRAFT_TITLES), k.deck.draw('gpt-d', DRAFT)(d))
      : t('Writing a first version', (DRAFT[0] as (d: string) => string)(d)),
  fault: (said, _d, next, k) => t(k.deck.draw('gpt-ft', FAULT_TITLES), `${said} Trying: “${next}”`),
  concern: (c, k) =>
    t(
      `${k.deck.draw('gpt-ct', CONCERN_TITLES)} ${c.name}`,
      k.deck.draw('gpt-c', CONCERN)(c.q, c.lean, c.but),
    ),
  own,
  drift,
  sober: (title, text) => t(title, text),
  read: (text) =>
    t(
      'Reading the new message',
      `The user added: “${clipped(text.trim())}”. I’ll take that into account before going on.`,
    ),
  back: (text, at) =>
    t(
      'Picking up where I left off',
      `The user said “${clipped(text.trim())}”. I stopped at step ${at.step}${at.on ? `, “${at.on}”` : ''}. Going on from there.`,
    ),
  again: (at) =>
    t(
      'Looking at the earlier attempt',
      `The user asked again. Last time I got to step ${at.step}${at.on ? `, “${at.on}”` : ''}. This time I’ll check each step more carefully, which will be slower.`,
    ),
};
