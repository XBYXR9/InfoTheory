// Challenge definitions. Every challenge has a reference predicate (the "truth")
// and a reference solution (tested to match the predicate).
import { Machine, MachineKind } from '../lib/types';
import { buildDFA } from '../lib/build';
import { substringDFA, binaryModDFA, binaryValueMod, balanceDFA, balanceOK } from '../lib/patterns';
import { parseRegex, thompson } from '../lib/regex';
import { buildPDA } from '../lib/pda';
import { buildTM } from '../lib/tm';
import { emptyMachine } from '../lib/types';
import { buildNFA } from '../lib/build';
import { Constraints } from '../lib/constraints';
import { accepts, allStrings } from '../lib/fa';
import { NFA_LIBRARY } from './nfaLibrary';
import { smallDFA } from './dfaLibrary';
import { product, ProductOp, subsetConstruction } from '../lib/constructions';

export interface Challenge {
  id: string;
  group: ChallengeGroupId;
  title: string;
  kind: MachineKind;
  alphabet: string[];
  /** The task, as the exam would phrase it. */
  task: string;
  /** "What is the least I need to remember?" thinking prompt. */
  think: string;
  /** 3-step hint ladder: nudge, bigger nudge, almost the answer. */
  hints: [string, string, string];
  examTip: string;
  examples: { yes: string[]; no: string[] };
  predicate: (w: string) => boolean;
  solution: () => Machine;
  /** Max length for grading (default 12). */
  maxLen?: number;
  constraints?: Constraints;
  /** If set, grading is exact language equivalence with this machine (shown to the student). */
  reference?: () => Machine;
  /** Product construction challenge: draw DFA A, DFA B, then the combined machine. Ids from the DFA library. */
  product?: { op: ProductOp; a: string; b: string };
  /** Regex challenge: the student types a regular expression instead of drawing. */
  regex?: { answer: string; fromDFA?: () => Machine };
  /** Grammar challenge: the student writes a context-free grammar. */
  grammar?: { answer: string };
  /** "Describe it in words" exam mode: a model description and the key ideas graders look for. */
  words?: { model: string; ideas: { text: string; re: string }[] };
  /** Turing machine that computes: expected tape content for input w (null = not a valid input). */
  compute?: { f: (w: string) => string | null; anchored?: boolean };
}

export type ChallengeGroupId = 'warmup' | 'nfa' | 'convert' | 'and' | 'or' | 'binary' | 'balance' | 'regex' | 'toregex' | 'cfg' | 'pda' | 'tm';

export interface ChallengeGroup {
  id: ChallengeGroupId;
  title: string;
  emoji: string;
  blurb: string;
}

export const GROUPS: ChallengeGroup[] = [
  { id: 'warmup', title: 'Warm-up DFAs', emoji: '🔥', blurb: 'Tiny machines with tiny memories. The habit you build here wins exam points.' },
  { id: 'nfa', title: 'NFA design', emoji: '🔮', blurb: 'Let the machine guess. Fewer states, same languages.' },
  { id: 'convert', title: 'NFA to DFA', emoji: '🔁', blurb: 'The subset construction by hand. Graded by exact equivalence, not just short strings.' },
  { id: 'and', title: 'Product construction: AND', emoji: '🤝', blurb: 'Draw both small DFAs first, then run them side by side. Accept when BOTH accept.' },
  { id: 'or', title: 'Product construction: OR', emoji: '🔀', blurb: 'Same grid of pairs, different accepting states: accept when AT LEAST ONE accepts.' },
  { id: 'binary', title: 'Binary numbers', emoji: '🔢', blurb: 'Read a number bit by bit and remember only the remainder. A classic exam favourite.' },
  { id: 'balance', title: 'Prefix balance', emoji: '⚖️', blurb: 'Count the difference between 1s and 0s, but only while it stays small. Every prefix matters.' },
  { id: 'regex', title: 'Write a regular expression', emoji: '✍️', blurb: 'Type a regex for the language. Graded by exact equivalence: it must match every string, of any length.' },
  { id: 'cfg', title: 'Design a grammar', emoji: '🌳', blurb: 'Write a context-free grammar. Graded on every string up to length 10 (shorter for 3 letters).' },
  { id: 'pda', title: 'Pushdown automata', emoji: '🥞', blurb: 'An NFA plus a stack of plates. Graded on every string up to length 10, with the stack animated.' },
  { id: 'tm', title: 'Turing machines', emoji: '🎞️', blurb: 'A tape, a head and a few rules. Compute things (+1, shifting) and decide languages a PDA can not.' },
  { id: 'toregex', title: 'DFA to regex', emoji: '🔄', blurb: 'Here is a DFA, give an equivalent regex. The GNFA Lab shows the systematic way.' },
];

const count = (w: string, c: string) => [...w].filter((x) => x === c).length;
const B = ['0', '1'];

const DFA_TIP =
  'In the exam: draw the start arrow, mark accepting states with a double circle, give EVERY state one arrow per symbol, and write one line next to each state saying what it remembers.';

export const CHALLENGES: Challenge[] = [
  {
    id: 'even-ones',
    group: 'warmup',
    title: 'Even number of 1s',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} that accepts exactly the strings with an even number of 1s.',
    think: 'Do you need to know HOW MANY 1s you saw? Or is something smaller enough?',
    hints: [
      'You only care whether the count is even or odd. That is 2 possibilities, so 2 states.',
      'Reading a 0 changes nothing. Reading a 1 flips even <-> odd.',
      'States "even" (start, accepting) and "odd". 0 loops on each, 1 goes across.',
    ],
    examTip: DFA_TIP + ' Here: "even: an even number of 1s so far", "odd: an odd number of 1s so far".',
    examples: { yes: ['ε', '0', '11', '1010'], no: ['1', '01', '111'] },
    predicate: (w) => count(w, '1') % 2 === 0,
    solution: () =>
      buildDFA({
        alphabet: B,
        start: 'even',
        states: [
          ['even', 'Even number of 1s so far', true],
          ['odd', 'Odd number of 1s so far'],
        ],
        delta: { even: { 0: 'even', 1: 'odd' }, odd: { 0: 'odd', 1: 'even' } },
      }),
  },
  {
    id: 'ends-0',
    group: 'warmup',
    title: 'Ends in 0',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} that accepts exactly the strings that end in 0.',
    think: 'When the string stops, what single fact decides yes or no?',
    hints: [
      'Only the LAST symbol matters. Remember just that.',
      'Two states: "last symbol was 0" and "last symbol was not 0 (or nothing read yet)".',
      'Start in "not 0" (the empty string does not end in 0). On 0 go to "last 0" (accepting), on 1 go to "not 0".',
    ],
    examTip: DFA_TIP + ' Careful with ε: it does not end in 0, so the start state must reject.',
    examples: { yes: ['0', '10', '1100'], no: ['ε', '1', '01'] },
    predicate: (w) => w.endsWith('0'),
    solution: () =>
      buildDFA({
        alphabet: B,
        start: 'other',
        states: [
          ['other', 'Last symbol was not 0 (or nothing read yet)'],
          ['last0', 'Last symbol was 0', true],
        ],
        delta: { other: { 0: 'last0', 1: 'other' }, last0: { 0: 'last0', 1: 'other' } },
      }),
  },
  {
    id: 'begin1-end0',
    group: 'warmup',
    title: 'Begins with 1 and ends with 0',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} for the strings that begin with 1 and end with 0.',
    think: 'Two facts: how did it start, and what was the last symbol? What if it started wrong?',
    hints: [
      'If the first symbol is 0, the string is doomed forever. That is a dead (trap) state.',
      'After a good start (1), you just track "last symbol was 0 or 1", like the previous challenge.',
      'States: start, dead, "began with 1, last is 1", "began with 1, last is 0" (accepting). Dead loops on 0,1.',
    ],
    examTip: DFA_TIP + ' Always draw the dead state and its self-loop on 0,1. Forgetting it is the most common lost point.',
    examples: { yes: ['10', '100', '1010'], no: ['ε', '0', '1', '01', '101'] },
    predicate: (w) => w.startsWith('1') && w.endsWith('0'),
    solution: () =>
      buildDFA({
        alphabet: B,
        start: 'start',
        states: [
          ['start', 'Nothing read yet'],
          ['dead', 'Began with 0: can never be accepted'],
          ['ok1', 'Began with 1, last symbol is 1'],
          ['ok0', 'Began with 1, last symbol is 0', true],
        ],
        delta: {
          start: { 0: 'dead', 1: 'ok1' },
          dead: { 0: 'dead', 1: 'dead' },
          ok1: { 0: 'ok0', 1: 'ok1' },
          ok0: { 0: 'ok0', 1: 'ok1' },
        },
      }),
  },
  {
    id: 'contains-11',
    group: 'warmup',
    title: 'Contains 11',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} that accepts the strings containing 11 as a substring (two 1s next to each other).',
    think: 'How much of "11" have you matched right now: nothing, one 1, or the whole thing?',
    hints: [
      'Three states: matched nothing, matched "1", found "11".',
      'A 0 after a single 1 breaks the match: fall back to "matched nothing".',
      'Once you found 11 you are happy forever: that accepting state loops on 0,1.',
    ],
    examTip: DFA_TIP + ' Name states by how much of the pattern you matched: "matched 1", "found 11".',
    examples: { yes: ['11', '011', '1101'], no: ['ε', '1', '101', '0100'] },
    predicate: (w) => w.includes('11'),
    solution: () => substringDFA('11', B),
  },
  {
    id: 'contains-101110',
    group: 'warmup',
    title: 'Contains 101110',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} for the strings that contain 101110 as a substring.',
    think: 'State i = "the last i symbols I read are the first i symbols of 101110". When a symbol breaks the match, how much can you still keep?',
    hints: [
      'You need 7 states: matched 0, 1, 2, ..., 6 symbols of the pattern. The last one is accepting and loops.',
      'Fall-back rule: after a wrong symbol, take what you have read so far and find the LONGEST ending that is still a start of 101110.',
      'Example: matched "1011", next is 0? Last symbols "10110": longest pattern-start at the end is "10", so go to state 2. Matched "10111"? Next 1 gives "101111": only "1" survives, go to state 1.',
    ],
    examTip: DFA_TIP + ' Write a little table "matched so far / next symbol / fall back to" next to your drawing. Graders love it.',
    examples: { yes: ['101110', '0101110', '1011101110'], no: ['ε', '10111', '1011010'] },
    predicate: (w) => w.includes('101110'),
    solution: () => substringDFA('101110', B),
  },
  {
    id: 'evenlen-third1',
    group: 'warmup',
    title: 'Even length and third symbol is 1',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} for the strings of even length whose third symbol is 1.',
    think: 'For the first three symbols you must count exactly. After that, what is the least you need to remember?',
    hints: [
      'States for "read 0", "read 1", "read 2" symbols. The third symbol decides: 1 continues, 0 goes to dead.',
      'After a good third symbol, only the parity of the length matters (odd right after symbol 3).',
      'States: s0, s1, s2, "3rd ok, odd length", "3rd ok, even length" (accepting), dead. The two "ok" states swap on every symbol.',
    ],
    examTip: DFA_TIP + ' Splitting one idea into "count exactly at first, then only parity" is a common exam pattern.',
    examples: { yes: ['0010', '111100', '001000'], no: ['ε', '001', '0000', '00100'] },
    predicate: (w) => w.length % 2 === 0 && w.length >= 3 && w[2] === '1',
    solution: () =>
      buildDFA({
        alphabet: B,
        start: 's0',
        states: [
          ['s0', 'Read 0 symbols'],
          ['s1', 'Read 1 symbol'],
          ['s2', 'Read 2 symbols'],
          ['oddOk', 'Third symbol was 1, length is odd'],
          ['evenOk', 'Third symbol was 1, length is even', true],
          ['dead', 'Third symbol was 0: hopeless'],
        ],
        delta: {
          s0: { 0: 's1', 1: 's1' },
          s1: { 0: 's2', 1: 's2' },
          s2: { 0: 'dead', 1: 'oddOk' },
          oddOk: { 0: 'evenOk', 1: 'evenOk' },
          evenOk: { 0: 'oddOk', 1: 'oddOk' },
          dead: { 0: 'dead', 1: 'dead' },
        },
      }),
  },
  {
    id: 'not-101',
    group: 'warmup',
    title: 'Does NOT contain 101',
    kind: 'DFA',
    alphabet: B,
    task: 'Draw a DFA over {0,1} for the strings that do NOT contain 101 as a substring.',
    think: 'Build "contains 101" first. Then think: which states should accept now?',
    hints: [
      'Track how much of "101" you matched: nothing, "1", "10", or found it.',
      'Careful fall-back: in state "10", a 0 gives "100", which ends in no start of 101, so back to nothing. A 1 completes 101.',
      'Then flip it: every state accepts EXCEPT the "found 101" state, which is a dead state looping on 0,1.',
    ],
    examTip: DFA_TIP + ' Say "I build the DFA for contains 101, then swap accepting and non-accepting (complement)". That one sentence earns marks.',
    examples: { yes: ['ε', '100', '0110', '11'], no: ['101', '0101', '11011'] },
    predicate: (w) => !w.includes('101'),
    solution: () => substringDFA('101', B, 'avoid'),
  },
];

