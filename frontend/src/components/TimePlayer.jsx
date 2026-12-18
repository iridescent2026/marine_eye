import { useState, useEffect } from 'react';

const fmt = (s) => {
  if (!s) return '--';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function TimePlayer({
  timeIndex,
  setTimeIndex,
  times = [],
}) {
  const [playing, setPlaying] = useState(false);
  const max = Math.max(times.length - 1, 0);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      setTimeIndex((prev) => (prev >= max ? 0 : prev + 1));
    }, 800);
    return () => clearInterval(id);
  }, [playing, max, setTimeIndex]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#C3C2BE' }}>时间</span>
        <span style={{ fontSize: 12, color: '#DAD9D7', fontWeight: 600 }}>
          {fmt(times[timeIndex])}
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={max}
        value={timeIndex}
        onChange={(e) => setTimeIndex(Number(e.target.value))}
        style={{ width: '100%', accentColor: '#DAD9D7', cursor: 'pointer' }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          onClick={() => setPlaying((p) => !p)}
          style={{
            flex: 1,
            height: 28,
            borderRadius: 4,
            border: '1px solid rgba(218,217,215,0.15)',
            background: 'rgba(49,48,46,0.85)',
            color: '#DAD9D7',
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          {playing ? '暂停' : '播放'}
        </button>
        <span style={{ fontSize: 11, color: '#C3C2BE' }}>
          {timeIndex + 1}/{times.length || 1}
        </span>
      </div>
    </div>
  );
}
