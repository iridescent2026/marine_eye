import * as Cesium from 'cesium';
import { pinSvg } from '../config/fishIcon';

const ZONE_COLOR = '#a855f7';

function zoneRadius(type) {
  if (type === '捕捞') return { lon: 0.45, lat: 0.30 };
  if (type === '养殖') return { lon: 0.18, lat: 0.14 };
  return { lon: 0.28, lat: 0.20 }; // 近海
}

export function createPointApi(viewer, entitiesRef) {
  const metaMap = new Map();
  let entityClickHandler = null;
  let zoneEntity = null;
  let pinEntity = null;

  const removeAllPoints = () => {
    for (const entity of entitiesRef.current) {
      viewer.entities.remove(entity);
    }
    entitiesRef.current.clear();
    metaMap.clear();
  };

  const removeEntity = (entity) => {
    if (!entity) return;
    viewer.entities.remove(entity);
    entitiesRef.current.delete(entity);
    metaMap.delete(entity.id);
  };

  const addMarker = ({
    lat,
    lon,
    color = '#38bdf8',
    label = null,
    description = null,
    pixelSize = 12,
  } = {}) => {
    const entity = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
      point: {
        pixelSize,
        color: Cesium.Color.fromCssColorString(color),
        outlineColor: Cesium.Color.fromCssColorString('#ffffff'),
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
      label: label
        ? {
            text: label,
            font: '12px sans-serif',
            fillColor: Cesium.Color.WHITE,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineWidth: 2,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -14),
          }
        : undefined,
      description,
    });

    entitiesRef.current.add(entity);
    return entity;
  };

  const addFishMarker = ({
    lat,
    lon,
    image,
    color = '#38bdf8',
    label = null,
    scale = 1.0,
    metadata = null,
    id = null,
    width = 30,
    height = 30,
  } = {}) => {
    const entityId =
      id ||
      metadata?.fishery?.id ||
      metadata?.cluster?.id ||
      `marker-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const entity = viewer.entities.add({
      id: entityId,
      position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
      billboard: {
        image,
        width,
        height,
        scale,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        verticalOrigin: Cesium.VerticalOrigin.CENTER,
      },
      label: label
        ? {
            text: label,
            font: 'bold 13px sans-serif',
            fillColor: Cesium.Color.WHITE,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineColor: Cesium.Color.fromCssColorString('#0b1220'),
            outlineWidth: 3,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -18),
            scale: 0.9,
          }
        : undefined,
    });

    if (metadata) metaMap.set(entityId, metadata);
    entitiesRef.current.add(entity);
    return entity;
  };

  const removeEntityClickHandler = () => {
    if (entityClickHandler && !entityClickHandler.isDestroyed?.()) {
      entityClickHandler.destroy();
    }
    entityClickHandler = null;
  };

  const setEntityClickHandler = (callback) => {
    removeEntityClickHandler();
    entityClickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    entityClickHandler.setInputAction((movement) => {
      const picked = viewer.scene.pick(movement.position);
      if (!picked || !picked.id) return;
      const meta = metaMap.get(picked.id.id);
      if (meta) callback(meta, picked.id);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    return entityClickHandler;
  };

  const clearFisherySelection = () => {
    if (zoneEntity) {
      viewer.entities.remove(zoneEntity);
      zoneEntity = null;
    }
    if (pinEntity) {
      viewer.entities.remove(pinEntity);
      pinEntity = null;
    }
  };

  const setFisherySelection = ({ fishery } = {}) => {
    clearFisherySelection();
    if (!fishery) return;

    const { lon, lat } = fishery;
    const r = zoneRadius(fishery.type);

    // 半透明紫色渔场范围多边形
    const N = 48;
    const positions = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      positions.push(
        Cesium.Cartesian3.fromDegrees(lon + r.lon * Math.cos(a), lat + r.lat * Math.sin(a), 0),
      );
    }
    zoneEntity = viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(positions),
        material: Cesium.Color.fromCssColorString(ZONE_COLOR).withAlpha(0.26),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString(ZONE_COLOR).withAlpha(0.9),
        outlineWidth: 2,
        height: 0,
      },
    });

    // 悬浮导航图钉 + 渔场名
    pinEntity = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat, 0),
      billboard: {
        image: pinSvg(ZONE_COLOR),
        width: 36,
        height: 43,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        pixelOffset: new Cesium.Cartesian2(0, -22),
      },
      label: {
        text: fishery.name,
        font: 'bold 14px sans-serif',
        fillColor: Cesium.Color.WHITE,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        outlineColor: Cesium.Color.fromCssColorString('#0b1220'),
        outlineWidth: 3,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -72),
      },
    });
  };

  return {
    addMarker,
    addFishMarker,
    addPoint: (lat, lon) => addMarker({ lat, lon }),
    removeEntity,
    removeAllPoints,
    setEntityClickHandler,
    removeEntityClickHandler,
    setFisherySelection,
    clearFisherySelection,
  };
}
