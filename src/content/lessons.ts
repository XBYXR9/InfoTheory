// Lessons: short steps. Each step follows: analogy -> symbols -> worked example -> your turn.
import { Machine } from '../lib/types';
import { buildDFA } from '../lib/build';
import { substringDFA, binaryModDFA, balanceDFA } from '../lib/patterns';
import { parseRegex, thompson } from '../lib/regex';
import { buildNFA } from '../lib/build';
import { libraryNFA } from './nfaLibrary';
import { buildPDA } from '../lib/pda';
import { buildTM } from '../lib/tm';
import { smallDFA } from './dfaLibrary';
import { complement, product } from '../lib/constructions';
import type { Route } from '../App';

export type Block =
  | { t: 'say'; text: string }
  | { t: 'formal'; text: string }
  | { t: 'example'; title?: string; text: string }
  | { t: 'tip'; text: string }
  | { t: 'demo'; machine: () => Machine; caption?: string; tryStrings?: string[]; /** deliberately broken example */ broken?: boolean }
  | { t: 'quiz'; q: string; options: string[]; answer: number; why: string }
  | { t: 'yourTurn'; challengeId: string; text: string }
  /** Read-only subset construction table for an NFA from the library. */
  | { t: 'subsetTable'; nfaId: string }
  | { t: 'lab'; nfaId: string; text: string }
  /** A button that opens another page (e.g. the Merge Lab). */
  | { t: 'goto'; route: Route; title: string; text: string; button: string }
  | { t: 'words'; title: string; prompt: string; model: string; ideas: { text: string; re: string }[] };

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

const noDead = () =>
  buildNFA(
    {
      alphabet: B,
      start: 'start',
      states: [['start', 'Nothing read yet'], ['yes', 'Started with 1', true]],
      edges: [['start', '1', 'yes'], ['yes', '0,1', 'yes']],
    },
    'DFA',
  );

