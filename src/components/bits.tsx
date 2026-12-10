// Small shared UI pieces.
import { ReactNode, useState } from 'react';
import { Issue } from '../lib/validate';
import { Machine } from '../lib/types';
import AutomatonEditor, { Highlight } from './AutomatonEditor';
import TestPanel from './TestPanel';
import PdaTestPanel from './PdaTestPanel';
import TmTestPanel from './TmTestPanel';

/** Tiny inline formatter: **bold**, `code`. Keeps content files readable. */
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) parts.push(<strong key={k++}>{t.slice(2, -2)}</strong>);
    else parts.push(<code key={k++}>{t.slice(1, -1)}</code>);
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function Stars({ n, max = 3 }: { n: number; max?: number }) {
  return (
    <span className="stars" title={`${n} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < n ? 'star on' : 'star'}>★</span>
      ))}
    </span>
  );
}

export function IssuesList({ issues }: { issues: Issue[] }) {
  const [showInfo, setShowInfo] = useState(true);
  const errors = issues.filter((i) => i.level === 'error');
  const warns = issues.filter((i) => i.level === 'warn');
  const infos = issues.filter((i) => i.level === 'info');
  if (!issues.length) return <div className="msg ok">✅ No problems found. Nice and tidy.</div>;
  return (
    <div className="issues">
      {errors.map((i, k) => <div key={'e' + k} className="msg error">⛔ {i.text}</div>)}
      {warns.map((i, k) => <div key={'w' + k} className="msg warn">⚠️ {i.text}</div>)}
      {infos.length > 0 && (
        <>
          {showInfo && infos.slice(0, 3).map((i, k) => <div key={'i' + k} className="msg info">💡 {i.text}</div>)}
          {infos.length > 3 && showInfo && <div className="muted small">...and {infos.length - 3} more notes</div>}
          <button className="link small" onClick={() => setShowInfo((s) => !s)}>{showInfo ? 'hide tips' : `show ${infos.length} tips`}</button>
        </>
      )}
    </div>
  );
}

/** A read-only machine with its own Test panel. Used in lessons and solution views. */
export function MachineDemo({ machine, caption, tryStrings, height = 260 }: { machine: Machine; caption?: string; tryStrings?: string[]; height?: number }) {
  const [hl, setHl] = useState<Highlight | null>(null);
  return (
    <div className="demo">
      <div className="demo-canvas" style={{ height }}>
        <AutomatonEditor value={machine} readOnly highlight={hl} />
      </div>
      {caption && <div className="muted small demo-caption">{caption}</div>}
      {machine.kind === 'TM' ? <TmTestPanel machine={machine} onHighlight={setHl} suggestions={tryStrings} showOutput /> : machine.kind === 'PDA' ? <PdaTestPanel machine={machine} onHighlight={setHl} suggestions={tryStrings} /> : <TestPanel machine={machine} onHighlight={setHl} suggestions={tryStrings} compact />}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="modal-back" onPointerDown={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">{title}</div>
          <button className="link" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function MeaningsTable({ machine }: { machine: Machine }) {
  return (
    <table className="meanings">
      <thead>
        <tr><th>State</th><th>What it remembers</th><th></th></tr>
      </thead>
      <tbody>
        {machine.states.map((s) => (
          <tr key={s.id}>
            <td className="mono">{s.name}</td>
            <td>{s.meaning || <span className="muted">(no note, write one for exam marks)</span>}</td>
            <td className="small">{[s.start && 'start', s.accepting && 'accepting'].filter(Boolean).join(', ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function WordsCard({ words, title = '🗣️ Describe it in words', intro = 'Exams often ask for the idea in words, not only a drawing. Write 2 or 3 sentences, then compare.' }: { words: { model: string; ideas: { text: string; re: string }[] }; title?: string; intro?: string }) {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  return (
    <div className="card">
      <div className="card-title">{title}</div>
      <p className="small muted">{intro}</p>
      <textarea className="grammar-input" rows={4} value={text} onChange={(e) => { setText(e.target.value); setChecked(false); }} placeholder="1. First... 2. Then..." />
      <button disabled={!text.trim()} onClick={() => setChecked(true)}>Compare with the key ideas</button>
      {checked && (
        <div className="checklist">
          {words.ideas.map((i) => {
            const ok = new RegExp(i.re, 'i').test(text);
            return <div key={i.text} className={`small ${ok ? 'ok-line' : 'bad-line'}`}>{ok ? '✅' : '❔'} {i.text}</div>;
          })}
          <div className="small muted">❔ means I could not find it in your words. Maybe you said it differently: read the model answer and judge yourself.</div>
          <div className="small"><strong>Model answer:</strong> {words.model}</div>
        </div>
      )}
    </div>
  );
}
