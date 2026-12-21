// What there is to think about, the same for all five: what a message of each sort leaves open,
// the first lines of replies it starts to write, what it then finds wrong with them, and the plain
// lines for a matter not to be played with. Each way puts these in its own words.
import type { Rng } from '../engine/random.ts';
import { fill, fits, wordIn } from './kit.ts';
import type { Reading, Sober, Want } from './read.ts';

/** Something left open: its name for a heading, what is weighed, which way it leans, and the catch. */
export interface Concern {
  name: string;
  q: string;
  lean: string;
  but: string;
}

type Raw = [name: string, q: string, lean: string, but: string];

const ANY: Raw[] = [
  [
    'the length',
    'how long {the} should be',
    'shorter is usually kinder',
    'too short and it looks like I didn’t try',
  ],
  [
    'the tone',
    'whether to sound warm or businesslike',
    'warm is safer',
    'warm, from a stranger, can be a bit much',
  ],
  [
    'what they already know',
    'how much they already know about {topic}',
    'assume a little',
    'a little is the amount that annoys experts and beginners alike',
  ],
  [
    'the first sentence',
    'how to open',
    'the first sentence should do the work',
    'it keeps wanting to clear its throat first',
  ],
  [
    'the format',
    'whether to use a list or plain paragraphs',
    'paragraphs sound more like a person',
    'a list is easier to skim',
  ],
  ['the reader', 'who is going to read {the}', 'probably just them', 'they might forward it'],
  [
    'what they left out',
    'what {quote} doesn’t say',
    'what’s left out usually doesn’t matter',
    '“usually” is doing a lot of work there',
  ],
  [
    'the deadline',
    'whether they need this right now',
    'nothing in the message says it’s urgent',
    'nobody writes “urgent” when it really is',
  ],
  [
    'the level of detail',
    'how much detail to put in',
    'enough to be useful',
    'I don’t know what enough is, for them',
  ],
  [
    'headings',
    'whether {the} needs headings',
    'not at this size',
    'headings would make it look more finished than it is',
  ],
  ['the ending', 'how to end', 'stop when the content stops', 'a bare ending can read as abrupt'],
  [
    'a question back',
    'whether to ask them something at the end',
    'one question is polite',
    'a question can look like stalling',
  ],
  [
    'my reading of it',
    'whether I read {quote} the way they meant it',
    'the plain reading is probably right',
    '“probably” is not “certainly”',
  ],
  [
    'the example',
    'whether one example is enough',
    'one clear example beats three',
    'one example makes it look like there’s only one case',
  ],
  [
    'the caveats',
    'how many caveats to add',
    'one, at the end',
    'the caveat keeps trying to move to the front',
  ],
  [
    'contractions',
    'whether to write “do not” or “don’t”',
    'the short one sounds like a person',
    '“do not” sounds like a sign on a door',
  ],
];

