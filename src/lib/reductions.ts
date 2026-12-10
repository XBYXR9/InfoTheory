// NP reductions with gadgets (Sipser): 3SAT ≤p CLIQUE and 3SAT ≤p VERTEX-COVER.
import { Graph, GVertex, edgeKey } from './graph';

export interface Lit {
  v: string;
  neg: boolean;
}
export type Formula = Lit[][];

export const showLit = (l: Lit) => `${l.neg ? '¬' : ''}${l.v}`;
export const showFormula = (f: Formula) => f.map((c) => `(${c.map(showLit).join(' ∨ ')})`).join(' ∧ ');

/** "(x1 ∨ x1 ∨ x2) ∧ (¬x1 ∨ ¬x2 ∨ ¬x2)", also with v | & ^ ! ~ - */
export function parseFormula(text: string): Formula {
  const clauses = text
    .split(/∧|&|\^/)
    .map((c) => c.replace(/[()]/g, '').trim())
    .filter(Boolean);
  if (!clauses.length) throw new Error('Write at least one clause, like (x1 ∨ ¬x2 ∨ x3).');
  return clauses.map((c, i) => {
    const lits = c
      .split(/∨|\||\bv\b|,/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const neg = /^[¬!~-]/.test(l);
        const v = l.replace(/^[¬!~-]\s*/, '');
        if (!/^[a-z]\w*$/i.test(v)) throw new Error(`"${l}" is not a literal. Use names like x1 or ¬x1.`);
        return { v, neg };
      });
    if (lits.length !== 3) throw new Error(`Clause ${i + 1} has ${lits.length} literals. 3SAT clauses have exactly 3.`);
    return lits;
  });
}

export const variables = (f: Formula) => [...new Set(f.flat().map((l) => l.v))].sort();

export type Assignment = Record<string, boolean>;

export const litTrue = (l: Lit, a: Assignment) => (a[l.v] ?? false) !== l.neg;
export const satisfies = (f: Formula, a: Assignment) => f.every((c) => c.some((l) => litTrue(l, a)));

export function satisfyingAssignment(f: Formula): Assignment | null {
  const vs = variables(f);
  for (let m = 0; m < 1 << vs.length; m++) {
    const a = Object.fromEntries(vs.map((v, i) => [v, !!(m & (1 << i))]));
    if (satisfies(f, a)) return a;
  }
  return null;
}

export interface Gadget {
  graph: Graph;
  k: number;
  /** what each vertex stands for */
  lit: Record<string, Lit>;
  clauseOf: Record<string, number>;
}

const nodeId = (i: number, j: number) => `c${i}l${j}`;

// ---- 3SAT -> CLIQUE ------------------------------------------------------------------------------

export function satToClique(f: Formula): Gadget {
  const vertices: GVertex[] = [];
  const lit: Record<string, Lit> = {};
  const clauseOf: Record<string, number> = {};
  const m = f.length;
  f.forEach((c, i) => {
    // clause groups placed around a circle, the 3 literals of a group side by side
    const ang = (2 * Math.PI * i) / m - Math.PI / 2;
    const cx = 330 + 210 * Math.cos(ang);
    const cy = 260 + 190 * Math.sin(ang);
    c.forEach((l, j) => {
      const id = nodeId(i, j);
      const off = (j - 1) * 62;
      vertices.push({ id, label: showLit(l), x: Math.round(cx - Math.sin(ang) * off), y: Math.round(cy + Math.cos(ang) * off) });
      lit[id] = l;
      clauseOf[id] = i;
    });
  });
  const edges: [string, string][] = [];
  for (let a = 0; a < vertices.length; a++)
    for (let b = a + 1; b < vertices.length; b++) {
      const [x, y] = [vertices[a].id, vertices[b].id];
      if (cliqueRule(lit[x], clauseOf[x], lit[y], clauseOf[y]).connect) edges.push([x, y]);
    }
  return { graph: { vertices, edges }, k: m, lit, clauseOf };
}

export function cliqueRule(a: Lit, ca: number, b: Lit, cb: number): { connect: boolean; why: string } {
  if (ca === cb) return { connect: false, why: `${showLit(a)} and ${showLit(b)} are in the same clause: never connected (a clique takes one literal per clause).` };
  if (a.v === b.v && a.neg !== b.neg) return { connect: false, why: `${showLit(a)} and ${showLit(b)} contradict each other: they can not both be true, so no edge.` };
  return { connect: true, why: `${showLit(a)} (clause ${ca + 1}) and ${showLit(b)} (clause ${cb + 1}) are in different clauses and can both be true: connect them.` };
}

export const cliqueFromAssignment = (g: Gadget, f: Formula, a: Assignment): string[] =>
  f.map((c, i) => nodeId(i, c.findIndex((l) => litTrue(l, a)))).filter((id) => !id.endsWith('l-1'));

