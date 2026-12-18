import { useEffect, useRef, useState } from 'react';

const VAR_META = {
  oxygen: { label: '溶解氧 DO', unit: 'μmol/kg', color: '#38bdf8' },
  chlorophyll: { label: '叶绿素 a', unit: 'mg/m³', color: '#4ade80' },
};

const BG = '#0b1220';
const GRID = 'rgba(71,85,105,0.16)';
const AXIS = '#5a677a';
const LABEL = '#94a3b8';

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

// 垂直剖面：x=值，y=深度（0 在上，越深越下）
function ProfileCanvas({ data, unit, color, goldenBand }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const resizeKey = useResizeKey(containerRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    const pts = (data?.depths || []).map((d, i) => ({ d, v: data?.values?.[i] })).filter((p) => p.v != null);
    if (!pts.length) {
      ctx.fillStyle = LABEL;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('无数据', W / 2, H / 2);
      return;
    }

    const left = 46;
    const right = 14;
    const top = 12;
    const bottom = 30;
    const pw = W - left - right;
    const ph = H - top - bottom;
    if (pw <= 0 || ph <= 0) return;

    const values = pts.map((p) => p.v);
    let vmin = Math.min(...values);
    let vmax = Math.max(...values);
    const pad = (vmax - vmin) * 0.08 || Math.abs(vmax) * 0.05 || 1;
    vmin -= pad;
    vmax += pad;
    const maxDepth = Math.max(...pts.map((p) => p.d));

    const xf = (v) => left + ((v - vmin) / (vmax - vmin)) * pw;
    const yf = (d) => top + (d / maxDepth) * ph;

    // grid
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 0.5;
    const vStep = (vmax - vmin) > 200 ? 50 : (vmax - vmin) > 50 ? 20 : (vmax - vmin) > 10 ? 5 : 1;
    for (let g = Math.ceil(vmin / vStep) * vStep; g <= vmax; g += vStep) {
      const x = xf(g);
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + ph); ctx.stroke();
    }
    const dStep = maxDepth <= 100 ? 25 : 50;
    for (let g = 0; g <= maxDepth; g += dStep) {
      const y = yf(g);
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + pw, y); ctx.stroke();
    }

    // 黄金养殖层高亮带
    if (goldenBand && goldenBand.top != null && goldenBand.bottom != null) {
      const yTop = yf(Math.min(goldenBand.top, maxDepth));
      const yBot = yf(Math.min(goldenBand.bottom, maxDepth));
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.fillRect(left, yTop, pw, Math.max(yBot - yTop, 1));
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(left, yTop); ctx.lineTo(left + pw, yTop);
      ctx.moveTo(left, yBot); ctx.lineTo(left + pw, yBot);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // fill + line
    const grad = ctx.createLinearGradient(0, top, 0, top + ph);
    grad.addColorStop(0, color + '40');
    grad.addColorStop(1, color + '05');
    ctx.fillStyle = grad;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = xf(p.v); const y = yf(p.d);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.lineTo(xf(pts[pts.length - 1].v), top + ph);
    ctx.lineTo(xf(pts[0].v), top + ph);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = xf(p.v); const y = yf(p.d);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // axes + labels
    ctx.strokeStyle = AXIS;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, top + ph); ctx.lineTo(left + pw, top + ph); ctx.stroke();

    ctx.fillStyle = LABEL;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    for (let g = Math.ceil(vmin / vStep) * vStep; g <= vmax; g += vStep) {
      const x = xf(g);
      ctx.fillText(g.toFixed(vStep < 1 ? 1 : 0), x, top + ph + 12);
    }
    ctx.textAlign = 'right';
    for (let g = 0; g <= maxDepth; g += dStep) {
      const y = yf(g);
      ctx.fillText(`${g}`, left - 4, y + 3);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.fillText(`${unit}`, left + pw / 2, top + ph + 26);
    ctx.save();
    ctx.translate(12, top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('深度 (m)', 0, 0);
    ctx.restore();
  }, [data, unit, color, resizeKey, goldenBand]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: 220, position: 'relative' }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  );
}

