// Language class diagram: drag each language into the SMALLEST ring it belongs to.
import { useState } from 'react';
import type { Nav } from '../App';
import { useProgress } from '../store';
import { ClassId, MAP_LANGUAGES, RINGS, ringDistance } from '../content/classMap';

export default function ClassMap({ nav }: { nav: Nav }) {
  const { update } = useProgress();
  const [placed, setPlaced] = useState<Record<string, ClassId>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [last, setLast] = useState<{ id: string; ok: boolean; text: string } | null>(null);
  const left = MAP_LANGUAGES.filter((l) => !placed[l.id]);
  const right = MAP_LANGUAGES.filter((l) => placed[l.id] === l.cls).length;

  const place = (id: string, ring: ClassId) => {
    const lang = MAP_LANGUAGES.find((l) => l.id === id)!;
    const d = ringDistance(ring, lang.cls);
    const ringName = RINGS.find((r) => r.id === ring)!.name;
    const truth = RINGS.find((r) => r.id === lang.cls)!.name;
    setHeld(null);
    if (d === 0) {
      const next = { ...placed, [id]: ring };
      setPlaced(next);
      setLast({ id, ok: true, text: `✅ ${truth}. ${lang.why}` });
      if (MAP_LANGUAGES.every((l) => next[l.id] === l.cls)) update((p) => ({ ...p, labs: { ...(p.labs ?? {}), classmap: { done: true, autoSolved: false } } }));
    } else
      setLast({
        id,
        ok: false,
        text: d > 0 ? `It IS in ${ringName}, but that ring is too big: it also fits a smaller one. Go further inside.` : `Too small: ${lang.text} is NOT in ${ringName}. Try a bigger ring.`,
      });
  };

  const Ring = ({ i }: { i: number }) => {
    const r = RINGS[i];
    const here = MAP_LANGUAGES.filter((l) => placed[l.id] === r.id);
    return (
      <div
        className={`ring ring-${i} ${held ? 'targetable' : ''}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          place(e.dataTransfer.getData('text/lang'), r.id);
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (held) place(held, r.id);
        }}
      >
        <div className="ring-label">
          <strong>{r.name}</strong> <span className="muted tiny">{r.short}</span>
        </div>
        <div className="ring-items">
          {here.map((l) => <span key={l.id} className="lang-chip placed" title={l.why}>{l.text}</span>)}
        </div>
        {i + 1 < RINGS.length && <Ring i={i + 1} />}
      </div>
    );
  };

  return (
    <div className="page wide">
      <h1>🪆 Language class map</h1>
      <p className="lead">Every regular language is context-free, every context-free one is decidable, and so on: the classes nest like Russian dolls. Drag each language into the SMALLEST ring it fits (or click it, then click a ring).</p>
      <div className="class-map">
        <div className="lang-pool">
          <div className="card-title">Languages ({right}/{MAP_LANGUAGES.length} placed)</div>
          {left.map((l) => (
            <div
              key={l.id}
              className={`lang-chip ${held === l.id ? 'held' : ''}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/lang', l.id)}
              onClick={() => setHeld(held === l.id ? null : l.id)}
            >
              {l.text}
            </div>
          ))}
          {!left.length && <div className="msg ok">🎉 All sorted! Hover a placed language to see its reason again.</div>}
          {last && <div className={`msg ${last.ok ? 'ok' : 'warn'} small`}>{last.text}</div>}
          <button className="link small" onClick={() => { setPlaced({}); setLast(null); }}>Start over</button>
        </div>
        <div className="rings">
          <Ring i={0} />
        </div>
      </div>
      <div className="card">
        <div className="card-title">🧰 How to prove membership</div>
        {RINGS.slice().reverse().map((r) => <div key={r.id} className="small"><strong>{r.name}:</strong> {r.tool}</div>)}
        <button className="link small" onClick={() => nav({ name: 'toolGuide' })}>Not sure which tool to use? The decision guide →</button>
      </div>
    </div>
  );
}
