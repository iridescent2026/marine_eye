import * as Cesium from 'cesium';

// 西北太平洋：100E–150E, 10N–45N
export const DEFAULT_VIEW_RECTANGLE = Cesium.Rectangle.fromDegrees(
  100.0,
  10.0,
  150.0,
  45.0
);

export const DEFAULT_VIEWER_OPTIONS = {
  animation: false,
  timeline: false,
  infoBox: false,
  selectionIndicator: false,
  baseLayerPicker: false,
  fullscreenButton: false,
  homeButton: false,
  sceneModePicker: false,
  navigationHelpButton: false,
  geocoder: false,
};

export function applyDefaultViewRectangle() {
  Cesium.Camera.DEFAULT_VIEW_RECTANGLE = DEFAULT_VIEW_RECTANGLE;
}

export function configureViewer(viewer) {
  viewer.scene.globe.enableLighting = false;
}
