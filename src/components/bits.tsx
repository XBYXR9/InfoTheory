// Small shared UI pieces.
import { ReactNode, useState } from 'react';
import { Issue } from '../lib/validate';
import { Machine } from '../lib/types';
import AutomatonEditor, { Highlight } from './AutomatonEditor';
import TestPanel from './TestPanel';
import PdaTestPanel from './PdaTestPanel';
import TmTestPanel from './TmTestPanel';
import { lookup, symbolsIn, TIP_SYMBOLS, TIP_WORDS } from '../content/glossary';
import { useProgressMaybe } from '../store';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TIP_RE = new RegExp(`(${TIP_SYMBOLS.map(esc).join('|')})|\\b(${[...TIP_WORDS].sort((a, b) => b.length - a.length).map(esc).join('|')})\\b`, 'gi');

/** A word or symbol with its plain meaning on hover. Click: "I mix this up" (goes to the notebook). */
export function Term({ id, tip, children }: { id: string; tip: string; children: ReactNode }) {
  const ctx = useProgressMaybe();
  const marked = !!ctx?.progress.confused?.includes(id);
  return (
    <span
      className={`term ${marked ? 'marked' : ''}`}
      data-tip={`${tip}${ctx ? (marked ? '  (On your review list. Click to remove.)' : '  (Click: add to my review list.)') : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        ctx?.update((p) => {
          const list = p.confused ?? [];
          return { ...p, confused: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
        });
      }}
    >
      {children}
    </span>
  );
}

/** Plain text with the first mention of each known term or symbol underlined. */
function withTips(text: string, seen: Set<string>, key: { k: number }): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  TIP_RE.lastIndex = 0;
  while ((m = TIP_RE.exec(text))) {
    const hit = lookup(m[1] ?? m[2]);
    if (!hit || seen.has(hit.id)) continue;
    seen.add(hit.id);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<Term key={`t${key.k++}`} id={hit.id} tip={hit.tip}>{m[0]}</Term>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** "Symbols you will need" for a piece of content: a collapsible cheat sheet. */
export function SymbolsPanel({ text }: { text: string }) {
  const list = symbolsIn(text);
  if (!list.length) return null;
  return (
    <details className="card symbols-panel">
      <summary className="card-title">🔣 Symbols you will need ({list.length})</summary>
      {list.map((s) => (
        <div key={s.id} className="sym-line small">
          <span className="sym-big">{s.sym}</span>
          <span><span className="muted">say {s.say}.</span> {s.plain}</span>
        </div>
      ))}
    </details>
  );
}

/** Tiny inline formatter: **bold**, `code`. Keeps content files readable. */
export function Rich({ text, tips = true }: { text: string; tips?: boolean }) {
  const parts: ReactNode[] = [];
  const seen = new Set<string>();
  const key = { k: 1000 };
  const plain = (s: string) => (tips ? withTips(s, seen, key) : [s]);
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(...plain(text.slice(last, m.index)));
    const t = m[0];
    if (t.startsWith('**')) parts.push(<strong key={k++}>{t.slice(2, -2)}</strong>);
    else parts.push(<code key={k++}>{t.slice(1, -1)}</code>);
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(...plain(text.slice(last)));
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
