// GNFA Lab: turn a DFA into a regex by removing states one at a time, typing every new label yourself.
import { useMemo, useState } from 'react';
import { DFA_LIBRARY, smallDFA } from '../content/dfaLibrary';
import { challengeById } from '../content/challenges';
import { Machine } from '../lib/types';
import { checkLabel, eliminate, eliminationUpdates, G_ACCEPT, G_START, getLabel, GNFA, gnfaAsMachine, innerStates, pairKey, PairUpdate, toGNFA } from '../lib/gnfa';
import { Regex, show, thompson, tryParse } from '../lib/regex';
import { equivalent } from '../lib/constructions';
import AutomatonEditor from '../components/AutomatonEditor';
import { MachineDemo, Rich } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

const nameOf = (g: GNFA, id: string) => g.states.find((s) => s.id === id)?.name ?? id;

function UpdateRow({ g, u, q, done, onDone }: { g: GNFA; u: PairUpdate; q: string; done?: Regex; onDone: (r: Regex) => void }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showParts, setShowParts] = useState(false);
  const p = nameOf(g, u.from), r = nameOf(g, u.to), qn = nameOf(g, q);
  const check = () => {
    const t = tryParse(text);
    if (!t.ok) return setMsg({ ok: false, text: t.error });
    const c = checkLabel(t.regex, u.next, g.alphabet);
    if (c.ok) {
      setMsg({ ok: true, text: 'Correct!' });
      onDone(t.regex);
    } else {
      const w = c.counterexample === '' ? 'ε' : c.counterexample;
      setMsg({ ok: false, text: c.typedAccepts ? `Your label matches "${w}", but no path ${p} → ${qn} → ... → ${r} reads that.` : `Your label misses "${w}", which the path through ${qn} (or the old arrow) can read.` });
    }
  };
  return (
    <div className={`gnfa-update ${done ? 'done' : ''}`}>
      <div className="small">
        New arrow <strong>{p} → {r}</strong>: R({p},{r}) ∪ R({p},{qn}) R({qn},{qn})* R({qn},{r})
      </div>
      {(showParts || done) && (
        <div className="small mono parts">
          old: {show(u.old)} · in: {show(u.inPart)} · loop: {show(u.loop)} · out: {show(u.outPart)}
        </div>
      )}
      {done ? (
        <div className="msg ok small">✅ {p} → {r}: <span className="mono">{show(done)}</span></div>
      ) : (
        <>
          <div className="row">
            <input className="mono" value={text} onChange={(e) => { setText(e.target.value); setMsg(null); }} onKeyDown={(e) => e.key === 'Enter' && check()} placeholder="type the new label" spellCheck={false} />
            <button onClick={check} disabled={!text.trim()}>Check</button>
          </div>
          <div className="row">
            {!showParts && <button className="link small" onClick={() => setShowParts(true)}>Show me the four parts</button>}
            <button className="link small" onClick={() => onDone(u.next)}>Fill it in for me</button>
          </div>
          {msg && <div className={`msg small ${msg.ok ? 'ok' : 'warn'}`}>{msg.text}</div>}
        </>
      )}
    </div>
  );
}

