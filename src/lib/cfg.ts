// Context-free grammars: parsing grammar text, CNF conversion (with steps), CYK membership,
// parse trees, leftmost derivations and ambiguity search.

export interface Sym {
  /** 'v' = variable, 't' = terminal */
  k: 'v' | 't';
  s: string;
}
export type Rhs = Sym[]; // [] means ε
export interface Grammar {
  start: string;
  /** variables in display order */
  vars: string[];
  rules: Record<string, Rhs[]>;
}

export class GrammarError extends Error {
  constructor(msg: string, public line: number) {
    super(msg);
  }
}

/** Variables: an uppercase letter, optionally followed by _digits and/or primes (S, A, S_0, A'). */
const VAR_RE = /^[A-Z](?:_\d+)?'*/;

export function tokenizeRhs(text: string, line = 0): Rhs {
  const src = text.trim();
  if (src === 'ε' || src === 'eps') return [];
  if (src === '') throw new GrammarError('An alternative is empty. Write ε for the empty string.', line);
  const out: Rhs = [];
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    if (/^\s/.test(rest) || rest.startsWith('ε')) {
      i++; // spaces separate symbols; ε inside a longer right side just means "nothing"
      continue;
    }
    const m = rest.match(VAR_RE);
    if (m) {
      out.push({ k: 'v', s: m[0] });
      i += m[0].length;
    } else {
      out.push({ k: 't', s: src[i] });
      i++;
    }
  }
  return out;
}

/** Parses lines like "S -> 0S1 | ε". The first left side is the start variable. */
export function parseGrammar(text: string): Grammar {
  const vars: string[] = [];
  const rules: Record<string, Rhs[]> = {};
  const lines = text.split('\n');
  lines.forEach((raw, n) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const m = line.match(/^(.+?)\s*(->|→|::=)\s*(.*)$/);
    if (!m) throw new GrammarError(`Line ${n + 1}: expected "A -> ..."`, n);
    const lhs = m[1].trim();
    if (!VAR_RE.test(lhs) || lhs.match(VAR_RE)![0] !== lhs) throw new GrammarError(`Line ${n + 1}: the left side "${lhs}" must be one variable (an uppercase letter like S or A).`, n);
    if (!rules[lhs]) {
      rules[lhs] = [];
      vars.push(lhs);
    }
    for (const alt of m[3].split('|')) {
      const rhs = tokenizeRhs(alt, n);
      if (!rules[lhs].some((r) => rhsKey(r) === rhsKey(rhs))) rules[lhs].push(rhs);
    }
  });
  if (!vars.length) throw new GrammarError('Write at least one rule, like S -> 0S1 | ε', 0);
  for (const v of vars) for (const r of rules[v]) for (const s of r) if (s.k === 'v' && !rules[s.s]) throw new GrammarError(`Variable ${s.s} is used but has no rules.`, 0);
  return { start: vars[0], vars, rules };
}

export const rhsKey = (r: Rhs) => (r.length ? r.map((s) => s.s).join(' ') : 'ε');
export const showRhs = (r: Rhs) => (r.length ? r.map((s) => s.s).join('') : 'ε');
export function showGrammar(g: Grammar): string {
  return g.vars.filter((v) => g.rules[v]?.length).map((v) => `${v} -> ${g.rules[v].map(showRhs).join(' | ')}`).join('\n');
}

export function terminalsOf(g: Grammar): string[] {
  const t = new Set<string>();
  for (const v of g.vars) for (const r of g.rules[v]) for (const s of r) if (s.k === 't') t.add(s.s);
  return [...t].sort();
}

function clone(g: Grammar): Grammar {
  return { start: g.start, vars: [...g.vars], rules: Object.fromEntries(g.vars.map((v) => [v, g.rules[v].map((r) => [...r])])) };
}

function freshVar(g: Grammar, base: string): string {
  for (let i = 0; ; i++) {
    const name = `${base}_${i}`;
    if (!g.rules[name]) return name;
  }
}

export function nullableSet(g: Grammar): Set<string> {
  const n = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const v of g.vars)
      if (!n.has(v) && g.rules[v].some((r) => r.every((s) => s.k === 'v' && n.has(s.s)))) {
        n.add(v);
        changed = true;
      }
  }
  return n;
}

function addRule(g: Grammar, v: string, r: Rhs): boolean {
  if (g.rules[v].some((x) => rhsKey(x) === rhsKey(r))) return false;
  g.rules[v].push(r);
  return true;
}

