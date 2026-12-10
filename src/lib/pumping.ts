// The pumping lemma for regular languages, as a two-player game.
//
// Lemma: if L is regular, there is a p such that every s in L with |s| >= p can be split s = xyz
// with |xy| <= p and |y| >= 1, and x y^i z is in L for EVERY i >= 0.
//
// Game to prove L is NOT regular: the adversary picks p, you pick s (in L, |s| >= p),
// the adversary picks a split, you pick i with x y^i z NOT in L. You must win against EVERY split.

export interface Split {
  x: string;
  y: string;
  z: string;
}

export function pump(s: Split, i: number): string {
  return s.x + s.y.repeat(i) + s.z;
}

/** All splits allowed by the lemma: |xy| <= p, |y| >= 1. */
export function allSplits(s: string, p: number): Split[] {
  const out: Split[] = [];
  for (let xy = 1; xy <= Math.min(p, s.length); xy++)
    for (let xl = 0; xl < xy; xl++) out.push({ x: s.slice(0, xl), y: s.slice(xl, xy), z: s.slice(xy) });
  return out;
}

/** The i values we try (0, 2, 3, ... up to maxI). i = 1 gives s back, so it never helps. */
export function candidateIs(maxI: number): number[] {
  return [0, ...Array.from({ length: Math.max(0, maxI - 1) }, (_, k) => k + 2)];
}

/** The smallest i that pumps s out of L for this split, or null if none up to maxI. */
export function breakingI(split: Split, member: (w: string) => boolean, maxI: number): number | null {
  for (const i of candidateIs(maxI)) if (!member(pump(split, i))) return i;
  return null;
}

export type SChoice =
  | { ok: false; reason: 'not-in-L' | 'too-short' }
  | { ok: true; wins: true; table: { split: Split; i: number }[] }
  | { ok: true; wins: false; survivor: Split; table: { split: Split; i: number | null }[] };

/** Is s a winning choice for this p? (Wins iff every split can be pumped out of L.) */
export function judgeS(s: string, p: number, member: (w: string) => boolean, maxI = 6): SChoice {
  if (s.length < p) return { ok: false, reason: 'too-short' };
  if (!member(s)) return { ok: false, reason: 'not-in-L' };
  const table = allSplits(s, p).map((split) => ({ split, i: breakingI(split, member, maxI) }));
  const bad = table.find((t) => t.i === null);
  if (bad) return { ok: true, wins: false, survivor: bad.split, table };
  return { ok: true, wins: true, table: table as { split: Split; i: number }[] };
}

export interface PumpLanguage {
  id: string;
  title: string;
  /** set notation, as you would write it in the exam */
  set: string;
  alphabet: string[];
  member: (w: string) => boolean;
  regular: boolean;
  /** a winning s for a given p (non-regular languages only) */
  goodS?: (p: number) => string;
  /** largest i the checker tries (some languages need big i) */
  maxI?: number;
  think: string;
  hints: [string, string, string];
  /** exam proof pieces: the chosen s, what y must look like, and the pumping step */
  proof?: { s: string; y: string; pump: string };
}

const count = (w: string, c: string) => [...w].filter((x) => x === c).length;
const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const nextPrimeAtLeast = (n: number) => {
  let k = Math.max(2, n);
  while (!isPrime(k)) k++;
  return k;
};