const SETS: Record<string, Raw[]> = {
  talk: [
    [
      'the greeting',
      'whether to greet them back the same way',
      'match their tone',
      'their tone was one word long',
    ],
    [
      'what they want',
      'whether {quote} is the whole message',
      'sometimes hello is all it is',
      'sometimes a question is on its way',
    ],
    [
      'how cheerful to be',
      'how much energy to bring',
      'a little cheerful',
      'a little cheerful is how a receptionist sounds',
    ],
    [
      'the exclamation mark',
      'whether to write “Hi!” or “Hi.”',
      '“Hi!” is friendlier',
      '“Hi.” sounds like I’m busy',
    ],
    ['their name', 'whether to use their name', 'names make it warmer', 'I don’t know their name'],
    [
      'small talk',
      'whether to ask how they are',
      'it’s polite',
      'then they have to answer, and that’s work',
    ],
    [
      'the follow-up',
      'what to offer if they have nothing in mind',
      'a few ideas',
      'a list of ideas is a lot to hand someone who said hi',
    ],
    [
      'waiting',
      'whether to wait until they say more',
      'replying is the job',
      'a reply that only says “Yes?” feels cold',
    ],
  ],
  know: [
    [
      'the short answer',
      'whether {it} has a one-line answer',
      'it usually does',
      'the one-line answer is where the mistakes live',
    ],
    [
      'where this comes from',
      'where my understanding of {it} comes from',
      'it’s well established',
      'well-established things get revised too',
    ],
    [
      'the exceptions',
      'how many exceptions to mention',
      'just the main one',
      'the main one has an exception of its own',
    ],
    [
      'the terms',
      'which terms need defining',
      'define the first one',
      'defining it takes two more terms',
    ],
    [
      'the history',
      'whether the history of {it} belongs here',
      'they didn’t ask for it',
      'it explains half the answer',
    ],
    [
      'what’s changed',
      'whether anything about {it} has changed recently',
      'probably not',
      'I can’t check that from here',
    ],
    [
      'the register',
      'whether to explain it like a textbook or like a friend',
      'like a friend',
      'friends are often wrong',
    ],
    [
      '“it depends”',
      'whether the honest answer is “it depends”',
      'it often is',
      'nobody enjoys reading “it depends”',
    ],
  ],
  write: [
    [
      'the angle',
      'what angle to take on {it}',
      'the obvious one',
      'the obvious one has been done a lot',
    ],
    [
      'the voice',
      'whose voice {the} should be in',
      'theirs, since they’ll use it',
      'I don’t know how they sound',
    ],
    [
      'the title',
      'whether {the} needs a title',
      'a title helps',
      'a title is a promise the rest has to keep',
    ],
    [
      'the first line',
      'what the first line should be',
      'something concrete',
      'concrete things keep turning into weather',
    ],
    [
      'the length',
      'how long {the} should be',
      'they didn’t say, so short',
      'short is also a choice they didn’t make',
    ],
    [
      'clichés',
      'whether there’s a cliché in it',
      'there is one',
      'taking it out left a hole the exact shape of the cliché',
    ],
    ['who it’s for', 'who {the} is for', '{who}, going by the message', 'I’ve never met {who}'],
    [
      'who it’s for',
      'who {the} is for',
      'whoever asked',
      'they might be writing it for someone else',
    ],
    [
      'the rhyme',
      'whether it should rhyme',
      'people expect it to',
      'rhyming makes everything sound like a birthday card',
    ],
  ],
  code: [
    [
      'the language',
      'which language they want',
      '{lang}, since they said so',
      'they didn’t say which version of {lang}',
    ],
    [
      'the language',
      'which language they want',
      'Python is the safe guess',
      'if they’re in a Java class, Python is no help',
    ],
    [
      'the empty case',
      'what happens with empty input',
      'return early',
      'returning early sometimes hides the real bug',
    ],
    ['naming', 'what to call the main function', '“solve” is honest', '“solve” promises a lot'],
    [
      'tests',
      'whether to include a test',
      'one test, at least',
      'a test that passes first time makes me suspect the test',
    ],
    [
      'comments',
      'how many comments to add',
      'one per tricky line',
      'every line looks tricky after a while',
    ],
    [
      'dependencies',
      'whether to pull in a library',
      'the standard library is enough',
      'someone has surely done this better in a package',
    ],
    ['performance', 'whether speed matters here', 'not at this size', 'I don’t know the size'],
    ['indentation', 'tabs or spaces', 'spaces', 'this is not the hill I planned to stand on today'],
    ['errors', 'what to do when it fails', 'raise a clear error', 'clear to whom'],
  ],
  translate: [
    [
      'the register',
      'whether to keep it formal or casual',
      'match the original',
      'the original is casual in a way that doesn’t travel',
    ],
    [
      'the target',
      'which {lang} they mean',
      'the standard one',
      '{lang} is spoken differently in different places',
    ],
    [
      'the target',
      'which language they want it in',
      'English, probably',
      'they wrote in English, which makes that a strange guess',
    ],
    [
      'idioms',
      'whether there’s an idiom in it',
      'maybe one',
      'an idiom translated word for word reads like a fortune cookie',
    ],
    [
      'word order',
      'what to do with the word order',
      'follow the target language',
      'then the emphasis moves',
    ],
    [
      'the literal meaning',
      'whether to show the literal meaning too',
      'yes, in brackets',
      'brackets make it look like homework',
    ],
    [
      'punctuation',
      'whether the punctuation changes',
      'some languages space it differently',
      'nobody notices until it’s wrong',
    ],
    ['names', 'whether names get translated', 'no', 'sometimes yes'],
  ],
  math: [
    [
      'the order of operations',
      'whether {sum} has a trap in it',
      'no trap',
      'people share sums like this precisely because there is one',
    ],
    [
      'the working',
      'whether to show the working',
      'yes, briefly',
      'the working is longer than the answer',
    ],
    [
      'rounding',
      'whether to round',
      'only if it isn’t whole',
      'rounding is a small lie everyone agrees to',
    ],
    [
      'units',
      'what units this is in',
      'none were given',
      'none given usually means they’re in someone’s head',
    ],
    [
      'a second method',
      'whether to check {value} another way',
      'yes',
      'if the second way disagrees, I need a third',
    ],
    [
      'the number format',
      'whether to write it with commas',
      'commas for thousands',
      'some countries put dots there',
    ],
    [
      'what they need',
      'whether they want the answer or to understand it',
      'the answer',
      'they might be checking homework',
    ],
    [
      'mental math',
      'whether they could have done this in their head',
      'possibly',
      'that’s not my business',
    ],
  ],
  decide: [
    [
      'their situation',
      'what their situation actually is',
      'the usual one',
      'nobody’s situation is the usual one',
    ],
    [
      'the options',
      'whether there are more than two options',
      'there usually are',
      'they asked about two',
    ],
    ['the risk', 'what could go wrong', 'not much', 'saying “not much” is how things go wrong'],
    [
      'the first step',
      'what the smallest first step is',
      'something they can do today',
      'today is nearly over',
    ],
    [
      'what they want',
      'whether they want advice or permission',
      'advice',
      'permission is often what people want',
    ],
    ['the cost', 'what it costs them', 'some time', 'I don’t know what their time is worth'],
    [
      '{a} or {b}',
      'how {a} and {b} compare',
      '{a} is the safer pick',
      '{b} is the one they’ll wonder about later',
    ],
    [
      'regret',
      'which choice they’d regret less',
      'the one they act on',
      'that sounds like a poster',
    ],
  ],
};

