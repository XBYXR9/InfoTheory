// Graph Lab puzzles. Every puzzle is checked by content.test to be solvable as stated.
import { Graph, makeGraph } from '../lib/graph';

export type PuzzleKind = 'clique' | 'cover' | 'dominate' | 'color' | 'euler-path' | 'euler-cycle' | 'whichK';
export type Measure = 'clique' | 'cover' | 'dominate' | 'color';

export interface GraphPuzzle {
  id: string;
  title: string;
  kind: PuzzleKind;
  k?: number;
  /** for whichK */
  measure?: Measure;
  graph: () => Graph;
  task: string;
}

export const CONCEPTS: Record<Measure | 'euler', { name: string; plain: string; formal: string; exam: string }> = {
  clique: {
    name: 'Clique',
    plain: 'A group of vertices where EVERYONE is friends with everyone else. 🤝',
    formal: 'C ⊆ V is a clique if {u, v} ∈ E for all u ≠ v in C. CLIQUE = { ⟨G, k⟩ | G has a clique of size k }.',
    exam: 'To show "not a clique", name ONE pair of picked vertices without an edge.',
  },
  cover: {
    name: 'Vertex cover',
    plain: 'Guards on vertices so that every road (edge) has a guard at one of its ends. 💂',
    formal: 'C ⊆ V is a vertex cover if every edge {u, v} ∈ E has u ∈ C or v ∈ C. VERTEX-COVER = { ⟨G, k⟩ | G has a vertex cover of size k }.',
    exam: 'To show "not a cover", name ONE edge with neither end picked.',
  },
  dominate: {
    name: 'Dominating set',
    plain: 'Shops on vertices so that every vertex has a shop on it or next door. 🏪',
    formal: 'D ⊆ V is dominating if every v ∈ V is in D or has a neighbour in D.',
    exam: 'Careful: a cover watches EDGES, a dominating set watches VERTICES.',
  },
  color: {
    name: 'k-coloring',
    plain: 'Paint every vertex so that neighbours never share a paint, using at most k paints. 🎨',
    formal: 'c : V → {1, ..., k} with c(u) ≠ c(v) for every {u, v} ∈ E. The smallest such k is the chromatic number χ(G).',
    exam: 'A triangle forces 3 colors; any clique of size q forces q colors.',
  },
  euler: {
    name: 'Euler path / cycle',
    plain: 'Draw the whole picture without lifting the pen and without using a line twice. ✏️',
    formal: 'Connected G (ignoring isolated vertices): Euler cycle ⇔ every degree is even. Euler path ⇔ 0 or 2 vertices of odd degree (start and end there).',
    exam: 'Count the odd degrees first. That decides everything, no searching needed.',
  },
};

const house = () => makeGraph('a-b b-c c-d d-a a-e b-e', { e: [300, 70], a: [180, 200], b: [420, 200], c: [420, 400], d: [180, 400] });
const hidden4 = () =>
  makeGraph('a-b a-c b-c b-d c-d b-e c-e d-e a-f f-g g-e d-g', {
    a: [110, 120], b: [300, 90], c: [300, 300], d: [500, 120], e: [500, 330], f: [110, 380], g: [300, 450],
  });
const wheel = () => makeGraph('h-a h-b h-c h-d h-e a-b b-c c-d d-e e-a', { h: [300, 260], a: [300, 70], b: [480, 200], c: [410, 420], d: [190, 420], e: [120, 200] });
const bowtie = () => makeGraph('a-b b-c c-a c-d d-e e-c', { a: [100, 120], b: [100, 400], c: [300, 260], d: [500, 120], e: [500, 400] });
const star = () => makeGraph('c-a c-b c-d c-e a-b', { c: [300, 260], a: [150, 100], b: [450, 100], d: [150, 420], e: [450, 420] });
const ladder = () =>
  makeGraph('a-b b-c c-d e-f f-g g-h a-e b-f c-g d-h', { a: [90, 120], b: [230, 120], c: [370, 120], d: [510, 120], e: [90, 380], f: [230, 380], g: [370, 380], h: [510, 380] });
const path6 = () => makeGraph('a-b b-c c-d d-e e-f', { a: [70, 250], b: [180, 250], c: [290, 250], d: [400, 250], e: [510, 250], f: [620, 250] });

export const GRAPH_PUZZLES: GraphPuzzle[] = [
  { id: 'clique-house', title: 'Find a triangle', kind: 'clique', k: 3, graph: house, task: 'Pick 3 vertices that are all connected to each other (a clique of size 3).' },
  { id: 'clique-hidden', title: 'Hidden 4-clique', kind: 'clique', k: 4, graph: hidden4, task: 'Somewhere is a clique of size 4. Find it.' },
  { id: 'cover-house', title: 'Guard the house', kind: 'cover', k: 3, graph: house, task: 'Pick at most 3 vertices so that every edge has a picked end (vertex cover).' },
  { id: 'cover-ladder', title: 'Guard the ladder', kind: 'cover', k: 4, graph: ladder, task: 'Cover all 10 edges with at most 4 vertices.' },
  { id: 'dom-path', title: 'Shops on a street', kind: 'dominate', k: 2, graph: path6, task: 'Pick at most 2 vertices so every vertex is picked or next to a picked one (dominating set).' },
  { id: 'dom-ladder', title: 'Shops on a ladder', kind: 'dominate', k: 3, graph: ladder, task: 'Dominate the ladder with at most 3 vertices.' },
  { id: 'color-house', title: 'Paint the house', kind: 'color', k: 3, graph: house, task: 'Color the vertices with at most 3 colors, neighbours different. Click a vertex to change its color.' },
  { id: 'color-wheel', title: 'Paint the wheel', kind: 'color', k: 4, graph: wheel, task: 'This wheel needs more paint. Color it with at most 4 colors.' },
  { id: 'euler-house', title: 'Draw the house in one go', kind: 'euler-path', graph: house, task: 'Click vertices in order to walk along every edge exactly once (Euler path). Or press "None exists".' },
  { id: 'euler-bowtie', title: 'Bow tie round trip', kind: 'euler-cycle', graph: bowtie, task: 'Find an Euler CYCLE: every edge once, ending where you started.' },
  { id: 'euler-star', title: 'Possible or not?', kind: 'euler-path', graph: star, task: 'Walk every edge exactly once, if you can. If it is impossible, press "None exists" and say why.' },
  { id: 'k-wheel', title: 'For which k? (coloring)', kind: 'whichK', measure: 'color', graph: wheel, task: 'What is the smallest k such that the wheel has a k-coloring?' },
  { id: 'k-hidden', title: 'For which k? (clique)', kind: 'whichK', measure: 'clique', graph: hidden4, task: 'What is the LARGEST k such that this graph has a clique of size k?' },
  { id: 'k-ladder', title: 'For which k? (cover)', kind: 'whichK', measure: 'cover', graph: ladder, task: 'What is the SMALLEST k such that the ladder has a vertex cover of size k?' },
];
