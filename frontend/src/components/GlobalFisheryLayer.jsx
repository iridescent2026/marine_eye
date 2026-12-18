import { useEffect, useState } from 'react';
import useCesiumAPI from '../hooks/useCesiumAPI';
import useWeatherPanel from '../hooks/useWeatherPanel';
import { FISHERIES } from '../config/fisheries';
import { fishSvg } from '../config/fishIcon';

// 浙江 12 海湾聚合成 3 个点，避免沿岸过密
const ZHEJIANG_CLUSTERS = [
  {
    id: 'zj-north',
    name: '浙江北部渔场',
    lon: 121.58,
    lat: 29.63,
    members: ['hangzhou-bay-fishery', 'xiangshan-bay-fishery', 'sanmen-bay-fishery'],
  },
  {
    id: 'zj-middle',
    name: '浙江中部渔场',
    lon: 121.57,
    lat: 28.56,
    members: ['aiwan-bay-fishery', 'pubagang-bay-fishery', 'jiantiaogang-bay-fishery', 'haimen-bay-fishery'],
  },
  {
    id: 'zj-south',
    name: '浙江南部渔场',
    lon: 120.90,
    lat: 27.87,
    members: ['yueqing-bay-fishery', 'oujiang-bay-fishery', 'feiyun-bay-fishery', 'aojiang-bay-fishery', 'dongtou-bay-fishery'],
  },
];

const ZJ_IDS = new Set(ZHEJIANG_CLUSTERS.flatMap((c) => c.members));

export default function GlobalFisheryLayer() {
  const api = useCesiumAPI();
  const { open } = useWeatherPanel();
  const [expanded, setExpanded] = useState(null);

  // 点击事件（挂载一次，读 metaMap 实时数据）
  useEffect(() => {
    if (!api?.setEntityClickHandler) return;

    api.setEntityClickHandler((meta) => {
      if (!meta) return;
      if (meta.type === 'cluster') {
        const c = meta.cluster;
        api.flyTo?.({ lon: c.lon, lat: c.lat, height: 260000 });
        api.setFisherySelection?.({});
        setExpanded((prev) => (prev === c.id ? null : c.id));
      } else if (meta.type === 'fishery') {
        const f = meta.fishery;
        api.flyTo?.({ lon: f.lon, lat: f.lat, height: 70000 });
        api.setFisherySelection?.({ fishery: f });
        open(f);
      }
    });

    return () => api.removeEntityClickHandler?.();
  }, [api, open]);

  // 重建点位（expanded 变化时重绘）
  useEffect(() => {
    if (!api?.addFishMarker || !api?.removeAllPoints) return;

    api.removeAllPoints();

    const individuals = FISHERIES.filter((f) => !ZJ_IDS.has(f.id));

    const clusters = ZHEJIANG_CLUSTERS.filter((c) => c.id !== expanded);
    const children = expanded
      ? FISHERIES.filter((f) =>
          ZHEJIANG_CLUSTERS.find((c) => c.id === expanded)?.members.includes(f.id),
        )
      : [];

    individuals.forEach((f) => {
      api.addFishMarker({
        lat: f.lat,
        lon: f.lon,
        image: fishSvg(f.color),
        label: f.name,
        scale: 1.0,
        metadata: { type: 'fishery', fishery: f },
      });
    });

    clusters.forEach((c) => {
      api.addFishMarker({
        lat: c.lat,
        lon: c.lon,
        image: fishSvg('#38bdf8'),
        label: c.name,
        scale: 1.45,
        metadata: { type: 'cluster', cluster: c },
      });
    });

    children.forEach((f) => {
      api.addFishMarker({
        lat: f.lat,
        lon: f.lon,
        image: fishSvg(f.color),
        label: f.name,
        scale: 0.72,
        metadata: { type: 'fishery', fishery: f },
      });
    });
  }, [api, expanded]);

  return null;
}
