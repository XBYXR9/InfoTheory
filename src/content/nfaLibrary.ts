// Small NFAs used by the Subset Construction Lab, the conversion challenges and lessons.
import { Machine } from '../lib/types';
import { buildNFA } from '../lib/build';

export interface LibraryNFA {
  id: string;
  title: string;
  blurb: string;
  language: string;
  machine: () => Machine;
}

export const NFA_LIBRARY: LibraryNFA[] = [
  {
    id: 'ends-10',
    title: 'Ends with 10',
    blurb: 'Warm-up, no ε-arrows. The NFA guesses when the final "10" starts.',
    language: 'strings over {0,1} ending in 10',
    machine: () =>
      buildNFA({
        alphabet: ['0', '1'],
        start: 'p',
        states: [
          ['p', 'Still waiting for the final 10'],
          ['q', 'Guessed: this 1 starts the final 10'],
          ['r', 'Read the final 10', true],
        ],
        edges: [['p', '0,1', 'p'], ['p', '1', 'q'], ['q', '0', 'r']],
      }),
  },
  {
    id: 'second-last-1',
    title: 'Second to last is 1',
    blurb: 'Tiny NFA, but the DFA needs to remember the last two symbols.',
    language: 'strings over {0,1} whose second-to-last symbol is 1',
    machine: () =>
      buildNFA({
        alphabet: ['0', '1'],
        start: 'p',
        states: [
          ['p', 'Waiting'],
          ['q', 'Guessed: this 1 is second to last'],
          ['r', 'Read exactly one more symbol', true],
        ],
        edges: [['p', '0,1', 'p'], ['p', '1', 'q'], ['q', '0,1', 'r']],
      }),
  },
  {
    id: 'eps-0star1star',
    title: '0* then 1* (with ε)',
    blurb: 'One ε-arrow: "I am done with the 0s now".',
    language: '0*1*: some 0s, then some 1s',
    machine: () =>
      buildNFA({
        alphabet: ['0', '1'],
        start: 'p',
        states: [
          ['p', 'Reading the 0s', true],
          ['q', 'Reading the 1s', true],
        ],
        edges: [['p', '0', 'p'], ['p', 'eps', 'q'], ['q', '1', 'q']],
      }),
  },
  {
    id: 'sipser-n4',
    title: 'The classic a/b NFA',
    blurb: 'ε-arrow from the start, a guess on a, and dying branches. A textbook favourite.',
    language: 'a classic textbook NFA over {a,b}',
    machine: () =>
      buildNFA({
        alphabet: ['a', 'b'],
        start: 'q1',
        states: [
          ['q1', 'Start (accepting)', true],
          ['q2', 'Saw a b from q1'],
          ['q3', 'Waiting for an a to go back'],
        ],
        edges: [['q1', 'b', 'q2'], ['q1', 'eps', 'q3'], ['q2', 'a', 'q2'], ['q2', 'a,b', 'q3'], ['q3', 'a', 'q1']],
      }),
  },
  {
    id: 'eps-union',
    title: 'Even 0s OR odd 1s (ε-union)',
    blurb: 'Two small DFAs glued together by ε-arrows from a new start state.',
    language: 'even number of 0s, or odd number of 1s',
    machine: () =>
      buildNFA({
        alphabet: ['0', '1'],
        start: 's',
        states: [
          ['s', 'New start: guess which condition holds'],
          ['e0', 'Branch A: even number of 0s', true],
          ['e1', 'Branch A: odd number of 0s'],
          ['o0', 'Branch B: even number of 1s'],
          ['o1', 'Branch B: odd number of 1s', true],
        ],
        edges: [
          ['s', 'eps', 'e0'], ['s', 'eps', 'o0'],
          ['e0', '0', 'e1'], ['e1', '0', 'e0'], ['e0', '1', 'e0'], ['e1', '1', 'e1'],
          ['o0', '1', 'o1'], ['o1', '1', 'o0'], ['o0', '0', 'o0'], ['o1', '0', 'o1'],
        ],
      }),
  },
  {
    id: 'eps-loop',
    title: 'Ends in b (ε-loop)',
    blurb: 'An ε-arrow that jumps BACK. Closures can grow in surprising ways.',
    language: 'non-empty strings over {a,b} ending in b',
    machine: () =>
      buildNFA({
        alphabet: ['a', 'b'],
        start: 'q0',
        states: [
          ['q0', 'Reading a block of a\'s'],
          ['q1', 'Ready for the b that ends a block'],
          ['q2', 'Just read a b', true],
        ],
        edges: [['q0', 'a', 'q0'], ['q0', 'eps', 'q1'], ['q1', 'b', 'q2'], ['q2', 'eps', 'q0']],
      }),
  },
];

export function libraryNFA(id: string): LibraryNFA | undefined {
  return NFA_LIBRARY.find((n) => n.id === id);
}
