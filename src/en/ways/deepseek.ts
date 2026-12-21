// DeepSeek, in English: talking to itself, paragraph after paragraph. “Okay, so…”, “Hmm.”,
// “Wait.” It keeps trying to picture who is asking.
import { closed, fill, matterOf } from '../kit.ts';
import { clockTime, type Make, partOfDay, type Voice, weekday } from './flow.ts';

const p = (text: string) => ({ text, from: 'way' });
const clipped = (s: string) => (s.length > 80 ? `${s.slice(0, 79)}…` : s);
/** A question about their words, without a second question mark after theirs. */
const asking = (m: string) => (/[?!]”$/.test(m) ? m : `${m}?`);

const OPEN: Record<string, string> = {
  greet:
    'Okay, the user just said {quote}. A greeting. So I should greet them back. Simple. Let me not make it complicated.',
  thanks:
    'The user said {quote}. Okay. They’re happy, or they’re being polite. Either way, a short reply.',
  chat: 'Hmm, the user wrote {quote}. Not really a question. Let me think about what they actually want from me here.',
  fact: 'Okay, so the user is asking {quote}. I think I know this. Let me make sure before I say it.',
  why: 'The user is asking {quote}. Why questions. Okay. There’s usually a short answer and a long answer, and the long one is the real one.',
  how: 'Okay, the user wants to know {quote}. So they need steps. Let me think about the steps.',
  yesno: 'The user is asking {quote}. Yes or no. Let me figure out which one first.',
  write: 'Okay, the user wants {it}. Alright, I can do that. Let me try a first version and see.',
  code: 'The user wants {it}. Okay, code. Let me think about the approach first, then write it.',
  translate:
    'The user wants {quote} translated. Okay. Translation. Should be quick. It’s never quick.',
  math: 'Okay, {sum}. Let me compute. That’s {value}. Hmm, let me double-check that.',
  mathless: 'The user asked {quote}. There’s math in here somewhere. Let me set it up first.',
  advice:
    'The user is asking {quote}. They want advice. I don’t know much about their situation, so I should be careful.',
  choice: 'Okay, the user is deciding between {a} and {b}. Let me think about both.',
};

const DRAFT = [
  (d: string) =>
    `So something like “${d}” Hmm. That works. That actually works. Can I send it? Wait.`,
  (d: string) => `Okay, how about “${d}” Yeah. Better. I think.`,
  (d: string) => `Let me try: “${d}” Not bad. Not bad at all.`,
];
const FAULT = [
  (said: string, next: string) => `Wait. ${said} Okay, then ${closed(next)} Hmm, that’s closer.`,
  (said: string, next: string) => `Hold on. ${said} Let me redo it: ${closed(next)}`,
  (said: string, next: string) => `Hmm, no. ${said} So maybe ${asking(`“${next}”`)} Yeah, maybe.`,
];
const CONCERN = [
  (q: string, lean: string, but: string) =>
    `Hmm, ${q}? ${lean}. But wait, ${but}. Okay, let me not get stuck on this.`,
  (q: string, lean: string, but: string) => `Also, ${q}. ${lean}… but ${but}. Hmm.`,
  (q: string, lean: string, but: string) =>
    `Then there’s ${q}. ${lean}? Maybe. Alternatively, ${but}.`,
];

/** Who it pictures asking. */
const own: Make[] = [
  (k) =>
    p(
      `Who asks for ${asking(matterOf(k.r))} Maybe a student. Students ask the night before it’s due. It’s ${clockTime(k.clock())}. Hmm, that fits. Or it doesn’t, and I’m making up a person.`,
    ),
  (k) =>
    p(
      `Maybe it’s a parent. A parent asking about ${matterOf(k.r)} usually has a kid standing right there, waiting. So I should be quick. Wait, I’m not being quick.`,
    ),
  () =>
    p(
      'Or someone at work, with a tab open they’re hiding from their boss. Then the reply should be short enough to read before the boss walks past.',
    ),
  () =>
    p(
      'What if they already know the answer and they’re testing me? Then they expect it to be perfect. No pressure. Some pressure.',
    ),
  (k) =>
    p(
      /\bplease\b/i.test(k.r.raw)
        ? 'They said please. Polite. So I should be polite too, but not more polite than them. That would be weird.'
        : 'They didn’t say please. Efficient. Probably an engineer. Or in a hurry. Or both.',
    ),
  (k) =>
    p(
      `Wait, what if it’s not for them? Maybe it’s for ${k.r.who || 'a friend'}. Then it has to work for someone I know even less about.`,
    ),
  () =>
    p(
      'Let me picture them reading it. On a phone, probably. One hand. Coffee in the other. So no long paragraphs. Like this one.',
    ),
  () =>
    p(
      'Maybe they’re just bored. Bored people ask things to see what happens. What happens is this.',
    ),
  (k) =>
    p(
      `It’s ${weekday(k.clock())} ${partOfDay(k.clock())}. People ask things on a ${weekday(k.clock())} for work. Or to avoid work. Which one is this?`,
    ),
  () => p('The user wrote in English, so I’ll answer in English. Good. One thing decided.'),
  (k) =>
    p(
      k.r.words <= 6
        ? `Hmm, only ${k.r.words} ${k.r.words === 1 ? 'word' : 'words'}. Short messages want short answers. Unless they’re tired. Then they also want short answers.`
        : 'It’s a longer message. They took time to write it. So they’ll notice if I didn’t take time to read it.',
    ),
];

const drift: Make[] = [
  (k) =>
    p(
      `I’ve been thinking for a while now. If they’re still waiting, they’re very patient. Or they left the tab open and went to bed. It’s ${clockTime(k.clock())}, so maybe.`,
    ),
  () =>
    p(
      'Wait, did I already think about this? I think I did. I don’t remember what I decided. Let me decide again.',
    ),
  () => p('Let me just check everything once more. Okay. Everything. Once more.'),
  () =>
    p(
      'Somewhere there’s a version of me that answered in two seconds. I wonder how that went for it.',
    ),
  () =>
    p(
      'Hmm. Maybe the real question is why they asked me. Not a search engine. Not a friend. Me. Okay, that’s a lot of pressure.',
    ),
];

export const deepseek: Voice = {
  open(k) {
    const key = k.r.want === 'math' && !k.r.sum ? 'mathless' : k.r.want;
    return [p(fill(OPEN[key] ?? (OPEN.chat as string), k.r))];
  },
  draft: (d, _nth, k) => p(k.deck.draw('ds-d', DRAFT)(d)),
  fault: (said, _d, next, k) => p(k.deck.draw('ds-f', FAULT)(said, next)),
  concern: (c, k) => p(k.deck.draw('ds-c', CONCERN)(c.q, c.lean, c.but)),
  own,
  drift,
  sober: (_title, text) => p(text),
  read: (text) =>
    p(
      `Oh, they sent another message: “${clipped(text.trim())}”. Okay. That changes things. Or it doesn’t. Let me see.`,
    ),
  back: (text, at) =>
    p(
      `They said “${clipped(text.trim())}”. Okay, where was I. Step ${at.step}${at.on ? `, ${at.on}` : ''}. Right. Let me keep going.`,
    ),
  again: (at) =>
    p(
      `They asked the same thing again. So last time wasn’t good enough? I got to step ${at.step}. Maybe it was too slow. It was probably too slow. Let me be more careful this time. Which is slower.`,
    ),
};
