import { useCallback, useMemo, useState } from 'react';
import WeatherPanelContext from '../context/WeatherPanelContext';

export default function WeatherPanelProvider({ children }) {
  const [fishery, setFishery] = useState(null);

  const open = useCallback((f) => setFishery(f), []);
  const close = useCallback(() => setFishery(null), []);

  const value = useMemo(
    () => ({ fishery, open, close }),
    [fishery, open, close],
  );

  return (
    <WeatherPanelContext.Provider value={value}>
      {children}
    </WeatherPanelContext.Provider>
  );
}
