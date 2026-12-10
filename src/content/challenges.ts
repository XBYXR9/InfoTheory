// Challenge definitions. Every challenge has a reference predicate (the "truth")
// and a reference solution (tested to match the predicate).
import { Machine, MachineKind } from '../lib/types';
import { buildDFA } from '../lib/build';
import { substringDFA } from '../lib/patterns';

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
}

export type ChallengeGroupId = 'warmup';

export interface ChallengeGroup {
  id: ChallengeGroupId;
  title: string;
  emoji: string;
  blurb: string;
}

export const GROUPS: ChallengeGroup[] = [
  { id: 'warmup', title: 'Warm-up DFAs', emoji: '🔥', blurb: 'Tiny machines with tiny memories. The habit you build here wins exam points.' },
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
