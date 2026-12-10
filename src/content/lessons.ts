// Lessons: short steps. Each step follows: analogy -> symbols -> worked example -> your turn.
import { Machine } from '../lib/types';
import { buildDFA } from '../lib/build';
import { substringDFA } from '../lib/patterns';
import { buildNFA } from '../lib/build';
import { libraryNFA } from './nfaLibrary';

export type Block =
  | { t: 'say'; text: string }
  | { t: 'formal'; text: string }
  | { t: 'example'; title?: string; text: string }
  | { t: 'tip'; text: string }
  | { t: 'demo'; machine: () => Machine; caption?: string; tryStrings?: string[] }
  | { t: 'quiz'; q: string; options: string[]; answer: number; why: string }
  | { t: 'yourTurn'; challengeId: string; text: string }
  /** Read-only subset construction table for an NFA from the library. */
  | { t: 'subsetTable'; nfaId: string }
  | { t: 'lab'; nfaId: string; text: string };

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


const nfaAThenB = () =>
  buildNFA({
    alphabet: ['a', 'b'],
    start: 'p',
    states: [['p', 'Have not committed to an a yet'], ['q', 'Guessed my a, waiting for a b'], ['r', 'Found an a and later a b', true]],
    edges: [['p', 'a,b', 'p'], ['p', 'a', 'q'], ['q', 'a,b', 'q'], ['q', 'b', 'r'], ['r', 'a,b', 'r']],
  });

