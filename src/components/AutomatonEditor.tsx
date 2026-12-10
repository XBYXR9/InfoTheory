// The drawing editor for automata. Controlled component: value + onChange.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Edge, Machine, StateNode, freshId, nextStateName } from '../lib/types';
import { R, arrowShape, blockedBy, loopShape } from '../lib/geometry';
import { penFor } from '../lib/pens';
import { autoLayout } from '../lib/layout';
import { Issue } from '../lib/validate';

export interface Highlight {
  active: string[];
  edges: string[];
}

interface Props {
  value: Machine;
  onChange?: (m: Machine) => void;
  readOnly?: boolean;
  highlight?: Highlight | null;
  issues?: Issue[];
  /** Changing this resets undo history and re-fits the view (e.g. new challenge). */
  historyKey?: string;
  height?: number | string;
}

type Sel = { type: 'state' | 'edge'; id: string } | null;
type Drag =
  | { mode: 'move'; id: string; dx: number; dy: number; moved: boolean; startX: number; startY: number }
  | { mode: 'link'; from: string; sx: number; sy: number; moved: boolean }
  | { mode: 'bg'; sx: number; sy: number; moved: boolean }
  | { mode: 'pan'; sx: number; sy: number; tx: number; ty: number }
  | null;

interface Picker {
  edgeId: string | null;
  from: string;
  to: string;
  text: string;
  sx: number;
  sy: number;
}

const MAX_HISTORY = 100;