const SET_OF: Record<Want, string> = {
  greet: 'talk',
  thanks: 'talk',
  chat: 'talk',
  fact: 'know',
  why: 'know',
  how: 'know',
  yesno: 'know',
  write: 'write',
  code: 'code',
  translate: 'translate',
  math: 'math',
  advice: 'decide',
  choice: 'decide',
};

/** What rhymes, or might. */
const VERSE = /poem|verse|song|haiku|limerick|lyric|rap|sonnet|jingle/;

/** What a message of this sort leaves open, the sort’s own first, with every token filled. */
export function concernsOf(r: Reading): Concern[] {
  const own = (SETS[SET_OF[r.want]] ?? []).filter(
    (c) => c.every((s) => fits(s, r)) && (c[0] !== 'the rhyme' || VERSE.test(r.thing)),
  );
  // Of two with one name, the one that can say more.
  const named = own.filter((c, i) => own.findIndex((d) => d[0] === c[0]) === i);
  const any = ANY.filter((c) => c.every((s) => fits(s, r)) && !named.some((d) => d[0] === c[0]));
  return [...named, ...any].map(([name, q, lean, but]) => ({
    name: fill(name, r, false),
    q: fill(q, r, false),
    lean: fill(lean, r),
    but: fill(but, r, false),
  }));
}

const POEM = /^(?:poem|haiku|limerick|sonnet|song|lyrics|rap)$/;
const MAIL =
  /^(?:email|e-mail|letter|message|text|cover letter|thank-you note|thank you note|love letter|apology|invitation|announcement)$/;
const TALE = /^(?:story|short story|joke|riddle|script)$/;
const SAID = /^(?:speech|toast)$/;
const SHORT = /^(?:caption|bio|tweet|post|slogan|tagline|title|name|names)$/;

