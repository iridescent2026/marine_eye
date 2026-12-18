import { useState, useEffect } from 'react';
import { useTimes, useVolume } from './useData';
import { VARIABLES } from '../config/layers';

export default function useIsoSurface() {
  const times = useTimes();

  const [variable, setVariable] = useState('temperature');
  const [region, setRegion] = useState('global');
  const [timeIndex, setTimeIndex] = useState(0);
  const [isoValue, setIsoValue] = useState(VARIABLES.temperature.isoDefault);

  // 切换要素时重置到该要素的合理等值面阈值
  useEffect(() => {
    const meta = VARIABLES[variable];
    if (meta?.isoDefault != null) {
      setIsoValue(meta.isoDefault);
    }
  }, [variable]);

  const { volume, shape, loading, error } = useVolume(
    timeIndex,
    variable,
    region
  );

  return {
    times,
    variable,
    setVariable,
    region,
    setRegion,
    timeIndex,
    setTimeIndex,
    isoValue,
    setIsoValue,
    volume,
    shape,
    loading,
    error,
  };
}
