import useCesiumAPI from '../hooks/useCesiumAPI';
import useWeatherPanel from '../hooks/useWeatherPanel';
import { FISHERIES, WARNINGS } from '../config/fisheries';

const panelStyle = {
  width: '100%',
  height: '100%',
  padding: '16px',
  background: 'rgba(38, 37, 35, 0.95)',
  color: '#F0F0F0',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  boxSizing: 'border-box',
  overflowY: 'auto',
  fontFamily: "'Inter', 'Segoe UI', sans-serif",
};

const titleStyle = {
  margin: 0,
  fontSize: '1.2rem',
  fontWeight: 700,
  letterSpacing: '0.5px',
  color: '#F0F0F0',
  fontFamily: "'Playfair Display', serif",
};

const subTitleStyle = {
  margin: '12px 0 0',
  fontSize: '0.85rem',
  fontWeight: 600,
  color: '#C3C2BE',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
};

export default function FisheryModule() {
  const api = useCesiumAPI();
  const { open } = useWeatherPanel();

  const flyTo = (f) => {
    api?.flyTo?.({ lon: f.lon, lat: f.lat, height: 70000 });
    api?.setFisherySelection?.({ fishery: f });
    open(f);
  };

  return (
    <div style={panelStyle}>
      <h2 style={titleStyle}>渔场数据与灾害预警</h2>

      <div style={subTitleStyle}>渔场点位</div>
      {FISHERIES.map((f) => (
        <div
          key={f.id}
          onClick={() => flyTo(f)}
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid rgba(218,217,215,0.12)',
            background: 'rgba(49, 48, 46, 0.6)',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: f.color,
                display: 'inline-block',
              }}
            />
            <span style={{ fontWeight: 600, color: '#F0F0F0' }}>{f.name}</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#7dd3fc', marginTop: 5 }}>
            {f.species}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)', marginTop: 2 }}>
            {f.type} · {f.depth}
          </div>
        </div>
      ))}

      <div style={subTitleStyle}>灾害预警</div>
      {WARNINGS.map((w) => (
        <div
          key={w.id}
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            borderLeft: `4px solid ${w.color}`,
            background: 'rgba(49, 48, 46, 0.6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#1a1918',
                background: w.color,
                padding: '1px 6px',
                borderRadius: 4,
              }}
            >
              {w.level}
            </span>
            <span style={{ fontWeight: 600, color: '#F0F0F0' }}>{w.title}</span>
          </div>
          <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.7)', marginTop: 4, lineHeight: 1.5 }}>
            {w.area} · {w.time}
            <br />
            {w.cause}
          </div>
          <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.85)', marginTop: 4 }}>
            建议：{w.advice}
          </div>
        </div>
      ))}
    </div>
  );
}
