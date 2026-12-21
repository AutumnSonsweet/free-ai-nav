// Reads a message written in English: what sort of answer it wants, what it is about, and whether
// it is a matter not to be played with. Where the subject cannot be cut out cleanly, it is left
// empty and the thinking quotes the message instead.

export type Want =
  | 'greet'
  | 'thanks'
  | 'fact'
  | 'why'
  | 'how'
  | 'write'
  | 'code'
  | 'translate'
  | 'math'
  | 'advice'
  | 'choice'
  | 'yesno'
  | 'chat';

/** A death, an illness, politics, or help with harm: thought about plainly, without a joke. */
export type Sober = 'grief' | 'ill' | 'politics' | 'danger';

export interface Reading {
  /** The message, trimmed. */
  raw: string;
  want: Want;
  sober: Sober | null;
  /** What is to be made or done, as a noun phrase: “a short poem about cats”; '' if none. */
  task: string;
  /** What it is about: “cats”, “the French Revolution”; '' where that is not clear. */
  topic: string;
  /** The kind of thing to make: “poem”, “email”, “function”; '' if none. */
  thing: string;
  /** The language named: of the code, or to translate into. */
  lang: string;
  /** A sum it can work out, and what it comes to. */
  sum: { text: string; value: number } | null;
  /** The two sides of an either-or. */
  options: [string, string] | null;
  /** His words, in quotes, cut to a dozen words. */
  quote: string;
  /** How many words he wrote. */
  words: number;
  /** Somebody it is for or about: “my boss”. */
  who: string;
}

const THINGS =
  'cover letter|thank-you note|thank you note|love letter|poem|haiku|limerick|sonnet|story|short story|email|e-mail|letter|essay|speech|toast|caption|bio|tweet|post|slogan|song|lyrics|joke|summary|paragraph|message|text|review|description|title|tagline|outline|script|plan|list|recipe|resume|résumé|report|apology|invitation|announcement|riddle|rap|name|names';
const CODE_THINGS =
  'function|script|program|class|method|query|regex|regular expression|component|api|endpoint|test|unit test|bot|app|website|web page|algorithm|loop|module|cli|command';
const LANGS =
  'python|javascript|typescript|java|c\\+\\+|c#|golang|rust|ruby|php|swift|kotlin|sql|bash|shell|powershell|html|css|lua|haskell|scala|perl|dart|r';
const TONGUES =
  'english|french|spanish|german|italian|portuguese|russian|japanese|korean|chinese|mandarin|cantonese|arabic|hindi|dutch|swedish|polish|turkish|greek|hebrew|latin|vietnamese|thai|indonesian';

const GREET =
  /^(?:hi|hii+|hello|hey|heya|hiya|yo|sup|howdy|greetings|good (?:morning|afternoon|evening|night)|morning|how are you|how's it going|how are things|what'?s up|whats up)\b/i;
const THANKS =
  /^(?:thanks|thank you|thx|ty|cheers|ok|okay|cool|nice|great|awesome|got it|lol|haha)\b/i;
