import { useState, useCallback } from 'react';
import useCesiumAPI from './useCesiumAPI';
import { KEY_REGIONS } from '../config/regions';

const OCEAN_STROKE = 'rgba(30, 136, 229, 0.9)';
const OCEAN_FILL = 'rgba(30, 136, 229, 0.12)';

export function useRegions() {
  const api = useCesiumAPI();
  const [active, setActive] = useState(null);

  const highlight = useCallback(async (regionId) => {
    if (!api) return;

    const region = KEY_REGIONS.find(r => r.id === regionId);
    if (!region) return;

    await api.loadGeoJsonLayer(
      regionId,
      region.geojson,
      {
        stroke: OCEAN_STROKE,
        strokeWidth: 2,
        fill: OCEAN_FILL,
        flyLon: region.center.lon,
        flyLat: region.center.lat,
        flyHeight: 400000.0,
      }
    );

    setActive(regionId);
  }, [api]);

  const clear = useCallback(() => {
    if (active) {
      api?.clearGeoJsonLayer?.(active);
    }
    setActive(null);
  }, [api, active]);

  return {
    regions: KEY_REGIONS,
    active,
    highlight,
    clear,
  };
}
