// Lessons: short steps. Each step follows: analogy -> symbols -> worked example -> your turn.
import { Machine } from '../lib/types';
import { buildDFA } from '../lib/build';
import { substringDFA } from '../lib/patterns';

export type Block =
  | { t: 'say'; text: string }
  | { t: 'formal'; text: string }
  | { t: 'example'; title?: string; text: string }
  | { t: 'tip'; text: string }
  | { t: 'demo'; machine: () => Machine; caption?: string; tryStrings?: string[] }
  | { t: 'quiz'; q: string; options: string[]; answer: number; why: string }
  | { t: 'yourTurn'; challengeId: string; text: string };

export interface LessonStep {
  heading: string;
  blocks: Block[];
}

export interface Lesson {
  id: string;
  emoji: string;
  title: string;
  summary: string;
  steps: LessonStep[];
}

const B = ['0', '1'];

const evenOnes = () =>
  buildDFA({
    alphabet: B,
    start: 'even',
    states: [
      ['even', 'Even number of 1s so far', true],
      ['odd', 'Odd number of 1s so far'],
    ],
    delta: { even: { 0: 'even', 1: 'odd' }, odd: { 0: 'odd', 1: 'even' } },
  });

const startsWith1 = () =>
  buildDFA({
    alphabet: B,
    start: 'start',
    states: [
      ['start', 'Nothing read yet'],
      ['yes', 'Started with 1', true],
      ['dead', 'Started with 0: doomed'],
    ],
    delta: { start: { 0: 'dead', 1: 'yes' }, yes: { 0: 'yes', 1: 'yes' }, dead: { 0: 'dead', 1: 'dead' } },
  });

