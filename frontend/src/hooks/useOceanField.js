import { useState, useEffect, useCallback } from 'react';
import useCesiumAPI from './useCesiumAPI';

export function useOceanField() {
  const api = useCesiumAPI();

  const [config, setConfig] = useState(null);
  const [times, setTimes] = useState([]);

  // 标量要素（栅格）与矢量场（粒子流）相互独立，可同时显示，粒子叠加在栅格之上
  const [variable, setVariable] = useState('temperature');
  const [vectorVariable, setVectorVariable] = useState(null);
  const [timeIndex, setTimeIndex] = useState(0);
  const [depthIndex, setDepthIndex] = useState(0);
  const [region, setRegion] = useState('global');

  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(setConfig)
      .catch(err => console.error('useOceanField config error:', err));

    fetch('/api/times')
      .then(r => r.json())
      .then(setTimes)
      .catch(err => console.error('useOceanField times error:', err));
  }, []);

  const vectorVariables = config?.vector_variables || {};

  // 叶绿素/海浪（真实数据）仅覆盖 global 网格
  useEffect(() => {
    if (variable === 'chlorophyll' || variable === 'wave') {
      setRegion('global');
    }
  }, [variable]);

  const regionBounds = config?.regions?.[region] || null;

  const renderRaster = useCallback(() => {
    if (!api || !regionBounds) return;

    api.loadRaster({
      url: `/api/raster?variable=${variable}&time_index=${timeIndex}&depth_index=${depthIndex}&region=${region}`,
      west: regionBounds.lon_min,
      south: regionBounds.lat_min,
      east: regionBounds.lon_max,
      north: regionBounds.lat_max,
      alpha: 0.6,
    });
  }, [api, variable, timeIndex, depthIndex, region, regionBounds]);

  // 栅格要素始终渲染
  useEffect(() => {
    const id = setTimeout(() => {
      if (!api) return;
      renderRaster();
    }, 200);
    return () => clearTimeout(id);
  }, [api, renderRaster]);

  // 矢量场作为独立叠加层，粒子流仅覆盖 global 网格，叠加在栅格之上
  useEffect(() => {
    const id = setTimeout(() => {
      if (!api) return;
      if (vectorVariable) {
        api.loadVectorField?.({ variable: vectorVariable, timeIndex, region: 'global' });
      } else {
        api.clearVectorField?.();
      }
    }, 200);
    return () => clearTimeout(id);
  }, [api, vectorVariable, timeIndex]);

  const clear = useCallback(() => {
    api?.clearRaster?.();
    api?.clearVectorField?.();
  }, [api]);

  return {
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
  };
}
