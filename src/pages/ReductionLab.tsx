// Reduction Lab: build the gadget graph for 3SAT ≤p CLIQUE or 3SAT ≤p VERTEX-COVER edge by edge,
// then map a satisfying assignment to a clique / cover and back.
import { useMemo, useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import GraphCanvas from '../components/GraphCanvas';
import { Graph, checkClique, checkVertexCover, edgeKey, toggleEdge } from '../lib/graph';
import {
  Assignment, Formula, Gadget, SAMPLE_FORMULAS, assignmentFromNodes, cliqueFromAssignment, cliqueRule, coverFromAssignment, diffEdges, litTrue,
  parseFormula, satToClique, satToVertexCover, satisfies, satisfyingAssignment, showFormula, showLit, variables, vcRule,
} from '../lib/reductions';

type Kind = 'clique' | 'vc';

const RULES: Record<Kind, { title: string; steps: string[]; k: string; why: string }> = {
  clique: {
    title: '3SAT ≤p CLIQUE',
    steps: ['One vertex per literal occurrence, grouped by clause (3 per clause).', 'Connect two vertices UNLESS they are in the same clause, or they contradict (x and ¬x).'],
    k: 'k = number of clauses.',
    why: 'A k-clique has one vertex per clause (same-clause vertices are never connected) and no contradictions, so making those literals true satisfies every clause. And a satisfying assignment gives one true literal per clause, which form a clique.',
  },
  vc: {
    title: '3SAT ≤p VERTEX-COVER',
    steps: ['Variable gadget: for each variable x two vertices x and ¬x with one edge.', 'Clause gadget: for each clause a triangle of its 3 literals.', 'Link every triangle corner to the variable vertex with the SAME literal.'],
    k: 'k = (number of variables) + 2 × (number of clauses).',
    why: 'Each variable edge needs one cover vertex (the true literal) and each triangle needs 2 of 3 corners: that already uses all k. The free corner of every triangle must have its link covered from above, so its literal is true: the clause is satisfied.',
  },
};

export default function ReductionLab({ nav }: { nav: Nav }) {
  const { update } = useProgress();
  const [kind, setKind] = useState<Kind>('clique');
  const [text, setText] = useState(SAMPLE_FORMULAS[0]);
  const [draft, setDraft] = useState(SAMPLE_FORMULAS[0]);
  const parsed = useMemo((): { f: Formula } | { error: string } => {
    try {
      return { f: parseFormula(text) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [text]);
  const f = 'f' in parsed ? parsed.f : null;
  const gadget: Gadget | null = useMemo(() => (f ? (kind === 'clique' ? satToClique(f) : satToVertexCover(f)) : null), [f, kind]);
  const [mine, setMine] = useState<[string, string][]>([]);
  const [checked, setChecked] = useState<ReturnType<typeof diffEdges> | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [pickRes, setPickRes] = useState<{ ok: boolean; text: string } | null>(null);
  const [assign, setAssign] = useState<Assignment>({});

  const reset = (k: Kind, t: string) => {
    setKind(k);
    setText(t);
    setMine([]);
    setChecked(null);
    setNote(null);
    setPicked([]);
    setPickRes(null);
    setAssign({});
  };

  if (!f || !gadget) {
    return (
      <div className="page">
        <h1>🔁 Reduction Lab</h1>
        <div className="msg error">{'error' in parsed ? parsed.error : ''}</div>
        <button onClick={() => reset(kind, SAMPLE_FORMULAS[0])}>Back to the example</button>
      </div>
    );
  }

  const rule = (a: string, b: string) => (kind === 'clique' ? cliqueRule(gadget.lit[a], gadget.clauseOf[a], gadget.lit[b], gadget.clauseOf[b]) : vcRule(gadget, a, b));
  const myGraph: Graph = { vertices: gadget.graph.vertices, edges: mine };
  const built = checked !== null && checked.missing.length === 0 && checked.extra.length === 0;
  const label = (id: string) => gadget.graph.vertices.find((v) => v.id === id)?.label ?? id;
  const sat = satisfyingAssignment(f);

  const link = (a: string, b: string) => {
    if (built) return;
    const had = mine.some(([x, y]) => edgeKey(x, y) === edgeKey(a, b));
    setMine(toggleEdge(myGraph, a, b).edges);
    setChecked(null);
    const r = rule(a, b);
    setNote(`${had ? 'Removed' : 'Added'} ${label(a)}-${label(b)}. ${r.connect === !had ? '👍' : '🤔'} ${r.why}`);
  };

  const check = () => {
    const d = diffEdges(gadget.graph, mine);
    setChecked(d);
    if (!d.missing.length && !d.extra.length) {
      setNote(`🎉 Exactly the right ${gadget.graph.edges.length} edges. Now step 2: find a ${kind === 'clique' ? 'clique' : 'vertex cover'} of size k = ${gadget.k}.`);
      update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`reduce-${kind}`]: { done: true, autoSolved: !!p.labs?.[`reduce-${kind}`]?.autoSolved } } }));
    } else {
      const ex = d.extra[0] ? `Wrong edge ${label(d.extra[0][0])}-${label(d.extra[0][1])}: ${rule(...d.extra[0]).why}` : '';
      setNote(`${d.missing.length} edge${d.missing.length === 1 ? '' : 's'} missing (shown dashed), ${d.extra.length} wrong (red). ${ex}`);
    }
  };

  const pick = (id: string) => {
    setPickRes(null);
    setPicked((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const checkPick = () => {
    if (kind === 'clique') {
      const c = checkClique(gadget.graph, picked, gadget.k);
      if (!c.ok) return setPickRes({ ok: false, text: c.why });
      if (picked.length !== gadget.k) return setPickRes({ ok: false, text: `A clique, but of size ${picked.length}. We need exactly k = ${gadget.k}.` });
      const a = assignmentFromNodes(gadget, picked)!;
      setAssign(a);
      setPickRes({ ok: true, text: `A ${gadget.k}-clique! Make its literals true: ${Object.entries(a).map(([v, t]) => `${v} = ${t ? 'T' : 'F'}`).join(', ')}. ${satisfies(f, a) ? 'That satisfies every clause ✅' : ''}` });
    } else {
      const c = checkVertexCover(gadget.graph, picked, gadget.k);
      if (!c.ok) return setPickRes({ ok: false, text: c.why });
      const a: Assignment = {};
      for (const v of variables(f)) a[v] = picked.includes(`v:${v}`);
      setAssign(a);
      setPickRes({ ok: true, text: `A cover of size ${picked.length} ≤ k! Read the truth values from the variable gadgets: ${Object.entries(a).map(([v, t]) => `${v} = ${t ? 'T' : 'F'}`).join(', ')}. ${satisfies(f, a) ? 'That satisfies every clause ✅' : ''}` });
    }
  };

  const fromAssignment = (a: Assignment) => {
    setAssign(a);
    if (!satisfies(f, a)) {
      const bad = f.findIndex((c) => !c.some((l) => litTrue(l, a)));
      setPicked([]);
      return setPickRes({ ok: false, text: `This assignment makes clause ${bad + 1} false, so it gives no ${kind === 'clique' ? 'clique' : 'cover'} of size k.` });
    }
    setPicked(kind === 'clique' ? cliqueFromAssignment(gadget, f, a) : coverFromAssignment(gadget, f, a));
    setPickRes({ ok: true, text: kind === 'clique' ? 'One true literal per clause, highlighted: they form a clique of size k.' : 'True literal in every variable gadget, plus 2 corners per triangle (all except one true literal): a cover of size k.' });
  };

  const R = RULES[kind];
  return (
    <div className="page wide">
      <h1>🔁 Reduction Lab</h1>
      <p className="lead">A reduction turns every 3SAT formula into a graph so that "formula satisfiable" ⇔ "graph has a k-clique (or k-cover)". Build the graph yourself, then watch the answers translate.</p>
      <div className="row wrap">
        {(['clique', 'vc'] as Kind[]).map((k) => <button key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => reset(k, text)}>{RULES[k].title}</button>)}
        <span className="muted small">formula:</span>
        {SAMPLE_FORMULAS.map((s, i) => <button key={s} className={`chip ${text === s ? 'on' : ''}`} onClick={() => { setDraft(s); reset(kind, s); }}>φ{i + 1}</button>)}
        <input className="mono formula-input" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button onClick={() => reset(kind, draft)}>Use</button>
      </div>
      <div className="big-regex mono">φ = {showFormula(f)}</div>
      <div className="graph-puzzle">
        <div className="graph-main">
          {!built ? (
            <GraphCanvas graph={myGraph} ghostEdges={checked?.missing} badEdges={checked?.extra} onLink={link} />
          ) : (
            <GraphCanvas graph={gadget.graph} picked={picked} onVertexClick={pick} />
          )}
        </div>
        <div className="graph-side">
          <div className="card">
            <div className="card-title">📐 {R.title}</div>
            <ol className="small">{R.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <div className="small"><strong>{R.k}</strong> Here: k = {gadget.k}.</div>
          </div>
          {!built ? (
            <div className="card">
              <div className="card-title">1️⃣ Build the graph</div>
              <p className="small muted">Click two vertices to add (or remove) the edge between them. Every click tells you the rule for that pair.</p>
              <div className="row wrap">
                <button className="primary" onClick={check}>Check edges</button>
                <button onClick={() => { setMine(gadget.graph.edges); setChecked(null); setNote('All edges filled in. Press Check to continue.'); update((p) => ({ ...p, labs: { ...(p.labs ?? {}), [`reduce-${kind}`]: { done: !!p.labs?.[`reduce-${kind}`]?.done, autoSolved: true } } })); }}>Fill them in</button>
                <button onClick={() => { setMine([]); setChecked(null); setNote(null); }}>Clear</button>
              </div>
              <div className="small muted">{mine.length} edges drawn</div>
              {note && <div className="msg info small">{note}</div>}
            </div>
          ) : (
            <div className="card">
              <div className="card-title">2️⃣ Translate the answer</div>
              {note && <div className="msg ok small">{note}</div>}
              <p className="small">Pick {kind === 'clique' ? `a clique of size ${gadget.k}` : `a vertex cover with at most ${gadget.k} vertices`}, or choose an assignment below.</p>
              <div className="row wrap">
                <button className="primary" onClick={checkPick}>Check my pick ({picked.length})</button>
                <button onClick={() => { setPicked([]); setPickRes(null); }}>Clear</button>
              </div>
              <div className="small">Assignment:</div>
              <div className="row wrap">
                {variables(f).map((v) => (
                  <button key={v} className="chip mono" onClick={() => fromAssignment({ ...assign, [v]: !assign[v] })}>{v} = {assign[v] ? 'T' : 'F'}</button>
                ))}
                {sat && <button className="link small" onClick={() => fromAssignment(sat)}>a satisfying one</button>}
              </div>
              {!sat && <div className="msg warn small">φ is unsatisfiable, so there is NO {kind === 'clique' ? `clique of size ${gadget.k}` : `cover of size ${gadget.k}`}. Try: every pick fails.</div>}
              {pickRes && <div className={`msg ${pickRes.ok ? 'ok' : 'error'} small`}>{pickRes.text}</div>}
            </div>
          )}
          <div className="card">
            <div className="card-title">🧠 Why it works</div>
            <p className="small">{R.why}</p>
            <div className="small tip-line">🎓 Exam: state the construction, the k, then prove BOTH directions (φ satisfiable ⇒ graph has it, and back), and say it runs in polynomial time.</div>
          </div>
          <div className="small muted">Literals: {f.flat().map(showLit).join(', ')}</div>
        </div>
      </div>
      <button className="link small" onClick={() => nav({ name: 'graphLab' })}>← Graph Lab</button>
    </div>
  );
}