/** Drops variables that can not be reached from the start. */
export function removeUnreachable(g: Grammar): Grammar {
  const seen = new Set([g.start]);
  const stack = [g.start];
  while (stack.length) {
    const v = stack.pop()!;
    for (const r of g.rules[v] ?? []) for (const s of r) if (s.k === 'v' && !seen.has(s.s)) { seen.add(s.s); stack.push(s.s); }
  }
  const vars = g.vars.filter((v) => seen.has(v));
  return { start: g.start, vars, rules: Object.fromEntries(vars.map((v) => [v, g.rules[v]])) };
}

export interface CnfStep {
  id: 'start' | 'eps' | 'unit' | 'term' | 'bin';
  title: string;
  explain: string;
  /** what happened, in plain words */
  changes: string[];
  grammar: Grammar;
}

/** Sipser's CNF conversion, one step at a time. */
export function cnfSteps(input: Grammar): CnfStep[] {
  const steps: CnfStep[] = [];
  let g = clone(input);

  // 1. new start variable
  const s0 = freshVar(g, g.start);
  g.vars.unshift(s0);
  g.rules[s0] = [[{ k: 'v', s: g.start }]];
  g.start = s0;
  steps.push({ id: 'start', title: '1. New start variable', explain: `Add ${s0} -> ${input.start}, so the start variable never appears on a right side.`, changes: [`added ${s0} -> ${input.start}`], grammar: clone(g) });

  // 2. remove ε-rules
  const nullable = nullableSet(g);
  const changesE: string[] = [];
  if (nullable.size) changesE.push(`nullable variables (can become ε): ${[...nullable].join(', ')}`);
  for (const v of g.vars) {
    const extra: Rhs[] = [];
    for (const r of g.rules[v]) {
      const idx = r.map((s, i) => (s.k === 'v' && nullable.has(s.s) ? i : -1)).filter((i) => i >= 0);
      for (let mask = 1; mask < 1 << idx.length; mask++) {
        const drop = new Set(idx.filter((_, b) => mask & (1 << b)));
        extra.push(r.filter((_, i) => !drop.has(i)));
      }
    }
    for (const r of extra) {
      // an empty copy only matters for the start; a copy "A -> A" is useless
      if (r.length === 0 && v !== g.start) continue;
      if (r.length === 1 && r[0].k === 'v' && r[0].s === v) continue;
      if (addRule(g, v, r)) changesE.push(`${v} -> ${showRhs(r)} (copy with a nullable variable left out)`);
    }
  }
  for (const v of g.vars)
    if (v !== g.start && g.rules[v].some((r) => r.length === 0)) {
      g.rules[v] = g.rules[v].filter((r) => r.length > 0);
      changesE.push(`removed ${v} -> ε`);
    }
  if (!nullable.has(g.start)) g.rules[g.start] = g.rules[g.start].filter((r) => r.length > 0);
  steps.push({ id: 'eps', title: '2. Remove ε-rules', explain: 'For every rule with a nullable variable on the right, add the versions where it is left out. Then delete the A -> ε rules (only the new start may keep ε).', changes: changesE.length ? changesE : ['nothing to do'], grammar: clone(g) });

  // 3. remove unit rules A -> B
  const changesU: string[] = [];
  for (const v of g.vars) {
    const reach = new Set<string>([v]);
    const stack = [v];
    while (stack.length) {
      const x = stack.pop()!;
      for (const r of g.rules[x]) if (r.length === 1 && r[0].k === 'v' && !reach.has(r[0].s)) { reach.add(r[0].s); stack.push(r[0].s); }
    }
    const before = g.rules[v].filter((r) => r.length === 1 && r[0].k === 'v').map((r) => r[0].s);
    for (const b of reach) if (b !== v) for (const r of g.rules[b]) if (!(r.length === 1 && r[0].k === 'v')) addRule(g, v, r);
    for (const b of before) changesU.push(`replaced ${v} -> ${b} by the rules of ${b}`);
  }
  for (const v of g.vars) g.rules[v] = g.rules[v].filter((r) => !(r.length === 1 && r[0].k === 'v'));
  g = removeUnreachable(g);
  steps.push({ id: 'unit', title: '3. Remove unit rules', explain: 'A rule A -> B just renames. Replace it by copies of all of B\'s rules (follow chains A -> B -> C too).', changes: changesU.length ? changesU : ['nothing to do'], grammar: clone(g) });

  // 4. terminals in long rules get their own variable
  const changesT: string[] = [];
  const termVar: Record<string, string> = {};
  for (const v of [...g.vars])
    g.rules[v] = g.rules[v].map((r) => {
      if (r.length < 2) return r;
      return r.map((s) => {
        if (s.k === 'v') return s;
        if (!termVar[s.s]) {
          termVar[s.s] = freshVar(g, 'T');
          g.vars.push(termVar[s.s]);
          g.rules[termVar[s.s]] = [[s]];
          changesT.push(`added ${termVar[s.s]} -> ${s.s}`);
        }
        return { k: 'v', s: termVar[s.s] } as Sym;
      });
    });
  steps.push({ id: 'term', title: '4. Terminals get their own variable', explain: 'In a rule with 2 or more symbols, replace each terminal a by a new variable T -> a.', changes: changesT.length ? changesT : ['nothing to do'], grammar: clone(g) });

  // 5. break long rules into pairs
  const changesB: string[] = [];
  // the same tail (like S A) always gets the same helper variable
  const tailVar = new Map<string, string>();
  const helperFor = (tail: Rhs, chain: string[]): string => {
    const k = rhsKey(tail);
    const known = tailVar.get(k);
    if (known) return known;
    const nv = freshVar(g, 'A');
    g.vars.push(nv);
    g.rules[nv] = []; // reserve the name before creating nested helpers
    tailVar.set(k, nv);
    const body: Rhs = tail.length <= 2 ? tail : [tail[0], { k: 'v', s: helperFor(tail.slice(1), chain) }];
    g.rules[nv] = [body];
    chain.push(`${nv} -> ${showRhs(body)}`);
    return nv;
  };
  for (const v of [...g.vars])
    g.rules[v] = g.rules[v].map((r) => {
      if (r.length <= 2) return r;
      const chain: string[] = [];
      const pair: Rhs = [r[0], { k: 'v', s: helperFor(r.slice(1), chain) }];
      changesB.push(`${v} -> ${showRhs(r)} became ${v} -> ${showRhs(pair)}${chain.length ? ', ' + chain.join(', ') : ' (helper already exists)'}`);
      return pair;
    });
  for (const v of g.vars) g.rules[v] = g.rules[v].filter((r, i, all) => all.findIndex((x) => rhsKey(x) === rhsKey(r)) === i);
  steps.push({ id: 'bin', title: '5. Break long rules into pairs', explain: 'A -> X1 X2 X3 ... becomes A -> X1 A_1, A_1 -> X2 A_2, ... so every rule has exactly 2 variables.', changes: changesB.length ? changesB : ['nothing to do'], grammar: clone(g) });
  return steps;
}

