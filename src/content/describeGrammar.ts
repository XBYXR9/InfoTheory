// "Describe L(G) in set notation": pick the set that a grammar generates.
// content.test checks the right option against the grammar and that every wrong option differs.

export interface DescribeItem {
  grammar: string;
  options: { text: string; pred: (w: string) => boolean }[];
  answer: number;
  why: string;
}

const c = (w: string, x: string) => [...w].filter((y) => y === x).length;
const split01 = (w: string) => {
  const m = w.match(/^(0*)(1*)$/);
  return m ? [m[1].length, m[2].length] : null;
};
const rev = (w: string) => [...w].reverse().join('');
const balanced = (w: string) => {
  let d = 0;
  for (const x of w) {
    d += x === '0' ? 1 : -1;
    if (d < 0) return false;
  }
  return d === 0;
};

export const DESCRIBE_ITEMS: DescribeItem[] = [
  {
    grammar: 'S → 0S1 | ε',
    options: [
      { text: '{ 0ⁿ1ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] === s[1]; } },
      { text: '{ 0ⁿ1ⁿ | n ≥ 1 }', pred: (w) => { const s = split01(w); return !!s && s[0] === s[1] && s[0] > 0; } },
      { text: '{ 0ⁿ1ᵐ | n, m ≥ 0 }', pred: (w) => !!split01(w) },
      { text: '{ (01)ⁿ | n ≥ 0 }', pred: (w) => /^(01)*$/.test(w) },
    ],
    answer: 0,
    why: 'Every step adds one 0 on the left and one 1 on the right; ε stops it, so n = 0 is allowed.',
  },
  {
    grammar: 'S → 0S11 | ε',
    options: [
      { text: '{ 0²ⁿ1ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] === 2 * s[1]; } },
      { text: '{ 0ⁿ1²ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && 2 * s[0] === s[1]; } },
      { text: '{ 0ⁿ1ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] === s[1]; } },
      { text: '{ 0ⁿ1ⁿ⁺¹ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] + 1 === s[1]; } },
    ],
    answer: 1,
    why: 'One 0 on the left for every two 1s on the right.',
  },
  {
    grammar: 'S → 0S0 | 1S1 | 0 | 1 | ε',
    options: [
      { text: '{ wwᴿ | w ∈ {0,1}* }', pred: (w) => w.length % 2 === 0 && w === rev(w) },
      { text: '{ ww | w ∈ {0,1}* }', pred: (w) => w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2) },
      { text: '{ w ∈ {0,1}* | w = wᴿ }', pred: (w) => w === rev(w) },
      { text: '{0,1}*', pred: () => true },
    ],
    answer: 2,
    why: 'Matching letters on both sides, and the middle may be 0, 1 or nothing: all palindromes, odd and even.',
  },
  {
    grammar: 'S → AB\nA → 0A | ε\nB → 1B | ε',
    options: [
      { text: '{ 0ⁱ1ʲ | i, j ≥ 0 }', pred: (w) => !!split01(w) },
      { text: '{ 0ⁿ1ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] === s[1]; } },
      { text: '{ 0ⁱ1ʲ | i ≤ j }', pred: (w) => { const s = split01(w); return !!s && s[0] <= s[1]; } },
      { text: '{ (01)ⁿ | n ≥ 0 }', pred: (w) => /^(01)*$/.test(w) },
    ],
    answer: 0,
    why: 'A makes any number of 0s, B any number of 1s, independently: that is 0*1*, which is even regular.',
  },
  {
    grammar: 'S → 0S1 | 0S | ε',
    options: [
      { text: '{ 0ⁱ1ʲ | i ≤ j }', pred: (w) => { const s = split01(w); return !!s && s[0] <= s[1]; } },
      { text: '{ 0ⁱ1ʲ | i ≥ j }', pred: (w) => { const s = split01(w); return !!s && s[0] >= s[1]; } },
      { text: '{ 0ⁱ1ʲ | i > j }', pred: (w) => { const s = split01(w); return !!s && s[0] > s[1]; } },
      { text: '{ 0ⁿ1ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] === s[1]; } },
    ],
    answer: 1,
    why: 'Each 1 comes with a 0, but 0S adds extra 0s without a partner. ε allows i = j = 0.',
  },
  {
    grammar: 'S → SS | 0S1 | ε',
    options: [
      { text: '{ w | #₀(w) = #₁(w) }', pred: (w) => c(w, '0') === c(w, '1') },
      { text: 'balanced strings (0 = open, 1 = close)', pred: balanced },
      { text: '{ (01)ⁿ | n ≥ 0 }', pred: (w) => /^(01)*$/.test(w) },
      { text: '{ 0ⁿ1ⁿ | n ≥ 0 }', pred: (w) => { const s = split01(w); return !!s && s[0] === s[1]; } },
    ],
    answer: 1,
    why: 'Like brackets: 0S1 wraps, SS puts side by side. 10 has equal counts but is not generated (a 1 can never come first).',
  },
];
