import OceanFieldModule from '../modules/OceanFieldModule';
import IsoSurfaceModule from '../modules/IsoSurfaceModule';
import RegionModule from '../modules/RegionModule';
import FisheryModule from '../modules/FisheryModule';

export const moduleConfig = [
  {
    id: 'ocean',
    title: '海洋要素',
    component: OceanFieldModule,
    props: {},
    policy: {
      x: 20,
      y: 72,
      width: 320,
      height: 560,
    },
  },
  {
    id: 'iso',
    title: '三维等值面',
    component: IsoSurfaceModule,
    props: {},
    policy: {
      x: 360,
      y: 72,
      width: 820,
      height: 560,
    },
  },
  {
    id: 'region',
    title: '重点区域',
    component: RegionModule,
    props: {},
    policy: {
      x: 20,
      y: 72,
      width: 320,
      height: 520,
    },
  },
  {
    id: 'fishery',
    title: '渔场预警',
    component: FisheryModule,
    props: {},
    policy: {
      x: 20,
      y: 72,
      width: 360,
      height: 620,
    },
  },
];