export function toCNF(g: Grammar): Grammar {
  const s = cnfSteps(g);
  return s[s.length - 1].grammar;
}

/** Checks the CNF shape: A -> BC, A -> a, and S -> ε only for the start. */
export function cnfViolations(g: Grammar): string[] {
  const out: string[] = [];
  const onRight = new Set<string>();
  for (const v of g.vars) for (const r of g.rules[v]) for (const s of r) if (s.k === 'v') onRight.add(s.s);
  for (const v of g.vars)
    for (const r of g.rules[v]) {
      const ok = (r.length === 2 && r.every((s) => s.k === 'v')) || (r.length === 1 && r[0].k === 't') || (r.length === 0 && v === g.start);
      if (!ok) out.push(`${v} -> ${showRhs(r)} is not of the form A -> BC or A -> a`);
    }
  if (onRight.has(g.start) && g.rules[g.start].some((r) => r.length === 0)) out.push(`the start ${g.start} appears on a right side while ${g.start} -> ε exists`);
  return out;
}

/** CYK membership on a CNF grammar. */
export function cykAccepts(cnf: Grammar, w: string): boolean {
  const n = w.length;
  if (n === 0) return cnf.rules[cnf.start].some((r) => r.length === 0);
  const T: Set<string>[][] = Array.from({ length: n }, () => Array.from({ length: n + 1 }, () => new Set<string>()));
  const termRules: [string, string][] = [];
  const pairRules: [string, string, string][] = [];
  for (const v of cnf.vars)
    for (const r of cnf.rules[v]) {
      if (r.length === 1) termRules.push([v, r[0].s]);
      else if (r.length === 2) pairRules.push([v, r[0].s, r[1].s]);
    }
  for (let i = 0; i < n; i++) for (const [v, a] of termRules) if (a === w[i]) T[i][i + 1].add(v);
  for (let len = 2; len <= n; len++)
    for (let i = 0; i + len <= n; i++) {
      const j = i + len;
      for (let k = i + 1; k < j; k++) for (const [v, b, c] of pairRules) if (T[i][k].has(b) && T[k][j].has(c)) T[i][j].add(v);
    }
  return T[0][n].has(cnf.start);
}

/** Membership tester for any grammar (converted to CNF once). */
export function makeRecognizer(g: Grammar): (w: string) => boolean {
  const cnf = toCNF(g);
  return (w) => cykAccepts(cnf, w);
}

