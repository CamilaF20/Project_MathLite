import { useRef, useState, useEffect, useCallback } from "react";

// ─── LAYOUT ENGINE ────────────────────────────────────────────────────────────
// Each node: { id, label, detail, children[], x, y, w, h }

const NODE_W = 120;
const NODE_H = 44;
const H_GAP  = 20;   // horizontal gap between siblings
const V_GAP  = 56;   // vertical gap between levels

let _idSeq = 0;
function nextId() { return ++_idSeq; }

function buildTree(node) {
  if (!node) return null;
  _idSeq = 0;
  return _buildNode(node);
}

function _buildNode(node) {
  if (!node) return null;

  let label = node.type || "?";
  let detail = "";

  switch (node.type) {
    case "BinOp":
    case "UnaryOp":    detail = node.op || ""; break;
    case "Ident":      detail = node.name || ""; break;
    case "VarDecl":    label = "VarDecl"; detail = node.name || ""; break;
    case "FuncDecl":   label = "FuncDecl"; detail = node.name + "(" + (node.params||[]).join(", ") + ")"; break;
    case "Call":       detail = node.callee?.name || ""; break;
    case "Number":     detail = String(node.value); break;
    case "String":     detail = `"${node.value}"`; break;
    case "Bool":       detail = String(node.value); break;
    default: break;
  }

  // Truncate detail if too long
  if (detail.length > 13) detail = detail.slice(0, 12) + "…";

  const children = [];

  switch (node.type) {
    case "Program":
    case "Block":
      (node.body || []).forEach(c => { const n = _buildNode(c); if (n) children.push(n); });
      break;
    case "VarDecl":
      if (node.value) { const n = _buildNode(node.value); if (n) children.push(n); }
      break;
    case "FuncDecl":
      if (node.body) { const n = _buildNode(node.body); if (n) { n._edgeLabel = "body"; children.push(n); } }
      break;
    case "If":
      if (node.condition) { const n = _buildNode(node.condition); if (n) { n._edgeLabel = "cond"; children.push(n); } }
      if (node.then)      { const n = _buildNode(node.then);      if (n) { n._edgeLabel = "then"; children.push(n); } }
      if (node.else)      { const n = _buildNode(node.else);      if (n) { n._edgeLabel = "else"; children.push(n); } }
      break;
    case "While":
      if (node.condition) { const n = _buildNode(node.condition); if (n) { n._edgeLabel = "cond"; children.push(n); } }
      if (node.body)      { const n = _buildNode(node.body);      if (n) { n._edgeLabel = "body"; children.push(n); } }
      break;
    case "BinOp":
      if (node.left)  { const n = _buildNode(node.left);  if (n) { n._edgeLabel = "L"; children.push(n); } }
      if (node.right) { const n = _buildNode(node.right); if (n) { n._edgeLabel = "R"; children.push(n); } }
      break;
    case "UnaryOp":
      if (node.operand) { const n = _buildNode(node.operand); if (n) children.push(n); }
      break;
    case "Return":
    case "Print":
      if (node.value) { const n = _buildNode(node.value); if (n) children.push(n); }
      break;
    case "Call":
      (node.args || []).forEach((a, i) => {
        const n = _buildNode(a);
        if (n) { n._edgeLabel = `a${i+1}`; children.push(n); }
      });
      break;
  }

  return { id: nextId(), label, detail, children, _edgeLabel: "" };
}

// Compute subtree width for layout
function subtreeWidth(node) {
  if (!node.children.length) return NODE_W;
  const childrenW = node.children.reduce((s, c) => s + subtreeWidth(c), 0)
    + H_GAP * (node.children.length - 1);
  return Math.max(NODE_W, childrenW);
}

// Assign x,y positions
function layoutTree(node, x = 0, y = 0) {
  node.y = y;
  if (!node.children.length) {
    node.x = x;
    node.subtreeW = NODE_W;
    return;
  }
  const sw = subtreeWidth(node);
  node.subtreeW = sw;
  node.x = x + (sw - NODE_W) / 2;

  let cx = x;
  for (const child of node.children) {
    const csw = subtreeWidth(child);
    layoutTree(child, cx, y + NODE_H + V_GAP);
    cx += csw + H_GAP;
  }
}

// Collect all nodes into flat list
function flatten(node, arr = []) {
  arr.push(node);
  (node.children || []).forEach(c => flatten(c, arr));
  return arr;
}

// Compute bounding box
function bounds(nodes) {
  let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x + NODE_W);
    maxY = Math.max(maxY, n.y + NODE_H);
  }
  return { minX, maxX, maxY };
}