export const LESSONS: Lesson[] = [
  {
    id: 'basics',
    emoji: '🔤',
    title: 'Alphabets, strings, languages',
    summary: 'The three words every exam question uses. Five minutes, promise.',
    steps: [
      {
        heading: 'The alphabet: your box of LEGO bricks',
        blocks: [
          { t: 'say', text: 'Imagine a box with only two kinds of LEGO bricks: a **0** brick and a **1** brick. That box is the **alphabet**.' },
          { t: 'formal', text: 'An alphabet is a finite, non-empty set of symbols. We write it **Σ** (sigma). Example: `Σ = {0,1}`.' },
          { t: 'example', text: '`{a,b}` is an alphabet. `{0,1,2,...,9}` is an alphabet. The set of all integers is NOT (it is infinite).' },
        ],
      },
      {
        heading: 'Strings: a row of bricks',
        blocks: [
          { t: 'say', text: 'Snap some bricks in a row and you have a **string** (also called a word). Order matters: `01` and `10` are different.' },
          { t: 'formal', text: 'A string over Σ is a finite sequence of symbols from Σ. Its length is written `|w|`. Example: `|0110| = 4`.' },
          { t: 'say', text: 'You can also snap together ZERO bricks. That is the **empty string**, written **ε** (epsilon). It has length 0. It is a real string, not "nothing at all". 🫥' },
          { t: 'formal', text: '`|ε| = 0`, and `εw = wε = w` for every string w. **Σ*** means "all strings over Σ, including ε".' },
          { t: 'quiz', q: 'How long is the string ε?', options: ['1', '0', 'It is not a string', 'Undefined'], answer: 1, why: 'ε is the string with zero symbols, so its length is 0. It IS a string.' },
        ],
      },
      {
        heading: 'Languages: a club with a guest list',
        blocks: [
          { t: 'say', text: 'A **language** is a club. Some strings are on the guest list, all the others are not. That is it. 🎟️' },
          { t: 'formal', text: 'A language over Σ is any set of strings over Σ, so `L ⊆ Σ*`. It can be finite or infinite.' },
          { t: 'example', title: 'Worked example', text: '`L = { w ∈ {0,1}* | w has an even number of 1s }`. Then `ε ∈ L` (zero 1s is even), `0110 ∈ L`, `1 ∉ L`.' },
          { t: 'tip', text: 'Do not mix up these three: `∅` (the empty language, no strings at all), `{ε}` (a language with exactly one string, the empty one), and `ε` (a string, not a language).' },
          { t: 'quiz', q: 'Which language contains exactly one string?', options: ['∅', '{ε}', 'Σ*', 'ε'], answer: 1, why: '{ε} contains one string: the empty string. ∅ contains none. Σ* contains infinitely many. ε is a string, not a set.' },
          { t: 'quiz', q: 'Let L be "strings over {0,1} that end in 0". Is ε in L?', options: ['Yes', 'No'], answer: 1, why: 'ε has no last symbol, so it does not end in 0. Edge cases with ε are a favourite exam trap.' },
        ],
      },
    ],
  },
  {
    id: 'dfa',
    emoji: '🤖',
    title: 'DFAs: a machine with a tiny memory',
    summary: 'The key habit: ask "what is the least I need to remember?" and name every state by its meaning.',
    steps: [
      {
        heading: 'A goldfish that reads strings 🐟',
        blocks: [
          { t: 'say', text: 'A DFA is a goldfish reading a string one symbol at a time, left to right. It cannot go back. It cannot write notes. Its whole memory is "which state am I in?".' },
          { t: 'say', text: 'At the end it shouts YES (accept) if it is in an accepting state, otherwise NO (reject).' },
          { t: 'formal', text: 'A DFA is a 5-tuple `(Q, Σ, δ, q0, F)`: states Q, alphabet Σ, transition function `δ: Q × Σ → Q`, start state `q0 ∈ Q`, accepting states `F ⊆ Q`.' },
          { t: 'say', text: '"Deterministic" means: from every state, for every symbol, there is **exactly one** arrow. No choices, no guessing.' },
        ],
      },
      {
        heading: 'The golden question: what is the least I need to remember?',
        blocks: [
          { t: 'say', text: 'Task: accept strings with an even number of 1s. Do you need to count the 1s? No! You only need to know: is the count even or odd so far?' },
          { t: 'say', text: 'Two facts = two states. Name them by their meaning: **even** and **odd**. Reading a 0 changes nothing. Reading a 1 flips.' },
          { t: 'demo', machine: evenOnes, caption: 'Press a chip or type a string and press Run. Watch the glowing state.', tryStrings: ['ε', '1', '11', '1011'] },
          { t: 'tip', text: 'Exam habit: next to every state write one line, like "even: an even number of 1s read so far". This alone earns marks, even if an arrow is wrong.' },
          { t: 'quiz', q: 'For "the number of 0s is divisible by 3", how many states do you need?', options: ['2', '3', '4', 'infinitely many'], answer: 1, why: 'You only need the count of 0s modulo 3: remainder 0, 1 or 2. Three facts, three states.' },
        ],
      },
      {
        heading: 'Running a DFA by hand',
        blocks: [
          { t: 'example', title: 'Worked example', text: 'Even-1s DFA on `1011`: start in **even**. Read 1 -> odd. Read 0 -> odd. Read 1 -> even. Read 1 -> odd. End in odd, which is not accepting: **reject**. (Three 1s is odd. ✔️)' },
          { t: 'formal', text: 'M accepts w = w1...wn if there are states r0,...,rn with `r0 = q0`, `r(i+1) = δ(ri, w(i+1))`, and `rn ∈ F`. The language of M is `L(M) = { w | M accepts w }`.' },
          { t: 'yourTurn', challengeId: 'even-ones', text: 'Now draw it yourself. It is the first challenge.' },
        ],
      },
    ],
  },
  {
    id: 'conventions',
    emoji: '✏️',
    title: 'Drawing conventions and dead states',
    summary: 'Start arrow, double circle, one arrow per symbol, and the trap state everyone forgets.',
    steps: [
      {
        heading: 'How to draw a DFA so a grader smiles',
        blocks: [
          { t: 'say', text: 'Four rules. Think of them as the grammar of drawings.' },
          { t: 'formal', text: '1. A short arrow from nowhere points at the **start state**.\n2. **Accepting** states get a double circle.\n3. Every state has **exactly one** outgoing arrow per symbol.\n4. Several symbols on one arrow are written `0,1`.' },
          { t: 'tip', text: 'In this app: tick "Start" and "Accepting" in the state card. Drag from the rim of a state to draw an arrow, then pick the symbols.' },
        ],
      },
      {
        heading: 'Dead states (a.k.a. trap states) 🪤',
        blocks: [
          { t: 'say', text: 'Sometimes a string is doomed early. "Starts with 1" and the first symbol is 0? Game over, nothing can save it.' },
          { t: 'say', text: 'So you add a **dead state**: not accepting, and every symbol loops back to itself. Once you fall in, you never get out.' },
          { t: 'demo', machine: startsWith1, caption: 'The dead state catches everything that started with 0.', tryStrings: ['1', '10', '0', '01'] },
          { t: 'tip', text: 'In exams some courses allow leaving out the dead state "by convention". The safe move: draw it. A complete DFA is never marked wrong for being complete.' },
          { t: 'quiz', q: 'A DFA over {0,1} has 4 states. How many arrows (counting each symbol separately) must it have?', options: ['4', '6', '8', 'It depends'], answer: 2, why: 'One arrow per state per symbol: 4 × 2 = 8. A DFA is always complete.' },
        ],
      },
      {
        heading: 'Pattern matching: the fall-back idea',
        blocks: [
          { t: 'say', text: 'For "contains 11", remember how much of the pattern you have matched: nothing, "1", or "11" (found!).' },
          { t: 'say', text: 'When the next symbol breaks the match, do not always go back to the start. Keep the longest ending that still starts the pattern. That is the fall-back arrow.' },
          { t: 'demo', machine: () => substringDFA('11', B), caption: 'm0 = matched nothing, m1 = matched "1", m2 = found 11.', tryStrings: ['0110', '1010', '11'] },
          { t: 'yourTurn', challengeId: 'contains-11', text: 'Try "contains 11" yourself, then go for the big one: 101110.' },
        ],
      },
    ],
  },
];

export const UPCOMING_LESSONS = [
  'NFAs: guessing, epsilon moves, and why they are not more powerful',
  'NFA to DFA: the subset construction, step by step',
  'Combining DFAs: product construction for AND and OR',
  'Complement, and why flipping fails for NFAs',
  'Regular expressions and DFA to regex (GNFA)',
  'The pumping lemma',
  'Context-free grammars, CNF, pushdown automata',
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
