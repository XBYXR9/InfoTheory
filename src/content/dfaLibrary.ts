// Small DFAs: the building blocks for product constructions (challenges and the Merge Lab).
import { Machine } from '../lib/types';
import { buildDFA } from '../lib/build';
import { endsWithDFA } from '../lib/patterns';

export interface SmallDFA {
  id: string;
  title: string;
  predicate: (w: string) => boolean;
  machine: () => Machine;
  /** What to remember, for the challenge part's thinking prompt. */
  think: string;
}

const B = ['0', '1'];
const count = (w: string, c: string) => [...w].filter((x) => x === c).length;
const d = (spec: Parameters<typeof buildDFA>[0]) => () => buildDFA(spec);

export const DFA_LIBRARY: SmallDFA[] = [
  {
    id: 'starts-1', title: 'starts with 1', predicate: (w) => w.startsWith('1'),
    think: 'Only the first symbol matters. Then you are either happy forever or doomed forever.',
    machine: d({ alphabet: B, start: 's', states: [['s', 'Nothing read yet'], ['y', 'Started with 1', true], ['x', 'Started with 0: dead']], delta: { s: { 0: 'x', 1: 'y' }, y: { 0: 'y', 1: 'y' }, x: { 0: 'x', 1: 'x' } } }),
  },
  {
    id: 'starts-0', title: 'starts with 0', predicate: (w) => w.startsWith('0'),
    think: 'Only the first symbol matters.',
    machine: d({ alphabet: B, start: 's', states: [['s', 'Nothing read yet'], ['y', 'Started with 0', true], ['x', 'Started with 1: dead']], delta: { s: { 0: 'y', 1: 'x' }, y: { 0: 'y', 1: 'y' }, x: { 0: 'x', 1: 'x' } } }),
  },
  {
    id: 'atmost-one-0', title: 'at most one 0', predicate: (w) => count(w, '0') <= 1,
    think: 'Count 0s, but stop counting at 2: "zero 0s", "one 0", "too many".',
    machine: d({ alphabet: B, start: 'z0', states: [['z0', 'No 0 yet', true], ['z1', 'Exactly one 0', true], ['zx', 'Two or more 0s: dead']], delta: { z0: { 0: 'z1', 1: 'z0' }, z1: { 0: 'zx', 1: 'z1' }, zx: { 0: 'zx', 1: 'zx' } } }),
  },
  {
    id: 'atmost-two-0', title: 'at most two 0s', predicate: (w) => count(w, '0') <= 2,
    think: 'Count 0s up to 2, then a dead state for "too many".',
    machine: d({ alphabet: B, start: 'z0', states: [['z0', 'No 0 yet', true], ['z1', 'One 0', true], ['z2', 'Two 0s', true], ['zx', 'Three or more 0s: dead']], delta: { z0: { 0: 'z1', 1: 'z0' }, z1: { 0: 'z2', 1: 'z1' }, z2: { 0: 'zx', 1: 'z2' }, zx: { 0: 'zx', 1: 'zx' } } }),
  },
  {
    id: 'odd-1s', title: 'odd number of 1s', predicate: (w) => count(w, '1') % 2 === 1,
    think: 'Parity of the 1s: even or odd.',
    machine: d({ alphabet: B, start: 'e', states: [['e', 'Even number of 1s'], ['o', 'Odd number of 1s', true]], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } }),
  },
  {
    id: 'even-1s', title: 'even number of 1s', predicate: (w) => count(w, '1') % 2 === 0,
    think: 'Parity of the 1s: even or odd.',
    machine: d({ alphabet: B, start: 'e', states: [['e', 'Even number of 1s', true], ['o', 'Odd number of 1s']], delta: { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } } }),
  },
  {
    id: 'even-0s', title: 'even number of 0s', predicate: (w) => count(w, '0') % 2 === 0,
    think: 'Parity of the 0s: even or odd.',
    machine: d({ alphabet: B, start: 'E', states: [['E', 'Even number of 0s', true], ['O', 'Odd number of 0s']], delta: { E: { 0: 'O', 1: 'E' }, O: { 0: 'E', 1: 'O' } } }),
  },
  {
    id: 'exactly-three-1s', title: 'exactly three 1s', predicate: (w) => count(w, '1') === 3,
    think: 'Count the 1s exactly: 0, 1, 2, 3, and "more than 3" is dead.',
    machine: d({ alphabet: B, start: 'c0', states: [['c0', 'No 1s yet'], ['c1', 'One 1'], ['c2', 'Two 1s'], ['c3', 'Exactly three 1s', true], ['cx', 'Four or more 1s: dead']], delta: { c0: { 0: 'c0', 1: 'c1' }, c1: { 0: 'c1', 1: 'c2' }, c2: { 0: 'c2', 1: 'c3' }, c3: { 0: 'c3', 1: 'cx' }, cx: { 0: 'cx', 1: 'cx' } } }),
  },
  {
    id: 'zeros-not-2', title: 'number of 0s is not 2', predicate: (w) => count(w, '0') !== 2,
    think: 'Count 0s: 0, 1, 2, "3 or more". Only exactly 2 rejects. Note "3 or more" is NOT dead: it accepts!',
    machine: d({ alphabet: B, start: 'z0', states: [['z0', 'No 0s', true], ['z1', 'One 0', true], ['z2', 'Exactly two 0s'], ['z3', 'Three or more 0s', true]], delta: { z0: { 0: 'z1', 1: 'z0' }, z1: { 0: 'z2', 1: 'z1' }, z2: { 0: 'z3', 1: 'z2' }, z3: { 0: 'z3', 1: 'z3' } } }),
  },
  {
    id: 'ones-mod-3', title: 'number of 1s is a multiple of 3', predicate: (w) => count(w, '1') % 3 === 0,
    think: 'Number of 1s modulo 3: remainder 0, 1 or 2.',
    machine: d({ alphabet: B, start: 'r0', states: [['r0', '#1s mod 3 = 0', true], ['r1', '#1s mod 3 = 1'], ['r2', '#1s mod 3 = 2']], delta: { r0: { 0: 'r0', 1: 'r1' }, r1: { 0: 'r1', 1: 'r2' }, r2: { 0: 'r2', 1: 'r0' } } }),
  },
  {
    id: 'even-length', title: 'even length', predicate: (w) => w.length % 2 === 0,
    think: 'Parity of the length. Every symbol flips it.',
    machine: d({ alphabet: B, start: 'ev', states: [['ev', 'Even length so far', true], ['od', 'Odd length so far']], delta: { ev: { 0: 'od', 1: 'od' }, od: { 0: 'ev', 1: 'ev' } } }),
  },
  {
    id: 'odd-pos-1', title: 'every odd position is 1', predicate: (w) => [...w].every((c, i) => i % 2 === 1 || c === '1'),
    think: 'Positions 1, 3, 5, ... must be 1. Remember whether the NEXT position is odd or even, plus a dead state.',
    machine: d({ alphabet: B, start: 'nOdd', states: [['nOdd', 'Next position is odd (must be 1)', true], ['nEven', 'Next position is even (anything)', true], ['dead', 'An odd position had a 0']], delta: { nOdd: { 0: 'dead', 1: 'nEven' }, nEven: { 0: 'nOdd', 1: 'nOdd' }, dead: { 0: 'dead', 1: 'dead' } } }),
  },
  {
    id: 'ends-010', title: 'ends in 010', predicate: (w) => w.endsWith('010'),
    think: 'How much of 010 matches the END of what you read? Fall back like in "contains", but the last state can fall back too.',
    machine: () => endsWithDFA('010', B),
  },
  {
    id: 'start0-even', title: 'starts with 0 and has even length', predicate: (w) => w.startsWith('0') && w.length % 2 === 0,
    think: 'First symbol decides alive or dead, then just track the length parity.',
    machine: d({ alphabet: B, start: 's', states: [['s', 'Nothing read'], ['od', 'Started with 0, odd length'], ['ev', 'Started with 0, even length', true], ['x', 'Started with 1: dead']], delta: { s: { 0: 'od', 1: 'x' }, od: { 0: 'ev', 1: 'ev' }, ev: { 0: 'od', 1: 'od' }, x: { 0: 'x', 1: 'x' } } }),
  },
  {
    id: 'start1-odd', title: 'starts with 1 and has odd length', predicate: (w) => w.startsWith('1') && w.length % 2 === 1,
    think: 'First symbol decides alive or dead, then just track the length parity.',
    machine: d({ alphabet: B, start: 's', states: [['s', 'Nothing read'], ['od', 'Started with 1, odd length', true], ['ev', 'Started with 1, even length'], ['x', 'Started with 0: dead']], delta: { s: { 0: 'x', 1: 'od' }, od: { 0: 'ev', 1: 'ev' }, ev: { 0: 'od', 1: 'od' }, x: { 0: 'x', 1: 'x' } } }),
  },
  {
    id: 'only-eps', title: 'the empty string only, {ε}', predicate: (w) => w === '',
    think: 'Accept before reading anything. Any symbol kills it.',
    machine: d({ alphabet: B, start: 'e', states: [['e', 'Read nothing', true], ['x', 'Read something: dead']], delta: { e: { 0: 'x', 1: 'x' }, x: { 0: 'x', 1: 'x' } } }),
  },
  {
    id: 'only-0', title: 'exactly the string 0, {0}', predicate: (w) => w === '0',
    think: 'Read nothing, then exactly one 0, then nothing more.',
    machine: d({ alphabet: B, start: 's', states: [['s', 'Read nothing'], ['z', 'Read exactly "0"', true], ['x', 'Anything else: dead']], delta: { s: { 0: 'z', 1: 'x' }, z: { 0: 'x', 1: 'x' }, x: { 0: 'x', 1: 'x' } } }),
  },
];

export function smallDFA(id: string): SmallDFA {
  const d = DFA_LIBRARY.find((x) => x.id === id);
  if (!d) throw new Error(`unknown small DFA ${id}`);
  return d;
}
