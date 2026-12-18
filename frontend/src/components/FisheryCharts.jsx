import { useEffect, useRef, useState } from 'react';

const BG = '#0b1220';
const GRID = 'rgba(71,85,105,0.16)';
const AXIS = '#5a677a';
const LABEL = '#94a3b8';
const TEXT = '#cbd5e1';

const STOPS = [
  [0, [29, 78, 216]],
  [0.25, [56, 189, 248]],
  [0.5, [52, 211, 153]],
  [0.75, [251, 191, 36]],
  [1, [239, 68, 68]],
];

function tempColor(t, vmin, vmax) {
  if (t == null) return 'rgba(71,85,105,0.18)';
  const k = Math.min(1, Math.max(0, (t - vmin) / (vmax - vmin || 1)));
  let lo = STOPS[0];
  let hi = STOPS[STOPS.length - 1];
  for (let i = 0; i < STOPS.length - 1; i++) {
    if (k >= STOPS[i][0] && k <= STOPS[i + 1][0]) {
      lo = STOPS[i];
      hi = STOPS[i + 1];
      break;
    }
  }
  const t2 = (k - lo[0]) / (hi[0] - lo[0] || 1);
  const c = lo[1].map((v, i) => Math.round(v + (hi[1][i] - v) * t2));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function useResizeKey(containerRef) {
  const [key, setKey] = useState(0);
  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => setKey((k) => k + 1));
    ro.observe(c);
    return () => ro.disconnect();
  }, []);
  return key;
}

// 逐月海温柱状图（12 根竖条）
function MonthlyBar({ monthly, months, unit, vmin, vmax }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const resizeKey = useResizeKey(containerRef);
  const H = 130;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    const W = rect.width;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    const left = 30;
    const right = 8;
    const top = 8;
    const bottom = 22;
    const pw = W - left - right;
    const ph = H - top - bottom;
    if (pw <= 0) return;

    const yf = (v) => top + ph - ((v - vmin) / (vmax - vmin || 1)) * ph;

    ctx.strokeStyle = GRID;
    ctx.lineWidth = 0.5;
    const vStep = (vmax - vmin) > 20 ? 10 : 5;
    for (let g = Math.ceil(vmin / vStep) * vStep; g <= vmax; g += vStep) {
      const y = yf(g);
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + pw, y); ctx.stroke();
    }

    const n = (monthly || []).length;
    const slot = pw / n;
    const barW = Math.max(4, slot * 0.62);
    monthly.forEach((v, i) => {
      if (v == null) return;
      const x = left + i * slot + (slot - barW) / 2;
      const yTop = yf(v);
      ctx.fillStyle = tempColor(v, vmin, vmax);
      ctx.fillRect(x, yTop, barW, top + ph - yTop);
    });

    ctx.fillStyle = LABEL;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'right';
    for (let g = Math.ceil(vmin / vStep) * vStep; g <= vmax; g += vStep) {
      ctx.fillText(`${g}`, left - 4, yf(g) + 3);
    }
    ctx.textAlign = 'center';
    months.forEach((m, i) => {
      const x = left + i * slot + slot / 2;
      ctx.fillText(m, x, top + ph + 12);
    });
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`逐月表层海温 (${unit})`, left + pw / 2, H - 3);
  }, [monthly, months, unit, vmin, vmax, resizeKey]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: H }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  );
}

// 局地海温场热力图（北在上）
function LocalHeatmap({ values, unit, vmin, vmax }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const resizeKey = useResizeKey(containerRef);
  const H = 150;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    const W = rect.width;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    // values: 行 0 = 南，行末 = 北 → 反转使北在上
    const grid = [...(values || [])].reverse();
    const rows = grid.length;
    const cols = rows ? grid[0].length : 0;
    if (!rows || !cols) {
      ctx.fillStyle = LABEL;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('无数据', W / 2, H / 2);
      return;
    }

    const top = 6;
    const bottom = 18;
    const ph = H - top - bottom;
    const cell = Math.min(W / cols, ph / rows);
    const ox = (W - cell * cols) / 2;
    const oy = top + (ph - cell * rows) / 2;
    const gap = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = grid[r][c];
        ctx.fillStyle = tempColor(v, vmin, vmax);
        ctx.fillRect(ox + c * cell + gap / 2, oy + r * cell + gap / 2, cell - gap, cell - gap);
      }
    }

    // 中心点标记
    const cy = Math.floor(rows / 2);
    const cx = Math.floor(cols / 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + cx * cell + 1, oy + cy * cell + 1, cell - 2, cell - 2);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`局地表层海温 (${unit})`, W / 2, H - 4);
  }, [values, unit, vmin, vmax, resizeKey]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: H }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  );
}

export default function FisheryCharts({ profile }) {
  if (!profile) return null;

  const monthly = profile.monthly_temp || [];
  const months = profile.months || [];
  const localValues = profile.local?.values || [];
  const unit = profile.unit || '°C';

  const all = monthly.filter((v) => v != null).concat(localValues.flat().filter((v) => v != null));
  const vmin = all.length ? Math.floor(Math.min(...all)) : 8;
  const vmax = all.length ? Math.ceil(Math.max(...all)) : 30;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <MonthlyBar monthly={monthly} months={months} unit={unit} vmin={vmin} vmax={vmax} />
      <LocalHeatmap values={localValues} unit={unit} vmin={vmin} vmax={vmax} />
    </div>
  );
}
