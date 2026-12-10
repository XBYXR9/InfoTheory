// Practice drills: true/false claims, decode-this-formula, definition clozes, quantifier ordering,
// the Leitner box schedule and "write the tuple of this machine".
import { Machine, EPS } from '../lib/types';
import { moves } from '../lib/fa';
import { parseTmLabel } from '../lib/tm';
import { DEFINITIONS, SYMBOLS } from './glossary';

// ---------------------------------------------------------------- true / false
export interface TrueFalse {
  id: string;
  claim: string;
  answer: boolean;
  why: string;
}

export const TRUE_FALSE: TrueFalse[] = [
  { id: 'tf-star-star', claim: '(R*)* = R* for every regex R.', answer: true, why: 'Starring twice adds nothing: any number of pieces of "any number of pieces" is still any number of pieces.' },
  { id: 'tf-union-concat', claim: 'R(S ∪ T) = RS ∪ RT.', answer: true, why: 'Concatenation distributes over union, like multiplication over addition.' },
  { id: 'tf-concat-comm', claim: 'RS = SR for all regexes R and S.', answer: false, why: '01 ≠ 10. Concatenation is not commutative.' },
  { id: 'tf-empty-star', claim: '∅* = {ε}.', answer: true, why: 'Zero pieces glued together is always allowed: the empty string.' },
  { id: 'tf-empty-concat', claim: 'R∅ = R.', answer: false, why: 'R∅ = ∅: you need a piece from ∅ and there is none. Rε = R is the identity you were thinking of.' },
  { id: 'tf-ab-star', claim: '(a ∪ b)* = a*b*.', answer: false, why: 'ba is in (a ∪ b)* but not in a*b* (all a\'s must come first there).' },
  { id: 'tf-astar-bstar', claim: '(a*b*)* = (a ∪ b)*.', answer: true, why: 'Every string over {a, b} is a row of single letters, and each letter is an a*b* piece.' },
  { id: 'tf-reg-compl', claim: 'Regular languages are closed under complement.', answer: true, why: 'Take a DFA and swap accepting and non-accepting states.' },
  { id: 'tf-reg-inter', claim: 'The intersection of two regular languages is regular.', answer: true, why: 'Product construction with F = F₁ × F₂.' },
  { id: 'tf-cfl-inter', claim: 'The intersection of two context-free languages is context-free.', answer: false, why: '{aⁿbⁿcᵐ} ∩ {aᵐbⁿcⁿ} = {aⁿbⁿcⁿ}, which is not context-free.' },
  { id: 'tf-cfl-reg', claim: 'The intersection of a context-free and a regular language is context-free.', answer: true, why: 'Run the DFA inside the PDA\'s states (product of PDA and DFA).' },
  { id: 'tf-cfl-compl', claim: 'Context-free languages are closed under complement.', answer: false, why: 'If they were, by De Morgan they would be closed under intersection too, which they are not.' },
  { id: 'tf-subset-reg', claim: 'Every subset of a regular language is regular.', answer: false, why: '{0ⁿ1ⁿ} ⊆ 0*1*, but it is not regular.' },
  { id: 'tf-finite', claim: 'Every finite language is regular.', answer: true, why: 'List all strings with ∪ in a regex.' },
  { id: 'tf-pump-proves', claim: 'If a language satisfies the pumping property, it is regular.', answer: false, why: 'The lemma only goes one way. Some non-regular languages can be pumped too.' },
  { id: 'tf-pump-choose', claim: 'In a pumping proof you may choose how s is split into xyz.', answer: false, why: 'The opponent picks the split. You must win against EVERY split with |xy| ≤ p and |y| ≥ 1.' },
  { id: 'tf-pump-i0', claim: 'In a pumping proof, i = 0 (removing y) is allowed.', answer: true, why: 'The lemma says for all i ≥ 0. Pumping down is often the easiest win.' },
  { id: 'tf-nfa-dfa', claim: 'NFAs can recognize languages that no DFA can.', answer: false, why: 'Subset construction turns every NFA into an equivalent DFA (maybe with 2ⁿ states).' },
  { id: 'tf-pda-det', claim: 'Deterministic PDAs recognize exactly the context-free languages.', answer: false, why: 'Even palindromes need the guess "is this the middle?". Nondeterminism matters for PDAs.' },
  { id: 'tf-dec-compl', claim: 'If L is decidable, then its complement is decidable.', answer: true, why: 'Swap accept and reject of the decider. It still halts on every input.' },
  { id: 'tf-rec-compl', claim: 'If L is recognizable, then its complement is recognizable.', answer: false, why: 'A_TM is recognizable but its complement is not.' },
  { id: 'tf-halt', claim: 'The halting problem is recognizable.', answer: true, why: 'Simulate M on w and accept if it halts. It may run forever otherwise, which recognizers are allowed to do.' },
  { id: 'tf-p-np', claim: 'P ⊆ NP.', answer: true, why: 'A polynomial decider is also a verifier that ignores the certificate.' },
  { id: 'tf-red-dir', claim: 'To show B is undecidable, you show B ≤ A_TM.', answer: false, why: 'The other way: A_TM ≤ B. A solver for B must give a solver for the known hard problem.' },
];