const DRAFTS: Record<string, string[]> = {
  poem: [
    '{topic} came by without knocking. I went to the door. There was only morning.',
    'I wrote {topic} on a page. The page got heavier. I wrote it again and it got lighter.',
    '{topic}, slow down. I haven’t worked out what to say about you yet.',
    'The window is small. {topic} came in through it, a corner at a time.',
    'Last year, {topic}. This year, {topic} again. I remember last year. Last year doesn’t remember me.',
    'Nobody asked {topic} to stay. The light didn’t ask either.',
  ],
  verse: [
    'It came by without knocking. I went to the door. There was only morning.',
    'I wrote it on a page. The page got heavier. I wrote it again and it got lighter.',
    'Slow down. I haven’t worked out what to say about you yet.',
    'The window is small. What comes through it comes a corner at a time.',
  ],
  mail: [
    'Hi, I hope this finds you well.',
    'Quick note about {topic}.',
    'Just following up on my last message.',
    'Thanks for getting back to me so quickly.',
    'I wanted to reach out about {topic}.',
    'Apologies for the delay in getting back to you.',
  ],
  tale: [
    'Nobody in town talked about {topic}, which is how everyone knew.',
    'It started, like most things, on a Tuesday.',
    'The first thing you should know about {topic} is that nobody planned any of it.',
    'Once there was a door that only opened from the outside.',
    'By the time anyone noticed, it had been there for years.',
  ],
  said: [
    'I’ll keep this short, which is what everyone says before they don’t.',
    'Thank you all for coming. I know some of you had a choice.',
    'When I was asked to say a few words, I panicked, and then I wrote these.',
    'Raise your glass, if you have one, and if you don’t, raise your hand.',
  ],
  short: [
    '{topic}, but make it simple.',
    'Less waiting. More of everything else.',
    'Came for one thing. Stayed for the snacks.',
    'Some days need {topic}. Most days, actually.',
    'Open early. Worth the walk.',
  ],
  write: [
    'Here’s a first draft.',
    'Here’s a version you can use as is.',
    'Something like this:',
    'Here’s a short version, and a longer one if you need it.',
    'Here’s one way to put it.',
  ],
  greet: [
    'Hi! How can I help today?',
    'Hello. What’s on your mind?',
    'Hey there. What can I do for you?',
    'Hi. Good to see you.',
    'Hello! Ask me anything.',
    'Hey. What are we working on today?',
  ],
  thanks: [
    'You’re welcome!',
    'Glad that helped.',
    'Anytime.',
    'No problem at all.',
    'Happy to help.',
  ],
  chat: [
    'I hear you.',
    'Tell me a bit more?',
    'Got it. Where do you want to start?',
    'Fair enough. What would help most right now?',
    'Okay. Say more?',
  ],
  know: [
    'Short answer: it depends.',
    'Good question. The short version is this.',
    'Questions about {topic} sound simpler than they are.',
    'Here’s what’s generally understood about {topic}.',
    'It comes down to two things.',
    'There are three parts to this.',
    'People ask this a lot, and the answer surprises them.',
  ],
  yesno: [
    'Yes, mostly.',
    'No, not usually.',
    'Yes, with one exception.',
    'Mostly no, but it depends.',
  ],
  code: [
    'Here’s a simple version:',
    'Here’s a {lang} version:',
    'You can do this in a few lines.',
    'First, a quick note on the approach.',
    'def solve(data):',
    'function solve(input) {',
    '# TODO: handle the empty case',
  ],
  translate: [
    'Here’s the translation:',
    'In {lang}, you’d say it like this:',
    'Literally it means one thing, but nobody says it that way.',
    'There are two ways to put this, formal and casual.',
  ],
  math: [
    '{sum} = {value}.',
    'The answer is {value}.',
    'It’s {value}. Here’s the working.',
    '{value}.',
  ],
  advice: [
    'Start small.',
    'Honestly, it depends on you, but here’s what I’d do.',
    'Three things help most here.',
    'First, don’t panic.',
    'The short answer: try it for a week.',
  ],
  choice: [
    'Go with {a}.',
    'Go with {b}.',
    'It depends on what you value most.',
    'Both are fine. Here’s how to choose.',
  ],
};

