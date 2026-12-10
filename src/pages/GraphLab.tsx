// Graph Lab: clique, vertex cover, dominating set, coloring and Euler puzzles, "for which k" questions,
// and a free graph editor that computes everything for your own graph.
import { useMemo, useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import GraphCanvas, { COLORS } from '../components/GraphCanvas';
import { CONCEPTS, GRAPH_PUZZLES, GraphPuzzle, Measure } from '../content/graphPuzzles';
import {
  Check, Graph, checkClique, checkColoring, checkDominatingSet, checkEulerWalk, checkVertexCover, chromaticNumber, eulerInfo, findEulerWalk,
  maxClique, minDominatingSet, minVertexCover, coloringWith, toggleEdge,
} from '../lib/graph';

export function measureValue(g: Graph, m: Measure): number {
  return m === 'clique' ? maxClique(g).length : m === 'cover' ? minVertexCover(g).length : m === 'dominate' ? minDominatingSet(g).length : chromaticNumber(g);
}

function Puzzle({ pz, onSolved }: { pz: GraphPuzzle; onSolved: (auto: boolean) => void }) {
  const graph = useMemo(() => pz.graph(), [pz]);
  const [picked, setPicked] = useState<string[]>([]);
  const [colors, setColors] = useState<Record<string, number>>({});
  const [walk, setWalk] = useState<string[]>([]);
  const [res, setRes] = useState<Check | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const concept = CONCEPTS[pz.kind.startsWith('euler') ? 'euler' : pz.kind === 'whichK' ? pz.measure! : (pz.kind as Measure)];
  const euler = pz.kind.startsWith('euler');
  const info = euler ? eulerInfo(graph) : null;
  const truth = pz.kind === 'whichK' ? measureValue(graph, pz.measure!) : 0;
  const options = pz.kind === 'whichK' ? [truth - 1, truth, truth + 1, truth + 2].filter((x) => x >= 1).sort((a, b) => a - b) : [];

  const done = (r: Check, auto = false) => {
    setRes(r);
    if (r.ok) onSolved(auto);
  };

  const click = (id: string) => {
    setRes(null);
    if (pz.kind === 'color') setColors((c) => ({ ...c, [id]: c[id] === undefined ? 0 : (c[id] + 1) % pz.k! }));
    else if (euler) setWalk((w) => [...w, id]);
    else if (pz.kind !== 'whichK') setPicked((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const check = () => {
    if (pz.kind === 'clique') done(checkClique(graph, picked, pz.k));
    if (pz.kind === 'cover') done(checkVertexCover(graph, picked, pz.k));
    if (pz.kind === 'dominate') done(checkDominatingSet(graph, picked, pz.k));
    if (pz.kind === 'color') done(checkColoring(graph, colors, pz.k!));
    if (euler) {
      const want = pz.kind === 'euler-cycle' ? info!.cycle : info!.path;
      if (!want) return done({ ok: false, why: `Nice try, but no such walk exists here. ${info!.why} Press "None exists".` });
      done(checkEulerWalk(graph, walk, pz.kind === 'euler-cycle'));
    }
  };

  const noneExists = () => {
    const exists = pz.kind === 'euler-cycle' ? info!.cycle : info!.path;
    done(exists ? { ok: false, why: `It does exist! ${info!.why}` } : { ok: true, why: `Right, none exists. ${info!.why} ✅` });
  };

  const showMe = () => {
    if (pz.kind === 'clique') setPicked(maxClique(graph).slice(0, pz.k));
    if (pz.kind === 'cover') setPicked(minVertexCover(graph));
    if (pz.kind === 'dominate') setPicked(minDominatingSet(graph));
    if (pz.kind === 'color') setColors(coloringWith(graph, pz.k!) ?? {});
    if (euler) {
      const exists = pz.kind === 'euler-cycle' ? info!.cycle : info!.path;
      if (exists) setWalk(findEulerWalk(graph) ?? []);
      else setRes({ ok: false, why: `None exists. ${info!.why}` });
    }
  };

  const degreeHint = euler ? graph.vertices.map((v) => `${v.label ?? v.id}: ${graph.edges.filter(([a, b]) => a === v.id || b === v.id).length}`).join('  ') : '';

  return (
    <div className="graph-puzzle">
      <div className="graph-main">
        <GraphCanvas graph={graph} picked={picked} colors={pz.kind === 'color' ? colors : undefined} walk={euler ? walk : undefined} badVertices={res && !res.ok ? res.badVertices : undefined} badEdges={res && !res.ok ? res.badEdges : undefined} onVertexClick={click} />
      </div>
      <div className="graph-side">
        <div className="card">
          <div className="card-title">🎯 {pz.title}</div>
          <p>{pz.task}</p>
          {pz.kind === 'color' && <div className="row">{Array.from({ length: pz.k! }, (_, i) => <span key={i} className="swatch" style={{ background: COLORS[i] }} />)}<span className="muted small">click cycles through {pz.k} colors</span></div>}
          {(pz.kind === 'clique' || pz.kind === 'cover' || pz.kind === 'dominate') && <div className="small muted">Picked: {picked.length ? picked.join(', ') : 'nothing yet'} ({picked.length}{pz.k ? ` of ${pz.kind === 'clique' ? '' : 'at most '}${pz.k}` : ''})</div>}
          {euler && <div className="small mono">walk: {walk.join(' → ') || '(click a start vertex)'}</div>}
          {pz.kind === 'whichK' ? (
            <div className="quiz-options">
              {options.map((o) => (
                <button
                  key={o}
                  className={`option ${choice === o ? (o === truth ? 'right' : 'wrong') : ''}`}
                  onClick={() => {
                    setChoice(o);
                    const why = `${CONCEPTS[pz.measure!].name}: the answer is ${truth}.`;
                    const largest = pz.measure === 'clique';
                    const wrong = largest
                      ? o < truth
                        ? `There is a clique bigger than ${o}. Look for one more vertex that is connected to all others.`
                        : `No clique of size ${o} exists: every group of ${o} vertices has a missing edge.`
                      : o < truth
                        ? `With only ${o} it is impossible. Try to build one and see where it breaks.`
                        : `${o} works, but so does a smaller k. The question asks for the smallest.`;
                    done(o === truth ? { ok: true, why: `${why} ✅` } : { ok: false, why: wrong });
                  }}
                >
                  k = {o}
                </button>
              ))}
            </div>
          ) : (
            <div className="row wrap">
              <button className="primary" onClick={check}>Check</button>
              {euler && <button onClick={noneExists}>None exists</button>}
              {euler && <button disabled={!walk.length} onClick={() => setWalk(walk.slice(0, -1))}>↶ Step back</button>}
              <button onClick={() => { setPicked([]); setColors({}); setWalk([]); setRes(null); }}>Clear</button>
              <button className="link small" onClick={showMe}>Show me</button>
            </div>
          )}
          {res && <div className={`msg ${res.ok ? 'ok' : 'error'} small`}>{res.why}</div>}
          {euler && <details className="small"><summary>Degrees</summary><span className="mono">{degreeHint}</span></details>}
        </div>
        <div className="card">
          <div className="card-title">📖 {concept.name}</div>
          <p className="small">{concept.plain}</p>
          <div className="formal small">{concept.formal}</div>
          <div className="small tip-line">🎓 {concept.exam}</div>
        </div>
      </div>
    </div>
  );
}

function FreeEditor() {
  const [g, setG] = useState<Graph>({ vertices: [], edges: [] });
  const [mode, setMode] = useState<'draw' | 'move'>('draw');
  const stats = useMemo(() => {
    if (!g.vertices.length || g.vertices.length > 11) return null;
    const e = eulerInfo(g);
    return { clique: maxClique(g), cover: minVertexCover(g), dom: minDominatingSet(g), chi: chromaticNumber(g), euler: e };
  }, [g]);
  const nextName = () => {
    for (let i = 0; ; i++) {
      const n = String.fromCharCode(97 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '');
      if (!g.vertices.some((v) => v.id === n)) return n;
    }
  };
  return (
    <div className="graph-puzzle">
      <div className="graph-main">
        <GraphCanvas
          graph={g}
          picked={[]}
          onAddVertex={mode === 'draw' ? (x, y) => setG({ ...g, vertices: [...g.vertices, { id: nextName(), x, y }] }) : undefined}
          onLink={mode === 'draw' ? (a, b) => setG(toggleEdge(g, a, b)) : undefined}
          onMoveVertex={mode === 'move' ? (id, x, y) => setG({ ...g, vertices: g.vertices.map((v) => (v.id === id ? { ...v, x, y } : v)) }) : undefined}
        />
      </div>
      <div className="graph-side">
        <div className="card">
          <div className="card-title">✏️ Your own graph</div>
          <div className="row">
            <button className={mode === 'draw' ? 'primary' : ''} onClick={() => setMode('draw')}>Draw</button>
            <button className={mode === 'move' ? 'primary' : ''} onClick={() => setMode('move')}>Move</button>
            <button onClick={() => setG({ vertices: [], edges: [] })}>Clear</button>
          </div>
          <p className="small muted">Draw: click empty space for a vertex, click two vertices to add or remove the edge between them. Move: drag vertices.</p>
        </div>
        {stats ? (
          <div className="card">
            <div className="card-title">🔍 What I see</div>
            <div className="small">Largest clique: <strong>{stats.clique.length}</strong> ({stats.clique.join(', ')})</div>
            <div className="small">Smallest vertex cover: <strong>{stats.cover.length}</strong> ({stats.cover.join(', ') || 'none needed'})</div>
            <div className="small">Smallest dominating set: <strong>{stats.dom.length}</strong> ({stats.dom.join(', ')})</div>
            <div className="small">Chromatic number χ: <strong>{stats.chi}</strong></div>
            <div className="small">Euler: {stats.euler.why}</div>
            <div className="small muted">Fun fact: a set is a vertex cover exactly when the other vertices have no edge among them (an independent set).</div>
          </div>
        ) : (
          <div className="card small muted">{g.vertices.length > 11 ? 'More than 11 vertices: too many for my brute force (that is the point of NP!).' : 'Add some vertices to see their clique, cover, coloring and Euler facts.'}</div>
        )}
      </div>
    </div>
  );
}

export default function GraphLab({ nav }: { nav: Nav }) {
  const { progress, update } = useProgress();
  const [sel, setSel] = useState<string>(GRAPH_PUZZLES[0].id);
  const pz = GRAPH_PUZZLES.find((p) => p.id === sel);
  return (
    <div className="page wide">
      <h1>🕸️ Graph Lab</h1>
      <p className="lead">Graphs are dots and lines. Many NP problems are questions about them: is there a big clique? a small cover? Solve them by hand, and see why a wrong pick fails.</p>
      <div className="row wrap puzzle-tabs">
        {GRAPH_PUZZLES.map((p) => (
          <button key={p.id} className={`chip ${sel === p.id ? 'on' : ''}`} onClick={() => setSel(p.id)}>
            {progress.labs?.[`graph-${p.id}`]?.done ? '✅ ' : ''}{p.title}
          </button>
        ))}
        <button className={`chip ${sel === 'free' ? 'on' : ''}`} onClick={() => setSel('free')}>✏️ Draw your own</button>
      </div>
      {pz ? (
        <Puzzle key={pz.id} pz={pz} onSolved={(auto) => update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`graph-${pz.id}`]: { done: true, autoSolved: auto } } }))} />
      ) : (
        <FreeEditor />
      )}
      <button className="link small" onClick={() => nav({ name: 'reductionLab' })}>Next: turn a 3SAT formula into a graph (Reduction Lab) →</button>
    </div>
  );
}
