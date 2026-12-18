// 重点区域标注配置（浙江 12 海湾各自独立 + 舟山/宁德 + 辽宁山东近海）
// GeoJSON 边界指向后端 /static/regions/*.geojson（真实岸线细化）
// center 已对齐 geojson 岸线质心，保证飞跃终点落在区域中心
export const KEY_REGIONS = [
  // —— 浙江 12 重点海湾 ——
  { id: 'hangzhou-bay', name: '杭州湾', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/hangzhou_bay.geojson', color: '#38bdf8', center: { lon: 121.34, lat: 30.31 }, note: '鳗苗与近海捕捞', fisheries: ['hangzhou-bay-fishery'] },
  { id: 'xiangshan-bay', name: '象山港', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/xiangshan_bay.geojson', color: '#38bdf8', center: { lon: 121.75, lat: 29.52 }, note: '大黄鱼、梭子蟹养殖', fisheries: ['xiangshan-bay-fishery'] },
  { id: 'sanmen-bay', name: '三门湾', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/sanmen_bay.geojson', color: '#38bdf8', center: { lon: 121.66, lat: 29.07 }, note: '青蟹、缢蛏主产区', fisheries: ['sanmen-bay-fishery'] },
  { id: 'aiwan-bay', name: '隘顽湾', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/aiwan_bay.geojson', color: '#38bdf8', center: { lon: 121.58, lat: 28.73 }, note: '近海捕捞', fisheries: ['aiwan-bay-fishery'] },
  { id: 'pubagang-bay', name: '浦坝港', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/pubagang_bay.geojson', color: '#38bdf8', center: { lon: 121.57, lat: 28.45 }, note: '滩涂贝类养殖', fisheries: ['pubagang-bay-fishery'] },
  { id: 'jiantiaogang-bay', name: '健跳港', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/jiantiaogang_bay.geojson', color: '#38bdf8', center: { lon: 121.56, lat: 28.38 }, note: '虾蟹养殖', fisheries: ['jiantiaogang-bay-fishery'] },
  { id: 'haimen-bay', name: '椒江口（台州湾）', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/haimen_bay.geojson', color: '#38bdf8', center: { lon: 121.56, lat: 28.67 }, note: '近海捕捞', fisheries: ['haimen-bay-fishery'] },
  { id: 'yueqing-bay', name: '乐清湾', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/yueqing_bay.geojson', color: '#38bdf8', center: { lon: 121.15, lat: 28.15 }, note: '牡蛎、贝类养殖', fisheries: ['yueqing-bay-fishery'] },
  { id: 'oujiang-bay', name: '温州湾（瓯江口）', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/oujiang_bay.geojson', color: '#38bdf8', center: { lon: 121.00, lat: 28.01 }, note: '近海捕捞', fisheries: ['oujiang-bay-fishery'] },
  { id: 'feiyun-bay', name: '飞云江口', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/feiyun_bay.geojson', color: '#38bdf8', center: { lon: 120.68, lat: 27.66 }, note: '近海捕捞', fisheries: ['feiyun-bay-fishery'] },
  { id: 'aojiang-bay', name: '鳌江口', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/aojiang_bay.geojson', color: '#38bdf8', center: { lon: 120.63, lat: 27.51 }, note: '近海捕捞', fisheries: ['aojiang-bay-fishery'] },
  { id: 'dongtou-bay', name: '洞头列岛海域', kind: '海湾', group: '浙江重点海湾', geojson: '/static/regions/dongtou_bay.geojson', color: '#38bdf8', center: { lon: 121.06, lat: 27.99 }, note: '大黄鱼、海藻', fisheries: ['dongtou-bay-fishery'] },

  // —— 重点渔场 / 养殖区 ——
  { id: 'zhoushan', name: '舟山渔场', kind: '渔场', group: '重点渔场', geojson: '/static/regions/zhoushan.geojson', color: '#f59e0b', center: { lon: 122.06, lat: 29.93 }, note: '近海捕捞渔场，50km→9km 精细化预报案例', fisheries: ['zhoushan-fishing'] },
  { id: 'ningde', name: '福建宁德大黄鱼养殖区', kind: '养殖区', group: '重点渔场', geojson: '/static/regions/ningde.geojson', color: '#10b981', center: { lon: 119.88, lat: 26.68 }, note: '大黄鱼养殖选址与风险预警案例', fisheries: ['ningde-aqua'] },
  { id: 'liaolu-coast', name: '辽宁山东近海渔场', kind: '渔场', group: '重点渔场', geojson: '/static/regions/liaolu_coast.geojson', color: '#f472b6', center: { lon: 120.53, lat: 38.69 }, note: '渤海—黄海北部渔场群', fisheries: ['liaodong-bay-fishery', 'laizhou-bay-fishery', 'yanwei-fishery', 'shidao-fishery', 'lianqingshi-fishery', 'haizhou-bay-fishery'] },
];

export const REGION_GROUPS = ['浙江重点海湾', '重点渔场'];