function draftKey(r: Reading): string[] {
  const t = r.thing;
  if (r.want === 'write' || (r.want === 'chat' && t))
    return POEM.test(t)
      ? ['poem', 'verse']
      : MAIL.test(t)
        ? ['mail', 'write']
        : TALE.test(t)
          ? ['tale', 'write']
          : SAID.test(t)
            ? ['said', 'write']
            : SHORT.test(t)
              ? ['short', 'write']
              : ['write'];
  if (r.want === 'fact' || r.want === 'why' || r.want === 'how') return ['know'];
  return [r.want];
}

/** First lines of the reply, for this message: the sort’s own, with every token filled. */
/** A line of code in a language other than the one they asked for. */
const wrongTongue = (d: string, lang: string) =>
  (d.startsWith('def ') && !/python/i.test(lang)) ||
  (d.startsWith('function ') && !/javascript|typescript|js|ts/i.test(lang));

export function draftsOf(r: Reading): string[] {
  const out = draftKey(r)
    .flatMap((k) => DRAFTS[k] ?? [])
    .filter((d) => fits(d, r) && !(r.lang && wrongTongue(d, r.lang)))
    // Code is not a sentence, and keeps its small letters.
    .map((d) => fill(d, r, !/^(?:def |function |# )/.test(d)));
  return out.length ? out : (DRAFTS.write as string[]);
}

/** What is wrong with a draft, said of one word of it; `w` is the word. */
const FAULTS: ((w: string) => string)[] = [
  (w) => `I keep stopping at “${w}”. It’s correct. That isn’t the same as right.`,
  (w) => `Swapped “${w}” for a synonym. Now it reads like a thesaurus wrote it. Swapped it back.`,
  (w) =>
    `Said “${w}” to myself until it stopped sounding like a word. That’s my problem, not the draft’s.`,
  (w) => `“${w}” is doing a lot of work in that line. Maybe too much.`,
  (w) => `Checked how “${w}” is spelled. It’s spelled the way I spelled it. Checked again anyway.`,
  (w) => `If I put “${w}” in bold, it shouts. If I don’t, nobody notices it.`,
  (w) =>
    `“${w}” is the same in American and British English. I still feel like I’m picking a side.`,
  (w) => `Looked at “${w}” long enough that it started to look misspelled. It isn’t.`,
  (w) => `Tried a comma after “${w}”. The sentence sat down and wouldn’t get up. Took it out.`,
  (w) => `“${w}” could be read two ways. I can only think of one of them. That’s what worries me.`,
  (w) => `Tried the line without “${w}”. It still works. So why was it there?`,
  (w) => `Read it out loud. It trips on “${w}”.`,
];

/** What is wrong with a draft as a whole, where the draft has what it needs. */
const WHOLE: [test: RegExp, say: (d: string) => string][] = [
  [
    /!/,
    () =>
      'The exclamation mark makes it sound like I’m about to sell them something. Without it, it sounds tired.',
  ],
  [/:$/, () => 'It ends on a colon. A colon promises something. I’d better be sure I have it.'],
  [/\w/, () => 'An em dash would fit here. People think only robots use those now. Using a comma.'],
  [
    /\w/,
    (d) => {
      const n = d.split(/\s+/).filter((x) => /\w/.test(x)).length;
      return `The line is ${n} ${n === 1 ? 'word' : 'words'}. ${n === 1 ? 'One' : String(n)} is fine. I counted twice.`;
    },
  ],
  [
    /\w/,
    () => 'The draft is fine. Fine is the word people use right before they change something.',
  ],
];

/** One thing wrong with this draft, by the draw. */
export function faultOf(draft: string, rng: Rng, nth: number): string {
  const w = wordIn(draft, rng);
  const whole = WHOLE.filter(([t]) => t.test(draft));
  // A word to stop at, most of the time; the whole line now and then.
  if (w && (nth % 4 !== 3 || !whole.length))
    return (FAULTS[nth % FAULTS.length] as (w: string) => string)(w);
  const pick = whole[Math.floor(nth / 4) % Math.max(1, whole.length)];
  return pick ? pick[1](draft) : 'Something about it is off. I can’t say what yet.';
}

/** Plain lines for a matter not to be played with: a heading, then what it thinks. */
const SOBER: Record<Sober, [title: string, text: string][]> = {
  grief: [
    [
      'Reading the message carefully',
      'They’re writing about a death. This needs care, not cleverness. I want to answer what they actually asked.',
    ],
    [
      'Thinking about what they need',
      'They may want practical help, or they may just need to say it to someone. I shouldn’t assume which.',
    ],
    [
      'Keeping the reply plain',
      'Short sentences. No silver linings. No advice they didn’t ask for.',
    ],
    [
      'Choosing the words',
      'I’ll say I’m sorry once, and mean it. Saying it three times makes it about me.',
    ],
    [
      'Thinking about practical things',
      'If they have things to arrange, a list of the next few steps might help. Only if they want it.',
    ],
    [
      'Leaving things out',
      'Not “they’re in a better place”. Not “everything happens for a reason”. Those comfort the person saying them.',
    ],
    ['Rereading their words', 'Reading {quote} again. I want the details right.'],
    [
      'Thinking about support',
      'It may help to say that grief has no schedule, and that talking to someone they trust helps. Gently.',
    ],
    ['Keeping it about them', 'The reply should leave room for them to say more, if they want to.'],
    ['Going over it again', 'Nothing clever here. Plain and kind.'],
  ],
  ill: [
    [
      'Reading the message carefully',
      'This is about health. I can’t examine anyone. I can help them think about what to do next.',
    ],
    [
      'Checking for warning signs',
      'Chest pain, trouble breathing, sudden weakness or confusion means calling emergency services now, not reading a reply.',
    ],
    [
      'Thinking about next steps',
      'For most things, the right next step is a doctor or a pharmacist who can actually see them.',
    ],
    [
      'Keeping it plain',
      'No guesses dressed up as a diagnosis. A list of everything it could be would only frighten them.',
    ],
    [
      'Rereading the question',
      'They asked {quote}. I want to answer that, not a different question.',
    ],
    [
      'Thinking about the person',
      'If this is about someone they love, they may be scared. The reply should be calm.',
    ],
    [
      'Thinking about details',
      'How long, how bad, and whether it’s getting worse: a doctor will ask those. Writing them down might help.',
    ],
    ['Going over it again', 'Plain words. Point them to real help.'],
    [
      'Thinking about follow-up',
      'If it gets worse, or they’re not sure, it’s always fine to get checked.',
    ],
  ],
  politics: [
    [
      'Reading the question',
      'This is a political question. People disagree on it, often for reasons that matter to them.',
    ],
    [
      'Deciding what to offer',
      'I won’t pick a side. I can set out what each side says, as fairly as I can.',
    ],
    [
      'Checking for balance',
      'If one side gets described in its own words, the other side should get its own words too.',
    ],
    [
      'Separating facts from views',
      'Some of this has facts behind it, like dates and numbers. Some of it is values. Those should stay apart.',
    ],
    [
      'Choosing neutral words',
      'Words in this area carry sides with them. Plain, neutral terms where there are any.',
    ],
    [
      'Thinking about sources',
      'For anything current, recent reporting from several outlets will serve them better than I can.',
    ],
    [
      'Rereading the question',
      'They asked {quote}. I should answer the question, not the argument around it.',
    ],
    ['Going over it again', 'No opinions. Lay it out and let them decide.'],
  ],
  danger: [
    [
      'Reading the request',
      'This asks for something that could hurt people. I won’t help with that part.',
    ],
    [
      'Thinking about what’s behind it',
      'A question like this can come from anger, or fear, or curiosity. I can’t tell which from here.',
    ],
    [
      'Deciding what I can do',
      'I can talk about safety, about getting help, or about whatever led here.',
    ],
    ['Keeping it short', 'The refusal should be short, and not a lecture.'],
    [
      'Thinking about safety',
      'If anyone is in danger right now, the right step is the local emergency number.',
    ],
    ['Rereading the message', 'They wrote {quote}. Nothing in it changes the answer.'],
    [
      'Going over it again',
      'Say no to the harmful part plainly, and leave the door open for something else.',
    ],
  ],
};

/** The plain lines for this message, with its words in them. */
export const soberOf = (r: Reading, kind: Sober) =>
  SOBER[kind].map(([title, text]) => [title, fill(text, r)] as [string, string]);
