import * as Cesium from 'cesium';
/* eslint-disable no-empty */
import {
  createEarthFacingOrientation,
  createFlyDestination,
} from './cameraOrientation';
import { safeRemoveTileset } from './tilesetLifecycle';

export default class CesiumTilesRenderer {
  constructor(viewer) {
    this.viewer = viewer;

    this.tileset = null;

    this.requestId = 0;
    this.currentUrl = null;
  }

  async autoFly(options, id) {
    const destination = createFlyDestination({
      lon: options.flyLon ?? 125.0,
      lat: options.flyLat ?? 27.5,
      height: options.flyHeight ?? 7500000.0,
    });

    await this.viewer.camera.flyTo({
      destination,
      orientation: createEarthFacingOrientation(destination),
      duration: options.flyDuration ?? 1.5,
    });

    if (id !== this.requestId) {
      return false;
    }

    return true;
  }

  async load(url, options = {}) {
    if (!this.viewer) return null;

    const id = ++this.requestId;

    if (
      this.currentUrl === url &&
      this.tileset &&
      !this.tileset.isDestroyed?.()
    ) {
      return this.tileset;
    }

    const oldTileset = this.tileset;
    this.viewer.camera.cancelFlight?.();

    try {
      const tileset = await Cesium.Cesium3DTileset.fromUrl(url);

      if (id !== this.requestId) {
        this.safeRemove(tileset);
        return null;
      }

      this.viewer.scene.primitives.add(tileset);
      this.tileset = tileset;
      this.currentUrl = url;

      if (options.autoZoom) {
        const completed = await this.autoFly(options, id);

        if (!completed) {
          return null;
        }
      }

      if (oldTileset) {
        this.safeRemove(oldTileset);
      }

      return tileset;
    } catch (e) {
      console.error('[CesiumTilesRenderer] Error:', e.message, url);
      return null;
    }
  }

  safeRemove(tileset) {
    safeRemoveTileset(this.viewer, tileset);
  }

  destroy() {
    this.requestId++;

    this.currentUrl = null;

    try {
      this.viewer?.camera?.cancelFlight?.();
    } catch { }

    if (this.tileset) {
      this.safeRemove(this.tileset);
      this.tileset = null;
    }
  }
}
