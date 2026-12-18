import * as Cesium from 'cesium';
import {
  applyDefaultViewRectangle,
  configureViewer,
  DEFAULT_VIEWER_OPTIONS,
} from './viewerConfig';
import { CESIUM_TOKEN } from '../config/cesium';

export default class CesiumEngine {
  constructor(container) {
    applyDefaultViewRectangle();
    const options = { ...DEFAULT_VIEWER_OPTIONS };
    if (CESIUM_TOKEN) {
      Cesium.Ion.defaultAccessToken = CESIUM_TOKEN;
    } else {
      options.baseLayer = Cesium.ImageryLayer.fromProviderAsync(
        Cesium.TileMapServiceImageryProvider.fromUrl(
          Cesium.buildModuleUrl("Assets/Textures/NaturalEarthII")
        )
      );
    }

    this.viewer = new Cesium.Viewer(
      container,
      options
    );

    configureViewer(this.viewer);
  }

  getViewer() {
    return this.viewer;
  }

  cancelFlight() {
    this.viewer?.camera?.cancelFlight?.();
  }

  flyHome(duration = 0) {
    this.viewer?.camera?.flyHome?.(duration);
  }

  flyDefault(duration = 1.5) {
    this.viewer?.camera?.flyTo({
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
  }

  destroy() {
    if (this.viewer && !this.viewer.isDestroyed?.()) {
      this.viewer.destroy();
    }

    this.viewer = null;
  }
}
