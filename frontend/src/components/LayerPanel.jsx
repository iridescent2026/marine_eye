const btnBase = {
  padding: '5px 10px',
  borderRadius: 4,
  border: '1px solid rgba(218,217,215,0.15)',
  cursor: 'pointer',
  fontSize: 12,
};

function activeStyle() {
  return { ...btnBase, background: 'rgba(218,217,215,0.18)', color: '#F0F0F0' };
}

function inactiveStyle() {
  return { ...btnBase, background: 'rgba(49,48,46,0.7)', color: '#C3C2BE' };
}

export default function LayerPanel({
  variable,
  setVariable,
  vectorVariable,
  setVectorVariable,
  region,
  setRegion,
  variables = {},
  regions = {},
  vectorVariables = {},
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <div style={{ fontSize: 12, color: '#C3C2BE', marginBottom: 6 }}>要素（栅格）</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {Object.entries(variables).map(([key, meta]) => (
            <button
              key={key}
              onClick={() => setVariable(key)}
              style={variable === key ? activeStyle() : inactiveStyle()}
            >
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ fontSize: 12, color: '#C3C2BE', marginBottom: 6 }}>矢量场叠加（粒子流）</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            onClick={() => setVectorVariable(null)}
            style={vectorVariable === null ? activeStyle() : inactiveStyle()}
          >
            无
          </button>
          {Object.entries(vectorVariables).map(([key, meta]) => (
            <button
              key={key}
              onClick={() => setVectorVariable(key)}
              style={vectorVariable === key ? activeStyle() : inactiveStyle()}
            >
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ fontSize: 12, color: '#C3C2BE', marginBottom: 6 }}>区域</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {Object.entries(regions).map(([key, meta]) => (
            <button
              key={key}
              onClick={() => setRegion(key)}
              style={region === key ? activeStyle() : inactiveStyle()}
            >
              {meta.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
