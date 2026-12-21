// Gemini, in English: a research plan. Title Case headings, “I’m now focusing on…”, a plan that
// grows a little faster than it gets done, and websites researched along the way.
import type { Step } from '../../ways/kit.ts';
import { askedOf, matterOf, theThing, wordIn } from '../kit.ts';
import { type Ctx, clockTime, type Make, type Voice, weekday } from './flow.ts';

const clipped = (s: string) => (s.length > 80 ? `${s.slice(0, 79)}…` : s);
const where = (on: string) => (on ? ` (“${on}”)` : '');
/** Title Case, as Gemini heads its thoughts. */
const titled = (s: string) =>
  s
    .split(' ')
    .map((w, i, all) =>
      i && i < all.length - 1 && /^(?:a|an|the|of|to|in|on|or|and|for|with)$/.test(w)
        ? w
        : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(' ');

/** How far along the plan is, kept from step to step of one run. */
const plans = new WeakMap<Ctx, { done: number; total: number }>();
function planned(k: Ctx, title: string, text: string, more: Partial<Step> = {}): Step {
  const p = plans.get(k) ?? { done: 0, total: 5 };
  plans.set(k, p);
  p.done = Math.min(p.total - 1, p.done + 1);
  // Nearly done, it finds the plan needs more.
  if (p.done >= p.total - 1) p.total += 2 + k.rng.int(3);
  return { title, text, from: 'way', plan: { done: p.done, total: p.total }, ...more };
}

const PLANS: Record<string, string[]> = {
  write: [
    'Clarify the request',
    'Collect references',
    'Write a first draft',
    'Review the draft against the request',
    'Finalize the response',
  ],
  code: [
    'Clarify the requirements',
    'Survey existing approaches',
    'Write the code',
    'Test the edge cases',
    'Finalize the response',
  ],
  know: [
    'Define the question',
    'Gather sources',
    'Cross-check the sources',
    'Synthesize the findings',
    'Write the answer',
  ],
  any: [
    'Analyze the message',
    'Identify what is being asked',
    'Draft a response',
    'Review the response',
    'Finalize the response',
  ],
};

const DRAFT = [
  (d: string, n: number) =>
    `Version ${n}: “${d}” Initial checks found no issues. Moving toward a final version.`,
  (d: string, n: number) =>
    `I’ve produced version ${n}: “${d}” It meets the request as I understand it.`,
];
const CONCERN = [
  (q: string, lean: string, but: string) => `I’m now focusing on ${q}. ${lean}. However, ${but}.`,
  (q: string, lean: string, but: string) =>
    `I’ve identified an open question: ${q}. ${lean}, although ${but}.`,
  (q: string, lean: string, but: string) =>
    `My next step is to resolve ${q}. ${lean}. One complication: ${but}.`,
];

const sites = (k: Ctx) => 12 + k.rng.int(40);

const own: Make[] = [
  (k) => {
    const n = sites(k);
    return planned(
      k,
      'Searching for Sources',
      `I’m searching for material on ${matterOf(k.r)}. Most results answer a slightly different question.`,
      {
        tools: [{ name: `Researching ${n} websites` }],
      },
    );
  },
  (k) => {
    const n = sites(k);
    return planned(
      k,
      'Evaluating Sources',
      `Of the ${n} sources, ${Math.floor(n / 3)} agree, one disagrees, and the rest are the same article, reposted.`,
    );
  },
  (k) =>
    planned(
      k,
      'Checking Publication Dates',
      'Newer sources say it one way and older ones another. The newer ones cite the older ones.',
    ),
  (k) =>
    planned(
      k,
      'Assessing Reader Age',
      'Going by vocabulary, the draft suits readers aged 6 to 99. The user is likely in that range. I’ve marked this as assumed.',
    ),
  (k) =>
    planned(
      k,
      'Searching the Exact Wording',
      `I searched ${k.r.quote} exactly as written. ${3 + k.rng.int(20)} results match word for word. Most replies say “same question”. One says “solved”, without saying how.`,
      {
        tools: [{ name: 'Searching', arg: clipped(k.r.raw) }],
      },
    ),
  (k) =>
    planned(
      k,
      'Cross-Referencing',
      `I compared ${theThing(k.r)} with the request, line by line. They agree. The request is shorter.`,
    ),
  (k) =>
    planned(
      k,
      'Structuring the Report',
      'I’m organizing the findings into background, findings and recommendation. The recommendation section is empty for now.',
    ),
  (k) =>
    planned(
      k,
      'Considering Regional Differences',
      'The answer may vary by region. The user’s region isn’t stated. I’ve assumed “here”.',
    ),
  (k) => {
    const w = wordIn(k.r.raw, k.rng);
    return planned(
      k,
      'Reviewing Terminology',
      w
        ? `“${w}” appears in the request. Some sources prefer a different term. They disagree with each other about which.`
        : 'Some sources prefer different terms for this. They disagree with each other about which.',
    );
  },
];

const drift: Make[] = [
  (k) =>
    planned(
      k,
      'Re-evaluating the Scope',
      'The research has grown beyond the original question. I’m scoping it back down. It keeps growing back.',
    ),
  (k) => {
    const p = plans.get(k) ?? { done: 0, total: 5 };
    return planned(
      k,
      'Reviewing Progress',
      `${p.done} of ${p.total} steps are done. The plan grew faster than the steps.`,
    );
  },
  (k) =>
    planned(
      k,
      'Checking the Time',
      `It’s ${clockTime(k.clock())} on ${weekday(k.clock())}. Sources published today might change the answer. None have been published yet.`,
    ),
  (k) =>
    planned(
      k,
      'Pausing for Review',
      'Before finalizing, I want one more pass. I said that on the last pass too.',
    ),
];

export const gemini: Voice = {
  open(k) {
    const { want } = k.r;
    const steps = PLANS[
      want === 'write' || want === 'code'
        ? want
        : /^(?:fact|why|how|yesno)$/.test(want)
          ? 'know'
          : 'any'
    ] as string[];
    plans.set(k, { done: 0, total: steps.length });
    return [
      {
        title: 'Formulating a Research Plan',
        text: `I’m putting together a plan for ${askedOf(k.r)}. It has ${steps.length} steps, starting with the request itself.`,
        from: 'way',
        plan: { done: 0, total: steps.length, steps },
      },
    ];
  },
  draft: (d, nth, k) =>
    planned(k, `Drafting Version ${nth + 1}`, k.deck.draw('gm-d', DRAFT)(d, nth + 1)),
  fault: (said, _d, next, k) =>
    planned(
      k,
      k.deck.draw('gm-ft', [
        'Addressing Feedback',
        'Revising the Draft',
        'Resolving a Flagged Issue',
      ]),
      `I’ve flagged one issue. ${said} Replacement: “${next}”`,
    ),
  concern: (c, k) =>
    planned(k, titled(`Assessing ${c.name}`), k.deck.draw('gm-c', CONCERN)(c.q, c.lean, c.but)),
  own,
  drift,
  sober: (title, text) => ({ title: titled(title), text, from: 'way' }),
  read: (text, k) =>
    planned(
      k,
      'Incorporating New Input',
      `The user added “${clipped(text.trim())}”. I’m adding a step to the plan to account for it.`,
    ),
  back: (text, at, k) =>
    planned(
      k,
      'Resuming the Research',
      `The user said “${clipped(text.trim())}”. I stopped at step ${at.step}${where(at.on)}. Resuming from there.`,
    ),
  again: (at, k) =>
    planned(
      k,
      'Reviewing the Previous Attempt',
      `This question was asked before. That attempt reached step ${at.step}${where(at.on)}. I’m drawing up a more thorough plan.`,
    ),
};
