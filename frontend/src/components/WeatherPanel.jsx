import { useEffect, useState } from 'react';
import useWeatherPanel from '../hooks/useWeatherPanel';
import useCesiumAPI from '../hooks/useCesiumAPI';
import FisheryCharts from './FisheryCharts';

const RISK_COLOR = {
  台风风暴潮: '#3b82f6',
  赤潮: '#f97316',
  低氧: '#ef4444',
  高温热害: '#eab308',
  海冰: '#38bdf8',
  低温寒潮: '#818cf8',
  风暴潮: '#3b82f6',
};

const panelStyle = {
  position: 'fixed',
  right: 20,
  top: 96,
  width: 380,
  background: 'rgba(38, 37, 35, 0.96)',
  color: '#F0F0F0',
  borderRadius: 10,
  border: '1px solid rgba(218,217,215,0.16)',
  zIndex: 1990,
  boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  fontFamily: "'Inter', 'Segoe UI', sans-serif",
};

export default function WeatherPanel() {
  const api = useCesiumAPI();
  const { fishery, close } = useWeatherPanel();
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fishery) {
      setData(null);
      setProfile(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      fetch(`/api/weather/now?lat=${fishery.lat}&lon=${fishery.lon}`).then((r) => r.json()),
      fetch(`/api/fishery/profile?lat=${fishery.lat}&lon=${fishery.lon}`).then((r) => r.json()),
    ])
      .then(([d, p]) => {
        if (cancelled) return;
        setData(d);
        setProfile(p);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fishery]);

  if (!fishery) return null;

  const handleClose = () => {
    api?.clearFisherySelection?.();
    close();
  };

  const items = data
    ? [
        { label: '气温', value: data.air_temp, unit: data.air_temp_unit, color: '#f59e0b' },
        { label: '湿度', value: data.humidity, unit: data.humidity_unit, color: '#38bdf8' },
        { label: '海温', value: data.sea_temp, unit: data.sea_temp_unit, color: '#10b981' },
        { label: '海浪高度', value: data.wave_height, unit: data.wave_height_unit, color: '#818cf8' },
      ]
    : [];

  return (
    <div style={panelStyle}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(218,217,215,0.12)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: fishery.color, flexShrink: 0 }} />
          <span style={{ fontWeight: 700, fontSize: 15 }}>{fishery.name}</span>
          <button
            onClick={handleClose}
            style={{
              marginLeft: 'auto', background: 'none', border: 'none', color: '#C3C2BE',
              fontSize: 18, cursor: 'pointer', lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)', marginTop: 4 }}>
          {fishery.lat.toFixed(2)}°N {fishery.lon.toFixed(2)}°E · {fishery.type}
          {data?.condition_text ? ` · ${data.condition_text}` : ''}
        </div>
        {data && (
          <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: data.source === 'qweather' ? '#1a1918' : '#c4b5fd',
                background: data.source === 'qweather' ? '#4ade80' : 'rgba(49,48,46,0.6)',
                padding: '1px 6px',
                borderRadius: 4,
              }}
            >
              {data.source === 'qweather' ? '和风天气实时' : '模拟数据'}
            </span>
          </div>
        )}
      </div>

      <div style={{ padding: '12px 14px 14px', overflowY: 'auto' }}>
        {loading && <div style={{ fontSize: 11, color: '#c4b5fd', textAlign: 'center', padding: '8px 0' }}>加载中…</div>}
        {error && <div style={{ fontSize: 11, color: '#f87171', textAlign: 'center', padding: '8px 0' }}>错误：{error}</div>}

        {!loading && !error && data && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {items.map((it) => (
              <div
                key={it.label}
                style={{
                  padding: '12px 10px',
                  borderRadius: 8,
                  background: 'rgba(49, 48, 46, 0.6)',
                  border: '1px solid rgba(218,217,215,0.12)',
                }}
              >
                <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)' }}>{it.label}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
                  <span style={{ fontSize: 22, fontWeight: 700, color: it.color, lineHeight: 1 }}>
                    {it.value}
                  </span>
                  <span style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)' }}>{it.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ fontSize: 11, fontWeight: 600, color: '#C3C2BE', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 14 }}>
          推荐鱼种
        </div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#7dd3fc', marginTop: 4 }}>
          {fishery.species}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.6)', marginTop: 2 }}>
          {fishery.depth}
        </div>

        <div style={{ fontSize: 11, fontWeight: 600, color: '#C3C2BE', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 12 }}>
          潜在风险
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {(fishery.risks || []).map((r) => (
            <span
              key={r}
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: RISK_COLOR[r] || '#f87171',
                background: 'rgba(49,48,46,0.6)',
                border: `1px solid ${RISK_COLOR[r] || '#f87171'}55`,
                padding: '2px 8px',
                borderRadius: 999,
              }}
            >
              {r}
            </span>
          ))}
        </div>

        {!loading && !error && profile && (
          <div style={{ marginTop: 12, borderTop: '1px solid rgba(218,217,215,0.12)', paddingTop: 10 }}>
            <FisheryCharts profile={profile} />
          </div>
        )}
      </div>
    </div>
  );
}