LESSONS.push(
  {
    id: 'product',
    emoji: '🤝',
    title: 'Combining DFAs: the product construction',
    summary: 'AND and OR of two languages by running two machines side by side.',
    steps: [
      {
        heading: 'Two goldfish, one string 🐟🐟',
        blocks: [
          { t: 'say', text: 'You want "odd number of 1s AND even number of 0s". Two easy questions glued together.' },
          { t: 'say', text: 'Idea: give the string to TWO goldfish at once. Goldfish A watches the 1s, goldfish B watches the 0s. Each reads every symbol.' },
          { t: 'say', text: 'The combined machine just remembers **both** goldfish positions as a pair: (where A is, where B is).' },
          { t: 'formal', text: 'Given `M1 = (Q1, Σ, δ1, s1, F1)` and `M2 = (Q2, Σ, δ2, s2, F2)`:\n`Q = Q1 × Q2` (all pairs), start `(s1, s2)`\n`δ((p,q), a) = (δ1(p,a), δ2(q,a))`\nAND: `F = F1 × F2`. OR: `F = (F1 × Q2) ∪ (Q1 × F2)`.' },
        ],
      },
      {
        heading: 'Worked example: odd 1s AND even 0s',
        blocks: [
          { t: 'say', text: 'First the two small machines. A tracks the parity of 1s, B the parity of 0s.' },
          { t: 'demo', machine: () => smallDFA('odd-1s').machine(), caption: 'A: odd number of 1s', tryStrings: ['1', '11'] },
          { t: 'demo', machine: () => smallDFA('even-0s').machine(), caption: 'B: even number of 0s', tryStrings: ['0', '00'] },
          { t: 'say', text: 'Now the grid of 2 × 2 = 4 pairs. Run a string and watch ONE pair glow at a time: that is both goldfish moving together.' },
          { t: 'demo', machine: () => product(smallDFA('odd-1s').machine(), smallDFA('even-0s').machine(), 'and'), caption: 'Columns = state of A, rows = state of B. Only (o,E) accepts.', tryStrings: ['1', '10', '100', '0110'] },
          { t: 'quiz', q: 'Same grid, but with OR (odd 1s OR even 0s). How many pairs accept?', options: ['1', '2', '3', '4'], answer: 2, why: 'Every pair where A accepts (o,E), (o,O) or B accepts (e,E), (o,E): that is (o,E), (o,O), (e,E). Three pairs.' },
        ],
      },
      {
        heading: 'Drawing the grid on paper',
        blocks: [
          { t: 'say', text: 'Lay it out as a table: columns for A states, rows for B states. Arrows that change only A move sideways, arrows that change only B move up or down.' },
          { t: 'tip', text: 'Exam checklist: (1) both small DFAs with meanings, (2) the words "product construction", (3) the grid, (4) the arrow rule, (5) the accepting rule for AND or OR.' },
          { t: 'quiz', q: 'A has 3 states and B has 4 states. How many pairs does the full grid have?', options: ['7', '12', '16', '81'], answer: 1, why: '3 × 4 = 12 pairs. Some may be unreachable, which is fine.' },
          { t: 'quiz', q: 'Can the product construction also do AND for NFAs?', options: ['No, never', 'Yes, it works for NFAs too (pairs of sets)', 'Only for OR'], answer: 1, why: 'Running two machines in parallel works for NFAs as well. But in this course you usually combine DFAs, which is simplest.' },
        ],
      },
      {
        heading: 'Your turn',
        blocks: [
          { t: 'goto', route: { name: 'mergeLab' }, title: '🤝 Merge Lab', text: 'Pick two small DFAs, get the empty grid of pairs, and draw the arrows yourself. It checks every arrow and can animate the answer.', button: 'Open the Merge Lab →' },
          { t: 'yourTurn', challengeId: 'and-odd1-even0', text: 'Then the full exam version: draw A, then B, then the combined machine.' },
        ],
      },
    ],
  },
  {
    id: 'complement',
    emoji: '🔄',
    title: 'Complement, and why flipping fails for NFAs',
    summary: 'Swap accepting and non-accepting. Easy for DFAs, a trap for NFAs.',
    steps: [
      {
        heading: 'Opposite day 🙃',
        blocks: [
          { t: 'say', text: 'You have a DFA for L. You want the opposite: every string NOT in L. Just make every "yes" a "no" and every "no" a "yes".' },
          { t: 'formal', text: 'For a DFA `M = (Q, Σ, δ, q0, F)`, the complement machine is `M\' = (Q, Σ, δ, q0, Q \\ F)`.\nThen `L(M\') = Σ* \\ L(M)`.' },
          { t: 'demo', machine: () => complement(smallDFA('even-1s').machine()), caption: 'The even-1s DFA, flipped: now it accepts an odd number of 1s.', tryStrings: ['1', '11', '101'] },
        ],
      },
      {
        heading: 'Trap 1: the DFA must be complete',
        blocks: [
          { t: 'say', text: 'Here is "starts with 1" drawn WITHOUT a dead state. On the string 0 it gets stuck and rejects.' },
          { t: 'demo', broken: true, machine: noDead, caption: 'No dead state. Try 0: stuck, rejected.', tryStrings: ['0', '1'] },
          { t: 'say', text: 'Flip it and 0 is STILL rejected, because a stuck machine rejects no matter which states are accepting. The flipped machine is wrong!' },
          { t: 'tip', text: 'Always add the dead state before complementing. The dead state is non-accepting, so after flipping it becomes accepting and catches exactly those strings.' },
        ],
      },
      {
        heading: 'Trap 2: NFAs',
        blocks: [
          { t: 'say', text: 'NFA for "ends with 10". Flip its states and try the string 10.' },
          { t: 'demo', machine: () => complement(libraryNFA('ends-10')!.machine()), caption: 'The ends-with-10 NFA, flipped. Try 10: it is ACCEPTED, although 10 ends with 10!', tryStrings: ['10', '1', '0'] },
          { t: 'say', text: 'Why? An NFA accepts if **some** clone is happy. After reading 10, one clone sits in p (now accepting). Flipping turns "some clone accepts" into "some clone rejects", which is not the opposite.' },
          { t: 'formal', text: 'Correct way: first turn the NFA into a DFA (subset construction), THEN flip.' },
          { t: 'quiz', q: 'You flip the accepting states of an NFA N. The new machine accepts...', options: ['exactly the complement of L(N)', 'strings where SOME branch ends in a non-accepting state', 'nothing'], answer: 1, why: 'It accepts if some branch ends in a (formerly) non-accepting state. That is not the complement.' },
        ],
      },
      {
        heading: 'Closure: what this proves',
        blocks: [
          { t: 'say', text: 'Regular languages are **closed** under complement, intersection and union: do the operation on regular languages and you get a regular language again.' },
          { t: 'formal', text: 'Complement: flip a complete DFA.\nIntersection: product with AND.\nUnion: product with OR (or an NFA with ε-arrows to both).' },
          { t: 'tip', text: 'Exam proof template: "Let M = (Q, Σ, δ, q0, F) be a DFA with L(M) = L. Define M\' = (Q, Σ, δ, q0, Q \\ F). For every w, M\' ends in the same state as M, so w ∈ L(M\') iff that state is not in F iff w ∉ L. Hence the complement of L is regular."' },
          { t: 'yourTurn', challengeId: 'not-101', text: 'Practice: "does NOT contain 101" is exactly a complement.' },
        ],
      },
    ],
  },
);