LESSONS.push(
  {
    id: 'nfa',
    emoji: '🔮',
    title: 'NFAs: machines that guess',
    summary: 'Guessing, ε-moves, and why guessing does not make them stronger.',
    steps: [
      {
        heading: 'A machine with clones 👯',
        blocks: [
          { t: 'say', text: 'An NFA is a DFA that is allowed to be unsure. From one state, a symbol may lead to **two** places, or to **none**.' },
          { t: 'say', text: 'When there are two choices, imagine the machine **splits into clones**, one per choice. A clone with no arrow to follow simply vanishes. 💨' },
          { t: 'say', text: 'At the end: if **at least one clone** is in an accepting state, the string is accepted. One happy clone is enough.' },
          { t: 'formal', text: 'An NFA is a 5-tuple `(Q, Σ, δ, q0, F)` like a DFA, but `δ: Q × Σε → P(Q)`.\nIt returns a SET of states (maybe empty). `Σε` means Σ plus ε.' },
        ],
      },
      {
        heading: 'Guessing makes designs tiny',
        blocks: [
          { t: 'say', text: 'Task: strings over {a,b} with an a and later a b. The NFA lazily reads, then **guesses** "this a is my a", then waits for a b.' },
          { t: 'demo', machine: nfaAThenB, caption: 'Run "bab": watch the SET of current states grow and shrink.', tryStrings: ['ab', 'bab', 'ba', 'abba'] },
          { t: 'tip', text: 'In the exam, say WHERE the guess happens: "in p, on reading a, the NFA guesses that this a is followed later by a b".' },
          { t: 'quiz', q: 'An NFA reads a string. Two clones end in non-accepting states, one ends in an accepting state. What happens?', options: ['Rejected (majority vote)', 'Accepted', 'It depends on the order'], answer: 1, why: 'One accepting clone is enough. NFAs are optimists. 😄' },
        ],
      },
      {
        heading: 'ε-arrows: free teleports',
        blocks: [
          { t: 'say', text: 'An **ε-arrow** lets a clone jump to another state **without reading anything**. Like a free teleport. 🌀' },
          { t: 'say', text: 'So "where can I be?" always includes everything reachable by ε-arrows. That set is called the **ε-closure**.' },
          { t: 'formal', text: '`E(S)` = all states reachable from S using only ε-arrows (including S itself).\nThe NFA really starts in `E({q0})`.' },
          { t: 'demo', machine: () => libraryNFA('eps-0star1star')!.machine(), caption: '0*1*: the ε-arrow means "done with the 0s".', tryStrings: ['ε', '0011', '10'] },
          { t: 'quiz', q: 'In the NFA above (p -ε-> q), which states are active before reading anything?', options: ['{p}', '{q}', '{p,q}', '∅'], answer: 2, why: 'Start in p, and the ε-arrow lets a clone be in q for free: E({p}) = {p,q}.' },
        ],
      },
      {
        heading: 'Are NFAs more powerful? Nope!',
        blocks: [
          { t: 'say', text: 'Surprise: every NFA can be turned into a DFA that accepts the same language. Guessing saves STATES, not POWER.' },
          { t: 'say', text: 'The trick: a DFA can simulate all clones at once by remembering the **set** of states they are in. There are only finitely many sets (2^n), so it is still finite.' },
          { t: 'formal', text: 'Theorem: a language is regular ⟺ some NFA recognizes it ⟺ some DFA recognizes it.' },
          { t: 'quiz', q: 'An NFA has 4 states. At most how many states does the subset-construction DFA need?', options: ['4', '8', '16', 'infinitely many'], answer: 2, why: 'One DFA state per subset of the 4 NFA states: 2^4 = 16 (often far fewer are reachable).' },
          { t: 'yourTurn', challengeId: 'nfa-a-then-b', text: 'Draw the a-then-b NFA yourself, with at most 3 states.' },
        ],
      },
    ],
  },
  {
    id: 'subset',
    emoji: '🧩',
    title: 'NFA to DFA: the subset construction',
    summary: 'Step by step, with a table. A guaranteed exam question.',
    steps: [
      {
        heading: 'The idea in one sentence',
        blocks: [
          { t: 'say', text: 'Each DFA state is a **set** of NFA states: the answer to "which states could my clones be in right now?".' },
          { t: 'formal', text: 'Start: `E({q0})`.\nArrow: from set S on symbol a go to `E( ∪ δ(q, a) for q in S )`.\nAccepting: every set that contains at least one state of F.' },
          { t: 'tip', text: 'Only build sets you can actually reach from the start. And if a step leads nowhere, the answer is ∅: a dead state that loops to itself.' },
        ],
      },
      {
        heading: 'Worked example (no ε)',
        blocks: [
          { t: 'say', text: 'NFA for "ends with 10". Start in {p}. Reading 1 from p: p loops AND guesses q, so {p,q}. Reading 0 from {p,q}: p gives p, q gives r, so {p,r}.' },
          { t: 'demo', machine: () => libraryNFA('ends-10')!.machine(), caption: 'The NFA we convert.', tryStrings: ['10', '110', '101'] },
          { t: 'subsetTable', nfaId: 'ends-10' },
          { t: 'say', text: 'Three rows, so the DFA has 3 states. {p,r} contains the accepting r, so it is accepting.' },
        ],
      },
      {
        heading: 'Worked example with ε-arrows',
        blocks: [
          { t: 'say', text: 'With ε-arrows, do ONE extra thing after every move: close under ε. And do not forget the start state!' },
          { t: 'demo', machine: () => libraryNFA('sipser-n4')!.machine(), caption: 'Start q1 has an ε-arrow to q3, so the DFA starts in {q1,q3}.', tryStrings: ['a', 'b', 'ba', 'baba'] },
          { t: 'subsetTable', nfaId: 'sipser-n4' },
          { t: 'quiz', q: 'Why is {q1,q3} accepting here?', options: ['It is the start state', 'It contains q1, which is accepting in the NFA', 'Because q3 has an ε-arrow'], answer: 1, why: 'A set is accepting exactly when it contains an accepting NFA state.' },
        ],
      },
      {
        heading: 'Your turn',
        blocks: [
          { t: 'lab', nfaId: 'eps-loop', text: 'Fill in the table yourself in the lab. It checks every cell and explains mistakes.' },
          { t: 'yourTurn', challengeId: 'convert-ends-10', text: 'Then draw a converted DFA in the editor. It is graded by exact equivalence with the NFA.' },
        ],
      },
    ],
  },
);

export const UPCOMING_LESSONS = [
  'Combining DFAs: product construction for AND and OR',
  'Complement, and why flipping fails for NFAs',
  'Regular expressions and DFA to regex (GNFA)',
  'The pumping lemma',
  'Context-free grammars, CNF, pushdown automata',
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
