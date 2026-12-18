import { useState, useEffect } from 'react';

import IsoSurfaceRenderer from '../components/IsoSurfaceRenderer';
import IsoSurfaceControlPanel from '../components/IsoSurfaceControlPanel';

import useIsoSurface from '../hooks/useIsoSurface';
import useCesiumTiles from '../hooks/useCesiumTiles';

export default function IsoSurfaceModule({ registerCleanup }) {
  const {
    times,
    variable,
    setVariable,
    timeIndex,
    setTimeIndex,
    isoValue,
    setIsoValue,
    volume,
    shape,
    loading,
  } = useIsoSurface();

  const {
    load,
    reset,
    loading: tilesLoading,
    error: tilesError,
  } = useCesiumTiles(timeIndex, isoValue, variable, 'global');

  const [renderActive, setRenderActive] = useState(false);

  useEffect(() => {
    if (!renderActive) return;

    load();
  }, [renderActive, load]);

  useEffect(() => {
    registerCleanup?.(() => {
      setRenderActive(false);
      reset();
    });
  }, [registerCleanup, reset]);

  const handleRenderCesium = async () => {
    if (renderActive) {
      await load();
      return;
    }

    setRenderActive(true);
  };

  const handleEndRenderCesium = () => {
    setRenderActive(false);
    reset();
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        background: 'rgba(38, 37, 35, 0.95)',
        color: '#F0F0F0',
        overflow: 'hidden',
      }}
    >
      <div style={{ width: 300, flexShrink: 0, height: '100%' }}>
        <IsoSurfaceControlPanel
          times={times}
          variable={variable}
          setVariable={setVariable}
          timeIndex={timeIndex}
          setTimeIndex={setTimeIndex}
          isoValue={isoValue}
          setIsoValue={setIsoValue}
          onRenderCesium={handleRenderCesium}
          endRenderCesium={handleEndRenderCesium}
          renderActive={renderActive}
          renderLoading={tilesLoading}
          renderError={tilesError}
        />
      </div>

      <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
        <IsoSurfaceRenderer
          volume={volume}
          shape={shape}
          isoValue={isoValue}
          loading={loading}
        />
      </div>
    </div>
  );
}
