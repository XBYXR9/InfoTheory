// The symbol dictionary and the formal definitions. Used by the Dictionary and Definitions pages,
// by the tooltips in <Rich> and by the "Symbols you will need" panels.

export interface SymbolEntry {
  id: string;
  sym: string;
  say: string;
  plain: string;
  example: string;
  topic: 'sets' | 'logic' | 'automata' | 'grammars' | 'machines' | 'complexity';
}

export const SYMBOLS: SymbolEntry[] = [
  // sets and strings
  { id: 'sigma', sym: 'Σ', say: '"sigma"', plain: 'The alphabet: the letters you are allowed to use.', example: 'Σ = {0, 1}', topic: 'sets' },
  { id: 'sigmastar', sym: 'Σ*', say: '"sigma star"', plain: 'ALL strings over the alphabet, including the empty one.', example: '{0,1}* = {ε, 0, 1, 00, 01, ...}', topic: 'sets' },
  { id: 'eps', sym: 'ε', say: '"epsilon"', plain: 'The empty string: zero letters. In an NFA: a free move that reads nothing.', example: '|ε| = 0, and wε = w', topic: 'sets' },
  { id: 'empty', sym: '∅', say: '"empty set"', plain: 'The set with nothing in it. NOT the same as {ε}, which contains one (empty) string.', example: 'L(M) = ∅: M accepts nothing at all', topic: 'sets' },
  { id: 'in', sym: '∈', say: '"is in", "element of"', plain: 'Is a member of.', example: '01 ∈ {0,1}*', topic: 'sets' },
  { id: 'notin', sym: '∉', say: '"is not in"', plain: 'Is not a member of.', example: '2 ∉ {0, 1}', topic: 'sets' },
  { id: 'subset', sym: '⊆', say: '"is a subset of"', plain: 'Everything on the left is also on the right (they may be equal).', example: '{0} ⊆ {0, 1}', topic: 'sets' },
  { id: 'psubset', sym: '⊂', say: '"is a proper subset of"', plain: 'A subset, and the right side has something extra.', example: 'Regular ⊂ Context-free', topic: 'sets' },
  { id: 'union', sym: '∪', say: '"union", "or"', plain: 'Everything that is in at least one of the two.', example: '{0} ∪ {1} = {0, 1}', topic: 'sets' },
  { id: 'inter', sym: '∩', say: '"intersection", "and"', plain: 'Only what is in both.', example: '{0, 1} ∩ {1, 2} = {1}', topic: 'sets' },
  { id: 'minus', sym: '\\', say: '"minus", "without"', plain: 'Everything on the left that is NOT on the right.', example: 'Q \\ F: the states that are not accepting', topic: 'sets' },
  { id: 'times', sym: '×', say: '"cross", "times"', plain: 'All pairs: one from the left, one from the right.', example: '{p, q} × {r} = {(p, r), (q, r)}', topic: 'sets' },
  { id: 'power', sym: 'P(Q)', say: '"power set of Q"', plain: 'The set of ALL subsets of Q. The states of a subset-construction DFA.', example: 'P({a, b}) = {∅, {a}, {b}, {a, b}}', topic: 'sets' },
  { id: 'len', sym: '|w|', say: '"length of w"', plain: 'How many letters w has. For a set: how many elements.', example: '|0110| = 4', topic: 'sets' },
  { id: 'count', sym: '#ₐ(w)', say: '"number of a\'s in w"', plain: 'How often the letter a appears in w.', example: '#₀(0100) = 3', topic: 'sets' },
  { id: 'power-str', sym: 'aⁿ', say: '"a to the n"', plain: 'The letter (or string) a written n times in a row. Not multiplication!', example: '0³ = 000, (01)² = 0101', topic: 'sets' },
  { id: 'rev', sym: 'wᴿ', say: '"w reversed"', plain: 'w written backwards.', example: '(011)ᴿ = 110', topic: 'sets' },
  { id: 'concat', sym: '∘', say: '"concatenated with"', plain: 'Glue: every string of the left followed by every string of the right.', example: '{0} ∘ {1, 11} = {01, 011}', topic: 'sets' },
  { id: 'star', sym: 'A*', say: '"A star", "Kleene star"', plain: 'Glue any number (also zero) of strings from A together.', example: '{01}* = {ε, 01, 0101, ...}', topic: 'sets' },
  { id: 'plus', sym: 'A⁺', say: '"A plus"', plain: 'Like A*, but at least one piece.', example: '{0}⁺ = {0, 00, 000, ...}', topic: 'sets' },
  { id: 'compl', sym: 'Ā', say: '"A bar", "complement of A"', plain: 'Every string over Σ that is NOT in A.', example: 'If A = "even length", Ā = "odd length"', topic: 'sets' },
  { id: 'setb', sym: '{ x | P(x) }', say: '"the set of all x such that P(x)"', plain: 'Set-builder notation: everything that passes the test after the bar.', example: '{ 0ⁿ1ⁿ | n ≥ 0 } = {ε, 01, 0011, ...}', topic: 'sets' },
  // logic
  { id: 'forall', sym: '∀', say: '"for all"', plain: 'Every single one. To refute it, ONE counterexample is enough.', example: '∀ w ∈ L: |w| is even', topic: 'logic' },
  { id: 'exists', sym: '∃', say: '"there exists"', plain: 'At least one. To prove it, show ONE example.', example: '∃ i ≥ 0: xyⁱz ∉ L', topic: 'logic' },
  { id: 'implies', sym: '⇒', say: '"implies", "then"', plain: 'If the left is true, then the right is true.', example: 'L regular ⇒ L context-free', topic: 'logic' },
  { id: 'iff', sym: '⇔', say: '"if and only if", "iff"', plain: 'Both directions: true together or false together. Prove ⇒ AND ⇐.', example: 'w ∈ A ⇔ f(w) ∈ B', topic: 'logic' },
  { id: 'land', sym: '∧', say: '"and"', plain: 'Both must be true.', example: 'x₁ ∧ ¬x₂', topic: 'logic' },
  { id: 'lor', sym: '∨', say: '"or"', plain: 'At least one must be true.', example: '(x₁ ∨ x₂ ∨ ¬x₃)', topic: 'logic' },
  { id: 'lnot', sym: '¬', say: '"not"', plain: 'Flips true and false.', example: '¬x₁ is true when x₁ is false', topic: 'logic' },
  // automata
  { id: 'delta', sym: 'δ', say: '"delta"', plain: 'The transition function: where do I go from state q when I read a?', example: 'δ(q0, 1) = q1', topic: 'automata' },
  { id: 'deltahat', sym: 'δ̂', say: '"delta hat"', plain: 'δ extended to whole strings: where do I end up after reading all of w?', example: 'δ̂(q0, 011) = δ(δ(δ(q0, 0), 1), 1)', topic: 'automata' },
  { id: 'q0', sym: 'q₀', say: '"q zero", "q naught"', plain: 'The start state.', example: 'M = (Q, Σ, δ, q₀, F)', topic: 'automata' },
  { id: 'Q', sym: 'Q', say: '"Q"', plain: 'The (finite) set of states.', example: 'Q = {q0, q1, q2}', topic: 'automata' },
  { id: 'F', sym: 'F', say: '"F"', plain: 'The accepting (final) states. F ⊆ Q.', example: 'F = {q2}', topic: 'automata' },
  { id: 'LM', sym: 'L(M)', say: '"the language of M"', plain: 'All strings that the machine M accepts.', example: 'L(M) = { w | w ends in 1 }', topic: 'automata' },
  { id: 'eclose', sym: 'E(R)', say: '"epsilon closure of R"', plain: 'R plus every state you can reach from R using only ε-arrows.', example: 'E({q0}) = {q0, q1} if q0 -ε-> q1', topic: 'automata' },
  // grammars
  { id: 'arrow', sym: '→', say: '"can be replaced by"', plain: 'A grammar rule: the variable on the left can become the right side.', example: 'S → 0S1', topic: 'grammars' },
  { id: 'bar', sym: '|', say: '"or"', plain: 'In a grammar: several rules for the same variable on one line.', example: 'S → 0S1 | ε', topic: 'grammars' },
  { id: 'derive', sym: '⇒', say: '"derives in one step"', plain: 'In grammars: one rule was applied. (In logic, the same arrow means "implies".)', example: 'S ⇒ 0S1 ⇒ 01', topic: 'grammars' },
  { id: 'derives', sym: '⇒*', say: '"derives in some steps"', plain: 'Zero or more rule applications.', example: 'S ⇒* 0011', topic: 'grammars' },
  { id: 'LG', sym: 'L(G)', say: '"the language of G"', plain: 'All terminal strings the grammar can produce from the start variable.', example: 'L(S → 0S1 | ε) = { 0ⁿ1ⁿ | n ≥ 0 }', topic: 'grammars' },
  { id: 'Gamma', sym: 'Γ', say: '"gamma"', plain: 'The stack alphabet of a PDA, or the tape alphabet of a TM.', example: 'Γ = {0, 1, X, _}', topic: 'grammars' },
  // machines
  { id: 'blank', sym: '_', say: '"blank" (also ⊔)', plain: 'An empty tape cell of a Turing machine.', example: '...__0110__...', topic: 'machines' },
  { id: 'yields', sym: '⊢', say: '"yields"', plain: 'One step of a machine: this configuration turns into the next one.', example: 'q0 01 ⊢ X q1 1', topic: 'machines' },
  { id: 'enc', sym: '⟨M⟩', say: '"the encoding of M"', plain: 'A machine written down as a string, so another machine can read it as input.', example: '⟨M, w⟩: the machine M and the input w, as one string', topic: 'machines' },
  { id: 'atm', sym: 'A_TM', say: '"A T M", "the acceptance problem"', plain: 'Pairs ⟨M, w⟩ where the TM M accepts w. Recognizable, not decidable.', example: '⟨M, 01⟩ ∈ A_TM if M accepts 01', topic: 'machines' },
  // complexity
  { id: 'red', sym: '≤', say: '"reduces to"', plain: 'A ≤ B: a solver for B would also solve A. B is at least as hard as A.', example: 'A_TM ≤ HALT_TM', topic: 'complexity' },
  { id: 'redp', sym: '≤p', say: '"reduces in polynomial time to"', plain: 'A reduction that is fast (polynomial). Used for NP-completeness.', example: '3SAT ≤p CLIQUE', topic: 'complexity' },
  { id: 'bigo', sym: 'O(f)', say: '"big O of f"', plain: 'Grows at most like f (ignoring constants).', example: '3n² + 5n = O(n²)', topic: 'complexity' },
  { id: 'P', sym: 'P', say: '"P"', plain: 'Problems solvable in polynomial time.', example: 'PATH ∈ P', topic: 'complexity' },
  { id: 'NP', sym: 'NP', say: '"N P", "nondeterministic polynomial"', plain: 'Problems where a proposed answer can be CHECKED in polynomial time.', example: 'CLIQUE ∈ NP', topic: 'complexity' },
];