export const PUMP_LANGUAGES: PumpLanguage[] = [
  {
    id: '0n1n',
    title: 'n zeros then n ones',
    set: '{ 0ⁿ1ⁿ | n ≥ 0 }',
    alphabet: ['0', '1'],
    member: (w) => /^0*1*$/.test(w) && count(w, '0') === count(w, '1'),
    regular: false,
    goodS: (p) => '0'.repeat(p) + '1'.repeat(p),
    think: 'A DFA would have to count the 0s exactly, with no upper limit. That smells non-regular.',
    proof: { s: '0ᵖ1ᵖ', y: 'Since |xy| ≤ p and s starts with p zeros, y = 0ᵏ with k ≥ 1.', pump: 'For i = 0, x y⁰ z = 0ᵖ⁻ᵏ1ᵖ has fewer 0s than 1s, so it is not in L.' },
    hints: [
      'Pick s so that the first p symbols are all 0s. Then y (inside the first p symbols) can only contain 0s.',
      's = 0ᵖ1ᵖ. Whatever the split, y = 0ᵏ with k ≥ 1.',
      'Pump down (i = 0): you get 0ᵖ⁻ᵏ1ᵖ, fewer 0s than 1s, so it is not in L.',
    ],
  },
  {
    id: 'equal01',
    title: 'equally many 0s and 1s',
    set: '{ w ∈ {0,1}* | #₀(w) = #₁(w) }',
    alphabet: ['0', '1'],
    member: (w) => count(w, '0') === count(w, '1'),
    regular: false,
    goodS: (p) => '0'.repeat(p) + '1'.repeat(p),
    think: 'Careful choice of s matters here: (01)ᵖ is in L, but it does NOT win. Why?',
    proof: { s: '0ᵖ1ᵖ', y: 'Since |xy| ≤ p and s starts with p zeros, y = 0ᵏ with k ≥ 1.', pump: 'For i = 2, x y² z = 0ᵖ⁺ᵏ1ᵖ has more 0s than 1s, so it is not in L.' },
    hints: [
      'If you pick s = (01)ᵖ the adversary takes y = 01, and pumping 01 keeps the counts equal. Bad s!',
      'Choose s so that y is forced to contain only 0s.',
      's = 0ᵖ1ᵖ again. y = 0ᵏ, and i = 2 gives more 0s than 1s.',
    ],
  },
  {
    id: 'palindromes',
    title: 'palindromes',
    set: '{ w ∈ {0,1}* | w = wᴿ }',
    alphabet: ['0', '1'],
    member: (w) => w === [...w].reverse().join(''),
    regular: false,
    goodS: (p) => '0'.repeat(p) + '1' + '0'.repeat(p),
    think: 'A palindrome reads the same backwards. The machine would need to remember the whole first half.',
    proof: { s: '0ᵖ10ᵖ', y: 'Since |xy| ≤ p, y = 0ᵏ with k ≥ 1 lies in the first block of 0s.', pump: 'For i = 2, x y² z = 0ᵖ⁺ᵏ10ᵖ is not a palindrome (the 1 is no longer in the middle).' },
    hints: [
      'Again: make the first p symbols all the same letter, so you know what y looks like.',
      's = 0ᵖ10ᵖ. y = 0ᵏ sits in the first block of 0s.',
      'i = 2 gives 0ᵖ⁺ᵏ10ᵖ: the 1 is no longer in the middle, so it is not a palindrome.',
    ],
  },
  {
    id: 'less',
    title: 'fewer 0s than 1s, in blocks',
    set: '{ 0ⁿ1ᵐ | n < m }',
    alphabet: ['0', '1'],
    member: (w) => /^0*1*$/.test(w) && count(w, '0') < count(w, '1'),
    regular: false,
    goodS: (p) => '0'.repeat(p) + '1'.repeat(p + 1),
    think: 'Choose s right on the edge, with just one more 1 than 0s, so a tiny pump breaks it.',
    proof: { s: '0ᵖ1ᵖ⁺¹', y: 'Since |xy| ≤ p, y = 0ᵏ with k ≥ 1.', pump: 'For i = 2, x y² z = 0ᵖ⁺ᵏ1ᵖ⁺¹ has at least as many 0s as 1s, so it is not in L.' },
    hints: [
      'Pumping down only removes 0s, which keeps n < m. So you must pump UP.',
      's = 0ᵖ1ᵖ⁺¹, y = 0ᵏ.',
      'i = 2 gives 0ᵖ⁺ᵏ1ᵖ⁺¹ with p + k ≥ p + 1 zeros, so n < m fails.',
    ],
  },
  {
    id: 'squares',
    title: 'square length',
    set: '{ 0^(n²) | n ≥ 0 }',
    alphabet: ['0'],
    member: (w) => Number.isInteger(Math.sqrt(w.length)),
    regular: false,
    goodS: (p) => '0'.repeat(p * p),
    think: 'Over one letter only the LENGTH matters. Square numbers get further and further apart.',
    proof: { s: '0^(p²)', y: 'y = 0ᵏ with 1 ≤ k ≤ p.', pump: 'For i = 2 the length is p² + k, and p² < p² + k ≤ p² + p < (p+1)², so it is not a square: not in L.' },
    hints: [
      's = 0^(p²). y = 0ᵏ with 1 ≤ k ≤ p.',
      'Pump once more (i = 2): the length is p² + k.',
      'p² < p² + k ≤ p² + p < (p + 1)². No square fits strictly between two neighbouring squares.',
    ],
  },
  {
    id: 'primes',
    title: 'prime length',
    set: '{ 0ⁿ | n is prime }',
    alphabet: ['0'],
    member: (w) => isPrime(w.length),
    regular: false,
    goodS: (p) => '0'.repeat(nextPrimeAtLeast(p + 2)),
    maxI: 40,
    think: 'Here you need a big i. Make the pumped length a product of two numbers.',
    proof: { s: '0^q for a prime q ≥ p + 2', y: 'y = 0ᵏ with 1 ≤ k ≤ p.', pump: 'For i = q + 1 the length is q + qk = q(1 + k), a product of two numbers ≥ 2, so not prime: not in L.' },
    hints: [
      's = 0^q with q prime and q ≥ p + 2. y = 0ᵏ.',
      'The pumped length is q + (i - 1)k. Choose i so that this factorises.',
      'i = q + 1 gives length q + qk = q(1 + k), not prime since both factors are at least 2.',
    ],
  },
  {
    id: 'ww',
    title: 'a string twice',
    set: '{ ww | w ∈ {0,1}* }',
    alphabet: ['0', '1'],
    member: (w) => w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2),
    regular: false,
    goodS: (p) => '0'.repeat(p) + '1' + '0'.repeat(p) + '1',
    think: '0ᵖ0ᵖ is in L but loses (pumping by an even amount keeps it a square). Put a marker in.',
    proof: { s: '0ᵖ10ᵖ1', y: 'Since |xy| ≤ p, y = 0ᵏ with k ≥ 1 lies in the first block of 0s.', pump: 'For i = 2 we get 0ᵖ⁺ᵏ10ᵖ1: if k is odd the length is odd, if k is even the two halves differ. Not in L.' },
    hints: [
      'Use a 1 as a separator so the two halves can be told apart.',
      's = 0ᵖ1 0ᵖ1. y = 0ᵏ is in the first block.',
      'i = 2 gives 0ᵖ⁺ᵏ10ᵖ1. If k is odd the length is odd; if even, the halves do not match. Not in L.',
    ],
  },
  {
    id: 'regular-0star1star',
    title: 'some 0s then some 1s',
    set: '{ 0ⁿ1ᵐ | n, m ≥ 0 }',
    alphabet: ['0', '1'],
    member: (w) => /^0*1*$/.test(w),
    regular: true,
    think: 'Looks like 0ⁿ1ⁿ, but nothing has to match. Is this one even non-regular?',
    hints: ['Try to win. Does any s beat every split?', 'Any y can be pumped: 0s stay before 1s.', 'It is regular: 0*1*. The lemma can NOT prove a regular language is non-regular.'],
  },
  {
    id: 'regular-even',
    title: 'even number of 0s',
    set: '{ w ∈ {0,1}* | #₀(w) is even }',
    alphabet: ['0', '1'],
    member: (w) => count(w, '0') % 2 === 0,
    regular: true,
    think: 'Counting only matters mod 2 here. That is a 2-state DFA.',
    hints: ['Try any s. The adversary can choose y = 00 or y = 1.', 'Pumping 00 or 1 never changes the parity.', 'Regular: a two-state DFA exists. Click "It is regular".'],
  },
];

export const pumpLanguage = (id: string) => PUMP_LANGUAGES.find((l) => l.id === id)!;

/** Picks the split the adversary plays: a surviving split if one exists, otherwise a "hard" one (largest i needed). */
export function adversarySplit(s: string, p: number, member: (w: string) => boolean, maxI = 6): Split {
  const table = allSplits(s, p).map((split) => ({ split, i: breakingI(split, member, maxI) }));
  const survivor = table.find((t) => t.i === null);
  if (survivor) return survivor.split;
  return table.reduce((best, t) => ((t.i ?? 0) > (best.i ?? 0) ? t : best), table[0]).split;
}

/** "0^4 1^4", "(01)^3 0" and plain "000111" are all accepted. */
export function expandShorthand(text: string): string {
  // expand first (spaces separate the exponent from the next symbol), then drop the spaces
  return text
    .replace(/\(([^()]*)\)\^\{?(\d+)\}?|(\S)\^\{?(\d+)\}?/g, (_, grp, n1, ch, n2) => (grp !== undefined ? grp.repeat(Number(n1)) : ch.repeat(Number(n2))))
    .replace(/\s+/g, '');
}