export function challengeById(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

export function challengesInGroup(g: ChallengeGroupId): Challenge[] {
  return CHALLENGES.filter((c) => c.group === g);
}

// ---------------------------------------------------------------------------
// Phase 2: NFA design and NFA to DFA conversions
// ---------------------------------------------------------------------------

const NFA_TIP =
  'In the exam: draw it like a DFA (start arrow, double circles), but you may leave out arrows and use several arrows with the same symbol. Write one line per state AND say where the guess happens ("in p I guess that this 1 starts the final 10").';

const AB = ['a', 'b'];

CHALLENGES.push(
  {
    id: 'nfa-a-then-b',
    group: 'nfa',
    title: 'An a, and later a b',
    kind: 'NFA',
    alphabet: AB,
    task: 'Draw an NFA with **at most 3 states** for the strings over {a,b} that contain an a and somewhere later a b. It **must use nondeterminism** (guessing).',
    think: 'Stay relaxed in the start state, then GUESS "this a is the one". After that, wait for any b.',
    hints: [
      'State 1 loops on a and b (just reading). On a it may also jump to state 2: "I guessed this is my a".',
      'State 2 loops on a and b too, waiting. On b it may jump to state 3: "found my b".',
      'State 3 is accepting and loops on a,b. The two jumps (1 -a-> 2 and 2 -b-> 3) next to self-loops with the same symbol are the guesses.',
    ],
    examTip: NFA_TIP,
    examples: { yes: ['ab', 'aab', 'bab', 'abba'], no: ['ε', 'a', 'b', 'ba', 'bbbaaa'] },
    predicate: (w) => /a.*b/.test(w),
    constraints: { maxStates: 3, mustBeNondeterministic: true },
    solution: () =>
      buildNFA({
        alphabet: AB,
        start: 'p',
        states: [['p', 'Have not committed to an a yet'], ['q', 'Guessed my a, waiting for a b'], ['r', 'Found an a and later a b', true]],
        edges: [['p', 'a,b', 'p'], ['p', 'a', 'q'], ['q', 'a,b', 'q'], ['q', 'b', 'r'], ['r', 'a,b', 'r']],
      }),
  },
  {
    id: 'nfa-ends-10',
    group: 'nfa',
    title: 'Ends with 10 (NFA)',
    kind: 'NFA',
    alphabet: B,
    task: 'Draw an NFA with **at most 3 states** for the strings over {0,1} that end in 10. Use nondeterminism.',
    think: 'You do not know where the end is. So guess: "this 1 is the start of the final 10".',
    hints: [
      'The start state reads anything (loop on 0,1).',
      'On a 1, it may also jump ahead: "the final 10 starts now".',
      'Then a 0 leads to the accepting state, which has NO outgoing arrows. Any more symbols and that branch dies, which is exactly right.',
    ],
    examTip: NFA_TIP + ' A state with no arrow for a symbol just means "this guess was wrong, the branch dies".',
    examples: { yes: ['10', '010', '1110'], no: ['ε', '1', '01', '100'] },
    predicate: (w) => w.endsWith('10'),
    constraints: { maxStates: 3, mustBeNondeterministic: true },
    solution: () => NFA_LIBRARY.find((n) => n.id === 'ends-10')!.machine(),
  },
  {
    id: 'nfa-second-last-1',
    group: 'nfa',
    title: 'Second to last symbol is 1',
    kind: 'NFA',
    alphabet: B,
    task: 'Draw an NFA with **at most 3 states** for the strings over {0,1} whose second-to-last symbol is 1.',
    think: 'Guess the moment: "this 1 is second to last". Then exactly one more symbol must come.',
    hints: [
      'Start state: loop on 0,1. On 1 it may also jump to a "guessed" state.',
      'From the guessed state, any one symbol (0 or 1) leads to the accepting state.',
      'The accepting state has no outgoing arrows. A DFA for this needs 4 states. Fun fact: "k-th from last" needs k+1 NFA states but 2^k DFA states.',
    ],
    examTip: NFA_TIP,
    examples: { yes: ['10', '11', '0110', '111'], no: ['ε', '1', '01', '100'] },
    predicate: (w) => w.length >= 2 && w[w.length - 2] === '1',
    constraints: { maxStates: 3, mustBeNondeterministic: true },
    solution: () => NFA_LIBRARY.find((n) => n.id === 'second-last-1')!.machine(),
  },
  {
    id: 'nfa-third-last-1',
    group: 'nfa',
    title: 'Third from last is 1',
    kind: 'NFA',
    alphabet: B,
    task: 'Draw an NFA with **at most 4 states** for the strings over {0,1} whose third symbol from the end is 1.',
    think: 'Same trick as before, with one more "count down" step after the guess.',
    hints: [
      'Start: loop on 0,1, and on 1 jump to "guessed, 2 symbols to go".',
      'Then two more states, each reached by 0,1: "1 to go", then "done" (accepting).',
      'p -1-> q -0,1-> r -0,1-> s, with p looping on 0,1 and s accepting with no exits. The minimal DFA needs 8 states!',
    ],
    examTip: NFA_TIP,
    examples: { yes: ['100', '111', '0101'], no: ['ε', '10', '011', '1000'] },
    predicate: (w) => w.length >= 3 && w[w.length - 3] === '1',
    constraints: { maxStates: 4, mustBeNondeterministic: true },
    solution: () =>
      buildNFA({
        alphabet: B,
        start: 'p',
        states: [['p', 'Waiting'], ['q', 'Guessed: this 1 is third from last'], ['r', 'One symbol after the guess'], ['s', 'Two symbols after the guess', true]],
        edges: [['p', '0,1', 'p'], ['p', '1', 'q'], ['q', '0,1', 'r'], ['r', '0,1', 's']],
      }),
  },
  {
    id: 'nfa-0star1star',
    group: 'nfa',
    title: '0* then 1*, with an ε-arrow',
    kind: 'NFA',
    alphabet: B,
    task: 'Draw an NFA with **at most 2 states** for 0*1* (some 0s, then some 1s, either part may be empty). Use **an ε-arrow**.',
    think: 'One state for "reading 0s", one for "reading 1s". How do you switch without reading anything?',
    hints: [
      'State p loops on 0. State q loops on 1.',
      'An ε-arrow from p to q means "I am done with 0s", for free, without reading a symbol.',
      'Both p and q are accepting (ε and 000 are in the language).',
    ],
    examTip: NFA_TIP + ' Write ε on the arrow clearly. Some graders read a blank label as a mistake.',
    examples: { yes: ['ε', '0', '0011', '111'], no: ['10', '010', '0110'] },
    predicate: (w) => /^0*1*$/.test(w),
    constraints: { maxStates: 2, mustUseEpsilon: true },
    solution: () => NFA_LIBRARY.find((n) => n.id === 'eps-0star1star')!.machine(),
  },
);

/** First few accepted and rejected strings, shortest first. */
function sampleExamples(pred: (w: string) => boolean, alphabet: string[]) {
  const yes: string[] = [], no: string[] = [];
  for (const w of allStrings(alphabet, 6)) {
    const show = w === '' ? 'ε' : w;
    if (pred(w)) { if (yes.length < 4) yes.push(show); } else if (no.length < 4) no.push(show);
    if (yes.length >= 4 && no.length >= 4) break;
  }
  return { yes, no };
}

const CONVERT_TIP =
  'In the exam: write the subset table first (columns: state set, on 0, on 1), then draw the DFA from it. Mark every set containing an NFA accepting state as accepting. Only reachable sets are needed, but include ∅ if it appears (it is the dead state).';

for (const id of ['ends-10', 'eps-0star1star', 'second-last-1', 'sipser-n4', 'eps-loop', 'eps-union']) {
  const n = NFA_LIBRARY.find((x) => x.id === id)!;
  const nfa = n.machine();
  const { rows } = subsetConstruction(nfa);
  const hasEps = nfa.edges.some((e) => e.labels.includes('ε'));
  CHALLENGES.push({
    id: `convert-${id}`,
    group: 'convert',
    title: `Convert: ${n.title}`,
    kind: 'DFA',
    alphabet: [...nfa.alphabet],
    task: `Convert the NFA shown below into an equivalent DFA (subset construction). Language: ${n.language}.`,
    think: hasEps
      ? 'Each DFA state is a SET of NFA states: "where could I be right now?". Do not forget ε-closures, also for the start state.'
      : 'Each DFA state is a SET of NFA states: "where could I be right now?". Follow all branches at once.',
    hints: [
      hasEps
        ? 'Start state of the DFA = E({start}): the NFA start plus everything reachable by ε-arrows only.'
        : 'Start state of the DFA = {start}. Name your DFA states by their sets, like {p,q}.',
      'For each set S and symbol a: collect every state reachable from S by an a-arrow, then add everything reachable by ε. Only keep sets you actually reach.',
      `You need exactly ${rows.length} DFA states${rows.some((r) => r.ids.length === 0) ? ', including ∅ as a dead state' : ''}. Accepting: every set containing ${nfa.states.filter((s) => s.accepting).map((s) => s.name).join(' or ')}. Try the Subset Construction Lab for a guided table.`,
    ],
    examTip: CONVERT_TIP,
    examples: sampleExamples((w) => accepts(nfa, w), nfa.alphabet),
    predicate: (w) => accepts(nfa, w),
    reference: n.machine,
    solution: () => subsetConstruction(n.machine()).dfa,
  });
}

// ---------------------------------------------------------------------------
// Phase 3: product constructions (AND / OR)
// ---------------------------------------------------------------------------

const PRODUCT_TIP =
  'In the exam: (1) draw the two small DFAs and label every state, (2) say "product construction", (3) draw the grid of ALL pairs (p,q), (4) arrow rule: (p,q) on a goes to (δ1(p,a), δ2(q,a)), (5) accepting: for AND both parts accept, for OR at least one does. Graders check that you drew both small machines first.';

function productChallenge(
  id: string,
  op: ProductOp,
  a: string,
  b: string,
  extra: { title?: string; examples: { yes: string[]; no: string[] }; hint3?: string; task?: string },
): Challenge {
  const A = smallDFA(a), B2 = smallDFA(b);
  const word = op === 'and' ? 'and' : 'or';
  return {
    id,
    group: op,
    title: extra.title ?? `${A.title} ${word.toUpperCase()} ${B2.title}`,
    kind: 'DFA',
    alphabet: ['0', '1'],
    task:
      extra.task ??
      `Draw a DFA over {0,1} for the strings that **${A.title}** ${op === 'and' ? '**and**' : '**or**'} **${B2.title}**. Use the product construction: first DFA A, then DFA B, then the combined machine.`,
    think: `Split it in two: A = "${A.title}", B = "${B2.title}". Each small machine remembers its own little fact. The combined machine remembers BOTH facts at once: a pair (state of A, state of B).`,
    hints: [
      `Tab A: ${A.think}`,
      `Tab B: ${B2.think}`,
      extra.hint3 ??
        `Combined: press "Start from the pair grid". Every pair (p,q) gets one arrow per symbol: (p,q) on a goes to (δA(p,a), δB(q,a)). Accepting: ${op === 'and' ? 'BOTH p and q accepting' : 'p accepting OR q accepting'}.`,
    ],
    examTip: PRODUCT_TIP,
    examples: extra.examples,
    predicate: op === 'and' ? (w) => A.predicate(w) && B2.predicate(w) : (w) => A.predicate(w) || B2.predicate(w),
    solution: () => product(A.machine(), B2.machine(), op),
    product: { op, a, b },
  };
}

CHALLENGES.push(
  productChallenge('and-start1-atmost1zero', 'and', 'starts-1', 'atmost-one-0', {
    title: 'Starts with 1 AND at most one 0',
    examples: { yes: ['1', '10', '1101', '111'], no: ['ε', '0', '100', '01'] },
  }),
  productChallenge('and-odd1-even0', 'and', 'odd-1s', 'even-0s', {
    title: 'Odd number of 1s AND even number of 0s',
    examples: { yes: ['1', '001', '111', '10101'], no: ['ε', '0', '11', '10'] },
  }),
  productChallenge('and-three1-zeros-not2', 'and', 'exactly-three-1s', 'zeros-not-2', {
    title: 'Exactly three 1s AND number of 0s is not 2',
    examples: { yes: ['111', '0111', '1000011', '101010'], no: ['11', '1111', '01101', '00111'] },
    hint3: 'The grid is 5 × 4 = 20 pairs. Lay it out as a table: columns = count of 1s (c0..c3, cx), rows = count of 0s (z0..z3). A 1 moves you one column right, a 0 one row down. Accepting: column c3 and row not z2.',
  }),
  productChallenge('and-ones-mod3-evenlen', 'and', 'ones-mod-3', 'even-length', {
    title: 'Number of 1s is a multiple of 3 AND even length',
    examples: { yes: ['ε', '00', '111000', '1101'], no: ['0', '1', '11', '111'] },
  }),
  productChallenge('or-oddpos1-ends010', 'or', 'odd-pos-1', 'ends-010', {
    title: 'Every odd position is 1, OR ends in 010',
    examples: { yes: ['ε', '1', '10', '1111', '0010'], no: ['0', '00', '011', '1001'] },
  }),
  productChallenge('or-even1-atmost2zero', 'or', 'even-1s', 'atmost-two-0', {
    title: 'Even number of 1s, OR at most two 0s',
    examples: { yes: ['ε', '1', '000', '0011'], no: ['0001', '10000', '01000'] },
  }),
  productChallenge('or-start0even-start1odd', 'or', 'start0-even', 'start1-odd', {
    title: 'Starts with 0 and even length, OR starts with 1 and odd length',
    examples: { yes: ['00', '1', '100', '0110'], no: ['ε', '0', '10', '011'] },
  }),
  productChallenge('or-eps-or-0', 'or', 'only-eps', 'only-0', {
    title: 'The language {ε, 0}',
    task: 'Draw a DFA over {0,1} for the language **{ε, 0}**, as a product construction: A = {ε}, B = {0}, combined with OR.',
    examples: { yes: ['ε', '0'], no: ['1', '00', '01', '10'] },
    hint3: 'Combined: the grid has 2 × 3 = 6 pairs, but only a few are reachable. Accepting pairs: those where A is in "read nothing" OR B is in "read exactly 0". (Exam bonus: notice the pairs with both parts dead can be merged into one dead state.)',
  }),
);

// ---------------------------------------------------------------------------
// Phase 4: binary numbers, prefix balance, regular expressions
// ---------------------------------------------------------------------------

/** Picks a few short example strings in and out of the language (one per length where possible). */
function autoExamples(pred: (w: string) => boolean, maxLen = 6, n = 4, alphabet: string[] = B): { yes: string[]; no: string[] } {
  const yes: string[] = [], no: string[] = [];
  const seenYes = new Set<number>(), seenNo = new Set<number>();
  for (const w of allStrings(alphabet, maxLen)) {
    const show = w === '' ? 'ε' : w;
    if (pred(w)) {
      if (yes.length < n && !seenYes.has(w.length)) { yes.push(show); seenYes.add(w.length); }
    } else if (no.length < n && !seenNo.has(w.length)) { no.push(show); seenNo.add(w.length); }
  }
  return { yes, no };
}

const BIN_TIP =
  'In the exam: one state per remainder r = 0, 1, ..., n-1, and write the rule "reading bit b in state r goes to (2r + b) mod n". Say that ε counts as the number 0. That one sentence explains every arrow.';

function binaryChallenge(id: string, n: number, targets: number[], title: string, extra: { think?: string; hint3?: string; maxStates?: number } = {}): Challenge {
  const pred = (w: string) => targets.includes(binaryValueMod(w, n));
  return {
    id,
    group: 'binary',
    title,
    kind: 'DFA',
    alphabet: B,
    task: `Draw a DFA over {0,1} that reads a binary number (most significant bit first, leading zeros allowed) and accepts exactly when **${title.toLowerCase()}**. The empty string ε counts as the number 0.`,
    think:
      extra.think ??
      `You can not remember the whole number (it can be huge). But you only need its **remainder mod ${n}**. So ${n} states: r0 ... r${n - 1}.`,
    hints: [
      'Appending a bit b to a binary number x gives the number 2x + b. (Example: 101 is 5, then 1011 is 2·5 + 1 = 11.)',
      `So if x has remainder r, the new number has remainder (2r + b) mod ${n}. That is the arrow rule.`,
      extra.hint3 ?? `States r0..r${n - 1}, start in r0 (ε is 0). From r go to (2r) mod ${n} on 0 and (2r + 1) mod ${n} on 1. Accept r${targets.join(', r')}.`,
    ],
    examTip: BIN_TIP,
    examples: autoExamples(pred),
    predicate: pred,
    solution: () => binaryModDFA(n, targets),
    constraints: { maxStates: extra.maxStates ?? n },
  };
}

CHALLENGES.push(
  binaryChallenge('bin-div2', 2, [0], 'The number is divisible by 2', {
    think: 'Even numbers end in 0 in binary. But try the remainder method anyway: it works for every n, and here it gives 2 states.',
  }),
  binaryChallenge('bin-div3', 3, [0], 'The number is divisible by 3'),
  binaryChallenge('bin-mod3-is1', 3, [1], 'The number leaves remainder 1 when divided by 3', {
    hint3: 'Same three states as "divisible by 3". Only the accepting state changes: now r1 is the happy one.',
  }),
  binaryChallenge('bin-div4', 4, [0], 'The number is divisible by 4', {
    think: 'The remainder method gives 4 states r0..r3. (Shortcut you may notice: divisible by 4 means "ends in 00 or is ε/0", but the remainder DFA is always correct.)',
  }),
  binaryChallenge('bin-div5', 5, [0], 'The number is divisible by 5'),
);

const BAL_TIP =
  'In the exam: name each state after the current difference d = #1 - #0 and write "every prefix must keep d between ... and ...". Add ONE dead state for "a prefix broke the rule", with both arrows looping.';

function balanceChallenge(id: string, lo: number, hi: number, end: number | undefined, title: string, task: string, think: string, hint3: string): Challenge {
  const pred = (w: string) => balanceOK(w, lo, hi, end);
  return {
    id,
    group: 'balance',
    title,
    kind: 'DFA',
    alphabet: B,
    task,
    think,
    hints: [
      'Track only d = (number of 1s) - (number of 0s) of what you read so far. A 1 adds one, a 0 subtracts one.',
      `d may only take the values ${lo} ... ${hi}. One state per allowed value, plus one dead state for "too far".`,
      hint3,
    ],
    examTip: BAL_TIP,
    examples: autoExamples(pred),
    predicate: pred,
    solution: () => balanceDFA(lo, hi, end),
    constraints: { maxStates: hi - lo + 2 },
  };
}

CHALLENGES.push(
  balanceChallenge(
    'bal-0-2', 0, 2, undefined,
    'Every prefix: 0 ≤ #1 - #0 ≤ 2',
    'Draw a DFA over {0,1} for the strings w where **every prefix** of w has at least as many 1s as 0s, but at most 2 more 1s than 0s.',
    'Think of a pile of plates. 1 puts a plate on, 0 takes one off. The pile may never go below 0 and never above 2.',
    'States b0, b1, b2 (all accepting) and dead. b0 on 0 goes to dead, b2 on 1 goes to dead. Otherwise 1 goes up, 0 goes down.',
  ),
  balanceChallenge(
    'bal-abs1', -1, 1, undefined,
    'Every prefix: #1s and #0s differ by at most 1',
    'Draw a DFA over {0,1} for the strings w where in **every prefix** of w the number of 1s and the number of 0s differ by at most 1.',
    'The difference d = #1 - #0 may be -1, 0 or 1. Three "fine" states plus a dead state.',
    'States m1 (d = -1), b0 (d = 0), b1 (d = 1), all accepting, plus dead. From b0 both symbols are fine; from m1 a 0 kills it, from b1 a 1 kills it.',
  ),
  balanceChallenge(
    'bal-brackets3', 0, 3, 0,
    'Brackets with depth at most 3',
    'Read 1 as "(" and 0 as ")". Draw a DFA for the **correctly nested** bracket strings whose nesting depth is never more than 3. (Correctly nested: no prefix closes more than it opened, and at the end everything is closed.)',
    'Unlimited nesting needs unlimited memory (that is NOT regular, see the pumping lemma later). With depth at most 3 you only remember the depth 0..3.',
    'States b0..b3 and dead. Only b0 accepts (everything closed). 1 goes one deeper, 0 one shallower; b3 on 1 and b0 on 0 go to dead.',
  ),
  balanceChallenge(
    'bal-abs2-end0', -2, 2, 0,
    'Equal 1s and 0s, never more than 2 apart',
    'Draw a DFA over {0,1} for the strings with **the same number of 0s and 1s**, where in every prefix the counts differ by at most 2.',
    'd runs from -2 to 2: five fine states and a dead state. Accept only when d = 0 at the end.',
    'States m2, m1, b0, b1, b2, dead. Only b0 accepts. 1 moves right (d + 1), 0 moves left (d - 1); stepping past m2 or b2 goes to dead.',
  ),
);

const RE_TIP =
  'In the exam: write the regex with brackets around every union, then check it on one string that should match and one that should not. Graders love it when you add one sentence saying what each part does.';

function regexChallenge(
  id: string,
  group: 'regex' | 'toregex',
  title: string,
  answer: string,
  pred: (w: string) => boolean,
  text: { task: string; think: string; hints: [string, string, string] },
  fromDFA?: () => Machine,
): Challenge {
  return {
    id,
    group,
    title,
    kind: 'NFA',
    alphabet: B,
    task: text.task,
    think: text.think,
    hints: text.hints,
    examTip: group === 'regex' ? RE_TIP : 'In the exam: the safe method is the GNFA method. Add a new start and accept state, then remove the old states one by one, writing the new label R(p,r) ∪ R(p,q) R(q,q)* R(q,r) each time. Show every step.',
    examples: autoExamples(pred),
    predicate: pred,
    solution: () => thompson(parseRegex(answer), B),
    regex: { answer, fromDFA },
    ...(fromDFA ? { reference: fromDFA } : {}),
  };
}

const hasSuffix = (w: string, s: string) => w.endsWith(s);

CHALLENGES.push(
  regexChallenge('re-ends-01', 'regex', 'Ends with 01', '(0 ∪ 1)*01', (w) => hasSuffix(w, '01'), {
    task: 'Write a regular expression for all strings over {0,1} that **end with 01**.',
    think: 'Anything at all, and then exactly 01 at the end. "Anything at all" has a standard spelling.',
    hints: ['"Any string" is (0 ∪ 1)*.', 'Concatenation glues parts together: first part, then second part.', '(0 ∪ 1)*01'],
  }),
  regexChallenge('re-contains-11', 'regex', 'Contains 11', '(0 ∪ 1)*11(0 ∪ 1)*', (w) => w.includes('11'), {
    task: 'Write a regular expression for all strings over {0,1} that **contain 11** somewhere.',
    think: 'Anything, then 11, then anything.',
    hints: ['Use (0 ∪ 1)* for "anything".', 'Put 11 in the middle.', '(0 ∪ 1)*11(0 ∪ 1)*'],
  }),
  regexChallenge('re-even-length', 'regex', 'Even length', '((0 ∪ 1)(0 ∪ 1))*', (w) => w.length % 2 === 0, {
    task: 'Write a regular expression for all strings over {0,1} of **even length** (ε included).',
    think: 'An even-length string is a bunch of blocks of exactly 2 symbols.',
    hints: ['One block of 2 symbols: (0 ∪ 1)(0 ∪ 1).', 'Repeat a block any number of times (also zero times) with *.', '((0 ∪ 1)(0 ∪ 1))*'],
  }),
  regexChallenge('re-atmost-one-0', 'regex', 'At most one 0', '1*(ε ∪ 0)1*', (w) => count(w, '0') <= 1, {
    task: 'Write a regular expression for all strings over {0,1} with **at most one 0**.',
    think: 'Some 1s, maybe a single 0, then some 1s again.',
    hints: ['"Maybe a 0" is (ε ∪ 0).', 'Surround it with 1* on both sides.', '1*(ε ∪ 0)1*'],
  }),
  regexChallenge('re-even-1s', 'regex', 'Even number of 1s', '0*(10*10*)*', (w) => count(w, '1') % 2 === 0, {
    task: 'Write a regular expression for all strings over {0,1} with an **even number of 1s**.',
    think: 'Group the 1s into pairs. Between and around them, any number of 0s.',
    hints: ['One pair of 1s with 0s after each: 10*10*.', 'Repeat that pair-block with *, and allow 0s at the very beginning.', '0*(10*10*)*'],
  }),
  regexChallenge('re-no-11', 'regex', 'No two 1s in a row', '(0 ∪ 10)*(ε ∪ 1)', (w) => !w.includes('11'), {
    task: 'Write a regular expression for all strings over {0,1} that **do not contain 11**.',
    think: 'Every 1 must be followed by a 0, except possibly a 1 at the very end.',
    hints: ['Building blocks: "0" on its own, or "10" (a 1 safely followed by a 0).', 'Repeat the blocks with *, then allow one optional 1 at the end.', '(0 ∪ 10)*(ε ∪ 1)'],
  }),
  regexChallenge('re-same-ends', 'regex', 'Starts and ends with the same symbol', '0 ∪ 1 ∪ 0(0 ∪ 1)*0 ∪ 1(0 ∪ 1)*1', (w) => w.length > 0 && w[0] === w[w.length - 1], {
    task: 'Write a regular expression for the **non-empty** strings over {0,1} that start and end with the same symbol.',
    think: 'Split into cases: just one symbol, or starts with 0 and ends with 0, or starts with 1 and ends with 1.',
    hints: ['Strings of length 1 count: 0 and 1 both qualify.', 'A longer string starting and ending with 0: 0(0 ∪ 1)*0.', '0 ∪ 1 ∪ 0(0 ∪ 1)*0 ∪ 1(0 ∪ 1)*1'],
  }),
);

CHALLENGES.push(
  regexChallenge('tore-starts-1', 'toregex', 'DFA to regex: starts with 1', '1(0 ∪ 1)*', smallDFA('starts-1').predicate, {
    task: 'Here is a DFA. Write an **equivalent** regular expression.',
    think: 'Look at which paths reach an accepting state. Here: one arrow in, then a loop on everything.',
    hints: ['From the start, only a 1 leads somewhere good.', 'Once there, it loops on 0 and 1 forever.', '1(0 ∪ 1)*'],
  }, () => smallDFA('starts-1').machine()),
  regexChallenge('tore-atmost-one-0', 'toregex', 'DFA to regex: at most one 0', '1*(ε ∪ 0)1*', smallDFA('atmost-one-0').predicate, {
    task: 'Here is a DFA. Write an **equivalent** regular expression.',
    think: 'Two accepting states: "no 0 yet" and "exactly one 0". A regex for each path, then ∪ or a clever ε.',
    hints: ['Staying in the start state: 1*.', 'Going to the second state needs exactly one 0, then 1* again.', '1*(ε ∪ 0)1*'],
  }, () => smallDFA('atmost-one-0').machine()),
  regexChallenge('tore-odd-1s', 'toregex', 'DFA to regex: odd number of 1s', '0*1(0 ∪ 10*1)*', smallDFA('odd-1s').predicate, {
    task: 'Here is a DFA. Write an **equivalent** regular expression. Tip: try the GNFA Lab on it.',
    think: 'A loop between two states: think about how to come back to the accepting state.',
    hints: ['To reach the accepting state the first time: 0*1.', 'From the accepting state you come back either by a 0 (loop) or by 1 0* 1 (a round trip).', '0*1(0 ∪ 10*1)*'],
  }, () => smallDFA('odd-1s').machine()),
  regexChallenge('tore-even-length', 'toregex', 'DFA to regex: even length', '((0 ∪ 1)(0 ∪ 1))*', smallDFA('even-length').predicate, {
    task: 'Here is a DFA. Write an **equivalent** regular expression.',
    think: 'The start state is accepting and you return to it after every 2 symbols.',
    hints: ['A round trip from the start back to the start reads exactly 2 symbols.', 'Any symbol is (0 ∪ 1).', '((0 ∪ 1)(0 ∪ 1))*'],
  }, () => smallDFA('even-length').machine()),
  regexChallenge('tore-ends-010', 'toregex', 'DFA to regex: ends with 010', '(0 ∪ 1)*010', smallDFA('ends-010').predicate, {
    task: 'Here is a DFA. Write an **equivalent** regular expression. The DFA looks complicated, the language is not.',
    think: 'Do not eliminate states blindly. First ask: what language is this? Then write the regex for that.',
    hints: ['Test a few strings in the panel: which ones are accepted?', 'It accepts exactly the strings ending in 010.', '(0 ∪ 1)*010'],
  }, () => smallDFA('ends-010').machine()),
);

// ---------------------------------------------------------------------------
// Phase 6b: context-free grammars
// ---------------------------------------------------------------------------

const CFG_TIP =
  'In the exam: write the rules, then explain in one sentence per rule what it builds ("S -> aSb adds one a on the left and one b on the right"). Show one derivation of a short example string.';

function grammarChallenge(
  id: string,
  title: string,
  answer: string,
  pred: (w: string) => boolean,
  text: { task: string; think: string; hints: [string, string, string] },
  alphabet: string[] = B,
  maxLen = 10,
): Challenge {
  return {
    id,
    group: 'cfg',
    title,
    kind: 'PDA',
    alphabet,
    task: text.task,
    think: text.think,
    hints: text.hints,
    examTip: CFG_TIP,
    examples: autoExamples(pred, alphabet.length > 2 ? 5 : 6, 4, alphabet),
    predicate: pred,
    // grammar challenges are graded on the grammar text; there is no machine to draw
    solution: () => emptyMachine('PDA', alphabet),
    maxLen,
    grammar: { answer },
  };
}

const blocks = (w: string) => w.match(/^(0*)(1*)$/);

CHALLENGES.push(
  grammarChallenge('cfg-0n1n', 'n zeros then n ones', 'S -> 0S1 | ε', (w) => { const m = blocks(w); return !!m && m[1].length === m[2].length; }, {
    task: 'Write a grammar for **{ 0ⁿ1ⁿ | n ≥ 0 }**.',
    think: 'Build the string from the outside in: every step adds one 0 on the left AND one 1 on the right.',
    hints: ['One variable S is enough.', 'A rule like S -> 0S1 wraps the middle part.', 'S -> 0S1 | ε'],
  }),
  grammarChallenge('cfg-0n12n', 'twice as many ones', 'S -> 0S11 | ε', (w) => { const m = blocks(w); return !!m && 2 * m[1].length === m[2].length; }, {
    task: 'Write a grammar for **{ 0ⁿ1²ⁿ | n ≥ 0 }** (every 0 is matched by two 1s).',
    think: 'Same outside-in idea, but each step adds one 0 and TWO 1s.',
    hints: ['Start from the grammar for 0ⁿ1ⁿ.', 'Change what one step adds on the right.', 'S -> 0S11 | ε'],
  }),
  grammarChallenge('cfg-0i1j', 'at most as many zeros', 'S -> 0S1 | S1 | ε', (w) => { const m = blocks(w); return !!m && m[1].length <= m[2].length; }, {
    task: 'Write a grammar for **{ 0ⁱ1ʲ | i ≤ j }**.',
    think: 'Like 0ⁿ1ⁿ, but you may throw in extra 1s.',
    hints: ['Keep S -> 0S1 for the matched pairs.', 'Add a rule that produces one extra 1 without a 0.', 'S -> 0S1 | S1 | ε'],
  }),
  grammarChallenge('cfg-pal', 'palindromes', 'S -> 0S0 | 1S1 | 0 | 1 | ε', (w) => w === [...w].reverse().join(''), {
    task: 'Write a grammar for the **palindromes** over {0,1} (strings that read the same backwards).',
    think: 'A palindrome is: the same symbol on both ends, around a smaller palindrome. The middle can be empty or one symbol.',
    hints: ['Rules for the outer layer: S -> 0S0 and S -> 1S1.', 'Odd lengths need a single middle symbol.', 'S -> 0S0 | 1S1 | 0 | 1 | ε'],
  }),
  grammarChallenge('cfg-equal', 'equally many 0s and 1s', 'S -> 0S1S | 1S0S | ε', (w) => count(w, '0') === count(w, '1'), {
    task: 'Write a grammar for **{ w ∈ {0,1}* | w has as many 0s as 1s }**.',
    think: 'Look at the first symbol. If it is a 0, find the 1 that "balances" it: in between and after it, the counts are equal again.',
    hints: ['Split w = 0 u 1 v where u and v are balanced (or the same with 1 first).', 'That gives S -> 0S1S and the mirror rule.', 'S -> 0S1S | 1S0S | ε'],
  }),
  grammarChallenge('cfg-brackets', 'balanced brackets', 'S -> (S)S | ε', (w) => {
    let d = 0;
    for (const c of w) { d += c === '(' ? 1 : -1; if (d < 0) return false; }
    return d === 0;
  }, {
    task: 'Write a grammar for the **correctly nested brackets** over { (, ) }, like (()()) and ().',
    think: 'Every non-empty balanced string starts with ( and has a matching ) somewhere. Inside and after it: balanced again.',
    hints: ['Split w = ( u ) v with u and v balanced.', 'One rule for that split, one for the empty string.', 'S -> (S)S | ε'],
  }, ['(', ')'], 10),
  grammarChallenge('cfg-aibjck', 'i = j or j = k', 'S -> XC | AY\nX -> aXb | ε\nC -> cC | ε\nA -> aA | ε\nY -> bYc | ε', (w) => {
    const m = w.match(/^(a*)(b*)(c*)$/);
    return !!m && (m[1].length === m[2].length || m[2].length === m[3].length);
  }, {
    task: 'Write a grammar for **{ aⁱbʲcᵏ | i = j or j = k }**. (This is the classic inherently ambiguous language.)',
    think: '"or" means two separate grammars glued together with S -> first | second.',
    hints: ['Part 1: aⁿbⁿ followed by any c\'s. Part 2: any a\'s followed by bⁿcⁿ.', 'S -> XC | AY, where X makes aⁿbⁿ, C makes c*, A makes a*, Y makes bⁿcⁿ.', 'S -> XC | AY, X -> aXb | ε, C -> cC | ε, A -> aA | ε, Y -> bYc | ε'],
  }, ['a', 'b', 'c'], 7),
);

// ---------------------------------------------------------------------------
// Phase 6c: pushdown automata
// ---------------------------------------------------------------------------

const PDA_TIP =
  'In the exam: draw the PDA with labels "read, pop → push", mark the bottom of the stack with $ first, and write one sentence per state (e.g. "q2: push a 0 for every 0 read"). Then describe the idea in words: what goes on the stack, when it is popped, when you accept.';

type PdaSpec = Parameters<typeof buildPDA>[0];

function pdaChallenge(
  id: string,
  title: string,
  spec: PdaSpec,
  pred: (w: string) => boolean,
  text: { task: string; think: string; hints: [string, string, string]; model: string; ideas: [string, string][] },
  maxLen = 10,
): Challenge {
  return {
    id,
    group: 'pda',
    title,
    kind: 'PDA',
    alphabet: spec.alphabet,
    task: text.task,
    think: text.think,
    hints: text.hints,
    examTip: PDA_TIP,
    examples: autoExamples(pred, spec.alphabet.length > 2 ? 5 : 6, 4, spec.alphabet),
    predicate: pred,
    solution: () => buildPDA(spec),
    maxLen,
    words: { model: text.model, ideas: text.ideas.map(([t, re]) => ({ text: t, re })) },
  };
}

const PUSH_POP_IDEAS: [string, string][] = [
  ['Mark the bottom of the stack (e.g. with $)', 'bottom|\\$|marker'],
  ['Push something for each symbol of the first part', 'push'],
  ['Pop one for each symbol of the second part', 'pop'],
  ['Accept when the stack is back to the bottom marker and the input is used up', 'accept|empty|bottom'],
];

CHALLENGES.push(
  pdaChallenge('pda-0n1n', '0ⁿ1ⁿ with a stack', {
    alphabet: B, start: 's',
    states: [['s', 'Start (ε is fine)', true], ['p', 'Pushing one 0 per 0 read'], ['q', 'Popping one 0 per 1 read'], ['f', 'Every 0 was matched', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0', 'p'], ['p', '1,0->ε', 'q'], ['q', '1,0->ε', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => { const m = blocks(w); return !!m && m[1].length === m[2].length; }, {
    task: 'Draw a PDA for **{ 0ⁿ1ⁿ | n ≥ 0 }**.',
    think: 'The stack is a pile of plates. Put a plate on for each 0, take one off for each 1. Empty pile at the end = match.',
    hints: ['First push a bottom marker $ (ε, ε → $), so you can tell when the pile is empty.', 'Loop 0, ε → 0 while reading 0s. Switch to a popping state with 1, 0 → ε.', 'States s → p (push 0s) → q (pop on 1s) → f via ε, $ → ε. s and f accepting.'],
    model: 'Push $ first. For every 0 push a 0. On the first 1 switch to popping: pop a 0 for every 1. When only $ is left, pop it and accept. A 0 after a 1, or a missing 0, gets stuck.',
    ideas: PUSH_POP_IDEAS,
  }),
  pdaChallenge('pda-0n12n', 'Two 1s per 0', {
    alphabet: B, start: 's',
    states: [['s', 'Start (ε is fine)', true], ['p', 'Pushing two A per 0'], ['q', 'Popping one A per 1'], ['f', 'All matched', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->AA', 'p'], ['p', '1,A->ε', 'q'], ['q', '1,A->ε', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => { const m = blocks(w); return !!m && 2 * m[1].length === m[2].length; }, {
    task: 'Draw a PDA for **{ 0ⁿ1²ⁿ | n ≥ 0 }**.',
    think: 'Same plates idea. Either push two plates per 0, or pop one plate per two 1s.',
    hints: ['You may push a whole string: 0, ε → AA pushes two plates at once.', 'Then pop one A per 1.', 'Like 0ⁿ1ⁿ, but the loop on p is 0, ε → AA.'],
    model: 'Push $. For every 0 push two A. For every 1 pop one A. Accept when $ is on top and the input is finished.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['Push TWO symbols per 0 (or pop one per two 1s)', 'two|2|twice|double'], ['Pop for the 1s', 'pop'], ['Accept at the bottom marker', 'accept|empty|bottom']],
  }),
  pdaChallenge('pda-0i1j', 'At most as many 0s as 1s', {
    alphabet: B, start: 's',
    states: [['s', 'Start (ε is fine)', true], ['p', 'Pushing 0s'], ['q', 'Reading 1s: pop a 0, or ignore extra 1s'], ['f', 'Done', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0', 'p'], ['p', 'ε,ε->ε', 'q'], ['q', '1,0->ε|1,$->$', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => { const m = blocks(w); return !!m && m[1].length <= m[2].length; }, {
    task: 'Draw a PDA for **{ 0ⁱ1ʲ | i ≤ j }**.',
    think: 'Every 0 needs a 1, but extra 1s are allowed once all the 0s are used up.',
    hints: ['Push the 0s as usual, then move to a reading state with ε, ε → ε.', 'In the reading state, a 1 pops a 0. If only $ is left, a 1 is an extra: 1, $ → $ keeps the stack as it is.', 'Accept with ε, $ → ε when everything is matched.'],
    model: 'Push $, then a 0 for every 0. Then for each 1: pop a 0 if there is one, otherwise (only $ left) just read it. Accept when only $ remains: every 0 got its 1.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['Push for every 0', 'push'], ['Pop a 0 for a 1', 'pop'], ['Extra 1s are read without popping once the 0s are gone', 'extra|more|ignore|only \\$|left'], ['Accept at the bottom marker', 'accept|bottom']],
  }),
  pdaChallenge('pda-marked-pal', 'w#wᴿ (marked middle)', {
    alphabet: ['0', '1', '#'], start: 's',
    states: [['s', 'Start'], ['p', 'Pushing the first half'], ['q', 'Matching the second half'], ['f', 'Matched everything', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0|1,ε->1', 'p'], ['p', '#,ε->ε', 'q'], ['q', '0,0->ε|1,1->ε', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => { const i = w.indexOf('#'); if (i < 0 || w.indexOf('#', i + 1) >= 0) return false; return w.slice(0, i) === [...w.slice(i + 1)].reverse().join(''); }, {
    task: 'Draw a PDA for **{ w#wᴿ | w ∈ {0,1}* }**: a string, a #, then the same string backwards.',
    think: 'A stack gives things back in reverse order. That is exactly what wᴿ needs!',
    hints: ['Push every symbol you read before the #.', 'The # switches to matching: pop the same symbol you read.', 'p: 0,ε→0 and 1,ε→1; p -#,ε→ε-> q; q: 0,0→ε and 1,1→ε; q -ε,$→ε-> f.'],
    model: 'Push $. Push each symbol until the #. After the #, each symbol must equal the top of the stack, which is popped. Accept when only $ is left and the input is finished.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['Push the symbols of the first half', 'push'], ['The # switches from pushing to popping', '#|switch|middle'], ['Pop only if the symbol matches the top', 'match|same|equal'], ['Accept at the bottom marker', 'accept|bottom']],
  }, 8),
  pdaChallenge('pda-even-pal', 'Even palindromes wwᴿ (guess the middle)', {
    alphabet: B, start: 's',
    states: [['s', 'Start (ε is fine)', true], ['p', 'Pushing the first half'], ['q', 'Matching the second half'], ['f', 'Matched everything', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0|1,ε->1', 'p'], ['p', 'ε,ε->ε', 'q'], ['q', '0,0->ε|1,1->ε', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => w.length % 2 === 0 && w === [...w].reverse().join(''), {
    task: 'Draw a PDA for **{ wwᴿ | w ∈ {0,1}* }** (even-length palindromes). There is no # this time!',
    think: 'You do not know where the middle is. A PDA may GUESS (nondeterminism), like an NFA.',
    hints: ['Take w#wᴿ and replace the # arrow by an ε-arrow.', 'p -ε,ε→ε-> q is the guess "this is the middle".', 'If the guess is wrong that branch gets stuck, but the right guess accepts.'],
    model: 'Push $, then push symbols. Nondeterministically guess the middle with an ε-move, then pop one matching symbol per symbol read. Accept when only $ is left. Some branch guesses the middle correctly.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['Push the first half', 'push'], ['Guess the middle nondeterministically', 'guess|nondetermin'], ['Pop matching symbols', 'match|pop'], ['Accept at the bottom marker', 'accept|bottom']],
  }),
  pdaChallenge('pda-equal', 'Equally many 0s and 1s', {
    alphabet: B, start: 's',
    states: [['s', 'Start (ε is fine)', true], ['p', 'Stack holds the surplus of 0s or of 1s'], ['f', 'No surplus left', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '0,$->0$|0,0->00|0,1->ε|1,$->1$|1,1->11|1,0->ε', 'p'], ['p', 'ε,$->ε', 'f']],
  }, (w) => count(w, '0') === count(w, '1'), {
    task: 'Draw a PDA for **{ w ∈ {0,1}* | #₀(w) = #₁(w) }** (in any order, like 0110 or 1001).',
    think: 'The stack holds the SURPLUS: some 0s (more 0s so far) or some 1s (more 1s so far), never both.',
    hints: ['Reading a 0: if a 1 is on top, they cancel (pop it). Otherwise push a 0.', 'Reading a 1: the mirror image. Use the $ to know the stack is "empty".', 'One working state p with six loops: 0,$→0$  0,0→00  0,1→ε  1,$→1$  1,1→11  1,0→ε; accept via ε,$→ε.'],
    model: 'Push $. The stack holds the surplus symbols. A symbol that is different from the top cancels it (pop), otherwise it is pushed. Accept when only $ is left: no surplus, so equal counts.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['The stack stores the surplus (the difference)', 'surplus|more|differen|extra'], ['Different symbols cancel (pop)', 'cancel|pop'], ['Same symbols are pushed', 'push'], ['Accept when only the marker is left', 'accept|bottom|only']],
  }),
  pdaChallenge('pda-brackets', 'Balanced brackets', {
    alphabet: ['(', ')'], start: 's',
    states: [['s', 'Start (ε is fine)', true], ['p', 'One ( on the stack per unclosed bracket'], ['f', 'Everything closed', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', '(,ε->(|),(->ε', 'p'], ['p', 'ε,$->ε', 'f']],
  }, (w) => {
    let d = 0;
    for (const ch of w) { d += ch === '(' ? 1 : -1; if (d < 0) return false; }
    return d === 0;
  }, {
    task: 'Draw a PDA for the **correctly nested brackets** over { (, ) }.',
    think: 'This is how compilers check brackets: every ( goes on the stack, every ) removes one.',
    hints: ['Push $ first.', 'Loop (, ε → ( and ), ( → ε on one state.', 'Accept with ε, $ → ε. A ) with only $ on top gets stuck, which is what we want.'],
    model: 'Push $. Push a ( for every (. For every ) pop a (. If a ) comes when only $ is left, the branch is stuck. Accept when only $ is left at the end.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['Push for every (', 'push'], ['Pop for every )', 'pop'], ['Accept when everything is closed (only the marker left)', 'accept|bottom|closed']],
  }),
);

// ---------------------------------------------------------------------------
// Phase 6d: Turing machines
// ---------------------------------------------------------------------------

const TM_TIP =
  'In the exam: draw states and arrows "read → write, move" (□ for blank, here written _). Say where the head starts and which state accepts. Many exams also want a high-level description: 3 to 5 numbered steps in plain words, not the arrows.';

type TmSpec = Parameters<typeof buildTM>[0];
type TmText = { task: string; think: string; hints: [string, string, string]; model: string; ideas: [string, string][] };

function tmChallenge(id: string, title: string, spec: TmSpec, text: TmText, how: { decide: (w: string) => boolean } | { compute: (w: string) => string | null; anchored?: boolean; samples: string[] }, maxLen = 8): Challenge {
  const compute = 'compute' in how ? { f: how.compute, anchored: how.anchored } : undefined;
  const predicate = 'decide' in how ? how.decide : (w: string) => how.compute(w) !== null;
  return {
    id,
    group: 'tm',
    title,
    kind: 'TM',
    alphabet: spec.alphabet,
    task: text.task,
    think: text.think,
    hints: text.hints,
    examTip: TM_TIP,
    examples: 'samples' in how ? { yes: how.samples, no: [] } : autoExamples(predicate, spec.alphabet.length > 2 ? 5 : 6, 4, spec.alphabet),
    predicate,
    solution: () => buildTM(spec),
    maxLen,
    compute,
    words: { model: text.model, ideas: text.ideas.map(([t, re]) => ({ text: t, re })) },
  };
}

const flip = (w: string) => [...w].map((c) => (c === '0' ? '1' : '0')).join('');
const increment = (w: string) => (w === '' ? null : (BigInt('0b' + w) + 1n).toString(2).padStart(w.length, '0'));

CHALLENGES.push(
  tmChallenge('tm-flip', 'Flip every bit', {
    alphabet: B, start: 'q',
    states: [['q', 'Walking right, flipping each bit'], ['h', 'Reached the blank after the input: done', true]],
    edges: [['q', '0 -> 1, R|1 -> 0, R', 'q'], ['q', '_ -> S', 'h']],
  }, {
    task: 'Build a TM that **flips every bit**: 0 becomes 1 and 1 becomes 0. Example: 0110 ↦ 1001. Halt in an accepting state.',
    think: 'One pass from left to right is enough. What tells you the input is over?',
    hints: ['The head starts on the first symbol. Rewrite it and move right.', 'The first blank _ after the input means "finished".', 'One state q with 0 → 1, R and 1 → 0, R, then _ → S into an accepting state.'],
    model: 'Walk right over the input. Replace each 0 by 1 and each 1 by 0. At the first blank, stop in the accepting state.',
    ideas: [['Walk right through the input', 'right|walk|move'], ['Replace 0 by 1 and 1 by 0', 'replace|flip|swap|write|becomes'], ['Stop at the first blank', 'blank|_|□|end']],
  }, { compute: (w) => flip(w), samples: ['0110', '1', '000'] }),
  tmChallenge('tm-shift', 'Shift right (insert # at the front)', {
    alphabet: B, start: 's',
    states: [['s', 'First cell: write #, remember the old symbol'], ['c0', 'Carrying a 0 to the next cell'], ['c1', 'Carrying a 1 to the next cell'], ['h', 'Wrote the last carried symbol: done', true]],
    edges: [['s', '0 -> #, R', 'c0'], ['s', '1 -> #, R', 'c1'], ['s', '_ -> #, S', 'h'], ['c0', '0 -> R', 'c0'], ['c0', '1 -> 0, R', 'c1'], ['c0', '_ -> 0, S', 'h'], ['c1', '0 -> 1, R', 'c0'], ['c1', '1 -> R', 'c1'], ['c1', '_ -> 1, S', 'h']],
  }, {
    task: 'Shift the input one cell to the right and put a **#** in the first cell. Example: 011 ↦ #011, where # must be in the cell where the input started (cell 0). Halt in an accepting state.',
    think: 'You can only see one cell. To move a symbol one cell right you must REMEMBER it while you walk. A TM remembers things in its states!',
    hints: ['Use one state per symbol you are carrying: "carrying 0" and "carrying 1".', 'Write # into cell 0 and carry the old symbol. In each cell, write what you carry and pick up what was there.', 'c0: 0 → R (stay c0), 1 → 0, R (go to c1), _ → 0 (accept). c1 is the mirror image. s writes # and goes to c0 or c1.'],
    model: 'Write # in the first cell and remember the symbol that was there in the state. Move right; in every cell write the remembered symbol and remember the symbol that was there instead. At the blank write the last remembered symbol and accept.',
    ideas: [['Write # in the first cell', '#'], ['Remember the overwritten symbol in the state', 'remember|state|carry'], ['Write the remembered symbol one cell further right', 'write|next|right'], ['Stop at the blank after the input', 'blank|_|end']],
  }, { compute: (w) => '#' + w, anchored: true, samples: ['011', '1', '10'] }),
  tmChallenge('tm-plus1', 'Binary +1', {
    alphabet: B, start: 'r',
    states: [['r', 'Walking right to the end of the number'], ['c', 'Carry: adding 1 at this position'], ['h', 'Carry placed: done', true]],
    edges: [['r', '0,1 -> R', 'r'], ['r', '_ -> L', 'c'], ['c', '1 -> 0, L', 'c'], ['c', '0 -> 1, S|_ -> 1, S', 'h']],
  }, {
    task: 'The input is a binary number (not empty). Add **1** to it. Examples: 1011 ↦ 1100, 111 ↦ 1000. The tape is infinite in both directions.',
    think: 'Do it like on paper: start at the RIGHT end. 1 + 1 = 0, carry 1. Where does the carry stop?',
    hints: ['First walk right to the blank after the number, then step back left onto the last digit.', 'While you see 1: write 0 and keep going left (the carry moves on).', 'The first 0 or blank becomes 1, then accept.'],
    model: 'Go right to the end of the number, then one step left. While the head reads 1, replace it by 0 and move left (the carry). The first 0 or blank is replaced by 1, then stop and accept.',
    ideas: [['Go to the right end of the number first', 'end|right'], ['Turn 1s into 0s while moving left (carry)', 'carry|1.*0|0s'], ['The first 0 or blank becomes 1', 'first|becomes 1|by 1|replace'], ['Stop and accept', 'stop|accept|halt']],
  }, { compute: increment, samples: ['1011', '111', '0'] }, 7),
  tmChallenge('tm-0n1n', '0ⁿ1ⁿ by crossing off', {
    alphabet: B, start: 'q0',
    states: [['q0', 'Pick the next 0 and cross it off as X'], ['q1', 'Walking right to the first unmatched 1'], ['q2', 'Walking back left to the last X'], ['q3', 'No 0s left: check only Ys remain'], ['acc', 'Every 0 matched a 1', true]],
    edges: [['q0', '0 -> X, R', 'q1'], ['q0', 'Y -> R', 'q3'], ['q0', '_ -> S', 'acc'], ['q1', '0,Y -> R', 'q1'], ['q1', '1 -> Y, L', 'q2'], ['q2', '0,Y -> L', 'q2'], ['q2', 'X -> R', 'q0'], ['q3', 'Y -> R', 'q3'], ['q3', '_ -> S', 'acc']],
  }, {
    task: 'Build a TM that decides **{ 0ⁿ1ⁿ | n ≥ 0 }**. Accept the strings in the language, halt and reject all others.',
    think: 'A TM has no stack, but it can WRITE on the tape. Cross off one 0 and one 1 per round, like ticking items off a list.',
    hints: ['Cross the leftmost 0 off as X, run right to the first 1 and cross it off as Y.', 'Run back left to the X, step right and repeat.', 'When q0 sees Y instead of 0, all 0s are used: check that only Ys follow, then accept at the blank.'],
    model: 'Zig-zag: cross off the leftmost 0 with X, go right and cross off the first 1 with Y, go back to the X and repeat. When no 0 is left, check that only crossed-off Ys remain, then accept at the blank. Anything else gets stuck and rejects.',
    ideas: [['Cross off (mark) a 0 and a matching 1 in each round', 'cross|mark|X'], ['Zig-zag: go right, then back left', 'zig|back|left'], ['When the 0s are used up, check that no 1 is left', 'no 0|left|remain|check'], ['Accept at the blank', 'accept|blank']],
  }, { decide: (w) => /^0*1*$/.test(w) && count(w, '0') === count(w, '1') }),
  tmChallenge('tm-pal', 'Palindromes', {
    alphabet: B, start: 'q0',
    states: [['q0', 'Erase the first symbol and remember it'], ['a0', 'Remembered 0: walking to the right end'], ['a1', 'Remembered 1: walking to the right end'], ['b0', 'At the last symbol: must be 0'], ['b1', 'At the last symbol: must be 1'], ['back', 'Walking back to the left end'], ['acc', 'Nothing (or one symbol) left: palindrome', true]],
    edges: [['q0', '0 -> _, R', 'a0'], ['q0', '1 -> _, R', 'a1'], ['q0', '_ -> S', 'acc'], ['a0', '0,1 -> R', 'a0'], ['a0', '_ -> L', 'b0'], ['a1', '0,1 -> R', 'a1'], ['a1', '_ -> L', 'b1'], ['b0', '0 -> _, L', 'back'], ['b0', '_ -> S', 'acc'], ['b1', '1 -> _, L', 'back'], ['b1', '_ -> S', 'acc'], ['back', '0,1 -> L', 'back'], ['back', '_ -> R', 'q0']],
  }, {
    task: 'Build a TM that decides the **palindromes** over {0,1} (same forwards and backwards, like 0110 or 101).',
    think: 'Compare the first and the last symbol, erase both, repeat on what is left. Remember the first symbol in the state.',
    hints: ['Erase the first symbol (write _) and go to a state "remember 0" or "remember 1".', 'Walk to the right end, step left: the last symbol must match. Erase it too.', 'Walk back to the left end and repeat. If nothing (or one symbol) is left, accept.'],
    model: 'Erase the first symbol and remember it in the state. Walk to the right end and compare the last symbol: if it is different, reject; otherwise erase it too. Walk back to the left end and repeat. When nothing is left, accept.',
    ideas: [['Remember the first symbol (in the state)', 'remember'], ['Compare it with the last symbol', 'compare|last|match'], ['Erase both and repeat', 'erase|delete|repeat'], ['Accept when nothing is left', 'nothing|empty|accept']],
  }, { decide: (w) => w === [...w].reverse().join('') }, 7),
  tmChallenge('tm-0n1n2n', '0ⁿ1ⁿ2ⁿ (beyond PDAs)', {
    alphabet: ['0', '1', '2'], start: 'q0',
    states: [['q0', 'Cross off the next 0 as X'], ['q1', 'Find the first 1, cross it off as Y'], ['q2', 'Find the first 2, cross it off as Z'], ['q3', 'Walk back left to the last X'], ['q4', 'No 0s left: only Ys and Zs may remain'], ['acc', 'Every 0 got a 1 and a 2', true]],
    edges: [['q0', '0 -> X, R', 'q1'], ['q0', 'Y -> R', 'q4'], ['q0', '_ -> S', 'acc'], ['q1', '0,Y -> R', 'q1'], ['q1', '1 -> Y, R', 'q2'], ['q2', '1,Z -> R', 'q2'], ['q2', '2 -> Z, L', 'q3'], ['q3', '0,1,Y,Z -> L', 'q3'], ['q3', 'X -> R', 'q0'], ['q4', 'Y,Z -> R', 'q4'], ['q4', '_ -> S', 'acc']],
  }, {
    task: 'Build a TM that decides **{ 0ⁿ1ⁿ2ⁿ | n ≥ 0 }**. No PDA can do this, but a TM can!',
    think: 'Same crossing-off trick as 0ⁿ1ⁿ, with three letters per round.',
    hints: ['Per round: 0 → X, then the first 1 → Y, then the first 2 → Z.', 'Walk back to the X and repeat.', 'When q0 sees Y, check that only Y and Z are left, then accept at the blank.'],
    model: 'In each round cross off one 0 (X), the first 1 (Y) and the first 2 (Z), then go back to the X. When no 0 is left, check that only Ys and Zs remain and accept at the blank. If a letter is missing or out of order the machine gets stuck and rejects.',
    ideas: [['Cross off one 0, one 1 and one 2 per round', 'cross|mark'], ['Go back and repeat', 'back|repeat'], ['When the 0s are used up, check nothing else is left', 'no 0|remain|check|left'], ['Accept at the blank', 'accept|blank']],
  }, { decide: (w) => { const n = w.length / 3; return w === '0'.repeat(n) + '1'.repeat(n) + '2'.repeat(n); } }, 7),
);

// ---------------------------------------------------------------------------
// Phase 10: the PDA challenges named in the spec (alphabet {a, b})
// ---------------------------------------------------------------------------

CHALLENGES.push(
  pdaChallenge('pda-more-a', 'More a\'s than b\'s', {
    alphabet: AB, start: 's',
    states: [['s', 'Start: put down the bottom marker'], ['p', 'Stack holds the surplus of a\'s (A) or of b\'s (B)'], ['f', 'Ended with an A on top: more a\'s', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', 'a,$->A$|a,A->AA|a,B->ε|b,$->B$|b,B->BB|b,A->ε', 'p'], ['p', 'ε,A->A', 'f']],
  }, (w) => count(w, 'a') > count(w, 'b'), {
    task: 'Draw a PDA for **{ w ∈ {a,b}* | w has more a\'s than b\'s }** (any order, like aba or baa).',
    think: 'Same trick as "equally many": the stack holds the surplus. At the end, is the surplus made of a\'s?',
    hints: ['Push $ first. An a on top of B cancels it, otherwise push A. Mirror for b.', 'At the end, the surplus is on the stack. More a\'s means an A is on top.', 'Accept with ε, A → A into an accepting state (the input must be finished there).'],
    model: 'Push $. The stack stores the surplus: different letters cancel (pop), equal letters are pushed. At the end of the input, if an A (a surplus a) is on top, accept.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['The stack stores the surplus', 'surplus|differen|extra'], ['Different letters cancel', 'cancel|pop'], ['Accept if a surplus a is on top at the end', 'accept|top']],
  }),
  pdaChallenge('pda-odd-mid-a', 'Odd length, a in the middle', {
    alphabet: AB, start: 's',
    states: [['s', 'Start: put down the bottom marker'], ['p', 'First half: one X per letter'], ['q', 'Second half: pop one X per letter'], ['f', 'Both halves equally long', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', 'a,ε->X|b,ε->X', 'p'], ['p', 'a,ε->ε', 'q'], ['q', 'a,X->ε|b,X->ε', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => w.length % 2 === 1 && w[(w.length - 1) / 2] === 'a', {
    task: 'Draw a PDA for **{ w ∈ {a,b}* | |w| is odd and the middle letter is a }**.',
    think: 'Count the first half on the stack, guess the middle, then count the second half back down. The letters themselves do not matter, only the middle one.',
    hints: ['Push X for every letter of the first half.', 'Guess the middle: read an a WITHOUT touching the stack and switch to popping.', 'Pop one X per letter; accept when $ is back on top.'],
    model: 'Push $. Push an X for every letter. Nondeterministically guess the middle: it must be an a, read without changing the stack. Then pop one X per letter. Accept when only $ is left: both halves are equally long.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['Push one symbol per letter of the first half', 'push'], ['Guess the middle (it must be an a)', 'guess|middle'], ['Pop one per letter of the second half', 'pop'], ['Accept at the bottom marker', 'accept|bottom|only']],
  }),
  pdaChallenge('pda-twice-a', 'Twice as many a\'s as b\'s', {
    alphabet: AB, start: 's',
    states: [['s', 'Start: put down the bottom marker'], ['p', 'Stack: surplus as A (one per a) or B (one per missing a)'], ['r', 'A b used up one A and still needs one more'], ['f', 'Balanced: #a = 2·#b', true]],
    edges: [['s', 'ε,ε->$', 'p'], ['p', 'a,$->A$|a,A->AA|a,B->ε|b,$->BB$|b,B->BBB', 'p'], ['p', 'b,A->ε', 'r'], ['r', 'ε,A->ε|ε,$->B$', 'p'], ['p', 'ε,$->ε', 'f']],
  }, (w) => count(w, 'a') === 2 * count(w, 'b'), {
    task: 'Draw a PDA for **{ w ∈ {a,b}* | #a(w) = 2 · #b(w) }** (any order, like aab, aba, baa).',
    think: 'Each a is worth +1, each b is worth -2. Keep the running total on the stack: A plates for positive, B plates for negative.',
    hints: ['An a cancels a B, otherwise pushes an A. A b with B or $ on top pushes two B\'s.', 'A b with an A on top pops it and still owes one: go to a helper state.', 'The helper pops one more A, or (if $ is on top) pushes one B. Accept at $.'],
    model: 'Push $. Count with the stack: every a adds one (push A, or cancel a B), every b takes away two (pop two A, or push B plates when there are no A). A helper state handles a b that finds only one A. Accept when only $ is left: the total is zero.',
    ideas: [['Mark the bottom of the stack', 'bottom|\\$|marker'], ['a counts +1, b counts -2', 'two|2|twice'], ['Use the stack for the running total (cancel or push)', 'cancel|push|pop'], ['Accept when the total is zero (only the marker left)', 'accept|zero|only']],
  }, 9),
  pdaChallenge('pda-wwr-aba', 'wwᴿ where w contains aba', {
    alphabet: AB, start: 's',
    states: [['s', 'Start: put down the bottom marker'], ['p0', 'Pushing w, no progress towards aba'], ['pa', 'Pushing w, last letter a'], ['pab', 'Pushing w, last letters ab'], ['seen', 'Pushing w, aba already seen'], ['q', 'Matching wᴿ against the stack'], ['f', 'Matched everything', true]],
    edges: [['s', 'ε,ε->$', 'p0'], ['p0', 'b,ε->b', 'p0'], ['p0', 'a,ε->a', 'pa'], ['pa', 'a,ε->a', 'pa'], ['pa', 'b,ε->b', 'pab'], ['pab', 'a,ε->a', 'seen'], ['pab', 'b,ε->b', 'p0'], ['seen', 'a,ε->a|b,ε->b', 'seen'], ['seen', 'ε,ε->ε', 'q'], ['q', 'a,a->ε|b,b->ε', 'q'], ['q', 'ε,$->ε', 'f']],
  }, (w) => {
    if (w.length % 2) return false;
    const h = w.slice(0, w.length / 2);
    return h.includes('aba') && w.slice(w.length / 2) === [...h].reverse().join('');
  }, {
    task: 'Draw a PDA for **{ wwᴿ | w ∈ {a,b}* and w contains aba }**.',
    think: 'Two jobs at once: the stack checks wwᴿ, and the STATES check "aba appeared in w", like a little DFA running on the first half.',
    hints: ['Take the even-palindrome PDA (push, guess the middle, pop-match).', 'Split the pushing state into a DFA for "contains aba": nothing, a, ab, seen.', 'Only the "seen" state may guess the middle.'],
    model: 'Push $. While pushing the first half w, the states remember progress towards aba (nothing, a, ab, seen), like a DFA. Only after aba was seen, guess the middle nondeterministically, then pop and match each letter of wᴿ. Accept when only $ is left.',
    ideas: [['Push the first half', 'push'], ['States track progress towards aba (a small DFA)', 'state|dfa|progress|remember'], ['Guess the middle only after aba was seen', 'guess|middle'], ['Pop and match the second half', 'match|pop'], ['Accept at the bottom marker', 'accept|bottom|only']],
  }),
);
