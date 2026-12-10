// Bug hunts: a machine that CLAIMS to recognize a language but has one bug. Find a string that exposes it.
import { Machine } from '../lib/types';
import { buildDFA, buildNFA } from '../lib/build';
import { buildPDA } from '../lib/pda';

export interface BugHunt {
  id: string;
  title: string;
  claim: string;
  machine: () => Machine;
  predicate: (w: string) => boolean;
  bug: string;
  fix: string;
}

const B = ['0', '1'];

export const BUG_HUNTS: BugHunt[] = [
  {
    id: 'bug-ends-01',
    title: 'Ends in 01',
    claim: 'This DFA accepts exactly the strings that end in 01.',
    machine: () =>
      buildDFA({
        alphabet: B, start: 'q0',
        states: [['q0', 'no useful progress'], ['q1', 'last symbol was 0'], ['q2', 'last two symbols were 01', true]],
        delta: { q0: { '0': 'q1', '1': 'q0' }, q1: { '0': 'q1', '1': 'q2' }, q2: { '0': 'q1', '1': 'q1' } },
      }),
    predicate: (w) => w.endsWith('01'),
    bug: 'From q2 ("just saw 01"), reading 1 means the string now ends in 11: no progress at all. The arrow goes to q1 ("last was 0"), which is a lie.',
    fix: 'δ(q2, 1) = q0.',
  },
  {
    id: 'bug-contains-11',
    title: 'Contains 11',
    claim: 'This DFA accepts exactly the strings that contain 11 somewhere.',
    machine: () =>
      buildDFA({
        alphabet: B, start: 'n',
        states: [['n', 'last symbol was not 1'], ['o', 'last symbol was 1'], ['f', 'found 11', true]],
        delta: { n: { '0': 'n', '1': 'o' }, o: { '0': 'n', '1': 'f' }, f: { '0': 'n', '1': 'f' } },
      }),
    predicate: (w) => w.includes('11'),
    bug: 'Once 11 was found, the string is in the language forever. But f goes back to n on a 0: it forgets what it found.',
    fix: 'δ(f, 0) = f (a trap state that accepts).',
  },
  {
    id: 'bug-mod3',
    title: 'Binary multiples of 3',
    claim: 'This DFA accepts the binary numbers divisible by 3 (state = value mod 3).',
    machine: () =>
      buildDFA({
        alphabet: B, start: 'r0',
        states: [['r0', 'value mod 3 = 0', true], ['r1', 'value mod 3 = 1'], ['r2', 'value mod 3 = 2']],
        delta: { r0: { '0': 'r0', '1': 'r1' }, r1: { '0': 'r2', '1': 'r0' }, r2: { '0': 'r2', '1': 'r2' } },
      }),
    predicate: (w) => w === '' || parseInt(w, 2) % 3 === 0,
    bug: 'Reading b doubles the value and adds b: r → (2r + b) mod 3. From r2 reading 0: 4 mod 3 = 1, so it must go to r1, not stay in r2.',
    fix: 'δ(r2, 0) = r1.',
  },
  {
    id: 'bug-0-then-1',
    title: 'A 0, later a 1',
    claim: 'This NFA accepts the strings that have a 0 somewhere and a 1 somewhere after it.',
    machine: () =>
      buildNFA({
        alphabet: B, start: 'p',
        states: [['p', 'waiting for the 0'], ['q', 'saw the 0, waiting for a 1'], ['r', 'found 0 ... 1', true]],
        edges: [['p', '0,1', 'p'], ['p', '0', 'q'], ['q', '0,1', 'q'], ['q', '1', 'r']],
      }),
    predicate: (w) => /0.*1/.test(w),
    bug: 'r means "found it", but it has no loop: any symbol after the 1 kills that branch.',
    fix: 'Add a loop on r labeled 0,1.',
  },
  {
    id: 'bug-same-ends',
    title: 'Same first and last symbol',
    claim: 'This DFA accepts the non-empty strings whose first and last symbols are equal.',
    machine: () =>
      buildDFA({
        alphabet: B, start: 's',
        states: [['s', 'nothing read yet'], ['a1', 'started with 0, last is 0', true], ['a2', 'started with 0, last is 1'], ['b1', 'started with 1, last is 1', true], ['b2', 'started with 1, last is 0']],
        delta: { s: { '0': 'a1', '1': 'b1' }, a1: { '0': 'a1', '1': 'a2' }, a2: { '0': 'a1', '1': 'a2' }, b1: { '0': 'b2', '1': 'b1' }, b2: { '0': 'b2', '1': 'a1' } },
      }),
    predicate: (w) => w.length > 0 && w[0] === w[w.length - 1],
    bug: 'b2 means "started with 1". Reading 1 from there must stay in the 1-family (b1). The arrow jumps to a1, a state of the 0-family.',
    fix: 'δ(b2, 1) = b1.',
  },
  {
    id: 'bug-pda-0n1n',
    title: '0ⁿ1ⁿ without the bottom check',
    claim: 'This PDA accepts exactly { 0ⁿ1ⁿ | n ≥ 1 }.',
    machine: () =>
      buildPDA({
        alphabet: B, start: 's',
        states: [['s', 'start'], ['p', 'pushing 0s'], ['q', 'popping one 0 per 1', true]],
        edges: [['s', 'ε,ε->$', 'p'], ['p', '0,ε->0', 'p'], ['p', '1,0->ε', 'q'], ['q', '1,0->ε', 'q']],
      }),
    predicate: (w) => /^0+1+$/.test(w) && w.indexOf('1') * 2 === w.length,
    bug: 'q is accepting, so the PDA accepts as soon as the input ends, even if some 0s are still on the stack. It never checks that the $ is back on top.',
    fix: 'Make q non-accepting and add q -ε,$→ε-> f with f accepting.',
  },
];