// ---------------------------------------------------------------- decode this formula
export interface Decode {
  id: string;
  formula: string;
  options: string[];
  answer: number;
  why: string;
}

export const DECODES: Decode[] = [
  { id: 'dec-1', formula: '{ w ∈ {0,1}* | #₀(w) = #₁(w) }', options: ['strings of the form 0ⁿ1ⁿ', 'binary strings with as many 0s as 1s, in any order', 'strings of even length', 'strings that start and end with the same symbol'], answer: 1, why: '#₀(w) counts the 0s. Nothing is said about the order.' },
  { id: 'dec-2', formula: '{ 0ⁿ1ᵐ | n > m ≥ 0 }', options: ['some 0s then some 1s, more 0s than 1s', 'more 1s than 0s', 'any mix with more 0s', 'exactly n 0s and m 1s for fixed n, m'], answer: 0, why: 'The shape 0...01...1 is fixed by the notation; the condition compares the two counts.' },
  { id: 'dec-3', formula: 'δ(q₀, 1) = q₁', options: ['q₁ goes to q₀ on 1', 'from q₀, reading 1, go to q₁', 'q₀ accepts 1', 'q₁ is the start state'], answer: 1, why: 'δ(state, symbol) = next state.' },
  { id: 'dec-4', formula: 'δ: Q × Σ_ε → P(Q)', options: ['the transition function of a DFA', 'the transition function of an NFA: from a state and a symbol or ε, a SET of next states', 'the power set of Σ', 'a PDA stack move'], answer: 1, why: 'P(Q) as output means "a set of states": nondeterminism. Σ_ε means ε-moves are allowed.' },
  { id: 'dec-5', formula: '∀ s ∈ L, |s| ≥ p  ∃ x, y, z: s = xyz ∧ |xy| ≤ p ∧ |y| ≥ 1 ∧ ∀ i ≥ 0: xyⁱz ∈ L', options: ['every long string of L has a short pumpable piece near the start', 'some string of L can be pumped', 'L is finite', 'every string of length p is in L'], answer: 0, why: 'This is the core of the pumping lemma (after "∃ p").' },
  { id: 'dec-6', formula: 'A ≤ B', options: ['A is a subset of B', 'A reduces to B: solving B would solve A', 'A is smaller than B', 'B reduces to A'], answer: 1, why: 'In computability, ≤ between problems is a reduction, not size.' },
  { id: 'dec-7', formula: 'S ⇒* w', options: ['S produces w in exactly one step', 'S produces w in some number of steps (zero or more)', 'w is a variable', 'S implies w logically'], answer: 1, why: 'The star on the arrow means "any number of derivation steps".' },
  { id: 'dec-8', formula: '{ ⟨M⟩ | M is a TM and L(M) = ∅ }', options: ['TMs that accept nothing (their encodings)', 'TMs with no states', 'the empty set', 'TMs that halt on ε'], answer: 0, why: 'The set contains descriptions of machines; the condition is about the LANGUAGE of each machine. (This is E_TM, undecidable.)' },
  { id: 'dec-9', formula: 'L₁ ∘ L₂ = { xy | x ∈ L₁ ∧ y ∈ L₂ }', options: ['strings in both languages', 'a string of L₁ followed by a string of L₂', 'pairs (x, y)', 'strings in L₁ or L₂'], answer: 1, why: 'xy glues the two strings together.' },
  { id: 'dec-10', formula: 'q₀ 0110 ⊢ X q₁ 110', options: ['the TM in q₀ reads 0, writes X, moves right, goes to q₁', 'q₀ and q₁ are equal', 'the input is rejected', 'the TM moves left'], answer: 0, why: 'In a configuration the state sits left of the head\'s cell. 0 became X and the head is one cell further right.' },
];