// ─── NODE STYLE ───────────────────────────────────────────────────────────────
// Two visual tiers only:
//   "structure"  — Program, FuncDecl, VarDecl, Block         → solid fill, white text
//   "control"    — If, While, Return, Print                  → tinted bg, dark text
//   "expression" — BinOp, UnaryOp, Call                      → outlined, medium text
//   "leaf"       — Number, String, Bool, Ident               → minimal border

const STYLES = {
  Program:  { tier: "structure", fill: "#1e293b", text: "#f8fafc", sub: "#94a3b8", stroke: "#1e293b" },
  FuncDecl: { tier: "structure", fill: "#1e3a5f", text: "#f0f9ff", sub: "#7dd3fc", stroke: "#1e3a5f" },
  VarDecl:  { tier: "structure", fill: "#14532d", text: "#f0fdf4", sub: "#86efac", stroke: "#14532d" },
  Block:    { tier: "control",   fill: "#f8fafc", text: "#334155", sub: "#94a3b8", stroke: "#94a3b8" },
  If:       { tier: "control",   fill: "#fef3c7", text: "#78350f", sub: "#b45309", stroke: "#d97706" },
  While:    { tier: "control",   fill: "#fce7f3", text: "#831843", sub: "#9d174d", stroke: "#db2777" },
  Return:   { tier: "control",   fill: "#ede9fe", text: "#4c1d95", sub: "#7c3aed", stroke: "#7c3aed" },
  Print:    { tier: "control",   fill: "#ecfdf5", text: "#065f46", sub: "#059669", stroke: "#059669" },
  BinOp:    { tier: "expr",      fill: "#f8fafc", text: "#1e293b", sub: "#475569", stroke: "#475569" },
  UnaryOp:  { tier: "expr",      fill: "#f8fafc", text: "#1e293b", sub: "#475569", stroke: "#64748b" },
  Call:     { tier: "expr",      fill: "#eff6ff", text: "#1e40af", sub: "#3b82f6", stroke: "#93c5fd" },
  Ident:    { tier: "leaf",      fill: "#fff",    text: "#374151", sub: "#6b7280", stroke: "#d1d5db" },
  Number:   { tier: "leaf",      fill: "#fff",    text: "#374151", sub: "#059669", stroke: "#d1d5db" },
  String:   { tier: "leaf",      fill: "#fff",    text: "#374151", sub: "#7c3aed", stroke: "#d1d5db" },
  Bool:     { tier: "leaf",      fill: "#fff",    text: "#374151", sub: "#dc2626", stroke: "#d1d5db" },
};
const DEFAULT_STYLE = { fill: "#f1f5f9", text: "#334155", sub: "#64748b", stroke: "#94a3b8" };