// ---- parse trees ----
export interface Tree {
  sym: string;
  /** terminal or ε leaf */
  leaf?: boolean;
  children: Tree[];
}

/**
 * Up to `limit` parse trees of w from the start variable, on the ORIGINAL grammar.
 * Derivations that loop back to the same (variable, span) are skipped, so cyclic grammars still terminate.
 */
export function parseTrees(g: Grammar, w: string, limit = 2): Tree[] {
  const memo = new Map<string, Tree[]>();
  const busy = new Set<string>();
  const treesFor = (v: string, i: number, j: number): Tree[] => {
    const key = `${v}|${i}|${j}`;
    if (memo.has(key)) return memo.get(key)!;
    if (busy.has(key)) return [];
    busy.add(key);
    const out: Tree[] = [];
    for (const r of g.rules[v]) {
      if (out.length >= limit) break;
      for (const kids of seqTrees(r, 0, i, j)) {
        out.push({ sym: v, children: kids.length ? kids : [{ sym: 'ε', leaf: true, children: [] }] });
        if (out.length >= limit) break;
      }
    }
    busy.delete(key);
    memo.set(key, out);
    return out;
  };
  // all ways to derive w[i..j) from r[idx..]
  const seqTrees = (r: Rhs, idx: number, i: number, j: number): Tree[][] => {
    if (idx === r.length) return i === j ? [[]] : [];
    const s = r[idx];
    const out: Tree[][] = [];
    if (s.k === 't') {
      if (i < j && w[i] === s.s) for (const rest of seqTrees(r, idx + 1, i + 1, j)) out.push([{ sym: s.s, leaf: true, children: [] }, ...rest]);
      return out;
    }
    // remaining symbols need at least this many characters (terminals) - a cheap bound
    const minRest = r.slice(idx + 1).filter((x) => x.k === 't').length;
    for (let k = i; k <= j - minRest; k++) {
      const heads = treesFor(s.s, i, k);
      if (!heads.length) continue;
      for (const rest of seqTrees(r, idx + 1, k, j)) {
        for (const h of heads) {
          out.push([h, ...rest]);
          if (out.length >= limit) return out;
        }
      }
    }
    return out;
  };
  return treesFor(g.start, 0, w.length);
}

export function treeYield(t: Tree): string {
  if (t.leaf) return t.sym === 'ε' ? '' : t.sym;
  return t.children.map(treeYield).join('');
}

/** The leftmost derivation that corresponds to a parse tree, as sentential forms. */
export function leftmostDerivation(t: Tree): string[] {
  type Item = { t: Tree } | { s: string };
  let form: Item[] = [{ t }];
  const show = (f: Item[]) => f.map((x) => ('s' in x ? x.s : x.t.sym)).join('') || 'ε';
  const out = [show(form)];
  for (;;) {
    const idx = form.findIndex((x) => 't' in x && !x.t.leaf);
    if (idx < 0) break;
    const node = (form[idx] as { t: Tree }).t;
    const kids: Item[] = node.children.map((c) => (c.leaf ? { s: c.sym === 'ε' ? '' : c.sym } : { t: c }));
    form = [...form.slice(0, idx), ...kids, ...form.slice(idx + 1)];
    out.push(show(form));
  }
  return out;
}

/** Shortest string (by length, then order) with two different parse trees, if any up to maxLen. */
export function findAmbiguity(g: Grammar, alphabet: string[], maxLen = 7): { w: string; trees: [Tree, Tree] } | null {
  const accepts = makeRecognizer(g);
  let level = [''];
  for (let len = 0; len <= maxLen; len++) {
    for (const w of level) {
      if (!accepts(w)) continue;
      const ts = parseTrees(g, w, 2);
      if (ts.length >= 2) return { w, trees: [ts[0], ts[1]] };
    }
    level = level.flatMap((w) => alphabet.map((a) => w + a));
  }
  return null;
}

/** Compares a grammar with a predicate on all strings up to maxLen; shortest counterexample. */
export function gradeGrammar(
  g: Grammar,
  predicate: (w: string) => boolean,
  alphabet: string[],
  maxLen = 10,
): { ok: true; checked: number } | { ok: false; counterexample: string; generates: boolean } {
  const accepts = makeRecognizer(g);
  let level = [''];
  let checked = 0;
  for (let len = 0; len <= maxLen; len++) {
    for (const w of level) {
      checked++;
      const a = accepts(w);
      if (a !== predicate(w)) return { ok: false, counterexample: w, generates: a };
    }
    level = level.flatMap((w) => alphabet.map((x) => w + x));
  }
  return { ok: true, checked };
}