export interface Definition {
  id: string;
  term: string;
  /** Lower-case words that mark the term in running text. */
  match: string[];
  plain: string;
  formal: string;
  exam: string;
}

export const DEFINITIONS: Definition[] = [
  {
    id: 'alphabet', term: 'Alphabet, string, language', match: ['alphabet', 'language'],
    plain: 'An alphabet is a finite set of letters. A string is a finite row of letters. A language is any set of strings (it may be infinite).',
    formal: 'Σ finite, non-empty. w = a₁a₂...aₙ with aᵢ ∈ Σ. L ⊆ Σ*.',
    exam: 'Always name the alphabet. Write languages as { w ∈ Σ* | condition }.',
  },
  {
    id: 'dfa', term: 'DFA (deterministic finite automaton)', match: ['dfa', 'dfas'],
    plain: 'A machine with finitely many states. It reads the input once, left to right, and for every state and letter there is EXACTLY one arrow.',
    formal: 'M = (Q, Σ, δ, q₀, F) with Q finite, δ: Q × Σ → Q, q₀ ∈ Q, F ⊆ Q. M accepts w if δ̂(q₀, w) ∈ F.',
    exam: 'Give all 5 parts. δ must be total: missing arrows need a trap state. Write a meaning next to every state.',
  },
  {
    id: 'nfa', term: 'NFA (nondeterministic finite automaton)', match: ['nfa', 'nfas'],
    plain: 'Like a DFA, but a state may have several arrows for the same letter, none at all, or free ε-arrows. It accepts if SOME way of guessing ends in an accepting state.',
    formal: 'N = (Q, Σ, δ, q₀, F) with δ: Q × Σ_ε → P(Q), where Σ_ε = Σ ∪ {ε}.',
    exam: 'δ returns a SET of states. NFAs and DFAs recognize the same languages (subset construction).',
  },
  {
    id: 'regular', term: 'Regular language', match: ['regular'],
    plain: 'A language that some DFA recognizes. Equivalently: some NFA, or some regular expression.',
    formal: 'L is regular ⇔ ∃ DFA M with L(M) = L.',
    exam: 'To show regular: build a DFA/NFA/regex or use closure. To show not regular: pumping lemma or closure.',
  },
  {
    id: 'regex', term: 'Regular expression', match: ['regular expression', 'regex'],
    plain: 'A formula for a language built from letters, ε and ∅ with three glues: union (∪), concatenation and star (*).',
    formal: 'a, ε, ∅ are regex; if R₁, R₂ are regex then (R₁ ∪ R₂), (R₁R₂), (R₁*) are regex.',
    exam: 'Precedence: star, then concatenation, then union. Put brackets when in doubt.',
  },
  {
    id: 'pumping', term: 'Pumping lemma (regular)', match: ['pumping lemma', 'pumping length'],
    plain: 'In a regular language, every long enough string has a short piece near the start that can be repeated (or removed) and the result stays in the language.',
    formal: 'L regular ⇒ ∃ p ≥ 1 ∀ s ∈ L with |s| ≥ p ∃ s = xyz with |xy| ≤ p, |y| ≥ 1, such that ∀ i ≥ 0: xyⁱz ∈ L.',
    exam: 'You use the contrapositive: YOU pick s, the opponent picks the split, YOU pick i. Handle EVERY split.',
  },
  {
    id: 'cfg', term: 'Context-free grammar', match: ['grammar', 'context-free grammar', 'cfg'],
    plain: 'Rules that replace one variable by a string of variables and letters, starting from S, until only letters are left.',
    formal: 'G = (V, Σ, R, S) with variables V, terminals Σ, rules R ⊆ V × (V ∪ Σ)*, start S ∈ V.',
    exam: 'Give the 4-tuple or at least all rules and the start variable. Explain what each variable produces.',
  },
  {
    id: 'cfl', term: 'Context-free language', match: ['context-free'],
    plain: 'A language that some context-free grammar generates. Equivalently: some PDA recognizes it.',
    formal: 'L is context-free ⇔ ∃ CFG G with L(G) = L ⇔ ∃ PDA P with L(P) = L.',
    exam: 'Closed under ∪, ∘, *. NOT closed under ∩ and complement.',
  },
  {
    id: 'ambiguous', term: 'Ambiguous grammar', match: ['ambiguous', 'ambiguity'],
    plain: 'Some string has two different parse trees (equivalently, two different leftmost derivations).',
    formal: 'G is ambiguous ⇔ ∃ w ∈ L(G) with two different leftmost derivations.',
    exam: 'Show it with ONE string and TWO trees. Two different derivations that give the same tree do not count.',
  },
  {
    id: 'cnf', term: 'Chomsky normal form', match: ['chomsky normal form', 'cnf'],
    plain: 'Every rule makes either exactly two variables or exactly one letter. Only S may make ε.',
    formal: 'Rules A → BC or A → a (B, C ≠ S), plus possibly S → ε.',
    exam: 'Order: new start, remove ε, remove unit rules, terminals to variables, split long rules.',
  },
  {
    id: 'pda', term: 'PDA (pushdown automaton)', match: ['pda', 'pdas', 'pushdown'],
    plain: 'An NFA with a stack of plates: each step reads a letter (or nothing), pops the top plate (or nothing) and pushes plates.',
    formal: 'P = (Q, Σ, Γ, δ, q₀, F) with δ: Q × Σ_ε × Γ_ε → P(Q × Γ_ε).',
    exam: 'Label arrows "a, X → Y". Push a bottom marker $ first so you know when the stack is empty.',
  },
  {
    id: 'tm', term: 'Turing machine', match: ['turing machine', 'tm'],
    plain: 'A machine with an infinite tape it can read, write and move on in both directions. It stops when it enters accept or reject.',
    formal: 'M = (Q, Σ, Γ, δ, q₀, q_accept, q_reject) with δ: Q × Γ → Q × Γ × {L, R}, _ ∈ Γ, Σ ⊆ Γ.',
    exam: 'High-level descriptions are fine: "M = On input w: 1. ... 2. ...". Say what happens in each case.',
  },
  {
    id: 'decidable', term: 'Decidable', match: ['decidable', 'decider'],
    plain: 'Some TM ALWAYS stops and says yes or no correctly.',
    formal: 'L decidable ⇔ ∃ TM M that halts on every input and L(M) = L.',
    exam: 'Argue that every step of your decider finishes. That is where the points are.',
  },
  {
    id: 'recognizable', term: 'Turing-recognizable', match: ['recognizable', 'recognizer'],
    plain: 'Some TM says yes on exactly the members. On non-members it may say no OR run forever.',
    formal: 'L recognizable ⇔ ∃ TM M with L(M) = L.',
    exam: 'L decidable ⇔ L and Ā are both recognizable.',
  },
  {
    id: 'reduction', term: 'Mapping reduction', match: ['reduction', 'reduce', 'reduces'],
    plain: 'A computable translation of A-questions into B-questions with the same answer. So B is at least as hard as A.',
    formal: 'A ≤ B ⇔ ∃ computable f: Σ* → Σ* with ∀ w: w ∈ A ⇔ f(w) ∈ B.',
    exam: 'To show B is hard, reduce the KNOWN hard problem to B. Prove both directions of ⇔.',
  },
  {
    id: 'np', term: 'NP', match: ['np'],
    plain: 'Problems whose yes-answers have a short proof (certificate) that can be checked quickly.',
    formal: 'L ∈ NP ⇔ ∃ polynomial-time verifier V and polynomial p: w ∈ L ⇔ ∃ c, |c| ≤ p(|w|), V accepts ⟨w, c⟩.',
    exam: 'Name the certificate and say why checking it is polynomial.',
  },
  {
    id: 'npc', term: 'NP-complete', match: ['np-complete', 'np-completeness'],
    plain: 'In NP, and every NP problem reduces to it quickly. The hardest problems in NP.',
    formal: 'B NP-complete ⇔ B ∈ NP ∧ ∀ A ∈ NP: A ≤p B.',
    exam: 'Two parts: (1) B ∈ NP, (2) C ≤p B for a known NP-complete C.',
  },
  {
    id: 'clique', term: 'Clique', match: ['clique'],
    plain: 'A group of vertices where every two are connected.',
    formal: 'C ⊆ V is a k-clique ⇔ |C| = k ∧ ∀ u ≠ v ∈ C: {u, v} ∈ E.',
    exam: 'CLIQUE = { ⟨G, k⟩ | G has a k-clique } is NP-complete.',
  },
  {
    id: 'vc', term: 'Vertex cover', match: ['vertex cover', 'cover'],
    plain: 'A set of vertices that touches every edge.',
    formal: 'C ⊆ V is a vertex cover ⇔ ∀ {u, v} ∈ E: u ∈ C ∨ v ∈ C.',
    exam: 'C is a vertex cover ⇔ V \\ C is an independent set.',
  },
];