// ---------------------------------------------------------------- definition clozes
export const DEF_CLOZES: { id: string; title: string; text: string }[] = [
  { id: 'cl-dfa', title: 'DFA', text: 'A DFA is a {{5-tuple|4-tuple|7-tuple}} (Q, Σ, δ, q₀, F) where Q is a {{finite|infinite|countable}} set of states, Σ is the alphabet, δ: {{Q × Σ → Q|Q × Σ → P(Q)|Q → Σ}} is the transition function, q₀ ∈ Q is the start state and {{F ⊆ Q|F ∈ Q|F ⊆ Σ}} is the set of accepting states.' },
  { id: 'cl-nfa', title: 'NFA', text: 'An NFA has δ: Q × {{Σ_ε|Σ|Q}} → {{P(Q)|Q|Σ*}}. It accepts w if {{some|every|exactly one}} sequence of choices ends in an accepting state.' },
  { id: 'cl-cfg', title: 'Context-free grammar', text: 'A CFG is a 4-tuple (V, Σ, R, S): V are the {{variables|terminals|states}}, Σ the {{terminals|variables|rules}}, R the rules of the form {{A → w with A ∈ V, w ∈ (V ∪ Σ)*|w → A|A → a only}}, and {{S ∈ V|S ∈ Σ|S ⊆ V}} the start variable.' },
  { id: 'cl-dec', title: 'Decidable', text: 'L is decidable if there is a TM M that {{halts on every input|halts on the members of L|never loops on ε}} and L(M) = L. L is recognizable if some TM has L(M) = L, but it may {{loop|crash|reject}} on strings {{not in L|in L|of length 0}}.' },
  { id: 'cl-red', title: 'Mapping reduction', text: 'A ≤ B if there is a {{computable|finite|bijective}} function f with w ∈ A {{⇔|⇒|⇐}} f(w) ∈ B. If A ≤ B and {{B|A}} is decidable, then {{A|B}} is decidable.' },
  { id: 'cl-np', title: 'NP-complete', text: 'B is NP-complete if (1) B ∈ {{NP|P|coNP}} and (2) every A ∈ NP satisfies {{A ≤p B|B ≤p A|A ⊆ B}}. In practice we show (2) with one reduction {{from a known NP-complete problem to B|from B to SAT|from B to P}}.' },
];

// ---------------------------------------------------------------- quantifier order
export interface QuantPuzzle {
  id: string;
  title: string;
  intro: string;
  /** In the correct order. who: who chooses in a proof by contradiction. */
  pieces: { text: string; who?: 'you' | 'opponent' }[];
  why: string;
}

export const QUANT_PUZZLES: QuantPuzzle[] = [
  {
    id: 'q-pump', title: 'Pumping lemma (regular)', intro: 'Put the quantifiers of the pumping lemma in order. Then: in a proof that L is NOT regular, who chooses each one?',
    pieces: [
      { text: '∃ p ≥ 1 (pumping length)', who: 'opponent' },
      { text: '∀ s ∈ L with |s| ≥ p', who: 'you' },
      { text: '∃ x, y, z with s = xyz, |xy| ≤ p, |y| ≥ 1', who: 'opponent' },
      { text: '∀ i ≥ 0: xyⁱz ∈ L', who: 'you' },
    ],
    why: 'The lemma claims ∃∀∃∀. To refute it, you play the ∀s (pick s, pick i) and must beat whatever the opponent does on the ∃s (p and the split).',
  },
  {
    id: 'q-cfl', title: 'Pumping lemma (context-free)', intro: 'Same game for context-free languages.',
    pieces: [
      { text: '∃ p ≥ 1', who: 'opponent' },
      { text: '∀ s ∈ L with |s| ≥ p', who: 'you' },
      { text: '∃ u, v, x, y, z with s = uvxyz, |vxy| ≤ p, |vy| ≥ 1', who: 'opponent' },
      { text: '∀ i ≥ 0: uvⁱxyⁱz ∈ L', who: 'you' },
    ],
    why: 'Same quantifier pattern; only the split is different (two pumped pieces, and the window vxy may sit anywhere).',
  },
  {
    id: 'q-np', title: 'Verifier definition of NP', intro: 'Order the parts of "L ∈ NP".',
    pieces: [
      { text: '∃ a polynomial-time verifier V' },
      { text: '∀ inputs w' },
      { text: 'w ∈ L ⇔' },
      { text: '∃ certificate c with |c| polynomial in |w|' },
      { text: 'V accepts ⟨w, c⟩' },
    ],
    why: 'One verifier for all inputs; for each member there must EXIST a certificate that convinces it.',
  },
  {
    id: 'q-red', title: 'Mapping reduction A ≤ B', intro: 'Order the parts of the definition.',
    pieces: [
      { text: '∃ a computable function f' },
      { text: '∀ w ∈ Σ*' },
      { text: 'w ∈ A' },
      { text: '⇔' },
      { text: 'f(w) ∈ B' },
    ],
    why: 'One fixed translation f that works for every input, in both directions.',
  },
];

