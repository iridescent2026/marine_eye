import * as Cesium from 'cesium';
import {
  createEarthFacingOrientation,
  createFlyDestination,
} from './cameraOrientation';

export function createCameraApi(viewer) {
  return {
    flyHome: () => {
      viewer.camera.flyHome?.(0);
    },

    flyDefault: (duration = 1.5) => {
      viewer.camera.flyTo?.({
        destination: Cesium.Cartesian3.fromDegrees(
          125.0,
          27.5,
          7500000
        ),
        orientation: {
          heading: 0,
          pitch: Cesium.Math.toRadians(-90),
          roll: 0,
        },
        duration,
      });
    },

    flyTo: ({ lon, lat, height = 300000 } = {}) => {
      const destination = createFlyDestination({ lon, lat, height });
      viewer.camera.flyTo?.({
        destination,
        orientation: createEarthFacingOrientation(destination),
        duration: 1.2,
      });
    },

    cancelFlight: () => {
      viewer.camera.cancelFlight?.();
    },
  };
}