// ─── COMPONENT ────────────────────────────────────────────────────────────────
export default function ASTViewer({ ast }) {
  const svgRef    = useRef(null);
  const [zoom, setZoom]        = useState(1);
  const [pan, setPan]          = useState({ x: 0, y: 20 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(null);

  // Recompute layout whenever ast changes
  const treeData = ast ? buildTree(ast) : null;
  if (treeData) layoutTree(treeData, 0, 0);
  const allNodes = treeData ? flatten(treeData) : [];
  const bb = allNodes.length ? bounds(allNodes) : { minX: 0, maxX: 400, maxY: 200 };
  const treeW = bb.maxX - bb.minX;
  const treeH = bb.maxY;

  // Center on first render / ast change
  useEffect(() => {
    if (!svgRef.current || !treeData) return;
    const { width } = svgRef.current.getBoundingClientRect();
    const initZoom = Math.min(1, (width - 60) / Math.max(treeW, 1));
    setZoom(initZoom);
    setPan({ x: (width - treeW * initZoom) / 2 - bb.minX * initZoom, y: 24 });
  }, [ast]);

  // Pan handlers
  const onMouseDown = useCallback(e => {
    if (e.button !== 0) return;
    setDragging(true);
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  }, [pan]);

  const onMouseMove = useCallback(e => {
    if (!dragging) return;
    setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  }, [dragging]);

  const onMouseUp = useCallback(() => setDragging(false), []);

  const onWheel = useCallback(e => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom(z => Math.min(3, Math.max(0.15, z * factor)));
  }, []);

  if (!ast) {
    return (
      <div style={{
        height: "100%", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 10,
        color: "#94a3b8", fontFamily: "'Inter', sans-serif"
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="12" cy="4" r="2.5"/>
          <line x1="12" y1="6.5" x2="12" y2="11"/>
          <circle cx="5" cy="19" r="2.5"/>
          <circle cx="19" cy="19" r="2.5"/>
          <line x1="12" y1="11" x2="5" y2="16.5"/>
          <line x1="12" y1="11" x2="19" y2="16.5"/>
        </svg>
        <span style={{ fontSize: 13 }}>Sin AST — verifica errores sintacticos</span>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#f8fafc", overflow: "hidden" }}>
      {/* Controls */}
      <div style={{
        position: "absolute", top: 10, right: 10, zIndex: 10,
        display: "flex", flexDirection: "column", gap: 4
      }}>
        {[
          { lbl: "+", fn: () => setZoom(z => Math.min(3, z * 1.2)) },
          { lbl: "−", fn: () => setZoom(z => Math.max(0.15, z * 0.8)) },
          { lbl: "⊙", fn: () => {
            if (!svgRef.current) return;
            const { width } = svgRef.current.getBoundingClientRect();
            const z2 = Math.min(1, (width - 60) / Math.max(treeW, 1));
            setZoom(z2);
            setPan({ x: (width - treeW * z2) / 2 - bb.minX * z2, y: 24 });
          }},
        ].map(({ lbl, fn }) => (
          <button key={lbl} onClick={fn} style={{
            width: 28, height: 28, background: "#fff", border: "1px solid #e2e8f0",
            borderRadius: 5, cursor: "pointer", fontSize: 14, color: "#475569",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 1px 2px rgba(0,0,0,.06)", fontFamily: "'Inter',sans-serif"
          }}>{lbl}</button>
        ))}
      </div>

      {/* Canvas */}
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        style={{ cursor: dragging ? "grabbing" : "grab", display: "block" }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
      >
        <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
          {/* Edges first (behind nodes) */}
          {allNodes.flatMap(node =>
            (node.children || []).map(child => {
              const px = node.x + NODE_W / 2;
              const py = node.y + NODE_H;
              const cx2 = child.x + NODE_W / 2;
              const cy2 = child.y;
              const mx  = px;
              const my  = (py + cy2) / 2;
              return (
                <g key={`e-${node.id}-${child.id}`}>
                  <path
                    d={`M${px},${py} C${mx},${py+10} ${cx2},${cy2-10} ${cx2},${cy2}`}
                    fill="none" stroke="#cbd5e1" strokeWidth={1}
                  />
                  {child._edgeLabel && (
                    <text
                      x={(px + cx2) / 2 + 4}
                      y={my}
                      textAnchor="start"
                      fontSize={9}
                      fill="#94a3b8"
                      fontFamily="'JetBrains Mono', monospace"
                    >{child._edgeLabel}</text>
                  )}
                </g>
              );
            })
          )}

          {/* Nodes */}
          {allNodes.map(node => {
            const s = STYLES[node.label] || DEFAULT_STYLE;
            const nx = node.x;
            const ny = node.y;
            const hasDetail = !!node.detail;
            return (
              <g key={node.id}>
                <rect
                  x={nx} y={ny}
                  width={NODE_W} height={NODE_H}
                  rx={5}
                  fill={s.fill}
                  stroke={s.stroke}
                  strokeWidth={1}
                />
                {/* Label */}
                <text
                  x={nx + NODE_W / 2}
                  y={ny + (hasDetail ? 14 : 22)}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight="600"
                  fill={s.text}
                  fontFamily="'Inter', sans-serif"
                  letterSpacing="0.3"
                >{node.label}</text>
                {/* Detail */}
                {hasDetail && (
                  <text
                    x={nx + NODE_W / 2}
                    y={ny + 30}
                    textAnchor="middle"
                    fontSize={11}
                    fill={s.sub}
                    fontFamily="'JetBrains Mono', monospace"
                  >{node.detail}</text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Legend */}
      <div style={{
        position: "absolute", bottom: 10, left: 10,
        background: "rgba(255,255,255,0.95)", border: "1px solid #e2e8f0",
        borderRadius: 6, padding: "6px 10px",
        display: "flex", gap: 12, alignItems: "center",
        boxShadow: "0 1px 3px rgba(0,0,0,.05)"
      }}>
        {[
          { fill: "#1e293b", stroke: "#1e293b", label: "Structure" },
          { fill: "#fef3c7", stroke: "#d97706", label: "Control"   },
          { fill: "#eff6ff", stroke: "#93c5fd", label: "Expr/Call" },
          { fill: "#fff",    stroke: "#d1d5db", label: "Literal"   },
        ].map(({ fill, stroke, label }) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <svg width="12" height="10"><rect x=".5" y=".5" width="11" height="9" rx="2" fill={fill} stroke={stroke} strokeWidth="1"/></svg>
            <span style={{ fontSize: 10, color: "#64748b", fontFamily: "'Inter',sans-serif" }}>{label}</span>
          </div>
        ))}
        <span style={{ fontSize: 10, color: "#94a3b8", fontFamily: "'Inter',sans-serif", marginLeft: 4 }}>
          Scroll para zoom · Drag para mover
        </span>
      </div>
    </div>
  );
}
