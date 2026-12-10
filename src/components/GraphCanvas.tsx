// An SVG canvas for undirected graphs: pick vertices, color them, walk along edges, or draw edges.
import { useRef, useState } from 'react';
import { Graph, edgeKey } from '../lib/graph';

export const COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2', '#ff922b'];

interface Props {
  graph: Graph;
  height?: number;
  /** picked vertices (clique, cover, ...) */
  picked?: string[];
  colors?: Record<string, number>;
  /** a walk: consecutive vertices, drawn as numbered edges */
  walk?: string[];
  badVertices?: string[];
  badEdges?: [string, string][];
  /** edges drawn dashed (e.g. expected but missing) */
  ghostEdges?: [string, string][];
  onVertexClick?: (id: string) => void;
  /** link mode: click two vertices to toggle the edge between them */
  onLink?: (a: string, b: string) => void;
  /** edit mode: click empty space to add a vertex; drag vertices */
  onAddVertex?: (x: number, y: number) => void;
  onMoveVertex?: (id: string, x: number, y: number) => void;
  onEdgeClick?: (a: string, b: string) => void;
}

export default function GraphCanvas(p: Props) {
  const { graph } = p;
  const svg = useRef<SVGSVGElement>(null);
  const [first, setFirst] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; moved: boolean } | null>(null);
  const pos = new Map(graph.vertices.map((v) => [v.id, v]));
  const xs = graph.vertices.map((v) => v.x);
  const ys = graph.vertices.map((v) => v.y);
  const pad = 50;
  const minX = Math.min(0, ...xs) - pad;
  const minY = Math.min(0, ...ys) - pad;
  const w = Math.max(640, ...xs.map((x) => x + pad)) - minX;
  const h = Math.max(480, ...ys.map((y) => y + pad)) - minY;
  const bad = new Set(p.badVertices ?? []);
  const badE = new Set((p.badEdges ?? []).map(([a, b]) => edgeKey(a, b)));
  const picked = new Set(p.picked ?? []);
  const walkSteps = new Map<string, number[]>();
  (p.walk ?? []).forEach((v, i, all) => {
    if (i + 1 < all.length) {
      const k = edgeKey(v, all[i + 1]);
      walkSteps.set(k, [...(walkSteps.get(k) ?? []), i + 1]);
    }
  });

  const toSvg = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const scale = Math.max(w / r.width, h / r.height);
    const offX = (r.width * scale - w) / 2;
    const offY = (r.height * scale - h) / 2;
    return { x: Math.round((e.clientX - r.left) * scale - offX + minX), y: Math.round((e.clientY - r.top) * scale - offY + minY) };
  };

  const clickVertex = (id: string) => {
    if (p.onLink) {
      if (first === null) setFirst(id);
      else {
        if (first !== id) p.onLink(first, id);
        setFirst(null);
      }
      return;
    }
    p.onVertexClick?.(id);
  };

  return (
    <svg
      ref={svg}
      className="graph-canvas"
      viewBox={`${minX} ${minY} ${w} ${h}`}
      style={{ height: p.height ?? 460 }}
      onPointerDown={(e) => {
        if (e.target === svg.current && p.onAddVertex) {
          const { x, y } = toSvg(e);
          p.onAddVertex(x, y);
        }
        if (e.target === svg.current) setFirst(null);
      }}
      onPointerMove={(e) => {
        if (!drag || !p.onMoveVertex) return;
        const { x, y } = toSvg(e);
        p.onMoveVertex(drag.id, x, y);
        if (!drag.moved) setDrag({ ...drag, moved: true });
      }}
      onPointerUp={() => {
        if (drag && !drag.moved) clickVertex(drag.id);
        setDrag(null);
      }}
    >
      {(p.ghostEdges ?? []).map(([a, b]) => {
        const A = pos.get(a), B = pos.get(b);
        return A && B ? <line key={`g${edgeKey(a, b)}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="g-edge ghost" /> : null;
      })}
      {graph.edges.map(([a, b]) => {
        const A = pos.get(a), B = pos.get(b);
        if (!A || !B) return null;
        const k = edgeKey(a, b);
        const steps = walkSteps.get(k);
        return (
          <g key={k} onPointerDown={(e) => { if (p.onEdgeClick) { e.stopPropagation(); p.onEdgeClick(a, b); } }}>
            <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className={`g-edge ${badE.has(k) ? 'bad' : ''} ${steps ? 'walked' : ''} ${picked.has(a) && picked.has(b) ? 'inside' : ''}`} />
            <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="g-edge-hit" />
            {steps && (
              <text x={(A.x + B.x) / 2} y={(A.y + B.y) / 2 - 6} className="g-step" textAnchor="middle">{steps.join(',')}</text>
            )}
          </g>
        );
      })}
      {graph.vertices.map((v) => {
        const c = p.colors?.[v.id];
        return (
          <g
            key={v.id}
            className={`g-vertex ${picked.has(v.id) ? 'picked' : ''} ${bad.has(v.id) ? 'bad' : ''} ${first === v.id ? 'first' : ''} ${p.walk?.[p.walk.length - 1] === v.id ? 'here' : ''}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (p.onMoveVertex) setDrag({ id: v.id, moved: false });
              else clickVertex(v.id);
            }}
          >
            <circle cx={v.x} cy={v.y} r={24} style={c !== undefined ? { fill: COLORS[c % COLORS.length] } : undefined} />
            <text x={v.x} y={v.y} textAnchor="middle" dominantBaseline="central" className={c !== undefined ? 'on-color' : ''}>{v.label ?? v.id}</text>
          </g>
        );
      })}
    </svg>
  );
}