// ---------------------------------------------------------------- flashcards (Leitner)
export type Card =
  | { id: string; kind: 'tf'; front: string; answer: boolean; back: string }
  | { id: string; kind: 'flip'; front: string; back: string; sub?: string };

export const CARDS: Card[] = [
  ...TRUE_FALSE.map((t): Card => ({ id: t.id, kind: 'tf', front: t.claim, answer: t.answer, back: t.why })),
  ...SYMBOLS.map((s): Card => ({ id: `sym-${s.id}`, kind: 'flip', front: s.sym, back: `say ${s.say}: ${s.plain}`, sub: s.example })),
  ...DEFINITIONS.map((d): Card => ({ id: `def-${d.id}`, kind: 'flip', front: `Formal definition: ${d.term}`, back: d.formal, sub: d.plain })),
];

export interface CardState {
  box: number;
  due: number;
}

/** Days until a card in box n comes back: box 1 tomorrow, then 2, 4, 8, 16 days. */
export const BOX_DAYS = [0, 1, 2, 4, 8, 16];
const DAY = 24 * 60 * 60 * 1000;

export function review(prev: CardState | undefined, right: boolean, now: number): CardState {
  const box = right ? Math.min((prev?.box ?? 0) + 1, BOX_DAYS.length - 1) : 1;
  return { box, due: now + (right ? BOX_DAYS[box] * DAY : 10 * 60 * 1000) };
}

/** Due cards first (oldest due first), then new cards in content order. */
export function dueCards(cards: Card[], states: Record<string, CardState>, now: number, newPerSession = 10): Card[] {
  const due = cards.filter((c) => states[c.id] && states[c.id].due <= now).sort((a, b) => states[a.id].due - states[b.id].due);
  const fresh = cards.filter((c) => !states[c.id]).slice(0, newPerSession);
  return [...due, ...fresh];
}

// ---------------------------------------------------------------- write the tuple
export interface TupleAnswer {
  Q: string[];
  sigma: string[];
  gamma?: string[];
  q0: string;
  F: string[];
  /** delta[state][symbol] = sorted list of next states (DFA: exactly one; NFA: any number). */
  delta?: Record<string, Record<string, string[]>>;
}

export function tupleOf(m: Machine): TupleAnswer {
  const Q = m.states.map((s) => s.name);
  const nameOf = (id: string) => m.states.find((s) => s.id === id)?.name ?? id;
  const start = m.states.find((s) => s.start)!;
  const F = m.states.filter((s) => s.accepting).map((s) => s.name);
  if (m.kind === 'TM') {
    const gamma = new Set<string>([...m.alphabet, '_']);
    for (const e of m.edges) for (const l of e.labels) {
      const mv = parseTmLabel(l);
      if ('reads' in mv) {
        mv.reads.forEach((r) => gamma.add(r));
        if (mv.write) gamma.add(mv.write);
      }
    }
    return { Q, sigma: m.alphabet, gamma: [...gamma].sort(), q0: start.name, F };
  }
  const syms = m.kind === 'NFA' ? [...m.alphabet, EPS] : m.alphabet;
  const delta: Record<string, Record<string, string[]>> = {};
  for (const s of m.states) {
    delta[s.name] = {};
    for (const a of syms) delta[s.name][a] = moves(m, s.id, a).map(nameOf).sort();
  }
  return { Q, sigma: m.alphabet, q0: start.name, F, delta };
}

/** State names compare without spaces: "(r0, ev)" = "(r0,ev)". */
export const normName = (s: string) => s.replace(/\s+/g, '');

/** "q0, q1" / "{q0,q1}" / "(p,q), (p,r)" / "∅" / "" -> sorted names. Commas inside brackets stay. */
export function parseSet(text: string): string[] {
  let t = text.trim();
  if (t.startsWith('{') && t.endsWith('}')) t = t.slice(1, -1);
  if (!t.trim() || t.trim() === '∅') return [];
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of t) {
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return [...new Set(out.map(normName).filter(Boolean))].sort();
}

export const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);
