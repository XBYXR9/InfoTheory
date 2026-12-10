// Undirected graphs for the Graph Lab: clique, vertex cover, dominating set, coloring, Euler paths.
// Every check explains WHY a selection fails, in words a beginner can follow.

export interface GVertex {
  id: string;
  x: number;
  y: number;
  label?: string;
}

export interface Graph {
  vertices: GVertex[];
  /** undirected, each pair once */
  edges: [string, string][];
}

export const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function adjacency(g: Graph): Map<string, Set<string>> {
  const adj = new Map(g.vertices.map((v) => [v.id, new Set<string>()]));
  for (const [a, b] of g.edges) {
    adj.get(a)?.add(b);
    adj.get(b)?.add(a);
  }
  return adj;
}

export const hasEdge = (g: Graph, a: string, b: string) => g.edges.some(([x, y]) => edgeKey(x, y) === edgeKey(a, b));

export function toggleEdge(g: Graph, a: string, b: string): Graph {
  if (a === b) return g;
  const k = edgeKey(a, b);
  return hasEdge(g, a, b) ? { ...g, edges: g.edges.filter(([x, y]) => edgeKey(x, y) !== k) } : { ...g, edges: [...g.edges, [a, b]] };
}

const name = (g: Graph, id: string) => g.vertices.find((v) => v.id === id)?.label ?? id;

export interface Check {
  ok: boolean;
  why: string;
  /** vertices / edges to highlight in red */
  badVertices?: string[];
  badEdges?: [string, string][];
}

export function checkClique(g: Graph, S: string[], k?: number): Check {
  if (k !== undefined && S.length < k) return { ok: false, why: `You picked ${S.length} vertices, but the task asks for ${k}.` };
  for (let i = 0; i < S.length; i++)
    for (let j = i + 1; j < S.length; j++)
      if (!hasEdge(g, S[i], S[j]))
        return { ok: false, why: `${name(g, S[i])} and ${name(g, S[j])} are not connected. In a clique EVERY two picked vertices must share an edge.`, badVertices: [S[i], S[j]] };
  return { ok: true, why: `Every two of your ${S.length} vertices are connected: a clique of size ${S.length}. ✅` };
}

export function checkVertexCover(g: Graph, S: string[], k?: number): Check {
  const set = new Set(S);
  const open = g.edges.filter(([a, b]) => !set.has(a) && !set.has(b));
  if (open.length) {
    const [a, b] = open[0];
    return { ok: false, why: `The edge ${name(g, a)}-${name(g, b)} is not covered: neither end is picked. A vertex cover touches EVERY edge.${open.length > 1 ? ` (${open.length} edges are uncovered.)` : ''}`, badEdges: open };
  }
  if (k !== undefined && S.length > k) return { ok: false, why: `It covers every edge, but uses ${S.length} vertices. The task allows at most ${k}.` };
  return { ok: true, why: `All ${g.edges.length} edges touch a picked vertex, using ${S.length} vertices. ✅` };
}

export function checkDominatingSet(g: Graph, S: string[], k?: number): Check {
  const adj = adjacency(g);
  const set = new Set(S);
  const lonely = g.vertices.filter((v) => !set.has(v.id) && ![...adj.get(v.id)!].some((w) => set.has(w))).map((v) => v.id);
  if (lonely.length) return { ok: false, why: `${name(g, lonely[0])} is not picked and has no picked neighbour. Every vertex must be picked or next to a picked one.`, badVertices: lonely };
  if (k !== undefined && S.length > k) return { ok: false, why: `It dominates everything, but uses ${S.length} vertices. The task allows at most ${k}.` };
  return { ok: true, why: `Every vertex is picked or has a picked neighbour, using ${S.length} vertices. ✅` };
}

/** colors: vertex id -> color number (missing = uncolored) */
export function checkColoring(g: Graph, colors: Record<string, number>, k: number): Check {
  const missing = g.vertices.filter((v) => colors[v.id] === undefined).map((v) => v.id);
  if (missing.length) return { ok: false, why: `${name(g, missing[0])} has no color yet. Click a vertex to change its color.`, badVertices: missing };
  const used = new Set(Object.values(colors));
  if (used.size > k) return { ok: false, why: `You used ${used.size} colors, but only ${k} are allowed.` };
  const clash = g.edges.filter(([a, b]) => colors[a] === colors[b]);
  if (clash.length) return { ok: false, why: `${name(g, clash[0][0])} and ${name(g, clash[0][1])} are neighbours with the same color.`, badEdges: clash };
  return { ok: true, why: `No two neighbours share a color, using ${used.size} color${used.size > 1 ? 's' : ''}. ✅` };
}

export function degrees(g: Graph): Map<string, number> {
  const adj = adjacency(g);
  return new Map([...adj].map(([v, s]) => [v, s.size]));
}

/** connected, ignoring vertices without edges */
export function edgesConnected(g: Graph): boolean {
  const adj = adjacency(g);
  const used = g.vertices.filter((v) => adj.get(v.id)!.size > 0).map((v) => v.id);
  if (!used.length) return true;
  const seen = new Set([used[0]]);
  const stack = [used[0]];
  while (stack.length) for (const w of adj.get(stack.pop()!)!) if (!seen.has(w)) seen.add(w), stack.push(w);
  return used.every((v) => seen.has(v));
}

