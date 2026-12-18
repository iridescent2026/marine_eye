import * as Cesium from 'cesium';

export function createRasterApi(viewer) {
  let currentLayer = null;
  let requestId = 0;

  const clearRaster = () => {
    requestId += 1;
    if (currentLayer) {
      viewer.imageryLayers.remove(currentLayer, true);
      currentLayer = null;
    }
  };

  const loadRaster = async ({
    url,
    west,
    south,
    east,
    north,
    alpha = 0.75,
  } = {}) => {
    if (!viewer || !url) return null;

    const myId = ++requestId;

    try {
      const rect = Cesium.Rectangle.fromDegrees(west, south, east, north);
      const provider = await Cesium.SingleTileImageryProvider.fromUrl(url, {
        rectangle: rect,
      });

      // 期间若发生了新的加载或清除，则丢弃本次结果，避免图层残留
      if (myId !== requestId) return null;

      // 原子替换：新图层就绪后再移除旧图层，避免滑动时闪烁
      if (currentLayer) {
        viewer.imageryLayers.remove(currentLayer, true);
        currentLayer = null;
      }

      currentLayer = viewer.imageryLayers.addImageryProvider(provider);
      currentLayer.alpha = alpha;

      return currentLayer;
    } catch (err) {
      console.warn('[Raster] load failed:', err);
      return null;
    }
  };

  return {
    loadRaster,
    clearRaster,
  };
}
