// Proof templates with blanks. Syntax: {{right|wrong1|wrong2}}: the first option is the right one,
// the UI shows them sorted so the order gives nothing away.

export interface ProofTemplate {
  id: string;
  title: string;
  claim: string;
  text: string;
  note: string;
}

export const CLOSURE_PROOFS: ProofTemplate[] = [
  {
    id: 'union',
    title: 'Regular languages are closed under union',
    claim: 'If A₁ and A₂ are regular, then A₁ ∪ A₂ is regular.',
    text:
      'Let M₁ = (Q₁, Σ, δ₁, q₁, F₁) and M₂ = (Q₂, Σ, δ₂, q₂, F₂) be {{DFAs|grammars|regular expressions}} for A₁ and A₂.\n' +
      'Build M = (Q, Σ, δ, q₀, F) that runs both at the same time:\n' +
      '• Q = {{Q₁ × Q₂|Q₁ ∪ Q₂|Q₁ ∩ Q₂}}\n' +
      '• δ((r₁, r₂), a) = {{(δ₁(r₁, a), δ₂(r₂, a))|δ₁(r₁, a) ∪ δ₂(r₂, a)|δ₁(δ₂(r₂, a), a)}}\n' +
      '• q₀ = {{(q₁, q₂)|q₁|{q₁, q₂}}}\n' +
      '• F = {{{ (r₁, r₂) | r₁ ∈ F₁ or r₂ ∈ F₂ }|F₁ × F₂|F₁ ∪ F₂}}\n' +
      'M accepts w ⇔ M₁ accepts w {{or|and|but not}} M₂ accepts w. So A₁ ∪ A₂ is regular.',
    note: 'For intersection, only F changes: F = F₁ × F₂ (both must accept).',
  },
  {
    id: 'complement',
    title: 'Regular languages are closed under complement',
    claim: 'If A is regular, then its complement Ā = Σ* \\ A is regular.',
    text:
      'Let M = (Q, Σ, δ, q₀, F) be a {{DFA|NFA|PDA}} for A.\n' +
      'Build M\' = (Q, Σ, δ, q₀, {{Q \\ F|F|∅}}).\n' +
      'On every w, M and M\' end in the {{same state|opposite state|start state}}, and M\' accepts exactly when M {{rejects|accepts|loops}}.\n' +
      'So L(M\') = Ā, and Ā is regular.',
    note: 'This needs a DFA! Flipping the accepting states of an NFA does NOT complement its language.',
  },
  {
    id: 'concat',
    title: 'Regular languages are closed under concatenation',
    claim: 'If A₁ and A₂ are regular, then A₁ ∘ A₂ is regular.',
    text:
      'Let N₁ and N₂ be {{NFAs|DFAs with one state|grammars}} for A₁ and A₂.\n' +
      'Build N: the start state is {{the start of N₁|the start of N₂|a new state}}.\n' +
      'From every accepting state of N₁ add an {{ε-arrow to the start of N₂|ε-arrow to the start of N₁|arrow labeled 0 to N₂}}.\n' +
      'The accepting states of N are {{the accepting states of N₂|those of N₁ and N₂|those of N₁}}.\n' +
      'N guesses where the first part ends, which is why we use {{nondeterminism|a stack|a tape}}.',
    note: 'Star works the same way: a new accepting start state and ε-arrows from the accepting states back to the old start.',
  },
  {
    id: 'cfl-union',
    title: 'Context-free languages are closed under union',
    claim: 'If A₁ and A₂ are context-free, then A₁ ∪ A₂ is context-free.',
    text:
      'Let G₁ with start S₁ and G₂ with start S₂ be grammars for A₁ and A₂, with {{disjoint|identical|empty}} sets of variables (rename if needed).\n' +
      'Build G with a new start S and all rules of G₁ and G₂, plus {{S → S₁ | S₂|S → S₁S₂|S → S₁ ∩ S₂}}.\n' +
      'A derivation of G starts with S ⇒ S₁ or S ⇒ S₂ and then uses only rules of {{one of the two grammars|both grammars mixed|neither grammar}}.\n' +
      'Then L(G) = A₁ ∪ A₂.',
    note: 'Context-free languages are NOT closed under intersection or complement: {aⁿbⁿcᵐ} ∩ {aᵐbⁿcⁿ} = {aⁿbⁿcⁿ}.',
  },
  {
    id: 'not-regular-closure',
    title: 'Not regular, using closure',
    claim: 'L = { w ∈ {0,1}* | #₀(w) = #₁(w) } is not regular.',
    text:
      'Assume L is {{regular|context-free|finite}}.\n' +
      '0*1* is regular, and regular languages are closed under {{intersection|division|reversal only}}.\n' +
      'So L ∩ 0*1* = {{{ 0ⁿ1ⁿ | n ≥ 0 }|0*1*|∅}} would be regular.\n' +
      'But that language is not regular (pumping lemma). {{Contradiction|So L is finite|So 0*1* is not regular}}, hence L is not regular.',
    note: 'Closure arguments are short and safe: intersect with a cleverly chosen regular language to land on a known non-regular one.',
  },
];

export interface Blank {
  options: string[];
  answer: string;
}

/** Splits a template into text pieces and blanks. */
export function parseTemplate(text: string): (string | Blank)[] {
  const out: (string | Blank)[] = [];
  const re = /\{\{(.+?)\}\}(?!\})/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const opts = splitOptions(m[1]);
    out.push({ answer: opts[0], options: [...opts].sort() });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Splits on | but not inside { } (set notation like { x | y } stays whole). */
function splitOptions(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    if (ch === '|' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
