import * as Cesium from 'cesium';
import {
  createEarthFacingOrientation,
  createFlyDestination,
} from './cameraOrientation';

const geoJsonLayers = new Map();
const geoJsonLayerRequestIds = new Map();

const DEFAULT_STYLE = {
  clampToGround: true,
  stroke: Cesium.Color.fromCssColorString('#1e88e5').withAlpha(0.9),
  strokeWidth: 2,
  fill: Cesium.Color.fromCssColorString('#1e88e5').withAlpha(0.10),
};

function toColor(c) {
  if (!c) return undefined;
  if (typeof c === 'string') return Cesium.Color.fromCssColorString(c);
  return c;
}

function removeEntityLabels(dataSource) {
  for (const entity of dataSource.entities.values) {
    entity.label = undefined;
  }
}

async function flyToRegion(viewer, options = {}) {
  if (!viewer) return;

  const destination = createFlyDestination({
    lon: options.flyLon ?? 125.0,
    lat: options.flyLat ?? 27.5,
    height: options.flyHeight ?? 7500000.0,
  });

  await viewer.camera.flyTo({
    destination,
    orientation: createEarthFacingOrientation(destination),
    duration: options.flyDuration ?? 1.5,
  });
}

export function createGeoJsonApi(viewer) {
  const loadGeoJsonLayer = async (layerId, data, style = {}) => {
    if (!viewer || !layerId || !data) return null;
    const requestId = (geoJsonLayerRequestIds.get(layerId) || 0) + 1;
    geoJsonLayerRequestIds.set(layerId, requestId);

    try {
      const ds = await Cesium.GeoJsonDataSource.load(data, {
        ...DEFAULT_STYLE,
        ...style,
        stroke: toColor(style.stroke) || DEFAULT_STYLE.stroke,
        fill: toColor(style.fill) || DEFAULT_STYLE.fill,
      });

      if (geoJsonLayerRequestIds.get(layerId) !== requestId) {
        viewer.dataSources.remove(ds, true);
        return null;
      }

      const existing = geoJsonLayers.get(layerId);
      if (existing) {
        viewer.dataSources.remove(existing, true);
        geoJsonLayers.delete(layerId);
      }

      removeEntityLabels(ds);

      geoJsonLayers.set(layerId, ds);
      viewer.dataSources.add(ds);
      await flyToRegion(viewer, style);

      return ds;
    } catch (e) {
      console.error('[GeoJSON layer load error]', e);
      throw e;
    }
  };

  const clearGeoJsonLayer = (layerId, opts = {}) => {
    if (!viewer || !layerId) return;

    const existing = geoJsonLayers.get(layerId);
    if (existing) {
      viewer.dataSources.remove(existing, true);
      geoJsonLayers.delete(layerId);
    }

    if (!opts.keepCamera) {
      viewer.camera.flyHome?.(0);
    }
  };

  return {
    loadGeoJsonLayer,
    clearGeoJsonLayer,

    cleanupGeoJson: () => {
      geoJsonLayers.forEach((dataSource) => {
        viewer.dataSources.remove(dataSource, true);
      });
      geoJsonLayers.clear();
    },
  };
}