LESSONS.push(
  {
    id: 'binary',
    emoji: '🔢',
    title: 'Counting tricks: remainders and balance',
    summary: 'Binary numbers divisible by n, and "every prefix" balance rules.',
    steps: [
      {
        heading: 'The number is too big, the remainder is not 🧮',
        blocks: [
          { t: 'say', text: 'A DFA reads 1011 bit by bit. Can it check "the number is divisible by 3"? It can not remember the number, it can grow forever.' },
          { t: 'say', text: 'Trick: it only needs the **remainder**. Like checking a long bill by only keeping the last digit of the total in your head.' },
          { t: 'formal', text: 'Reading bit b after a number x gives `2x + b`.\nSo the remainder goes `r -> (2r + b) mod n`.\nStates `r0 ... r(n-1)`, start `r0` (ε counts as 0), accept the remainders you want.' },
          { t: 'example', title: 'Run 110 (that is 6)', text: 'r0 -1-> r1 (1), r1 -1-> r0 (3 is 0 mod 3), r0 -0-> r0 (6 is 0 mod 3). Ends in r0: divisible by 3. ✅' },
        ],
      },
      {
        heading: 'The divisible-by-3 DFA',
        blocks: [
          { t: 'demo', machine: () => binaryModDFA(3), caption: 'State r means "the bits so far have remainder r mod 3".', tryStrings: ['11', '110', '1001', '111'] },
          { t: 'quiz', q: 'You are in r2 (mod 3) and read a 1. Where do you go?', options: ['r0', 'r1', 'r2'], answer: 2, why: '(2·2 + 1) mod 3 = 5 mod 3 = 2. So you stay in r2.' },
          { t: 'quiz', q: 'How many states does the remainder DFA for "divisible by 5" have?', options: ['2', '5', '10', '32'], answer: 1, why: 'One state per remainder 0..4, so 5 states.' },
          { t: 'tip', text: 'Exam sentence that earns the marks: "State r_i means the prefix read so far is a binary number congruent to i mod n. Reading b leads to r_(2i+b mod n)."' },
        ],
      },
      {
        heading: 'Every prefix: the balance trick ⚖️',
        blocks: [
          { t: 'say', text: 'Second classic: "in every prefix the number of 1s minus the number of 0s stays between 0 and 2". Think of a pile of plates: 1 puts one on, 0 takes one off.' },
          { t: 'say', text: 'Remember only the pile height. Since it must stay in 0..2, that is just 3 values, plus a dead state for "a prefix broke the rule".' },
          { t: 'demo', machine: () => balanceDFA(0, 2), caption: 'b0, b1, b2: current height. Too high or too low: dead forever.', tryStrings: ['1010', '110', '0', '111'] },
          { t: 'quiz', q: 'Why is "equal number of 0s and 1s" (with NO limit) not doable like this?', options: ['It is, with 3 states', 'The difference can get arbitrarily large, so you would need infinitely many states', 'Because of ε'], answer: 1, why: 'Without a bound the difference can be anything. A DFA has finitely many states. (The pumping lemma will prove it properly.)' },
          { t: 'yourTurn', challengeId: 'bin-div3', text: 'Draw the divisible-by-3 DFA yourself.' },
        ],
      },
    ],
  },
  {
    id: 'regex',
    emoji: '✍️',
    title: 'Regular expressions',
    summary: 'A short formula for a language: ∪, gluing and star.',
    steps: [
      {
        heading: 'Recipes for strings 🍳',
        blocks: [
          { t: 'say', text: 'A DFA is a machine. A regular expression is a **recipe**: a short formula that says which strings belong.' },
          { t: 'say', text: 'Three moves: **choose** (∪), **glue** (write next to each other), **repeat** (*).' },
          { t: 'formal', text: 'Base: `∅` (no strings), `ε` (just the empty string), `a` for each symbol a.\nIf R, S are regexes: `R ∪ S`, `RS`, `R*` are regexes.\n`L(R*) = {ε} ∪ L(R) ∪ L(R)L(R) ∪ ...`' },
          { t: 'example', title: 'Read it out loud', text: '(0 ∪ 1)*01 = "any string, then 01" = all strings ending in 01.' },
        ],
      },
      {
        heading: 'Who binds strongest?',
        blocks: [
          { t: 'say', text: 'Like × before + in maths: **star first, then gluing, then ∪**.' },
          { t: 'quiz', q: 'What does 01* mean?', options: ['(01)*', '0(1*)', '0 ∪ 1*'], answer: 1, why: 'Star binds strongest, so only the 1 is starred: a 0 followed by any number of 1s.' },
          { t: 'quiz', q: 'What does 0 ∪ 10 mean?', options: ['(0 ∪ 1)0', '0 ∪ (10)'], answer: 1, why: 'Gluing binds stronger than ∪: either "0" or "10".' },
          { t: 'quiz', q: 'Is (0 ∪ 1)* the same as 0* ∪ 1*?', options: ['Yes', 'No'], answer: 1, why: 'No! 01 is in (0 ∪ 1)* but not in 0* ∪ 1* (that one only has all-0 or all-1 strings).' },
          { t: 'tip', text: 'Useful facts: ∅* = ε. εR = R. R ∪ ∅ = R. R∅ = ∅ (gluing with nothing gives nothing!).' },
        ],
      },
      {
        heading: 'Every regex is an NFA (Thompson)',
        blocks: [
          { t: 'say', text: 'Each piece of the recipe becomes a small NFA block, connected with ε-arrows. ∪ = fork, gluing = chain, * = loop back.' },
          { t: 'demo', machine: () => thompson(parseRegex('(0 ∪ 1)*01'), B), caption: 'Thompson NFA for (0 ∪ 1)*01. Lots of ε-arrows, but completely mechanical.', tryStrings: ['01', '1101', '10'] },
          { t: 'formal', text: 'Kleene: a language is regular ⟺ some regular expression describes it.\n(regex → NFA: Thompson. DFA → regex: GNFA method, next lesson.)' },
          { t: 'yourTurn', challengeId: 're-ends-01', text: 'Write your first regex. You will see it turned into an NFA as you type.' },
        ],
      },
    ],
  },
  {
    id: 'gnfa',
    emoji: '🔄',
    title: 'DFA to regex: the GNFA method',
    summary: 'Remove states one by one; arrows get regex labels.',
    steps: [
      {
        heading: 'Arrows that read whole regexes',
        blocks: [
          { t: 'say', text: 'A GNFA is like an NFA, but arrows are labelled with **regexes** instead of single symbols. An arrow labelled 10*1 can swallow 11, 101, 1001, ... in one go.' },
          { t: 'say', text: 'Plan: keep removing states and fix the labels so nothing is lost. At the end only two states are left, and the one arrow between them IS the regex.' },
          { t: 'formal', text: 'Step 0: new start S with ε → old start; new accept A with ε from each old accepting state.\nRemove q: for every p → q → r,\n`R\'(p,r) = R(p,r) ∪ R(p,q) R(q,q)* R(q,r)`\nA missing arrow counts as ∅.' },
        ],
      },
      {
        heading: 'Worked example: even number of 1s',
        blocks: [
          { t: 'demo', machine: () => smallDFA('even-1s').machine(), caption: 'States e (even, accepting) and o (odd).' },
          { t: 'example', title: 'Step 0', text: 'S -ε-> e, e -ε-> A. Arrows: e loops on 0, e -1-> o, o loops on 0, o -1-> e.' },
          { t: 'example', title: 'Remove o', text: 'Only path through o: e → o → e.\nNew loop on e: R(e,e) ∪ R(e,o) R(o,o)* R(o,e) = 0 ∪ 1 0* 1.' },
          { t: 'example', title: 'Remove e', text: 'Path S → e → A: ∅ ∪ ε (0 ∪ 10*1)* ε = (0 ∪ 10*1)*.\nDone: the regex is (0 ∪ 10*1)*.' },
          { t: 'quiz', q: 'When you remove q and there is NO loop on q, what is R(q,q)*?', options: ['∅', 'ε', 'q'], answer: 1, why: 'No loop means R(q,q) = ∅, and ∅* = ε. So the middle part just vanishes.' },
        ],
      },
      {
        heading: 'Your turn',
        blocks: [
          { t: 'tip', text: 'Exam: show the GNFA after EVERY removal and write the formula with the actual labels plugged in. Simplify only with safe rules (∅ ∪ R = R, εR = R, ∅R = ∅).' },
          { t: 'goto', route: { name: 'gnfaLab' }, title: '🔄 GNFA Lab', text: 'Pick a DFA, choose which state to remove, and type every new label yourself. Each label is checked by meaning.', button: 'Open the GNFA Lab →' },
          { t: 'yourTurn', challengeId: 'tore-odd-1s', text: 'Then: give a regex for this DFA.' },
        ],
      },
    ],
  },
);

