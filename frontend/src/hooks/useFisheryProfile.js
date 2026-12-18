import { useState, useEffect, useCallback } from 'react';

export function useFisheryProfile() {
  const [fishery, setFishery] = useState(null);
  const [variable, setVariable] = useState('oxygen');
  const [depthIndex, setDepthIndex] = useState(0);

  const [vertical, setVertical] = useState(null);
  const [timeseries, setTimeseries] = useState(null);
  const [golden, setGolden] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fishery) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setVertical(null);
    setTimeseries(null);

    const q = `lat=${fishery.lat}&lon=${fishery.lon}&variable=${variable}`;

    Promise.all([
      fetch(`/api/profile/vertical?${q}&time_index=180`).then((r) => r.json()),
      fetch(`/api/profile/timeseries?${q}&depth_index=${depthIndex}`).then((r) => r.json()),
      fetch(`/api/profile/golden?lat=${fishery.lat}&lon=${fishery.lon}&time_index=180`).then((r) => r.json()),
    ])
      .then(([v, t, g]) => {
        if (cancelled) return;
        setVertical(v);
        setTimeseries(t);
        setGolden(g);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fishery, variable, depthIndex]);

  const open = useCallback((f) => setFishery(f), []);
  const close = useCallback(() => setFishery(null), []);

  return {
    fishery,
    variable,
    setVariable,
    depthIndex,
    setDepthIndex,
    vertical,
    timeseries,
    golden,
    loading,
    error,
    open,
    close,
  };
}