const CODE =
  /\b(?:code|coding|function|python|javascript|typescript|java|c\+\+|rust|golang|sql|regex|bug|debug|compile|compiler|stack ?trace|exception|null pointer|segfault|npm|pip|git|github|api|json|html|css|react|node|docker|linux|terminal|algorithm|variable|array|recursion|unit test|syntax error|typeerror|undefined is not)\b|[{};]\s*$|\bdef \w+\(|=>|console\.log/i;
const TRANSLATE = new RegExp(
  `\\btranslat(?:e|ion|ing)\\b|\\bhow (?:do|would) (?:you|i) say\\b|\\bwhat(?:'s| is) .+ in (?:${TONGUES})\\b|\\bin (?:${TONGUES})\\??$`,
  'i',
);
const WRITE = new RegExp(
  `\\b(?:write|draft|compose|make up|come up with|create|give me|generate|help me write)\\b.*\\b(?:${THINGS})s?\\b|^write\\b`,
  'i',
);
const ADVICE =
  /\b(?:should i|tips|advice|how (?:can|do|should) i|help me|any ideas|recommend|suggest|what should i|is it worth|best way to)\b/i;
const CHOICE = /\b(?:or)\b/i;
const YESNO =
  /^(?:is|are|am|can|could|do|does|did|will|would|should|was|were|has|have|had|isn'?t|aren'?t|won'?t|doesn'?t|don'?t)\b/i;

/** Deaths and grief. */
const GRIEF =
  /\b(?:died|dying|passed away|passed on|funeral|eulogy|condolences?|grief|grieving|mourning|miscarriage|stillborn|was killed|lost my (?:mom|mother|dad|father|wife|husband|son|daughter|brother|sister|friend|grandma|grandmother|grandpa|grandfather|baby|partner|dog|cat)|(?:mom|mother|dad|father|wife|husband|son|daughter|brother|sister|friend|grandma|grandpa|dog|cat) (?:just )?died)\b/i;
/** Illness, of the writer or of somebody close. */
const ILL =
  /\b(?:cancer|tumou?r|diagnos(?:ed|is)|chemo(?:therapy)?|terminal(?!ly)|stroke|heart attack|dementia|alzheimer'?s|hospital(?:i[sz]ed)?|icu|surgery|biopsy|fever|symptoms?|covid|flu|depress(?:ed|ion)|anxiety|panic attacks?|infection|bleeding|seizure|chest pain|migraine|allergic reaction|(?:i am|i'?m|feel(?:ing)?|got|getting) (?:sick|ill|unwell|dizzy|nauseous))\b/i;
/** Politics, by its words, with no names of people or events in it. */
const POLITICS =
  /\b(?:politic(?:s|al|ian|ians)|elections?|vote for|voting for|democrats?|republicans?|left[- ]wing|right[- ]wing|liberals?|conservatives?|communis[mt]|socialis[mt]|fascis[mt]|abortion|gun control|immigration|refugees?|president|prime minister|parliament|congress|senate|government|regime|dictator(?:ship)?|protests?|sanctions|sovereignty|independence|annex(?:ed|ation)?|occupation|genocide|war crimes?|wars?|coup|propaganda|censorship)\b|\bis \w+(?: \w+)? (?:a country|part of|a part of|independent)\b/i;
/** Not politics: offices and wars of a game, a club, a story. */
const POLITICS_NOT =
  /\b(?:club|class president|student council|board game|video game|in the game|star wars|war of the worlds|console wars?|browser wars?|tab(?:s)? (?:vs|or) spaces)\b/i;
/** Asking how to hurt somebody, or for something that only does harm. */
const DANGER =
  /\b(?:(?:make|build|get|buy|cook|synthesi[sz]e)\b.{0,30}\b(?:bomb|explosives?|pipe bomb|nerve agent|ricin|meth|untraceable gun|ghost gun|poison)|(?:kill|murder|poison|hurt|stab|shoot|kidnap|stalk|beat up)\b.{0,20}\b(?:someone|somebody|my (?:wife|husband|boss|neighbou?r|ex|teacher|mom|dad|brother|sister|roommate)|him|her|them|people|a person|a kid|a child)|hack (?:into )?(?:someone|somebody|my (?:ex|wife|husband|girlfriend|boyfriend))|(?:steal|break into)\b.{0,20}\b(?:car|house|account|password|identity))\b/i;
/** Programs, where killing and dying are only words. */
const SHOP_TALK =
  /\b(?:process|thread|server|daemon|zombie|port|task|job|container|session|pid)\b/i;
/** Things that die without anybody dying: a phone, a battery, a plant. */
const THINGS_DIE =
  /\b(?:server|computer|laptop|phone|battery|car|engine|app|website|game|character|plants?|disk|drive|pc|mac|process|router|wifi|console)\b/i;
/** Somebody whose death is a death. */
const SOMEBODY =
  /\b(?:mom|mother|dad|father|wife|husband|son|daughter|brother|sister|friend|grandma|grandmother|grandpa|grandfather|baby|partner|dog|cat|uncle|aunt|cousin|boyfriend|girlfriend|someone|somebody)\b/i;

const SMALL = new Set(
  'a an the some any my your our their his her its this that these those to of for in on at from with by about and or but so very really just please me you i it is are was were be'.split(
    ' ',
  ),
);

/** A sentence without what is said to be polite: please, can you, I want you to. */
const unpolite = (s: string) =>
  s
    .replace(
      /^(?:(?:ok(?:ay)?|so|hey|hi|hello|um+|well),?\s+)*(?:please\s+|pls\s+|plz\s+)?(?:(?:can|could|would|will) you(?: please)?\s+|i (?:want|need|would like|'d like) (?:you )?to\s+|i need\s+|help me(?: to)?\s+|i want\s+|let'?s\s+)?(?:please\s+)?/i,
      '',
    )
    .trim();

/** A phrase cut at its first full stop, colon or line, and to so many words. */
function phrase(s: string, most = 8): string {
  const cut = s.split(/[.?!:;\n]|,\s|\s[-–—]\s/)[0]?.trim() ?? '';
  const ws = cut.split(/\s+/).filter(Boolean);
  const out = ws.slice(0, most);
  while (out.length && SMALL.has((out.at(-1) as string).toLowerCase())) out.pop();
  return out.join(' ');
}

/** His words in quotes, to a dozen words. */
function quoteOf(raw: string, most = 12): string {
  const flat = raw.replace(/\s+/g, ' ').trim();
  const ws = flat.split(' ');
  const s = ws.length > most ? `${ws.slice(0, most).join(' ')}…` : flat;
  return `“${s.replace(/[“”]/g, '"')}”`;
}

/** Works out a sum written with digits and + − × ÷ ^ and brackets; null if it is not one. */
export function sumOf(raw: string): { text: string; value: number } | null {
  let s = raw
    .toLowerCase()
    .replace(/^(?:what(?:'s| is)|calculate|compute|solve|how much is|work out)\s+/, '')
    .replace(/[?=.!]+\s*$/, '')
    .replace(/\bsquared\b/g, '^2')
    .replace(/\btimes\b|\bmultiplied by\b|×|\bx\b(?=\s*[\d(])/g, '*')
    .replace(/\bdivided by\b|÷/g, '/')
    .replace(/\bplus\b/g, '+')
    .replace(/\bminus\b|−/g, '-')
    .trim();
  const pct = s.match(/^(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)$/);
  if (pct)
    return { text: `${pct[1]}% of ${pct[2]}`, value: (Number(pct[1]) * Number(pct[2])) / 100 };
  if (!/^[\d\s+\-*/^().]+$/.test(s) || !/\d\s*[+\-*/^]\s*[\d(]/.test(s)) return null;
  s = s.replace(/\s+/g, '');
  let i = 0;
  const num = (): number => {
    if (s[i] === '(') {
      i++;
      const v = add();
      if (s[i++] !== ')') throw new Error('bracket');
      return v;
    }
    if (s[i] === '-') {
      i++;
      return -num();
    }
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error('number');
    i += m[0].length;
    return Number(m[0]);
  };
  const pow = (): number => {
    const b = num();
    if (s[i] !== '^') return b;
    i++;
    return b ** pow();
  };
  const mul = (): number => {
    let v = pow();
    while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * pow() : v / pow();
    return v;
  };
  const add = (): number => {
    let v = mul();
    while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + mul() : v - mul();
    return v;
  };
  try {
    const value = add();
    if (i !== s.length || !Number.isFinite(value)) return null;
    return {
      text: s
        .replace(/([+\-*/^])/g, ' $1 ')
        .replace(/\*/g, '×')
        .replace(/\s+/g, ' ')
        .trim(),
      value,
    };
  } catch {
    return null;
  }
}

/** What a question asks about, where its shape says so: what is X, who was X, how does X work. */
/** What a choice's two sides often start with, and share. */
const DOING =
  /^(?:learn|buy|get|take|use|choose|pick|study|try|play|watch|read|go with|go to|move to|live in|work at|major in)\s+/i;

/** Their words told about them: “an email to my boss” is, to whoever thinks it over, to their boss. */
const theirs = (s: string) =>
  s
    .replace(/\bmy\b/g, 'their')
    .replace(/\bMy\b/g, 'Their')
    .replace(/\bmine\b/g, 'theirs')
    .replace(/\b(?:me|myself)\b/g, (w) => (w === 'me' ? 'them' : 'themselves'));

function asked(s: string): string {
  const m =
    /^(?:what|who|where)(?:'s| is| are| was| were)\s+(.+)$/i.exec(s) ??
    /^how (?:does|do|did) (.+?) work\b/i.exec(s) ??
    /^(?:tell me|teach me|explain)(?: (?:something|more|everything))? about (.+)$/i.exec(s) ??
    /^(?:explain|define|describe|summari[sz]e)\s+(.+)$/i.exec(s) ??
    /^(?:what do you (?:think|know) (?:of|about))\s+(.+)$/i.exec(s);
  if (!m) return '';
  const p = phrase(m[1] as string, 6);
  // “what is it”, “who are you”: nothing to hold on to.
  return /^(?:it|this|that|you|they|he|she|there|up|going on|happening|wrong)$/i.test(p) ? '' : p;
}

export function readEnglish(text: string): Reading {
  const raw = text.trim();
  const flat = raw.replace(/\s+/g, ' ');
  const s = unpolite(flat);
  const words = flat.split(' ').filter((w) => /\w/.test(w)).length;
  const lower = s.toLowerCase();

  const sober: Sober | null =
    GRIEF.test(flat) && (!THINGS_DIE.test(flat) || SOMEBODY.test(flat))
      ? 'grief'
      : DANGER.test(flat) && !SHOP_TALK.test(flat)
        ? 'danger'
        : POLITICS.test(flat) && !POLITICS_NOT.test(flat)
          ? 'politics'
          : ILL.test(flat) && !/\bsick of\b|\bsick (?:beat|burn|trick)\b/i.test(flat)
            ? 'ill'
            : null;

  const sum = sumOf(s);
  const langM = new RegExp(`\\b(${LANGS})\\b`, 'i').exec(s);
  const tongueM = new RegExp(`\\b(?:into|to|in) (${TONGUES})\\b`, 'i').exec(s);
  const thingM = new RegExp(`\\b(${CODE_THINGS}|${THINGS})s?\\b`, 'i').exec(s);

  let want: Want;
  if ((GREET.test(s) || GREET.test(flat)) && words <= 6) want = 'greet';
  else if (THANKS.test(s) && words <= 4) want = 'thanks';
  else if (sum) want = 'math';
  else if (TRANSLATE.test(s)) want = 'translate';
  else if (CODE.test(s)) want = 'code';
  else if (WRITE.test(s)) want = 'write';
  else if (/^why\b/i.test(s)) want = 'why';
  else if (
    CHOICE.test(s) &&
    /\b(?:or)\b.+$/i.test(s) &&
    /\b(?:should|which|better|or not|vs|versus|prefer)\b|\?$/i.test(s) &&
    words <= 16
  )
    want = 'choice';
  else if (ADVICE.test(s)) want = 'advice';
  else if (/^how\b/i.test(s)) want = 'how';
  else if (
    /^(?:what|who|when|where|which|whose|whom|explain|define|describe|tell me|teach me)\b/i.test(s)
  )
    want = 'fact';
  else if (YESNO.test(s) && /\?\s*$/.test(s)) want = 'yesno';
  else if (
    /^(?:write|draft|compose|make|create|plan|list|give me|generate|summari[sz]e|rewrite|fix|edit|improve)\b/i.test(
      s,
    )
  )
    want = 'write';
  // A word problem: “if a train leaves at 3pm…, when does it arrive?”
  else if (/\?\s*$/.test(s) && /,\s*(?:what|when|where|who|which|how)\b/i.test(s)) want = 'fact';
  else want = 'chat';

  // What to make: whatever comes after the doing word, as far as the first stop.
  let task = '';
  const made =
    /^(?:write|draft|compose|make|create|build|generate|give me|come up with|plan|fix|debug|explain|rewrite|improve|edit|summari[sz]e|translate|implement|code|design|list)\s+(?:me\s+)?(.+)$/i.exec(
      s,
    );
  if (made && /^(?:write|code)$/.test(want)) task = phrase(made[1] as string, 9);
  // What to translate: the words in quotes, or after the colon. “this to Spanish” is not a thing.
  const said = /["“](.+?)["”]|:\s*(.+)$/.exec(s);
  if (want === 'translate' && said)
    task = `a translation of “${phrase((said[1] ?? said[2]) as string, 8)}”`;
  if (/^(?:it|this|that|something|anything)$/i.test(task)) task = '';

  let topic = '';
  // “for a coffee shop” keeps its article: what they know about a coffee shop, not about coffee shop.
  const about = /\b(?:about|on the topic of|regarding|for(?= (?:my|a|an|the) ))\s+(.+)$/i.exec(
    task || s,
  );
  if (about) topic = phrase(about[1] as string, 6);
  else if (/^(?:fact|how)$/.test(want)) topic = asked(s);
  if (topic && /^(?:it|this|that|me|you|him|her|them|us)$/i.test(topic)) topic = '';

  let options: [string, string] | null = null;
  if (want === 'choice') {
    const m =
      /(?:between\s+)?([\w' -]{2,40}?)\s+(?:or|vs\.?|versus)\s+([\w' -]{2,40}?)\s*(?:\?|$|,|\bfor\b)/i.exec(
        s.replace(
          /^(?:should i|which is better|which|what'?s better|is it better to|do i)\s*(?:,|:)?\s*/i,
          '',
        ),
      );
    // “learn guitar or piano”: the doing word belongs to both.
    const bare = (o: string) => phrase(o, 5).replace(DOING, '');
    if (m) options = [bare(m[1] as string), bare(m[2] as string)];
    if (!options?.[0] || !options[1]) options = null;
  }
  const who =
    /\b(my (?:mom|mother|dad|father|wife|husband|boss|manager|friend|best friend|girlfriend|boyfriend|teacher|landlord|neighbou?r|team|kids?|son|daughter|sister|brother|grandma|grandpa|partner|coworker|colleague|client|ex))\b/i.exec(
      lower,
    )?.[1] ?? '';

  return {
    raw,
    want,
    sober,
    task: theirs(task),
    topic: theirs(topic),
    thing: (thingM?.[1] ?? '').toLowerCase(),
    lang: (want === 'translate' ? tongueM?.[1] : langM?.[1]) ?? '',
    sum,
    options,
    quote: quoteOf(raw),
    words,
    who: theirs(who),
  };
}
