// Merge Lab: build the product of two DFAs on an empty grid of pairs, with checks and auto-solve.
import { useEffect, useMemo, useRef, useState } from 'react';
import { DFA_LIBRARY, smallDFA } from '../content/dfaLibrary';
import { challengeById } from '../content/challenges';
import { cloneMachine, Machine } from '../lib/types';
import { ProductOp } from '../lib/constructions';
import { checkProduct, MergeProblem, pairGrid, productSteps } from '../lib/merge';
import { validateFA } from '../lib/validate';
import AutomatonEditor, { Highlight } from '../components/AutomatonEditor';
import TestPanel from '../components/TestPanel';
import { MachineDemo, Rich } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

interface Setup {
  a: Machine;
  b: Machine;
  aTitle: string;
  bTitle: string;
  op: ProductOp;
}

function Workspace({ setup, nav }: { setup: Setup; nav: Nav }) {
  const { update } = useProgress();
  const [m, setM] = useState<Machine>(() => pairGrid(setup.a, setup.b));
  const [problems, setProblems] = useState<MergeProblem[] | null>(null);
  const [hl, setHl] = useState<Highlight | null>(null);
  const [anim, setAnim] = useState<string | null>(null);
  const [viewKey, setViewKey] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const done = problems !== null && problems.length === 0;

  const check = () => {
    const p = checkProduct(m, setup.a, setup.b, setup.op);
    setProblems(p);
    if (p.length === 0) update((pr) => ({ ...pr, labs: { ...(pr.labs ?? {}), [`merge-${setup.aTitle}-${setup.op}-${setup.bTitle}`]: { done: true, autoSolved: false } } }));
  };

  const autoSolve = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    setProblems(null);
    setM(pairGrid(setup.a, setup.b));
    const steps = productSteps(setup.a, setup.b, setup.op);
    steps.forEach((s, i) =>
      timers.current.push(
        window.setTimeout(() => {
          setM(s.machine);
          setAnim(s.stateId);
        }, 650 * (i + 1)),
      ),
    );
    timers.current.push(window.setTimeout(() => { setAnim(null); setProblems([]); }, 650 * (steps.length + 1)));
  };

  const problemStates = new Set((problems ?? []).map((p) => ('stateId' in p ? p.stateId : '')).filter(Boolean));
  const highlight: Highlight | null = anim ? { active: [anim], edges: m.edges.filter((e) => e.from === anim).map((e) => e.id) } : hl ?? (problemStates.size ? { active: [...problemStates], edges: [] } : null);
  const issues = useMemo(() => validateFA(m).filter((i) => i.level === 'error'), [m]);

  return (
    <div className="challenge-page merge">
      <aside className="panel left">
        <button className="link small" onClick={() => nav({ name: 'mergeLab' })}>← Pick other machines</button>
        <h2>🤝 {setup.op === 'and' ? 'AND' : 'OR'} product</h2>
        <p className="small"><Rich text={`**A** = ${setup.aTitle}`} /><br /><Rich text={`**B** = ${setup.bTitle}`} /></p>
        <div className="card">
          <div className="card-title">DFA A</div>
          <MachineDemo machine={setup.a} height={170} />
        </div>
        <div className="card">
          <div className="card-title">DFA B</div>
          <MachineDemo machine={setup.b} height={170} />
        </div>
      </aside>
      <main className="center">
        <AutomatonEditor value={m} onChange={(x) => { setM(x); setProblems(null); }} highlight={highlight} issues={issues} historyKey={`merge-${viewKey}`} />
      </main>
      <aside className="panel right">
        <div className="card think">
          <div className="card-title">📐 The rules</div>
          <div className="small">
            <Rich text={'**Arrows:** (p,q) on a goes to (δA(p,a), δB(q,a)). Both machines read the same symbol at the same time.'} /><br />
            <Rich text={'**Start:** (start of A, start of B).'} /><br />
            <Rich text={setup.op === 'and' ? '**Accepting (AND):** (p,q) where p AND q are both accepting.' : '**Accepting (OR):** (p,q) where p OR q (or both) is accepting.'} />
          </div>
        </div>
        <div className="card">
          <div className="card-title">Your job</div>
          <p className="small">The grid already has every pair. Draw one arrow per symbol from each pair, tick the start pair and the accepting pairs, then check.</p>
          <div className="row">
            <button className="primary" onClick={check}>✔ Check</button>
            <button onClick={autoSolve}>🤖 Auto-solve and animate</button>
            <button className="link small" onClick={() => { setM(pairGrid(setup.a, setup.b)); setProblems(null); setViewKey((k) => k + 1); }}>Reset grid</button>
          </div>
          {done && <div className="msg ok">🎉 Perfect product! Every pair, arrow, start and accepting state is right.</div>}
          {problems && problems.length > 0 && (
            <>
              <div className="msg warn">{problems.length} thing{problems.length > 1 ? 's' : ''} to fix (the glowing states):</div>
              {problems.slice(0, 8).map((p, i) => <div key={i} className="small problem">• {p.text}</div>)}
              {problems.length > 8 && <div className="muted small">...and {problems.length - 8} more</div>}
            </>
          )}
        </div>
        {done && <TestPanel machine={m} onHighlight={setHl} />}
        {done && (
          <div className="card tip">
            <div className="card-title">💡 Did you notice?</div>
            <div className="small">Some pairs may be unreachable from the start pair. On paper you can draw the full grid (safe) or only the reachable part (shorter). Both are correct.</div>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function MergeLab({ nav, challengeId }: { nav: Nav; challengeId?: string }) {
  const { progress } = useProgress();
  const fromChallenge = challengeId ? challengeById(challengeId) : undefined;
  const [aId, setAId] = useState('odd-1s');
  const [bId, setBId] = useState('even-0s');
  const [op, setOp] = useState<ProductOp>('and');
  const [setup, setSetup] = useState<Setup | null>(() => {
    if (!fromChallenge?.product) return null;
    const pr = fromChallenge.product;
    // use the student's own solved DFAs when available
    const own = (k: 'A' | 'B', lib: string) => {
      const cp = progress.challenges[`${fromChallenge.id}#${k}`];
      return cp?.solved && cp.draft ? cloneMachine(cp.draft) : smallDFA(lib).machine();
    };
    return { a: own('A', pr.a), b: own('B', pr.b), aTitle: smallDFA(pr.a).title, bTitle: smallDFA(pr.b).title, op: pr.op };
  });

  if (setup) return <Workspace key={`${setup.aTitle}-${setup.op}-${setup.bTitle}`} setup={setup} nav={(r) => { if (r.name === 'mergeLab' && !r.challengeId) setSetup(null); else nav(r); }} />;

  const A = smallDFA(aId), B = smallDFA(bId);
  return (
    <div className="page">
      <h1>🤝 Merge Lab</h1>
      <p className="muted">Run two DFAs side by side. The combined machine remembers a PAIR: (where A is, where B is).</p>
      <div className="card">
        <div className="row">
          <label>Machine A
            <select value={aId} onChange={(e) => setAId(e.target.value)}>
              {DFA_LIBRARY.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </label>
          <label>Combine with
            <div className="row">
              <button className={op === 'and' ? 'chip on' : 'chip'} onClick={() => setOp('and')}>AND ∩</button>
              <button className={op === 'or' ? 'chip on' : 'chip'} onClick={() => setOp('or')}>OR ∪</button>
            </div>
          </label>
          <label>Machine B
            <select value={bId} onChange={(e) => setBId(e.target.value)}>
              {DFA_LIBRARY.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </label>
        </div>
        <p className="small">Language: strings that <strong>{A.title}</strong> {op === 'and' ? 'AND' : 'OR'} <strong>{B.title}</strong>. The grid will have {A.machine().states.length} × {B.machine().states.length} = {A.machine().states.length * B.machine().states.length} pairs.</p>
        <button className="primary" onClick={() => setSetup({ a: A.machine(), b: B.machine(), aTitle: A.title, bTitle: B.title, op })}>Build the grid →</button>
      </div>
      <div className="lab-pair">
        <div className="card"><div className="card-title">A: {A.title}</div><MachineDemo machine={A.machine()} height={200} /></div>
        <div className="card"><div className="card-title">B: {B.title}</div><MachineDemo machine={B.machine()} height={200} /></div>
      </div>
    </div>
  );
}