/** Picked nodes -> the assignment that makes all their literals true (null if contradictory). */
export function assignmentFromNodes(g: Gadget, nodes: string[]): Assignment | null {
  const a: Assignment = {};
  for (const n of nodes) {
    const l = g.lit[n];
    if (a[l.v] !== undefined && a[l.v] === l.neg) return null;
    a[l.v] = !l.neg;
  }
  return a;
}

// ---- 3SAT -> VERTEX COVER -----------------------------------------------------------------------

export function satToVertexCover(f: Formula): Gadget {
  const vs = variables(f);
  const vertices: GVertex[] = [];
  const lit: Record<string, Lit> = {};
  const clauseOf: Record<string, number> = {};
  const edges: [string, string][] = [];
  const width = Math.max(vs.length * 140, f.length * 190);
  vs.forEach((v, i) => {
    const x0 = 60 + (i * width) / vs.length;
    for (const neg of [false, true]) {
      const id = `v:${neg ? '¬' : ''}${v}`;
      vertices.push({ id, label: showLit({ v, neg }), x: Math.round(x0 + (neg ? 70 : 0)), y: 70 });
      lit[id] = { v, neg };
      clauseOf[id] = -1;
    }
    edges.push([`v:${v}`, `v:¬${v}`]);
  });
  f.forEach((c, i) => {
    const x0 = 80 + (i * width) / f.length;
    const pos: [number, number][] = [[x0 + 50, 330], [x0, 420], [x0 + 100, 420]];
    c.forEach((l, j) => {
      const id = nodeId(i, j);
      vertices.push({ id, label: showLit(l), x: Math.round(pos[j][0]), y: pos[j][1] });
      lit[id] = l;
      clauseOf[id] = i;
      edges.push([id, `v:${showLit(l)}`]);
    });
    edges.push([nodeId(i, 0), nodeId(i, 1)], [nodeId(i, 1), nodeId(i, 2)], [nodeId(i, 0), nodeId(i, 2)]);
  });
  return { graph: { vertices, edges }, k: vs.length + 2 * f.length, lit, clauseOf };
}

export function vcRule(g: Gadget, x: string, y: string): { connect: boolean; why: string } {
  const [a, b] = [g.lit[x], g.lit[y]];
  const [ca, cb] = [g.clauseOf[x], g.clauseOf[y]];
  if (ca === -1 && cb === -1)
    return a.v === b.v
      ? { connect: true, why: `${showLit(a)} and ${showLit(b)} form the variable gadget for ${a.v}: one edge, so the cover must pick one of them (= the truth value).` }
      : { connect: false, why: 'Two different variable gadgets are never connected.' };
  if (ca >= 0 && cb >= 0)
    return ca === cb
      ? { connect: true, why: `Both are in clause ${ca + 1}: the clause gadget is a triangle, so the cover needs 2 of its 3 corners.` }
      : { connect: false, why: 'Two different clause gadgets are never connected.' };
  const [cl, vr] = ca >= 0 ? [a, b] : [b, a];
  return cl.v === vr.v && cl.neg === vr.neg
    ? { connect: true, why: `Clause corner ${showLit(cl)} is linked to the variable node with the same literal ${showLit(vr)}.` }
    : { connect: false, why: `A clause corner only links to the variable node with the SAME literal (${showLit(cl)}), not to ${showLit(vr)}.` };
}

export function coverFromAssignment(g: Gadget, f: Formula, a: Assignment): string[] {
  const out = variables(f).map((v) => `v:${a[v] ? '' : '¬'}${v}`);
  f.forEach((c, i) => {
    const t = c.findIndex((l) => litTrue(l, a));
    // the corner of a true literal is covered from above; the other two corners go into the cover
    [0, 1, 2].filter((j) => j !== (t < 0 ? 0 : t)).forEach((j) => out.push(nodeId(i, j)));
  });
  return out;
}

// ---- comparing the student's edges with the construction ----------------------------------------

export function diffEdges(expected: Graph, mine: [string, string][]): { missing: [string, string][]; extra: [string, string][] } {
  const want = new Set(expected.edges.map(([a, b]) => edgeKey(a, b)));
  const have = new Set(mine.map(([a, b]) => edgeKey(a, b)));
  return {
    missing: expected.edges.filter(([a, b]) => !have.has(edgeKey(a, b))),
    extra: mine.filter(([a, b]) => !want.has(edgeKey(a, b))),
  };
}

export const SAMPLE_FORMULAS = [
  '(x1 ∨ x1 ∨ x2) ∧ (¬x1 ∨ ¬x2 ∨ ¬x2) ∧ (¬x1 ∨ x2 ∨ x2)',
  '(x1 ∨ x2 ∨ ¬x3) ∧ (¬x1 ∨ x3 ∨ x3) ∧ (¬x2 ∨ ¬x3 ∨ x1)',
  '(x1 ∨ x1 ∨ x1) ∧ (¬x1 ∨ ¬x1 ∨ ¬x1)',
];