LESSONS.push({
  id: 'pumping',
  emoji: '🎈',
  title: 'The pumping lemma: proving "not regular"',
  summary: 'Loops in a DFA force repetition. Use that to show a language has no DFA.',
  steps: [
    {
      heading: 'Why loops are unavoidable 🔁',
      blocks: [
        { t: 'say', text: 'A DFA with p states reads a string of length p. That is p + 1 visits to states, but only p states exist. So some state is visited **twice**: there is a loop.' },
        { t: 'say', text: 'A loop can be taken 0 times, once, twice, ... The DFA can not tell the difference! So the piece of string on the loop can be removed or repeated, and the answer stays the same.' },
        { t: 'example', title: 'Pigeons', text: '5 pigeons, 4 holes: some hole has 2 pigeons. Here the pigeons are the visits and the holes are the states.' },
      ],
    },
    {
      heading: 'The lemma, formally',
      blocks: [
        { t: 'formal', text: 'If L is regular, then `∃ p ≥ 1` such that `∀ s ∈ L` with `|s| ≥ p`\n`∃ x, y, z` with `s = xyz`, `|xy| ≤ p`, `|y| ≥ 1`, such that\n`∀ i ≥ 0: x yⁱ z ∈ L`.' },
        { t: 'say', text: 'Read the quantifiers as a game. **∃** moves are made by the adversary (the "regular" side), **∀** moves are yours.' },
        { t: 'example', title: 'The game to prove NOT regular', text: '1. Adversary picks p.\n2. YOU pick s ∈ L with |s| ≥ p.\n3. Adversary splits s = xyz (|xy| ≤ p, |y| ≥ 1).\n4. YOU pick i with x yⁱ z ∉ L.\nYou must win no matter what the adversary does.' },
        { t: 'quiz', q: 'Who chooses the split s = xyz in a non-regularity proof?', options: ['You do', 'The adversary: you must handle every split', 'Nobody, it is fixed'], answer: 1, why: 'The lemma says a split EXISTS. You do not know which one, so your argument must work for all splits with |xy| ≤ p and |y| ≥ 1.' },
        { t: 'quiz', q: 'Who chooses p?', options: ['You do, pick something handy like 5', 'The adversary: your s must work for an unknown p'], answer: 1, why: 'p comes from the (assumed) DFA. Write s in terms of p, like 0ᵖ1ᵖ.' },
      ],
    },
    {
      heading: 'Worked example: 0ⁿ1ⁿ',
      blocks: [
        { t: 'example', title: 'Proof', text: 'Assume L = {0ⁿ1ⁿ} is regular with pumping length p.\nTake s = 0ᵖ1ᵖ ∈ L, |s| = 2p ≥ p.\nLet s = xyz with |xy| ≤ p, |y| ≥ 1. Since the first p symbols are 0s, y = 0ᵏ for some k ≥ 1.\nThen x y⁰ z = 0ᵖ⁻ᵏ1ᵖ has fewer 0s than 1s, so it is not in L.\nContradiction, so L is not regular. ∎' },
        { t: 'tip', text: 'The trick in almost every proof: choose s so that its first p symbols are all the same letter. Then |xy| ≤ p tells you exactly what y is.' },
        { t: 'quiz', q: 'For L = {w | #0(w) = #1(w)}, why does s = (01)ᵖ NOT work?', options: ['It is not in L', 'The adversary picks y = 01, and pumping 01 keeps the counts equal', 'It is too short'], answer: 1, why: 'y = 01 survives every i. Pick s = 0ᵖ1ᵖ instead, then y can only contain 0s.' },
      ],
    },
    {
      heading: 'Classic mistakes',
      blocks: [
        { t: 'say', text: '❌ "Let p = 3." You do not choose p. ❌ "Let y = 0." You do not choose the split. ❌ "L satisfies the lemma, so L is regular." The lemma only works in one direction.' },
        { t: 'quiz', q: 'A language satisfies the pumping condition. What can you conclude?', options: ['L is regular', 'Nothing: some non-regular languages satisfy it too', 'L is not regular'], answer: 1, why: 'The lemma says regular ⟹ pumpable. The converse is false, so passing the test proves nothing.' },
        { t: 'quiz', q: 'Is {0ⁿ1ᵐ | n, m ≥ 0} regular?', options: ['Yes, it is 0*1*', 'No, by the pumping lemma'], answer: 0, why: 'Nothing has to match, so the regex 0*1* describes it. You can never win the pumping game on a regular language.' },
        { t: 'goto', route: { name: 'pumping' }, title: '🎈 Pumping Game', text: 'Play against the adversary on 9 languages. Two of them are secretly regular!', button: 'Open the Pumping Game →' },
      ],
    },
  ],
});

