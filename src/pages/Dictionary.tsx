// Symbol Dictionary and Formal Definitions: searchable, with "say it out loud" and exam boxes.
import { useMemo, useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import { DEFINITIONS, SYMBOLS, SymbolEntry } from '../content/glossary';

const TOPICS: { id: SymbolEntry['topic']; name: string }[] = [
  { id: 'sets', name: 'Sets and strings' },
  { id: 'logic', name: 'Logic' },
  { id: 'automata', name: 'Automata' },
  { id: 'grammars', name: 'Grammars and stacks' },
  { id: 'machines', name: 'Turing machines' },
  { id: 'complexity', name: 'Reductions and complexity' },
];

function useConfused() {
  const { progress, update } = useProgress();
  const list = progress.confused ?? [];
  const toggle = (id: string) => update((p) => {
    const l = p.confused ?? [];
    return { ...p, confused: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] };
  });
  return { has: (id: string) => list.includes(id), toggle };
}

const norm = (s: string) => s.toLowerCase();

export function Dictionary({ nav }: { nav: Nav }) {
  const [q, setQ] = useState('');
  const { has, toggle } = useConfused();
  const hits = useMemo(() => {
    const n = norm(q.trim());
    return SYMBOLS.filter((s) => !n || [s.sym, s.say, s.plain, s.example].some((x) => norm(x).includes(n)));
  }, [q]);
  return (
    <div className="page wide">
      <h1>🔣 Symbol Dictionary</h1>
      <p className="lead">Every squiggle from the lecture: how to say it out loud, what it means in plain words, and a tiny example. Type a symbol (paste it) or a word.</p>
      <input className="search" autoFocus placeholder="Search: δ, epsilon, subset, for all, ..." value={q} onChange={(e) => setQ(e.target.value)} />
      {TOPICS.map((t) => {
        const list = hits.filter((s) => s.topic === t.id);
        if (!list.length) return null;
        return (
          <div key={t.id}>
            <h2>{t.name}</h2>
            <div className="dict-grid">
              {list.map((s) => (
                <div key={s.id} className={`card dict-card ${has(`sym:${s.id}`) ? 'marked' : ''}`}>
                  <div className="dict-sym">{s.sym}</div>
                  <div className="small muted">say {s.say}</div>
                  <div>{s.plain}</div>
                  <div className="mono small dict-ex">{s.example}</div>
                  <button className="link small" onClick={() => toggle(`sym:${s.id}`)}>{has(`sym:${s.id}`) ? '✅ On my review list (remove)' : '🤯 I mix this up'}</button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {!hits.length && <div className="card">Nothing found. Try a word like "union" or "empty".</div>}
      <button className="link small" onClick={() => nav({ name: 'definitions' })}>The formal definitions →</button>
    </div>
  );
}

export function Definitions({ nav }: { nav: Nav }) {
  const [q, setQ] = useState('');
  const [hideFormal, setHideFormal] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const { has, toggle } = useConfused();
  const list = DEFINITIONS.filter((d) => !q.trim() || [d.term, d.plain, d.formal].some((x) => norm(x).includes(norm(q.trim()))));
  return (
    <div className="page">
      <h1>📐 Formal definitions</h1>
      <p className="lead">The exact wording the exam wants, next to what it actually means. Tip: switch on "test me", try to write the formal version yourself, then peek.</p>
      <div className="row">
        <input className="search" placeholder="Search: DFA, decidable, clique, ..." value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="small"><input type="checkbox" checked={hideFormal} onChange={(e) => { setHideFormal(e.target.checked); setShown({}); }} /> 🙈 test me (hide the formal part)</label>
      </div>
      {list.map((d) => (
        <div key={d.id} className={`card def-card ${has(`def:${d.id}`) ? 'marked' : ''}`}>
          <div className="row">
            <div className="card-title">{d.term}</div>
            <div className="spacer" />
            <button className="link small" onClick={() => toggle(`def:${d.id}`)}>{has(`def:${d.id}`) ? '✅ On my review list' : '🤯 I mix this up'}</button>
          </div>
          <div className="def-box plain"><span className="def-label">🗣️ Plain English</span>{d.plain}</div>
          <div className="def-box formal">
            <span className="def-label">📐 Formal</span>
            {hideFormal && !shown[d.id] ? <button className="small" onClick={() => setShown({ ...shown, [d.id]: true })}>Show it</button> : <span className="mono">{d.formal}</span>}
          </div>
          <div className="def-box exam"><span className="def-label">🎓 How to write it in the exam</span>{d.exam}</div>
        </div>
      ))}
      <button className="link small" onClick={() => nav({ name: 'dictionary' })}>The symbol dictionary →</button>
    </div>
  );
}