export default function AutomatonEditor({ value, onChange, readOnly, highlight, issues, historyKey, height = '100%' }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ tx: 0, ty: 0, k: 1 });
  const [sel, setSel] = useState<Sel>(null);
  const [linkPt, setLinkPt] = useState<{ x: number; y: number } | null>(null);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [rename, setRename] = useState<{ id: string; text: string } | null>(null);
  const [arrowPen, setArrowPen] = useState(false);
  const [focusMeaning, setFocusMeaning] = useState<string | null>(null);
  const drag = useRef<Drag>(null);
  const lastDown = useRef<{ id: string; t: number }>({ id: '', t: 0 });
  const hist = useRef<{ past: Machine[]; future: Machine[] }>({ past: [], future: [] });
  const valueRef = useRef(value);
  valueRef.current = value;
  const pen = penFor(value.kind);

  // ---- history -------------------------------------------------------------
  const live = useCallback((m: Machine) => onChange?.(m), [onChange]);
  const snapshot = useCallback(() => {
    const h = hist.current;
    h.past.push(valueRef.current);
    if (h.past.length > MAX_HISTORY) h.past.shift();
    h.future = [];
  }, []);
  const commit = useCallback(
    (m: Machine) => {
      snapshot();
      onChange?.(m);
    },
    [onChange, snapshot],
  );
  const undo = useCallback(() => {
    const h = hist.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(valueRef.current);
    onChange?.(prev);
  }, [onChange]);
  const redo = useCallback(() => {
    const h = hist.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(valueRef.current);
    onChange?.(next);
  }, [onChange]);

  // ---- view ------------------------------------------------------------------
  const fit = useCallback(() => {
    const svg = svgRef.current;
    const m = valueRef.current;
    if (!svg) return;
    const w = svg.clientWidth || 600;
    const h = svg.clientHeight || 400;
    if (m.states.length === 0) {
      setView({ tx: 0, ty: 0, k: 1 });
      return;
    }
    const xs = m.states.map((s) => s.x);
    const ys = m.states.map((s) => s.y);
    const minX = Math.min(...xs) - R - 70, maxX = Math.max(...xs) + R + 40;
    const minY = Math.min(...ys) - R - 100, maxY = Math.max(...ys) + R + 45;
    const k = Math.max(0.35, Math.min(1.3, Math.min(w / (maxX - minX), h / (maxY - minY))));
    setView({ k, tx: (w - (maxX - minX) * k) / 2 - minX * k, ty: (h - (maxY - minY) * k) / 2 - minY * k });
  }, []);

  useLayoutEffect(() => {
    hist.current = { past: [], future: [] };
    setSel(null);
    setPicker(null);
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyKey]);

  // read-only views refit when the machine changes (e.g. lesson demos, solutions)
  useEffect(() => {
    if (!readOnly) return;
    const ro = new ResizeObserver(() => fit());
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [readOnly, fit]);
  useEffect(() => {
    if (readOnly) fit();
  }, [readOnly, value, fit]);

  const toWorld = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: (clientX - r.left - view.tx) / view.k, y: (clientY - r.top - view.ty) / view.k };
  };
  const toScreen = (x: number, y: number) => ({ x: x * view.k + view.tx, y: y * view.k + view.ty });

  const stateAt = (x: number, y: number): StateNode | undefined =>
    [...valueRef.current.states].reverse().find((s) => Math.hypot(s.x - x, s.y - y) <= R + 8);

  // ---- editing operations ------------------------------------------------------------
  const addState = (x: number, y: number) => {
    const m = valueRef.current;
    const s: StateNode = {
      id: freshId('s'),
      name: nextStateName(m),
      x,
      y,
      start: m.states.length === 0,
      accepting: false,
      meaning: '',
    };
    commit({ ...m, states: [...m.states, s] });
    setSel({ type: 'state', id: s.id });
    setFocusMeaning(s.id);
  };

  const patchState = (id: string, patch: Partial<StateNode>, asLive = false) => {
    const m = valueRef.current;
    const next = { ...m, states: m.states.map((s) => (s.id === id ? { ...s, ...patch } : s)) };
    if (asLive) live(next);
    else commit(next);
  };

  const deleteSelection = () => {
    const m = valueRef.current;
    if (!sel) return;
    if (sel.type === 'state') {
      commit({ ...m, states: m.states.filter((s) => s.id !== sel.id), edges: m.edges.filter((e) => e.from !== sel.id && e.to !== sel.id) });
    } else {
      commit({ ...m, edges: m.edges.filter((e) => e.id !== sel.id) });
    }
    setSel(null);
  };

  const openPicker = (from: string, to: string) => {
    const m = valueRef.current;
    const existing = m.edges.find((e) => e.from === from && e.to === to);
    const a = m.states.find((s) => s.id === from)!;
    const b = m.states.find((s) => s.id === to)!;
    const mid = from === to ? { x: a.x, y: a.y - 95 } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const sp = toScreen(mid.x, mid.y);
    setPicker({ edgeId: existing?.id ?? null, from, to, text: existing ? pen.format(existing.labels) : '', sx: sp.x, sy: sp.y });
  };

  const applyPicker = (p: Picker) => {
    const m = valueRef.current;
    const labels = pen.parse(p.text);
    if (p.edgeId) {
      if (labels.length === 0) commit({ ...m, edges: m.edges.filter((e) => e.id !== p.edgeId) });
      else commit({ ...m, edges: m.edges.map((e) => (e.id === p.edgeId ? { ...e, labels } : e)) });
    } else if (labels.length) {
      const e: Edge = { id: freshId('e'), from: p.from, to: p.to, labels };
      commit({ ...m, edges: [...m.edges, e] });
      setSel({ type: 'edge', id: e.id });
    }
    setPicker(null);
  };

  const togglePick = (sym: string) => {
    if (!picker) return;
    const cur = pen.parse(picker.text);
    const next = cur.includes(sym) ? cur.filter((s) => s !== sym) : [...cur, sym];
    const order = pen.quickPicks(value.alphabet);
    next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    setPicker({ ...picker, text: pen.format(next) });
  };

  // ---- pointer handling --------------------------------------------------------------
  const onStateDown = (e: React.PointerEvent, s: StateNode, rim: boolean) => {
    if (readOnly) return;
    e.stopPropagation();
    if (e.button !== 0) return;
    setPicker(null);
    const now = performance.now();
    if (lastDown.current.id === s.id && now - lastDown.current.t < 350) {
      setRename({ id: s.id, text: s.name });
      lastDown.current = { id: '', t: 0 };
      return;
    }
    lastDown.current = { id: s.id, t: now };
    svgRef.current!.setPointerCapture(e.pointerId);
    setSel({ type: 'state', id: s.id });
    if (rim || arrowPen || e.shiftKey) {
      drag.current = { mode: 'link', from: s.id, sx: e.clientX, sy: e.clientY, moved: false };
      setLinkPt(toWorld(e.clientX, e.clientY));
    } else {
      const p = toWorld(e.clientX, e.clientY);
      drag.current = { mode: 'move', id: s.id, dx: s.x - p.x, dy: s.y - p.y, moved: false, startX: s.x, startY: s.y };
    }
  };

  const onEdgeDown = (e: React.PointerEvent, edge: Edge) => {
    if (readOnly) return;
    e.stopPropagation();
    setPicker(null);
    const now = performance.now();
    if (lastDown.current.id === edge.id && now - lastDown.current.t < 350) {
      openPicker(edge.from, edge.to);
      lastDown.current = { id: '', t: 0 };
      return;
    }
    lastDown.current = { id: edge.id, t: now };
    setSel({ type: 'edge', id: edge.id });
  };

  const onBgDown = (e: React.PointerEvent) => {
    svgRef.current!.setPointerCapture(e.pointerId);
    if (readOnly || e.button === 1 || e.button === 2) {
      drag.current = { mode: 'pan', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty };
      return;
    }
    drag.current = { mode: 'bg', sx: e.clientX, sy: e.clientY, moved: false };
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.mode === 'move') {
      const p = toWorld(e.clientX, e.clientY);
      const nx = p.x + d.dx, ny = p.y + d.dy;
      if (!d.moved && Math.hypot(nx - d.startX, ny - d.startY) < 3) return;
      if (!d.moved) snapshot();
      d.moved = true;
      const m = valueRef.current;
      live({ ...m, states: m.states.map((s) => (s.id === d.id ? { ...s, x: Math.round(nx), y: Math.round(ny) } : s)) });
    } else if (d.mode === 'link') {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) d.moved = true;
      setLinkPt(toWorld(e.clientX, e.clientY));
    } else if (d.mode === 'bg') {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4) {
        // dragging on empty canvas pans the view
        drag.current = { mode: 'pan', sx: d.sx, sy: d.sy, tx: view.tx, ty: view.ty };
      }
    } else if (d.mode === 'pan') {
      setView((v) => ({ ...v, tx: d.tx + e.clientX - d.sx, ty: d.ty + e.clientY - d.sy }));
    }
  };

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.mode === 'link') {
      setLinkPt(null);
      const p = toWorld(e.clientX, e.clientY);
      const target = stateAt(p.x, p.y);
      // a plain click (no drag) just selects; a self-loop needs a little drag out and back
      if (target && (d.moved || target.id !== d.from)) openPicker(d.from, target.id);
    } else if (d.mode === 'bg') {
      if (picker || rename) {
        setPicker(null);
        setRename(null);
        return;
      }
      if (sel) {
        setSel(null);
        return;
      }
      const p = toWorld(e.clientX, e.clientY);
      addState(Math.round(p.x), Math.round(p.y));
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    setView((v) => {
      const k = Math.max(0.3, Math.min(2.5, v.k * factor));
      const f = k / v.k;
      return { k, tx: sx - (sx - v.tx) * f, ty: sy - (sy - v.ty) * f };
    });
  };

  // ---- keyboard ------------------------------------------------------------------------
  useEffect(() => {
    if (readOnly) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!wrapRef.current?.isConnected) return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (ctrl && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (sel) { e.preventDefault(); deleteSelection(); } }
      else if (e.key === 'Escape') { setSel(null); setPicker(null); setRename(null); setArrowPen(false); }
      else if (e.key.toLowerCase() === 'a' && !ctrl) setArrowPen((p) => !p);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- render helpers ---------------------------------------------------------------------
  const errorStates = useMemo(() => new Set((issues ?? []).filter((i) => i.level === 'error' && i.stateId).map((i) => i.stateId!)), [issues]);
  const errorEdges = useMemo(() => new Set((issues ?? []).filter((i) => i.level === 'error' && i.edgeId).map((i) => i.edgeId!)), [issues]);
  const activeStates = new Set(highlight?.active ?? []);
  const activeEdges = new Set(highlight?.edges ?? []);
  const byId = new Map(value.states.map((s) => [s.id, s]));
  const pairSet = new Set(value.edges.map((e) => `${e.from}>${e.to}`));
  const selState = sel?.type === 'state' ? byId.get(sel.id) : undefined;
  const selEdge = sel?.type === 'edge' ? value.edges.find((e) => e.id === sel.id) : undefined;
  const linkFrom = drag.current?.mode === 'link' ? byId.get(drag.current.from) : undefined;
  const edgeShapes = value.edges.flatMap((edge) => {
    const a = byId.get(edge.from), b = byId.get(edge.to);
    if (!a || !b) return [];
    const blocked = a.id !== b.id && blockedBy(a, b, value.states.filter((x) => x.id !== a.id && x.id !== b.id));
    const shape = a.id === b.id ? loopShape(a) : arrowShape(a, b, blocked || pairSet.has(`${b.id}>${a.id}`), blocked ? 2 * (R + 20) : 38);
    const isActive = activeEdges.has(edge.id);
    const cls = ['edge', isActive && 'active', sel?.id === edge.id && 'selected', errorEdges.has(edge.id) && 'has-error'].filter(Boolean).join(' ');
    return [{ edge, shape, cls, isActive }];
  });

  return (
    <div className="editor" ref={wrapRef} style={{ height }}>
      {!readOnly && (
        <div className="editor-toolbar">
          <span className={`kind-badge kind-${value.kind}`}>{value.kind}</span>
          <span className="muted small">Σ = {'{'}{value.alphabet.join(',')}{'}'}</span>
          <div className="spacer" />
          <button className={arrowPen ? 'tool on' : 'tool'} title="Arrow pen (A): every drag draws an arrow" onClick={() => setArrowPen((p) => !p)}>
            ↗ Arrow pen
          </button>
          <button className="tool" title="Undo (Ctrl+Z)" onClick={undo} disabled={!hist.current.past.length}>↶ Undo</button>
          <button className="tool" title="Redo (Ctrl+Y)" onClick={redo} disabled={!hist.current.future.length}>↷ Redo</button>
          <button className="tool" title="Tidy the drawing" onClick={() => { commit(autoLayout(valueRef.current)); setTimeout(fit, 0); }} disabled={!value.states.length}>
            ✨ Auto-layout
          </button>
          <button className="tool" title="Fit drawing to the window" onClick={fit}>⤢ Fit</button>
          <button className="tool danger" title="Delete selection (Del)" onClick={deleteSelection} disabled={!sel}>🗑 Delete</button>
        </div>
      )}
      <div className="editor-canvas">
        <svg
          ref={svgRef}
          className={`canvas ${arrowPen ? 'arrow-pen' : ''} ${readOnly ? 'readonly' : ''}`}
          onPointerDown={onBgDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onWheel={onWheel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <defs>
            <marker id="arrowhead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="arrowhead" />
            </marker>
            <marker id="arrowhead-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="arrowhead active" />
            </marker>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" className="grid-dot" />
            </pattern>
          </defs>
          <rect className="bg" x="0" y="0" width="100%" height="100%" />
          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
            <rect x={-4000} y={-4000} width={8000} height={8000} fill="url(#grid)" pointerEvents="none" />
            {edgeShapes.map(({ edge, shape, cls, isActive }) => (
              <g key={edge.id} className={cls} onPointerDown={(e) => onEdgeDown(e, edge)}>
                <path d={shape.d} className="edge-hit" />
                <path d={shape.d} className="edge-line" markerEnd={`url(#${isActive ? 'arrowhead-active' : 'arrowhead'})`} />
              </g>
            ))}
            {linkFrom && linkPt && (
              <line x1={linkFrom.x} y1={linkFrom.y} x2={linkPt.x} y2={linkPt.y} className="link-preview" markerEnd="url(#arrowhead)" />
            )}
            {value.states.map((s) => {
              const cls = ['state', s.accepting && 'accepting', activeStates.has(s.id) && 'active', sel?.id === s.id && 'selected', errorStates.has(s.id) && 'has-error']
                .filter(Boolean)
                .join(' ');
              const meaning = s.meaning.length > 28 ? s.meaning.slice(0, 27) + '…' : s.meaning;
              return (
                <g key={s.id} className={cls}>
                  {s.start && <line x1={s.x - R - 42} y1={s.y} x2={s.x - R - 2} y2={s.y} className="start-arrow" markerEnd="url(#arrowhead)" />}
                  <circle cx={s.x} cy={s.y} r={R} className="state-body" onPointerDown={(e) => onStateDown(e, s, false)} />
                  {s.accepting && <circle cx={s.x} cy={s.y} r={R - 5} className="state-inner" pointerEvents="none" />}
                  <text x={s.x} y={s.y} className={`state-name ${s.name.length > 5 ? 'long' : ''}`} textAnchor="middle" dominantBaseline="central" pointerEvents="none">
                    {s.name.length > 10 ? s.name.slice(0, 9) + '…' : s.name}
                  </text>
                  {!readOnly && <circle cx={s.x} cy={s.y} r={R} className="state-rim" onPointerDown={(e) => onStateDown(e, s, true)} />}
                  {meaning && (
                    <text x={s.x} y={s.y + R + 15} className="state-meaning" textAnchor="middle" pointerEvents="none">
                      {meaning}
                    </text>
                  )}
                </g>
              );
            })}
            {/* arrow labels on top of everything, so meaning notes never hide them */}
            {edgeShapes.map(({ edge, shape, cls }) => (
              <g key={'l' + edge.id} className={cls} onPointerDown={(e) => onEdgeDown(e, edge)}>
                {pen.lines ? (
                  <text x={shape.label.x} y={shape.label.y - ((pen.lines(edge.labels).length - 1) * 14) / 2} className="edge-label" textAnchor="middle" dominantBaseline="middle">
                    {pen.lines(edge.labels).map((line, i) => (
                      <tspan key={i} x={shape.label.x} dy={i ? 14 : 0}>{line}</tspan>
                    ))}
                  </text>
                ) : (
                  <text x={shape.label.x} y={shape.label.y} className="edge-label" textAnchor="middle" dominantBaseline="middle">
                    {pen.format(edge.labels)}
                  </text>
                )}
              </g>
            ))}
          </g>
        </svg>

        {!readOnly && value.states.length === 0 && (
          <div className="canvas-empty">
            <div className="big">👆 Click anywhere to add a state</div>
            <div className="muted">Drag from a state's edge (or Shift-drag) to draw an arrow.</div>
          </div>
        )}

        {picker && (
          <div className="popover" style={{ left: picker.sx, top: picker.sy }} onPointerDown={(e) => e.stopPropagation()}>
            <div className="popover-title">
              Arrow {byId.get(picker.from)?.name} → {byId.get(picker.to)?.name}
            </div>
            <div className="chips">
              {pen.quickPicks(value.alphabet).map((sym) => (
                <button key={sym} className={pen.parse(picker.text).includes(sym) ? 'chip on' : 'chip'} onClick={() => togglePick(sym)}>
                  {sym}
                </button>
              ))}
            </div>
            <input
              autoFocus
              value={picker.text}
              placeholder={pen.placeholder}
              onChange={(e) => setPicker({ ...picker, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyPicker(picker);
                if (e.key === 'Escape') setPicker(null);
              }}
            />
            <div className="muted small">{pen.syntaxHelp}</div>
            <div className="row">
              <button className="primary" onClick={() => applyPicker(picker)}>OK</button>
              <button onClick={() => setPicker(null)}>Cancel</button>
              {picker.edgeId && (
                <button className="danger" onClick={() => applyPicker({ ...picker, text: '' })}>Delete arrow</button>
              )}
            </div>
          </div>
        )}

        {rename && byId.get(rename.id) && (() => {
          const s = byId.get(rename.id)!;
          const sp = toScreen(s.x, s.y);
          const done = () => {
            const name = rename.text.trim();
            if (name && name !== s.name) patchState(s.id, { name });
            setRename(null);
          };
          return (
            <input
              className="rename-input"
              style={{ left: sp.x, top: sp.y }}
              autoFocus
              value={rename.text}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setRename({ ...rename, text: e.target.value })}
              onBlur={done}
              onKeyDown={(e) => {
                if (e.key === 'Enter') done();
                if (e.key === 'Escape') setRename(null);
              }}
            />
          );
        })()}

        {!readOnly && selState && (
          <div className="inspector" onPointerDown={(e) => e.stopPropagation()}>
            <div className="inspector-title">State</div>
            <label>
              Name
              <input value={selState.name} onFocus={snapshot} onChange={(e) => patchState(selState.id, { name: e.target.value }, true)} />
            </label>
            <label>
              What does this state remember? 🧠
              <input
                autoFocus={focusMeaning === selState.id}
                key={selState.id}
                value={selState.meaning}
                placeholder="e.g. even number of 1s so far"
                onFocus={() => { snapshot(); setFocusMeaning(null); }}
                onChange={(e) => patchState(selState.id, { meaning: e.target.value }, true)}
              />
            </label>
            <div className="row">
              <label className="check">
                <input type="checkbox" checked={selState.start} onChange={(e) => patchState(selState.id, { start: e.target.checked })} /> Start
              </label>
              <label className="check">
                <input type="checkbox" checked={selState.accepting} onChange={(e) => patchState(selState.id, { accepting: e.target.checked })} /> Accepting
              </label>
            </div>
          </div>
        )}
        {!readOnly && selEdge && !picker && (
          <div className="inspector" onPointerDown={(e) => e.stopPropagation()}>
            <div className="inspector-title">Arrow {byId.get(selEdge.from)?.name} → {byId.get(selEdge.to)?.name}</div>
            <div className="mono">{pen.format(selEdge.labels)}</div>
            <div className="row">
              <button onClick={() => openPicker(selEdge.from, selEdge.to)}>Edit symbols</button>
              <button className="danger" onClick={deleteSelection}>Delete</button>
            </div>
          </div>
        )}
      </div>
      {!readOnly && (
        <div className="editor-help muted small">
          Click: add state · Drag: move · Drag from the rim, Shift-drag or Arrow pen: draw arrow (self-loop: drag out and back in) · Double-click: rename or edit · Del: delete · Ctrl+Z/Y · Wheel: zoom · Drag empty space: pan
        </div>
      )}
    </div>
  );
}