// 时间曲线：x=时间，y=值
function TimeseriesCanvas({ data, unit, color }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const resizeKey = useResizeKey(containerRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    const values = data?.values || [];
    const pts = values.map((v, i) => ({ i, v })).filter((p) => p.v != null);
    if (!pts.length) {
      ctx.fillStyle = LABEL;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('无数据', W / 2, H / 2);
      return;
    }

    const left = 46;
    const right = 14;
    const top = 12;
    const bottom = 30;
    const pw = W - left - right;
    const ph = H - top - bottom;
    if (pw <= 0 || ph <= 0) return;

    const n = values.length;
    let vmin = Math.min(...pts.map((p) => p.v));
    let vmax = Math.max(...pts.map((p) => p.v));
    const pad = (vmax - vmin) * 0.08 || Math.abs(vmax) * 0.05 || 1;
    vmin -= pad;
    vmax += pad;

    const xf = (i) => left + (i / Math.max(n - 1, 1)) * pw;
    const yf = (v) => top + ph - ((v - vmin) / (vmax - vmin)) * ph;

    // grid
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 0.5;
    const vStep = (vmax - vmin) > 200 ? 50 : (vmax - vmin) > 50 ? 20 : (vmax - vmin) > 10 ? 5 : 1;
    for (let g = Math.ceil(vmin / vStep) * vStep; g <= vmax; g += vStep) {
      const y = yf(g);
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + pw, y); ctx.stroke();
    }

    // fill + line
    const grad = ctx.createLinearGradient(0, top, 0, top + ph);
    grad.addColorStop(0, color + '40');
    grad.addColorStop(1, color + '05');
    ctx.fillStyle = grad;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = xf(p.i); const y = yf(p.v);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.lineTo(xf(pts[pts.length - 1].i), top + ph);
    ctx.lineTo(xf(pts[0].i), top + ph);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = xf(p.i); const y = yf(p.v);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // axes + labels
    ctx.strokeStyle = AXIS;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, top + ph); ctx.lineTo(left + pw, top + ph); ctx.stroke();

    ctx.fillStyle = LABEL;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'right';
    for (let g = Math.ceil(vmin / vStep) * vStep; g <= vmax; g += vStep) {
      ctx.fillText(g.toFixed(vStep < 1 ? 1 : 0), left - 4, yf(g) + 3);
    }
    // month ticks
    ctx.textAlign = 'center';
    const months = ['1月', '3月', '5月', '7月', '9月', '11月'];
    months.forEach((m, idx) => {
      const i = Math.round((idx / (months.length - 1)) * (n - 1));
      ctx.fillText(m, xf(i), top + ph + 12);
    });
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(unit, left + pw / 2, top + ph + 26);
  }, [data, unit, color, resizeKey]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: 190, position: 'relative' }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  );
}

const panelStyle = {
  position: 'fixed',
  right: 20,
  top: 96,
  width: 430,
  background: 'rgba(38, 37, 35, 0.96)',
  color: '#F0F0F0',
  borderRadius: 10,
  border: '1px solid rgba(218,217,215,0.16)',
  zIndex: 2000,
  boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  fontFamily: "'Inter', 'Segoe UI', sans-serif",
};

export default function FisheryProfilePanel({
  fishery,
  variable,
  setVariable,
  vertical,
  timeseries,
  golden,
  loading,
  error,
  onClose,
}) {
  if (!fishery) return null;
  const meta = VAR_META[variable] || VAR_META.oxygen;
  const goldenBand = golden?.golden || null;

  return (
    <div style={panelStyle}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(218,217,215,0.12)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: fishery.color, flexShrink: 0 }} />
          <span style={{ fontWeight: 700, fontSize: 15 }}>{fishery.name}</span>
          <button
            onClick={onClose}
            style={{
              marginLeft: 'auto', background: 'none', border: 'none', color: '#C3C2BE',
              fontSize: 18, cursor: 'pointer', lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)', marginTop: 4 }}>
          {fishery.lat.toFixed(2)}°N {fishery.lon.toFixed(2)}°E · {fishery.type} · {fishery.species}
        </div>

        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
          {['oxygen', 'chlorophyll'].map((v) => (
            <button
              key={v}
              onClick={() => setVariable(v)}
              style={{
                flex: 1, padding: '5px 0', borderRadius: 6, fontWeight: 600, fontSize: 12, cursor: 'pointer',
                border: variable === v ? 'none' : '1px solid rgba(218,217,215,0.14)',
                background: variable === v ? VAR_META[v].color : 'rgba(49,48,46,0.6)',
                color: variable === v ? '#1a1918' : '#C3C2BE',
              }}
            >
              {VAR_META[v].label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '8px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#C3C2BE' }}>
          垂直剖面（{meta.unit}）
        </div>
        <ProfileCanvas key={`profile-${variable}`} data={vertical} unit={meta.unit} color={meta.color} goldenBand={goldenBand} />
        <div style={{ fontSize: 11, fontWeight: 600, color: '#C3C2BE' }}>
          未来变化曲线（表层，{meta.unit}）
        </div>
        <TimeseriesCanvas key={`timeseries-${variable}`} data={timeseries} unit={meta.unit} color={meta.color} />

        {goldenBand && (
          <div
            style={{
              marginTop: 2,
              padding: '10px 12px',
              borderRadius: 8,
              border: '1px solid rgba(251, 191, 36, 0.35)',
              background: 'rgba(251, 191, 36, 0.10)',
              fontSize: 12,
              lineHeight: 1.6,
            }}
          >
            <div style={{ fontWeight: 700, color: '#fbbf24', letterSpacing: '0.02em' }}>
              黄金养殖层识别
            </div>
            <div style={{ color: '#E8E6E3', marginTop: 3 }}>
              适宜深度带 <strong style={{ color: '#fbbf24' }}>{goldenBand.top.toFixed(0)}–{goldenBand.bottom.toFixed(0)} m</strong>
              （温度 {golden?.temp_range?.[0]}–{golden?.temp_range?.[1]}°C 且 溶解氧 ≥ {golden?.do_threshold} μmol/kg）
            </div>
            <div style={{ color: 'rgba(195,194,190,0.75)', marginTop: 3 }}>
              建议：网箱下潜至该深度带，规避表层高温与低氧胁迫。
            </div>
          </div>
        )}

        {loading && <div style={{ fontSize: 11, color: '#c4b5fd', textAlign: 'center' }}>加载中…</div>}
        {error && <div style={{ fontSize: 11, color: '#f87171', textAlign: 'center' }}>错误：{error}</div>}
      </div>
    </div>
  );
}