LESSONS.push(
  {
    id: 'cfg',
    emoji: '🌳',
    title: 'Context-free grammars and parse trees',
    summary: 'Rewrite rules that build strings, and the trees that show how.',
    steps: [
      {
        heading: 'Lego instructions for strings 🧱',
        blocks: [
          { t: 'say', text: 'A DFA **checks** strings. A grammar **builds** them: start with S and keep replacing variables using the rules until only terminals are left.' },
          { t: 'example', title: 'S → 0S1 | ε', text: 'S ⇒ 0S1 ⇒ 00S11 ⇒ 0011. Every step wraps one more 0 and 1 around the middle. This builds exactly 0ⁿ1ⁿ, which no DFA can recognise!' },
          { t: 'formal', text: 'A CFG is `G = (V, Σ, R, S)`: variables V, terminals Σ, rules `A → w` with `A ∈ V`, `w ∈ (V ∪ Σ)*`, start `S ∈ V`.\n`L(G) = { w ∈ Σ* | S ⇒* w }`.' },
          { t: 'quiz', q: 'Which strings does S → 0S0 | 1 generate?', options: ['0ⁿ10ⁿ', '0*10*', 'only 1'], answer: 0, why: 'Each step adds a 0 on BOTH sides, so the 0s left and right of the 1 always match: 0ⁿ10ⁿ.' },
        ],
      },
      {
        heading: 'Parse trees and leftmost derivations',
        blocks: [
          { t: 'say', text: 'A **parse tree** shows which rule built which part. The root is S, inner nodes are variables, leaves are terminals (read left to right they spell the string).' },
          { t: 'say', text: 'A **leftmost derivation** always replaces the leftmost variable first. Trees and leftmost derivations match one to one.' },
          { t: 'quiz', q: 'In E ⇒ E+E ⇒ a+E ⇒ a+a, is the derivation leftmost?', options: ['Yes', 'No'], answer: 0, why: 'In each step the leftmost variable was replaced (first the left E, then the remaining E).' },
        ],
      },
      {
        heading: 'Ambiguity 🔀',
        blocks: [
          { t: 'say', text: 'A grammar is **ambiguous** if some string has two different parse trees. With E → E+E | E*E | a, the string a+a*a can be read as (a+a)*a or a+(a*a). Calculators hate that.' },
          { t: 'tip', text: 'To PROVE a grammar is ambiguous: give one string and two different leftmost derivations (or trees). Done.' },
          { t: 'quiz', q: 'Can the same LANGUAGE have an ambiguous and an unambiguous grammar?', options: ['No, never', 'Yes, often (but some languages only have ambiguous grammars)'], answer: 1, why: 'E → E+T | T, T → T*F | F, F → (E) | a generates the same expressions without ambiguity. But { aⁱbʲcᵏ | i = j or j = k } is inherently ambiguous.' },
          { t: 'goto', route: { name: 'grammarLab' }, title: '🌳 Grammar Lab', text: 'Type a grammar, draw parse trees, and let the lab hunt for the shortest ambiguous string.', button: 'Open the Grammar Lab →' },
          { t: 'yourTurn', challengeId: 'cfg-0n1n', text: 'Write your first grammar.' },
        ],
      },
    ],
  },
  {
    id: 'cnf',
    emoji: '🧱',
    title: 'Chomsky normal form',
    summary: 'Every grammar can be tidied into rules A → BC and A → a.',
    steps: [
      {
        heading: 'Why a normal form?',
        blocks: [
          { t: 'say', text: 'Grammars can be messy: ε-rules, renaming rules A → B, long right sides. CNF allows only two shapes, which makes proofs and algorithms (like CYK) simple.' },
          { t: 'formal', text: 'CNF: every rule is `A → BC` (B, C variables, not the start) or `A → a` (a terminal).\nOnly the start may have `S → ε`.' },
          { t: 'quiz', q: 'Which rule is allowed in CNF?', options: ['A → aB', 'A → B', 'A → BC', 'A → ε (A not the start)'], answer: 2, why: 'Exactly two variables, or exactly one terminal. aB mixes, B alone is a unit rule, and only the start may produce ε.' },
        ],
      },
      {
        heading: 'The 5 steps (Sipser order)',
        blocks: [
          { t: 'example', title: 'Recipe', text: '1. New start S₀ → S.\n2. Remove ε-rules: for each nullable variable, add copies of rules with it left out.\n3. Remove unit rules A → B: copy B\'s rules into A.\n4. Terminals in long rules get their own variable: T → a.\n5. Break long rules into pairs: A → X₁A₁, A₁ → X₂A₂, ...' },
          { t: 'tip', text: 'The order matters: removing ε-rules can create new unit rules, so ε first, then units.' },
          { t: 'quiz', q: 'A string of length n ≥ 1 in a CNF grammar is derived in how many steps?', options: ['n', '2n', '2n - 1', 'n²'], answer: 2, why: 'n - 1 steps A → BC to grow from 1 to n variables, and n steps A → a to turn them into terminals: 2n - 1.' },
          { t: 'goto', route: { name: 'grammarLab' }, title: '🧱 CNF step by step', text: 'In the Grammar Lab, open the "Chomsky normal form" tab and press "Next step" to see every change explained.', button: 'Open the Grammar Lab →' },
        ],
      },
    ],
  },
  {
    id: 'pda',
    emoji: '🥞',
    title: 'Pushdown automata',
    summary: 'An NFA with a stack of plates: it can count, so it recognizes exactly the context-free languages.',
    steps: [
      {
        heading: 'A stack of plates',
        blocks: [
          { t: 'say', text: 'A DFA has no memory except its state, so it can not count 0s to match them with 1s. 🍽️ Give it a stack of plates: it may put a plate on top (push), take the top one off (pop), and only ever look at the top.' },
          { t: 'say', text: 'Each arrow now says three things: what it reads, what it pops, what it pushes. If the pop does not match the top plate, the arrow can not be used.' },
          { t: 'formal', text: 'Label `a, X → YZ`: read a, pop X, push YZ (Y ends up on top).\n`ε` in any place means "nothing": `ε, ε → $` reads nothing, pops nothing, pushes $.\nA PDA is nondeterministic, like an NFA. It accepts if SOME computation reads the whole input and ends in an accepting state.' },
          { t: 'quiz', q: 'The stack is AB (A on top). The PDA uses the arrow 1, A → CD. What is the stack afterwards?', options: ['CDB', 'ABCD', 'CDAB', 'DCB'], answer: 0, why: 'Pop A (leaves B), then push CD with C on top: CDB.' },
        ],
      },
      {
        heading: 'Worked example: 0ⁿ1ⁿ',
        blocks: [
          { t: 'example', title: 'The recipe', text: '1. Push a bottom marker $ so you can see when the pile is empty.\n2. For every 0, push a 0.\n3. For every 1, pop a 0.\n4. When $ is on top again, pop it and accept.' },
          {
            t: 'demo',
            machine: () =>
              buildPDA({
                alphabet: ['0', '1'],
                start: 's',
                states: [['s', 'Start (ε is fine)', true], ['p', 'Pushing one 0 per 0 read'], ['q', 'Popping one 0 per 1 read'], ['f', 'Every 0 was matched', true]],
                edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0', 'p'], ['p', '1,0->ε', 'q'], ['q', '1,0->ε', 'q'], ['q', 'ε,$->ε', 'f']],
              }),
            caption: 'Press Run and watch the stack on the right grow and shrink.',
            tryStrings: ['0011', '000111', '001', '0101'],
          },
          { t: 'tip', text: 'Exam habit: always start with ε, ε → $. Without a bottom marker a PDA can not tell that its stack is empty.' },
        ],
      },
      {
        heading: 'Guessing the middle',
        blocks: [
          { t: 'say', text: 'For palindromes like 0110 the PDA does not know where the middle is. No problem: like an NFA it may guess! 🎲 One branch guesses each position, and only the right guess survives.' },
          { t: 'formal', text: 'PDAs (nondeterministic) recognize exactly the context-free languages: CFG ⇔ PDA.\nDeterministic PDAs are weaker: wwᴿ needs the guess.' },
          { t: 'quiz', q: 'Which language can a PDA NOT recognize?', options: ['0ⁿ1ⁿ', 'wwᴿ', '0ⁿ1ⁿ2ⁿ', 'balanced brackets'], answer: 2, why: 'One stack can match one pair of counts. 0ⁿ1ⁿ2ⁿ needs two comparisons, and it is not context-free (pumping lemma for CFLs).' },
          { t: 'goto', route: { name: 'challenges' }, title: '🥞 Your turn', text: 'The "Pushdown automata" group in Challenges has 7 PDAs to draw, each with a "describe it in words" check.', button: 'Open Challenges →' },
        ],
      },
    ],
  },
);

