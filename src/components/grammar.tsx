// Shared grammar widgets: a grammar text box with live checking, and a parse tree drawing.
import { useMemo } from 'react';
import { Grammar, parseGrammar, Tree } from '../lib/cfg';

export function useGrammar(text: string): { g: Grammar | null; error: string | null } {
  return useMemo(() => {
    if (!text.trim()) return { g: null, error: null };
    try {
      return { g: parseGrammar(text), error: null };
    } catch (e) {
      return { g: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [text]);
}

export function GrammarBox({ value, onChange, rows = 6, placeholder = 'S -> 0S1 | ε' }: { value: string; onChange: (t: string) => void; rows?: number; placeholder?: string }) {
  const { g, error } = useGrammar(value);
  const insert = (k: string) => onChange(value + k);
  return (
    <div className="grammar-box">
      <textarea className="grammar-input mono" rows={rows} value={value} placeholder={placeholder} spellCheck={false} onChange={(e) => onChange(e.target.value.replace(/->/g, '→').replace(/\beps\b/g, 'ε'))} />
      <div className="row keys">
        {['→', '|', 'ε'].map((k) => <button key={k} className="chip mono" onClick={() => insert(k === '→' ? ' → ' : k === '|' ? ' | ' : 'ε')}>{k}</button>)}
        <span className="muted small">One rule per line. Capital letters are variables (S, A, S_0), everything else is a terminal. The first rule's variable is the start.</span>
      </div>
      {error && <div className="msg error">{error}</div>}
      {g && <div className="small muted">✓ {g.vars.length} variable{g.vars.length > 1 ? 's' : ''}, start {g.start}</div>}
    </div>
  );
}

interface Placed {
  t: Tree;
  x: number;
  y: number;
  kids: Placed[];
}

function place(t: Tree, depth: number, next: { x: number }): Placed {
  if (!t.children.length) {
    const p = { t, x: next.x, y: depth, kids: [] };
    next.x += 1;
    return p;
  }
  const kids = t.children.map((c) => place(c, depth + 1, next));
  return { t, x: (kids[0].x + kids[kids.length - 1].x) / 2, y: depth, kids };
}

export function ParseTreeView({ tree, height }: { tree: Tree; height?: number }) {
  const root = useMemo(() => place(tree, 0, { x: 0 }), [tree]);
  const all: Placed[] = [];
  const walk = (p: Placed) => { all.push(p); p.kids.forEach(walk); };
  walk(root);
  const W = 44, H = 56;
  const width = (Math.max(...all.map((p) => p.x)) + 1) * W;
  const depth = (Math.max(...all.map((p) => p.y)) + 1) * H;
  return (
    <svg className="parse-tree" viewBox={`0 0 ${width} ${depth}`} style={{ height: height ?? Math.min(360, depth + 10), maxWidth: '100%' }}>
      {all.flatMap((p) => p.kids.map((k, i) => <line key={`${p.x}-${p.y}-${i}`} x1={p.x * W + W / 2} y1={p.y * H + 20} x2={k.x * W + W / 2} y2={k.y * H + 20} className="tree-edge" />))}
      {all.map((p, i) => (
        <g key={i} transform={`translate(${p.x * W + W / 2}, ${p.y * H + 20})`}>
          <circle r={14} className={p.t.leaf ? 'tree-leaf' : 'tree-var'} />
          <text textAnchor="middle" dominantBaseline="central" className="tree-label">{p.t.sym}</text>
        </g>
      ))}
    </svg>
  );
}