function Workspace({ dfa, title, nav }: { dfa: Machine; title: string; nav: Nav }) {
  const { update } = useProgress();
  const [g, setG] = useState<GNFA>(() => toGNFA(dfa));
  const [history, setHistory] = useState<GNFA[]>([]);
  const [q, setQ] = useState<string | null>(null);
  const [filled, setFilled] = useState<Record<string, Regex>>({});
  const updates = useMemo(() => (q ? eliminationUpdates(g, q) : []), [g, q]);
  const allFilled = updates.every((u) => filled[pairKey(u.from, u.to)]);
  const left = innerStates(g);
  const finished = left.length === 0;
  const final = getLabel(g, G_START, G_ACCEPT);
  const finalOk = useMemo(() => finished && equivalent(thompson(final, dfa.alphabet), dfa, dfa.alphabet).equal, [finished, final, dfa]);
  const machine = useMemo(() => gnfaAsMachine(g), [g]);
  const hlEdges = q ? machine.edges.filter((e) => e.from === q || e.to === q).map((e) => e.id) : [];

  const remove = () => {
    if (!q) return;
    setHistory((h) => [...h, g]);
    const next = eliminate(g, q, filled);
    setG(next);
    setQ(null);
    setFilled({});
    if (innerStates(next).length === 0) update((pr) => ({ ...pr, labs: { ...(pr.labs ?? {}), [`gnfa-${title}`]: { done: true, autoSolved: false } } }));
  };
  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setG(prev);
    setHistory((h) => h.slice(0, -1));
    setQ(null);
    setFilled({});
  };

  return (
    <div className="challenge-page gnfa">
      <aside className="panel left">
        <button className="link small" onClick={() => nav({ name: 'gnfaLab' })}>← Pick another DFA</button>
        <h2>🔄 GNFA: {title}</h2>
        <div className="card">
          <div className="card-title">The original DFA</div>
          <MachineDemo machine={dfa} height={200} />
        </div>
        <div className="card think">
          <div className="card-title">📐 The recipe</div>
          <div className="small">
            <Rich text={'1. New start **S** with ε to the old start. New accept **A** with ε from every old accepting state. (Already done.)'} /><br />
            <Rich text={'2. Pick a state q to remove. For every path p → q → r, the new arrow p → r gets'} />
            <div className="mono formula">R(p,r) ∪ R(p,q) R(q,q)* R(q,r)</div>
            <Rich text={'3. Repeat until only S and A are left. The label S → A is the regex.'} />
          </div>
        </div>
        <div className="card tip">
          <div className="card-title">💡 Simplify as you go</div>
          <div className="small">∅ disappears in ∪, and anything glued to ∅ is ∅. εr = r. ∅* = ε. A missing arrow means ∅.</div>
        </div>
      </aside>
      <main className="center">
        <AutomatonEditor value={machine} readOnly highlight={q ? { active: [q], edges: hlEdges } : null} historyKey={`gnfa-${left.length}`} />
      </main>
      <aside className="panel right">
        {!finished && (
          <div className="card">
            <div className="card-title">Step {history.length + 1}: which state do you remove?</div>
            <div className="row">
              {left.map((id) => (
                <button key={id} className={`chip ${q === id ? 'on' : ''}`} onClick={() => { setQ(id); setFilled({}); }}>{nameOf(g, id)}</button>
              ))}
            </div>
            <p className="small muted">Any order works. States with few arrows are easier to remove first.</p>
          </div>
        )}
        {q && (
          <div className="card">
            <div className="card-title">Removing {nameOf(g, q)}</div>
            {updates.length === 0 && <p className="small">No path goes through {nameOf(g, q)} (nothing comes in or nothing goes out), so it simply disappears.</p>}
            {updates.map((u) => (
              <UpdateRow key={`${q}-${u.from}-${u.to}`} g={g} u={u} q={q} done={filled[pairKey(u.from, u.to)]} onDone={(r) => setFilled((f) => ({ ...f, [pairKey(u.from, u.to)]: r }))} />
            ))}
            <button className="primary" disabled={!allFilled} onClick={remove}>Remove {nameOf(g, q)} →</button>
          </div>
        )}
        {history.length > 0 && <button className="link small" onClick={undo}>↶ Undo last removal</button>}
        {finished && (
          <div className="card">
            <div className="card-title">🎉 Only S and A are left!</div>
            <p className="small">Your regular expression:</p>
            <div className="counterexample mono">{show(final)}</div>
            <div className={`msg ${finalOk ? 'ok' : 'error'}`}>{finalOk ? 'Checked: exactly the same language as the DFA (for ALL strings).' : 'Hmm, this does not match the DFA.'}</div>
            <p className="small muted">Try again in a different order: you get a different looking regex for the same language.</p>
            <button onClick={() => { setG(toGNFA(dfa)); setHistory([]); }}>Start over</button>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function GnfaLab({ nav, challengeId }: { nav: Nav; challengeId?: string }) {
  const fromChallenge = challengeId ? challengeById(challengeId) : undefined;
  const [id, setId] = useState('odd-1s');
  const [picked, setPicked] = useState<{ dfa: Machine; title: string } | null>(() =>
    fromChallenge?.regex?.fromDFA ? { dfa: fromChallenge.regex.fromDFA(), title: fromChallenge.title.replace(/^DFA to regex: /, '') } : null,
  );
  if (picked) return <Workspace key={picked.title} dfa={picked.dfa} title={picked.title} nav={(r) => { if (r.name === 'gnfaLab' && !r.challengeId) setPicked(null); else nav(r); }} />;
  const d = smallDFA(id);
  return (
    <div className="page">
      <h1>🔄 GNFA Lab</h1>
      <p className="muted">Turn any DFA into a regular expression. You remove one state at a time and write the new arrow labels yourself. Every label is checked by meaning, not by spelling.</p>
      <div className="card">
        <label>DFA
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {DFA_LIBRARY.map((x) => <option key={x.id} value={x.id}>{x.title} ({x.machine().states.length} states)</option>)}
          </select>
        </label>
        <MachineDemo machine={d.machine()} height={220} />
        <button className="primary" onClick={() => setPicked({ dfa: d.machine(), title: d.title })}>Start →</button>
      </div>
    </div>
  );
}