LESSONS.push({
  id: 'tm',
  emoji: '🎞️',
  title: 'Turing machines',
  summary: 'A tape you can read AND write, a head that moves both ways: the model of every computer.',
  steps: [
    {
      heading: 'A tape and a head',
      blocks: [
        { t: 'say', text: 'Picture an endless strip of paper boxes 📜 with the input written in it, and a little robot (the head) standing on the first box. Every step the robot reads its box, writes something there, and moves one box left or right.' },
        { t: 'say', text: 'The robot has a tiny brain: the state. The arrows tell it what to do: "in state q, seeing 0: write X, move right, go to state p". That is all. And yet this can compute everything a laptop can.' },
        { t: 'formal', text: 'Label `0 → X, R`: read 0, write X, move right. `0,1 → R`: on 0 or 1 keep the symbol, move right.\n`_` is the blank (□ in the lecture). Moves: L, R, S (stay).\nEntering an accepting state halts and accepts. No arrow for the current symbol: halt and reject. It may also run forever.' },
        { t: 'quiz', q: 'Which of these can a TM do that a PDA can not?', options: ['Read the input', 'Move back left and overwrite the input', 'Use states', 'Be nondeterministic'], answer: 1, why: 'A PDA reads its input once, left to right, and can only touch the top of the stack. A TM can walk back and rewrite anything on its tape.' },
      ],
    },
    {
      heading: 'Worked example: binary +1',
      blocks: [
        { t: 'example', title: 'Like on paper', text: '1. Walk right to the blank after the number, step back left.\n2. While you read 1: write 0, move left (that is the carry).\n3. The first 0 or blank becomes 1. Done!' },
        {
          t: 'demo',
          machine: () =>
            buildTM({
              alphabet: ['0', '1'],
              start: 'r',
              states: [['r', 'Walking right to the end of the number'], ['c', 'Carry: adding 1 here'], ['h', 'Carry placed: done', true]],
              edges: [['r', '0,1 -> R', 'r'], ['r', '_ -> L', 'c'], ['c', '1 -> 0, L', 'c'], ['c', '0 -> 1, S|_ -> 1, S', 'h']],
            }),
          caption: 'Run 1011 and watch the head walk right, then carry back left. Try 111: the carry spills into a new box.',
          tryStrings: ['1011', '111', '0'],
        },
        { t: 'tip', text: 'Remember things in the STATE, not on the tape: "carrying a 1" or "the first symbol was 0" are perfect state meanings.' },
      ],
    },
    {
      heading: 'High-level descriptions',
      blocks: [
        { t: 'say', text: 'Drawing every arrow of a big TM takes forever. Exams therefore often ask for a high-level description: numbered steps in plain words. The grader checks the IDEAS, not the arrows. ✍️' },
        { t: 'example', title: 'Style', text: 'M = "On input w:\n1. Scan right. If there is no #, reject.\n2. ...\n3. If ..., accept; otherwise reject."' },
        {
          t: 'words',
          title: '✍️ Your turn: binary addition',
          prompt: 'The tape holds x#y, two binary numbers. Describe in 3 to 5 steps how a TM leaves x + y on the tape. Hint: you already know how to add 1.',
          model: 'Repeat: if y is zero (only 0s), erase #y and accept: x is the answer. Otherwise subtract 1 from y (going left from its last digit, turn 0s into 1s until the first 1 becomes 0) and add 1 to x with the +1 machine (carry from the right end of x). Go back and check y again.',
          ideas: [
            { text: 'Loop until y is zero', re: 'zero|repeat|until|loop' },
            { text: 'Subtract 1 from y (decrement)', re: 'subtract|decrement|minus|- ?1' },
            { text: 'Add 1 to x (the +1 machine, with carry)', re: 'add 1|\\+ ?1|increment|carry' },
            { text: 'At the end erase #y and accept', re: 'erase|delete|remove' },
          ],
        },
        { t: 'goto', route: { name: 'challenges' }, title: '🎞️ Build some', text: 'The "Turing machines" group has 6 machines: flip, shift right, +1, 0ⁿ1ⁿ, palindromes and 0ⁿ1ⁿ2ⁿ.', button: 'Open Challenges →' },
      ],
    },
  ],
});