/** Symbols that literally appear in a text, longest first so "Σ*" beats "Σ". */
export function symbolsIn(text: string): SymbolEntry[] {
  const seen = new Set<string>();
  const out: SymbolEntry[] = [];
  for (const s of [...SYMBOLS].sort((a, b) => b.sym.length - a.sym.length)) {
    if (s.sym.length === 1 && /[A-Za-z|\\_]/.test(s.sym)) continue; // too common to spot reliably
    if (text.includes(s.sym) && !seen.has(s.sym)) {
      seen.add(s.sym);
      out.push(s);
    }
  }
  return out;
}

/** Plain meaning shown as a tooltip, by symbol or by definition word. */
export function lookup(token: string): { id: string; label: string; tip: string } | null {
  const s = SYMBOLS.find((x) => x.sym === token);
  if (s) return { id: `sym:${s.id}`, label: s.sym, tip: `${s.sym} (say ${s.say}): ${s.plain}` };
  const low = token.toLowerCase();
  const d = DEFINITIONS.find((x) => x.match.includes(low));
  if (d) return { id: `def:${d.id}`, label: d.term, tip: `${d.term}: ${d.plain}` };
  return null;
}

/** Tokens <Rich> underlines: the unambiguous symbols and the definition words. */
export const TIP_SYMBOLS = ['Σ*', 'Σ', 'δ', 'ε', '∅', '⊆', '∪', '∩', '∀', '∃', '⇔', '⊢', 'Γ', '≤p', 'wᴿ'];
export const TIP_WORDS = DEFINITIONS.flatMap((d) => d.match).filter((w) => w.length > 2 && w !== 'cover' && w !== 'language' && w !== 'reduce');
