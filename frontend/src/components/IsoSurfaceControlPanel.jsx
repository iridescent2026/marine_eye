import { VARIABLES } from '../config/layers';

const styles = {
  panel: {
    width: '100%',
    height: '100%',
    minHeight: 0,
    padding: '20px 18px',
    background: 'rgba(38, 37, 35, 0.95)',
    color: '#F0F0F0',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    boxSizing: 'border-box',
    overflowY: 'auto',
    overflowX: 'hidden',
    flexShrink: 0,
    borderRight: '1px solid rgba(218,217,215,0.08)',
  },
  title: {
    margin: 0,
    fontSize: '1.2rem',
    fontWeight: 700,
    letterSpacing: '0.5px',
    color: '#F0F0F0',
    fontFamily: "'Playfair Display', serif",
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '14px',
    background: 'rgba(49, 48, 46, 0.6)',
    border: '1px solid rgba(218,217,215,0.08)',
    borderRadius: '8px',
  },
  labelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#C3C2BE',
  },
  valueText: { fontSize: '0.9rem', color: '#DAD9D7', fontWeight: 600 },
  slider: { width: '100%', cursor: 'pointer', accentColor: '#DAD9D7' },
  buttonGroup: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  primaryButton: {
    flex: 1,
    padding: '10px 12px',
    background: 'rgba(218, 217, 215, 0.88)',
    color: '#1a1918',
    border: 'none',
    borderRadius: '6px',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
  secondaryButton: {
    flex: 1,
    padding: '10px 12px',
    background: 'rgba(49, 48, 46, 0.85)',
    color: '#C3C2BE',
    border: '1px solid rgba(218,217,215,0.12)',
    borderRadius: '6px',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
};

const fmt = (s) => {
  if (!s) return '--';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString();
};

const IsoSurfaceControlPanel = ({
  times,
  variable,
  setVariable,
  timeIndex,
  setTimeIndex,
  isoValue,
  setIsoValue,

  onRenderCesium,
  endRenderCesium,
  renderActive = false,
  renderLoading = false,
  renderError = null,
}) => {
  const meta = VARIABLES[variable] || { label: variable, unit: '' };

  return (
    <div style={styles.panel}>
      <h2 style={styles.title}>3D 等值面</h2>

      <div style={styles.section}>
        <div style={styles.labelRow}>
          <span>要素</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {Object.entries(VARIABLES).map(([key, m]) => (
            <button
              key={key}
              onClick={() => setVariable(key)}
              style={{
                padding: '5px 10px',
                borderRadius: 4,
                border: '1px solid rgba(218,217,215,0.15)',
                background: variable === key ? 'rgba(218,217,215,0.18)' : 'rgba(49,48,46,0.7)',
                color: variable === key ? '#F0F0F0' : '#C3C2BE',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div style={styles.section}>
        <div style={styles.labelRow}>
          <span>时间步</span>
          <span style={styles.valueText}>{timeIndex}</span>
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(times.length - 1, 0)}
          value={timeIndex}
          onChange={(e) => setTimeIndex(Number(e.target.value))}
          style={styles.slider}
        />
        <div style={{ fontSize: 11, color: 'rgba(195,194,190,0.6)' }}>
          {fmt(times[timeIndex])}
        </div>
      </div>

      <div style={styles.section}>
        <div style={styles.labelRow}>
          <span>等值面阈值</span>
          <span style={styles.valueText}>{isoValue} {meta.unit}</span>
        </div>
        <input
          type="range"
          min={0}
          max={meta.isoMax ?? 30}
          step={(meta.isoMax ?? 30) > 50 ? 1 : 0.1}
          value={isoValue}
          onChange={(e) => setIsoValue(Number(e.target.value))}
          style={styles.slider}
        />
      </div>

      <div style={styles.section}>
        <div style={styles.buttonGroup}>
          <button
            style={{
              ...styles.primaryButton,
              background: renderActive ? 'rgba(180, 90, 20, 0.85)' : styles.primaryButton.background,
              color: renderActive ? '#f0e6dc' : styles.primaryButton.color,
            }}
            onClick={onRenderCesium}
            disabled={renderLoading}
          >
            {renderLoading ? '渲染中...' : renderActive ? '渲染模式已激活' : '渲染到 Cesium'}
          </button>
          <button style={styles.secondaryButton} onClick={endRenderCesium}>
            结束渲染
          </button>
        </div>
        {renderError && (
          <div style={{ fontSize: 11, color: '#fecaca', background: 'rgba(127,29,29,0.35)', padding: '6px 8px', borderRadius: 6 }}>
            {renderError}
          </div>
        )}
      </div>
    </div>
  );
};

export default IsoSurfaceControlPanel;