LESSONS.push(
  {
    id: 'decidability',
    emoji: '🛑',
    title: 'Decidability and the halting problem',
    summary: 'Some yes/no questions can not be answered by ANY program. Here is why.',
    steps: [
      {
        heading: 'Deciders and recognizers',
        blocks: [
          { t: 'say', text: 'Imagine a judge 👩‍⚖️. A good judge always gives a verdict: yes or no. That is a **decider**. A lazy judge says "yes" when the answer is yes, but on a "no" case may keep thinking forever. That is a **recognizer**.' },
          { t: 'formal', text: 'L is **decidable** if some TM halts on every input and accepts exactly L.\nL is **Turing-recognizable** if some TM accepts exactly L (it may loop on w ∉ L).\nDecidable ⇒ recognizable. L decidable ⇔ L and its complement are both recognizable.' },
          { t: 'example', title: 'Decidable examples', text: 'A_DFA = { ⟨D, w⟩ | D accepts w }: simulate D for |w| steps.\nE_DFA = { ⟨D⟩ | L(D) = ∅ }: is an accepting state reachable? Graph search.\nE_CFG: mark variables that produce terminal strings until nothing changes.' },
          { t: 'quiz', q: 'A TM accepts every w ∈ L, and on some w ∉ L it runs forever. What do we know for sure?', options: ['L is decidable', 'L is recognizable', 'L is not decidable', 'L is regular'], answer: 1, why: 'This TM is a recognizer for L. A different TM might still decide L, so we can not say "not decidable".' },
        ],
      },
      {
        heading: 'The halting problem',
        blocks: [
          { t: 'say', text: 'Suppose a magic program H could look at ANY program M and input w and say whether M accepts w. Build a troublemaker D: "On input ⟨M⟩: ask H whether M accepts ⟨M⟩, then do the OPPOSITE." 😈' },
          { t: 'say', text: 'Now run D on its own description ⟨D⟩. If D accepts, then H said "accepts", so D rejects. If D rejects, H said "rejects", so D accepts. Both are impossible, so H can not exist.' },
          { t: 'formal', text: 'A_TM = { ⟨M, w⟩ | M is a TM that accepts w } is recognizable but undecidable (diagonalization).\nHALT_TM = { ⟨M, w⟩ | M halts on w } is undecidable too.\nThe complement of A_TM is not even recognizable.' },
          { t: 'quiz', q: 'Why is the complement of A_TM not recognizable?', options: ['Because A_TM is regular', 'If it were, A_TM and its complement would both be recognizable, so A_TM would be decidable', 'Because no TM can read ⟨M, w⟩', 'Because it is finite'], answer: 1, why: 'Run both recognizers in parallel: one of them must accept. That would decide A_TM, which is impossible.' },
        ],
      },
      {
        heading: 'Reductions',
        blocks: [
          { t: 'say', text: 'To show a new problem B is undecidable, show that a decider for B would give a decider for A_TM. "If you could solve B, you could solve the impossible." 🔁' },
          { t: 'formal', text: 'A ≤ B (A reduces to B): a computable f with w ∈ A ⇔ f(w) ∈ B.\nIf A ≤ B and B is decidable, then A is decidable.\nSo: A_TM ≤ B shows B is undecidable. Direction matters!' },
          { t: 'tip', text: 'Rice\'s theorem: any non-trivial property of the LANGUAGE of a TM (is it empty? regular? contains 0?) is undecidable. It does not apply to properties of the machine itself, like "has 5 states".' },
          { t: 'quiz', q: 'You want to prove that B is undecidable. Which reduction do you show?', options: ['B ≤ A_TM', 'A_TM ≤ B', 'B ≤ E_DFA', 'Any one works'], answer: 1, why: 'Reduce the KNOWN hard problem to the new one: A_TM ≤ B.' },
          { t: 'goto', route: { name: 'classMap' }, title: '🪆 Sort the languages', text: 'Drag 16 languages into the rings regular ⊂ context-free ⊂ decidable ⊂ recognizable ⊂ all.', button: 'Open the class map →' },
        ],
      },
    ],
  },
  {
    id: 'pnp',
    emoji: '⏳',
    title: 'P, NP and NP-completeness',
    summary: 'Easy to check vs. easy to find, and why 3SAT is the mother of hard problems.',
    steps: [
      {
        heading: 'P and NP',
        blocks: [
          { t: 'say', text: 'Sudoku 🧩: solving it can take ages, but CHECKING a filled-in grid is quick. NP is exactly the class of problems where a proposed answer (a certificate) can be checked quickly.' },
          { t: 'formal', text: 'P = problems decidable in polynomial time, O(nᵏ).\nNP = problems with a polynomial-time verifier: w ∈ L ⇔ some certificate c of polynomial size makes V(w, c) accept.\nP ⊆ NP. Whether P = NP is open (a million-dollar question).' },
          { t: 'example', title: 'Certificates', text: 'CLIQUE: the k vertices themselves. Check all pairs: O(k²).\n3SAT: a truth assignment. Check every clause: linear time.\nHAMPATH: the path. Check it visits every vertex once.' },
          { t: 'quiz', q: 'What is a good certificate for VERTEX-COVER = { ⟨G, k⟩ | G has a vertex cover of size k }?', options: ['The number k', 'A set of k vertices', 'All subsets of V', 'The adjacency matrix'], answer: 1, why: 'Given k vertices, check every edge touches one of them: polynomial time.' },
        ],
      },
      {
        heading: 'NP-completeness',
        blocks: [
          { t: 'say', text: 'Some NP problems are "the hardest": if you could solve ONE of them fast, you could solve ALL of NP fast. They are NP-complete. Cook and Levin showed SAT is one, and from 3SAT we reach many others with gadgets.' },
          { t: 'formal', text: 'A ≤p B: polynomial-time f with w ∈ A ⇔ f(w) ∈ B.\nB is NP-complete if B ∈ NP and A ≤p B for every A ∈ NP.\nRecipe: B ∈ NP, and C ≤p B for a known NP-complete C.' },
          { t: 'quiz', q: 'To show CLIQUE is NP-complete, which reduction do we use?', options: ['CLIQUE ≤p 3SAT', '3SAT ≤p CLIQUE', 'CLIQUE ≤p P', 'None needed'], answer: 1, why: 'Reduce the known NP-complete problem (3SAT) TO the new one (CLIQUE).' },
          { t: 'goto', route: { name: 'reductionLab' }, title: '🔁 Build a reduction', text: 'Turn a 3SAT formula into a graph edge by edge, then watch satisfying assignments become cliques and covers.', button: 'Open the Reduction Lab →' },
        ],
      },
    ],
  },
);

export const UPCOMING_LESSONS: string[] = [];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
