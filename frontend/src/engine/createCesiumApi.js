import { createCameraApi } from './cameraApi';
import { createClickApi } from './clickApi';
import { createGeoJsonApi } from './geoJsonApi';
import { createPointApi } from './pointApi';
import { createTilesApi } from './tilesApi';
import { createRasterApi } from './rasterApi';
import { createParticleApi } from './particleApi';
import { setGlobeVisible } from './globe';

export function createCesiumApi({
  viewer,
  rendererRef,
  entitiesRef,
  handlerRef,
}) {
  const clickApi = createClickApi(viewer, handlerRef);
  const pointApi = createPointApi(viewer, entitiesRef);
  const geoJsonApi = createGeoJsonApi(viewer);
  const rasterApi = createRasterApi(viewer);
  const particleApi = createParticleApi(viewer);

  return {
    ...createTilesApi(viewer, rendererRef),
    ...createCameraApi(viewer),
    ...clickApi,
    ...pointApi,
    ...geoJsonApi,
    ...rasterApi,
    ...particleApi,

    cleanupAll: () => {
      pointApi.removeAllPoints();
      clickApi.removeHandler(handlerRef.current);
      handlerRef.current = null;

      rendererRef.current?.destroy?.();
      rendererRef.current = null;

      geoJsonApi.cleanupGeoJson();
      rasterApi.clearRaster();
      particleApi.clearVectorField();

      setGlobeVisible(viewer, true);

      console.log('[Cesium] Cleanup all');
    },
  };
}
