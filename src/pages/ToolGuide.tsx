// "Which tool do I use?": answer a couple of questions, get the recipe and a link to practise it.
import { useState } from 'react';
import type { Nav } from '../App';
import { TOOL_TREE, ToolResult } from '../content/toolGuide';

export default function ToolGuide({ nav }: { nav: Nav }) {
  const [path, setPath] = useState<{ node: string; choice: string }[]>([]);
  const [result, setResult] = useState<ToolResult | null>(null);
  const choose = (from: string, label: string) => {
    const opt = TOOL_TREE[from].options.find((o) => o.label === label)!;
    setPath([...path, { node: from, choice: label }]);
    setResult(opt.result ?? null);
  };
  const hereId = result ? null : path.length ? TOOL_TREE[path[path.length - 1].node].options.find((o) => o.label === path[path.length - 1].choice)!.next! : 'start';
  const here = hereId ? TOOL_TREE[hereId] : null;

  return (
    <div className="page">
      <h1>🧭 Which tool do I use?</h1>
      <p className="lead">Exam tasks look different, but there are only a handful of tools. Answer one or two questions and get the recipe.</p>
      <div className="breadcrumbs small">
        <button className="link" onClick={() => { setPath([]); setResult(null); }}>Start</button>
        {path.map((p, i) => (
          <span key={i}>
            {' › '}
            <button className="link" onClick={() => { setPath(path.slice(0, i)); setResult(null); }}>{p.choice}</button>
          </span>
        ))}
      </div>
      {here && hereId && (
        <div className="card">
          <div className="card-title">{here.q}</div>
          <div className="tool-options">
            {here.options.map((o) => (
              <button key={o.label} className="option" onClick={() => choose(hereId, o.label)}>{o.label} {o.next ? '›' : ''}</button>
            ))}
          </div>
        </div>
      )}
      {result && (
        <div className="card">
          <div className="card-title">🛠️ {result.title}</div>
          <ol>{result.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <div className="small tip-line">🎓 {result.exam}</div>
          <div className="row">
            {result.go && <button className="primary" onClick={() => nav(result.go!.route)}>Practise: {result.go.label} →</button>}
            <button onClick={() => { setPath([]); setResult(null); }}>Ask another</button>
          </div>
        </div>
      )}
      <button className="link small" onClick={() => nav({ name: 'classMap' })}>Which class is my language in? The class map →</button>
    </div>
  );
}
