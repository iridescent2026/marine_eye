import { useEffect } from 'react';

import LayerPanel from '../components/LayerPanel';
import DepthSlider from '../components/DepthSlider';
import TimePlayer from '../components/TimePlayer';
import { useOceanField } from '../hooks/useOceanField';

const panelStyle = {
  width: '100%',
  height: '100%',
  padding: '16px',
  background: 'rgba(38, 37, 35, 0.95)',
  color: '#F0F0F0',
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  boxSizing: 'border-box',
  overflowY: 'auto',
  fontFamily: "'Inter', 'Segoe UI', sans-serif",
};

const sectionStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  padding: '14px',
  background: 'rgba(49, 48, 46, 0.6)',
  border: '1px solid rgba(218,217,215,0.08)',
  borderRadius: '8px',
};

const titleStyle = {
  margin: 0,
  fontSize: '1.2rem',
  fontWeight: 700,
  letterSpacing: '0.5px',
  color: '#F0F0F0',
  fontFamily: "'Playfair Display', serif",
};

export default function OceanFieldModule({ registerCleanup }) {
  const {
    config,
    times,
    variable,
    setVariable,
    vectorVariable,
    setVectorVariable,
    timeIndex,
    setTimeIndex,
    depthIndex,
    setDepthIndex,
    region,
    setRegion,
    clear,
    vectorVariables,
  } = useOceanField();

  useEffect(() => {
    registerCleanup?.(clear);
  }, [registerCleanup, clear]);

  const variables = config?.variables || {};
  const regions = config?.regions || {};
  const depths = config?.depths || [];
  const isSurfaceOnly = !!variables[variable]?.surface_only;

  return (
    <div style={panelStyle}>
      <h2 style={titleStyle}>海洋要素可视化</h2>

      <div style={sectionStyle}>
        <LayerPanel
          variable={variable}
          setVariable={setVariable}
          vectorVariable={vectorVariable}
          setVectorVariable={setVectorVariable}
          region={region}
          setRegion={setRegion}
          variables={variables}
          regions={regions}
          vectorVariables={vectorVariables}
        />
      </div>

      {!isSurfaceOnly && (
        <div style={sectionStyle}>
          <DepthSlider
            depthIndex={depthIndex}
            setDepthIndex={setDepthIndex}
            depths={depths}
          />
        </div>
      )}

      <div style={sectionStyle}>
        <TimePlayer
          timeIndex={timeIndex}
          setTimeIndex={setTimeIndex}
          times={times}
        />
      </div>

      {vectorVariable && (
        <div style={{ fontSize: 11, color: '#C3C2BE', padding: '0 2px' }}>
          洋流 / 海风为表层矢量场，粒子方向表示流向，颜色与流速表示强度，叠加在栅格之上。
        </div>
      )}
    </div>
  );
}
