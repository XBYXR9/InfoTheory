// Run a PDA on a string and step through one computation, with the stack drawn as a pile of boxes.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Machine, EPS } from '../lib/types';
import { formatPdaMove, runPDA } from '../lib/pda';
import { Highlight } from './AutomatonEditor';

interface Props {
  machine: Machine;
  onHighlight: (h: Highlight | null) => void;
  request?: { w: string; nonce: number } | null;
  suggestions?: string[];
}

export default function PdaTestPanel({ machine, onHighlight, request, suggestions }: Props) {
  const [input, setInput] = useState('');
  const [word, setWord] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const bad = [...input].filter((c) => !machine.alphabet.includes(c));
  const run = useMemo(() => (word === null ? null : runPDA(machine, word)), [machine, word]);
  const path = run?.path ?? [];
  const cur = path[Math.min(step, path.length - 1)];
  const name = (id: string) => machine.states.find((s) => s.id === id)?.name ?? id;

  const start = (w: string) => {
    setWord(w);
    setStep(0);
    setPlaying(true);
  };
  useEffect(() => {
    if (request) {
      setInput(request.w);
      start(request.w);
    }
  }, [request]);
  useEffect(() => {
    if (!cur) return onHighlight(null);
    onHighlight({ active: [cur.config.state], edges: cur.edgeId ? [cur.edgeId] : [] });
  }, [cur, onHighlight]);
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (playing && step < path.length - 1) timer.current = window.setTimeout(() => setStep((s) => s + 1), 700);
    else setPlaying(false);
    return () => window.clearTimeout(timer.current);
  }, [playing, step, path.length]);
  useEffect(() => () => onHighlight(null), [onHighlight]);

  return (
    <div className="card test-panel">
      <div className="card-title">▶ Test it</div>
      <div className="row">
        <input className="mono" value={input} placeholder={`a string over {${machine.alphabet.join(',')}} (empty = ε)`} onChange={(e) => setInput(e.target.value.replace(/\s/g, ''))} onKeyDown={(e) => e.key === 'Enter' && !bad.length && start(input)} />
        <button className="primary" disabled={bad.length > 0 || !machine.states.some((s) => s.start)} onClick={() => start(input)}>Run</button>
      </div>
      {bad.length > 0 && <div className="msg warn small">"{bad[0]}" is not in the input alphabet.</div>}
      {suggestions && (
        <div className="row">{suggestions.map((s) => <button key={s} className="chip mono" onClick={() => { setInput(s === 'ε' ? '' : s); start(s === 'ε' ? '' : s); }}>{s}</button>)}</div>
      )}
      {run && word !== null && cur && (
        <>
          <div className="row">
            <button onClick={() => { setPlaying(false); setStep(0); }}>⏮</button>
            <button disabled={step === 0} onClick={() => { setPlaying(false); setStep(step - 1); }}>◀</button>
            <button onClick={() => setPlaying(!playing)}>{playing ? '⏸' : '▶ Play'}</button>
            <button disabled={step >= path.length - 1} onClick={() => { setPlaying(false); setStep(step + 1); }}>▶|</button>
            <span className="muted small">step {step} of {path.length - 1}</span>
          </div>
          <div className="pda-view">
            <div>
              <div className="small muted">input</div>
              <div className="tape mono">
                {word === '' ? <span className="muted">ε</span> : [...word].map((c, i) => <span key={i} className={i < cur.config.pos ? 'read' : i === cur.config.pos ? 'head' : ''}>{c}</span>)}
              </div>
              <div className="small">state <strong>{name(cur.config.state)}</strong>{cur.move && <> · last move <span className="mono">{formatPdaMove(cur.move)}</span></>}</div>
            </div>
            <div className="stack">
              <div className="small muted">stack (top first)</div>
              {cur.config.stack === '' ? <div className="stack-cell empty">{EPS}</div> : [...cur.config.stack].map((c, i) => <div key={i} className={`stack-cell mono ${i === 0 ? 'top' : ''}`}>{c}</div>)}
            </div>
          </div>
          {step === path.length - 1 && (
            run.accepted ? (
              <div className="msg ok">Accepted ✅ one computation reads everything and ends in an accepting state.</div>
            ) : (
              <div className="msg error">
                Rejected ❌ no computation reads all of the input and ends in an accepting state. Shown: the branch that got furthest.
                {run.capped && ' (The search was cut off: an ε-loop keeps pushing.)'}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