export function eulerInfo(g: Graph): { odd: string[]; connected: boolean; cycle: boolean; path: boolean; why: string } {
  const odd = [...degrees(g)].filter(([, d]) => d % 2 === 1).map(([v]) => v);
  const connected = edgesConnected(g);
  const cycle = connected && odd.length === 0;
  const path = connected && (odd.length === 0 || odd.length === 2);
  const names = odd.map((v) => name(g, v)).join(', ');
  const why = !connected
    ? 'The edges fall apart into separate pieces, so no single walk can use them all.'
    : odd.length === 0
      ? 'Every vertex has even degree and the graph is connected: an Euler cycle exists (start anywhere).'
      : odd.length === 2
        ? `Exactly two vertices have odd degree (${names}): an Euler path exists from one to the other, but no Euler cycle.`
        : `${odd.length} vertices have odd degree (${names}). An Euler path allows at most 2, so none exists.`;
  return { odd, connected, cycle, path, why };
}

/** Does the walk (list of vertices) use every edge exactly once? cycle: must also end where it started. */
export function checkEulerWalk(g: Graph, walk: string[], cycle: boolean): Check {
  if (walk.length < 2) return { ok: false, why: 'Click the vertices of your walk in order.' };
  const used = new Set<string>();
  for (let i = 0; i + 1 < walk.length; i++) {
    const [a, b] = [walk[i], walk[i + 1]];
    if (!hasEdge(g, a, b)) return { ok: false, why: `There is no edge ${name(g, a)}-${name(g, b)} (step ${i + 1}).`, badVertices: [a, b] };
    const k = edgeKey(a, b);
    if (used.has(k)) return { ok: false, why: `The edge ${name(g, a)}-${name(g, b)} is used twice (step ${i + 1}). An Euler walk uses every edge exactly ONCE.`, badEdges: [[a, b]] };
    used.add(k);
  }
  const left = g.edges.filter(([a, b]) => !used.has(edgeKey(a, b)));
  if (left.length) return { ok: false, why: `${left.length} edge${left.length > 1 ? 's are' : ' is'} not used yet.`, badEdges: left };
  if (cycle && walk[0] !== walk[walk.length - 1]) return { ok: false, why: 'Every edge is used, but a cycle must end where it started. This is an Euler PATH, not a cycle.' };
  return { ok: true, why: cycle ? 'Every edge exactly once, back at the start: an Euler cycle. ✅' : 'Every edge exactly once: an Euler path. ✅' };
}

// ---- brute-force optimum values (graphs in the lab have at most 12 vertices) -------------------

function* subsets<T>(xs: T[], size: number, start = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === size) {
    yield [...acc];
    return;
  }
  for (let i = start; i < xs.length; i++) {
    acc.push(xs[i]);
    yield* subsets(xs, size, i + 1, acc);
    acc.pop();
  }
}

const ids = (g: Graph) => g.vertices.map((v) => v.id);

export function maxClique(g: Graph): string[] {
  for (let k = g.vertices.length; k >= 1; k--) for (const S of subsets(ids(g), k)) if (checkClique(g, S).ok) return S;
  return [];
}

export function minVertexCover(g: Graph): string[] {
  for (let k = 0; k <= g.vertices.length; k++) for (const S of subsets(ids(g), k)) if (checkVertexCover(g, S).ok) return S;
  return ids(g);
}

export function minDominatingSet(g: Graph): string[] {
  for (let k = 1; k <= g.vertices.length; k++) for (const S of subsets(ids(g), k)) if (checkDominatingSet(g, S).ok) return S;
  return ids(g);
}

export function coloringWith(g: Graph, k: number): Record<string, number> | null {
  const order = ids(g);
  const adj = adjacency(g);
  const col: Record<string, number> = {};
  const go = (i: number): boolean => {
    if (i === order.length) return true;
    const v = order[i];
    for (let c = 0; c < k; c++) {
      if ([...adj.get(v)!].some((w) => col[w] === c)) continue;
      col[v] = c;
      if (go(i + 1)) return true;
      delete col[v];
    }
    return false;
  };
  return go(0) ? { ...col } : null;
}

export function chromaticNumber(g: Graph): number {
  if (!g.vertices.length) return 0;
  for (let k = 1; ; k++) if (coloringWith(g, k)) return k;
}

/** Hierholzer: an Euler path/cycle if one exists. */
export function findEulerWalk(g: Graph): string[] | null {
  const info = eulerInfo(g);
  if (!info.path || !g.edges.length) return null;
  const adj = new Map<string, string[]>(g.vertices.map((v) => [v.id, []]));
  for (const [a, b] of g.edges) adj.get(a)!.push(b), adj.get(b)!.push(a);
  const used = new Set<string>();
  const start = info.odd[0] ?? g.edges[0][0];
  const stack = [start];
  const walk: string[] = [];
  while (stack.length) {
    const v = stack[stack.length - 1];
    const next = adj.get(v)!.find((w) => !used.has(edgeKey(v, w)));
    if (next === undefined) walk.push(stack.pop()!);
    else {
      used.add(edgeKey(v, next));
      stack.push(next);
    }
  }
  return walk.reverse();
}

/** Compact builder: positions on a circle unless given. */
export function makeGraph(spec: string, pos?: Record<string, [number, number]>): Graph {
  // spec like "a-b b-c c-a c-d"; a lone name adds an isolated vertex
  const names: string[] = [];
  const edges: [string, string][] = [];
  for (const tok of spec.trim().split(/\s+/)) {
    const [a, b] = tok.split('-');
    for (const x of [a, b]) if (x && !names.includes(x)) names.push(x);
    if (b) edges.push([a, b]);
  }
  const n = names.length;
  const vertices = names.map((id, i) => ({
    id,
    x: pos?.[id]?.[0] ?? Math.round(300 + 200 * Math.cos((2 * Math.PI * i) / n - Math.PI / 2)),
    y: pos?.[id]?.[1] ?? Math.round(250 + 200 * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)),
  }));
  return { vertices, edges };
}
