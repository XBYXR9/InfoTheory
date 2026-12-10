// The language class diagram: nested rings, and languages to sort into the smallest ring they fit.

export type ClassId = 'regular' | 'cfl' | 'decidable' | 'recognizable' | 'all';

export const RINGS: { id: ClassId; name: string; short: string; tool: string }[] = [
  { id: 'all', name: 'All languages', short: 'not even recognizable', tool: 'No TM can even say "yes" reliably. Show: complement is recognizable but the language is undecidable.' },
  { id: 'recognizable', name: 'Turing-recognizable', short: 'a TM says yes (may loop on no)', tool: 'A TM that accepts exactly the members (it may run forever on the others).' },
  { id: 'decidable', name: 'Decidable', short: 'a TM always halts with yes/no', tool: 'A TM that halts on every input. Undecidable? Reduce from A_TM or HALT.' },
  { id: 'cfl', name: 'Context-free', short: 'grammar / PDA', tool: 'A CFG or a PDA. Not context-free? Pumping lemma for CFLs.' },
  { id: 'regular', name: 'Regular', short: 'DFA / NFA / regex', tool: 'A DFA, NFA or regex. Not regular? Pumping lemma.' },
];

export const RING_ORDER: ClassId[] = ['regular', 'cfl', 'decidable', 'recognizable', 'all'];

export interface MapLanguage {
  id: string;
  text: string;
  cls: ClassId;
  why: string;
}

export const MAP_LANGUAGES: MapLanguage[] = [
  { id: 'even1', text: '{ w ∈ {0,1}* | w has an even number of 1s }', cls: 'regular', why: 'A 2-state DFA remembers "even/odd so far".' },
  { id: 'finite', text: '{ 0, 11, 101 }', cls: 'regular', why: 'Every finite language is regular: just list the strings in a regex.' },
  { id: 'mod3', text: 'binary numbers divisible by 3', cls: 'regular', why: 'A DFA with 3 states keeps the value mod 3 (r → 2r + b).' },
  { id: '0s1s', text: '0*1*', cls: 'regular', why: 'It is a regular expression already.' },
  { id: '0n1n', text: '{ 0ⁿ1ⁿ | n ≥ 0 }', cls: 'cfl', why: 'S → 0S1 | ε. Not regular: pumping inside the 0s breaks the balance.' },
  { id: 'pal', text: 'palindromes over {0,1}', cls: 'cfl', why: 'S → 0S0 | 1S1 | 0 | 1 | ε. Not regular (pump 0ᵖ10ᵖ).' },
  { id: 'brackets', text: 'correctly nested brackets', cls: 'cfl', why: 'S → (S) | SS | ε, or a PDA with one stack symbol. Not regular: unbounded depth.' },
  { id: '0n1n2n', text: '{ 0ⁿ1ⁿ2ⁿ | n ≥ 0 }', cls: 'decidable', why: 'A TM crosses off one of each letter per round and always halts. Not context-free (CFL pumping lemma).' },
  { id: 'ww', text: '{ ww | w ∈ {0,1}* }', cls: 'decidable', why: 'A TM compares the two halves and halts. Not context-free (pump 0ᵖ1ᵖ0ᵖ1ᵖ).' },
  { id: 'primes', text: '{ 0ᵖ | p is prime }', cls: 'decidable', why: 'A TM tries all divisors and halts. Not even context-free.' },
  { id: 'adfa', text: 'A_DFA = { ⟨D, w⟩ | DFA D accepts w }', cls: 'decidable', why: 'Simulate D on w: it stops after |w| steps.' },
  { id: 'ecfg', text: 'E_CFG = { ⟨G⟩ | L(G) = ∅ }', cls: 'decidable', why: 'Mark variables that can produce terminals until nothing changes; check S.' },
  { id: 'atm', text: 'A_TM = { ⟨M, w⟩ | TM M accepts w }', cls: 'recognizable', why: 'Simulate M on w and accept if it accepts (recognizable). Undecidable: the diagonal argument.' },
  { id: 'halt', text: 'HALT_TM = { ⟨M, w⟩ | M halts on w }', cls: 'recognizable', why: 'Simulate and accept when it halts. Undecidable: A_TM reduces to it.' },
  { id: 'coatm', text: 'complement of A_TM', cls: 'all', why: 'If both A_TM and its complement were recognizable, A_TM would be decidable. It is not.' },
  { id: 'eqtm', text: 'EQ_TM = { ⟨M₁, M₂⟩ | L(M₁) = L(M₂) }', cls: 'all', why: 'Neither EQ_TM nor its complement is recognizable (reductions from the complement of A_TM).' },
];

/** How far off was a guess? negative: guessed too small, positive: too big. */
export function ringDistance(guess: ClassId, truth: ClassId): number {
  return RING_ORDER.indexOf(guess) - RING_ORDER.indexOf(truth);
}
