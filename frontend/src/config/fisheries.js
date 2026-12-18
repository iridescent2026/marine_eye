// 渔场点位 + 灾害预警（静态数据，纯前端，无需后端）
// 坐标已按 geojson 岸线质心对齐，保证飞跃终点落在真实湾/渔场区域
export const FISHERIES = [
  {
    id: 'zhoushan-fishing',
    name: '舟山远洋捕捞渔场',
    type: '捕捞',
    species: '带鱼、小黄鱼、鲳鱼',
    depth: '40–120 m',
    lon: 122.06,
    lat: 29.93,
    color: '#f59e0b',
    note: '50km→9km 精细化预报示范渔场',
    risks: ['台风风暴潮', '赤潮', '低氧'],
  },
  {
    id: 'ningde-aqua',
    name: '福建宁德大黄鱼养殖区',
    type: '养殖',
    species: '大黄鱼',
    depth: '5–30 m',
    lon: 119.88,
    lat: 26.68,
    color: '#10b981',
    note: '养殖选址 / 高温热害风险预警案例',
    risks: ['高温热害', '赤潮'],
  },

  // 浙江 12 重点海湾（各自独立，坐标已对齐岸线质心）
  { id: 'hangzhou-bay-fishery', name: '杭州湾渔场', type: '近海', species: '鳗苗、鲈鱼、鲻鱼', depth: '5–20 m', lon: 121.34, lat: 30.31, color: '#38bdf8', note: '杭州湾近海渔场', risks: ['台风风暴潮', '赤潮'] },
  { id: 'xiangshan-bay-fishery', name: '象山港渔场', type: '养殖', species: '大黄鱼、梭子蟹、鲈鱼', depth: '5–40 m', lon: 121.75, lat: 29.52, color: '#38bdf8', note: '象山港养殖与增殖放流区', risks: ['台风风暴潮', '低氧'] },
  { id: 'sanmen-bay-fishery', name: '三门湾渔场', type: '养殖', species: '青蟹、缢蛏、对虾', depth: '5–30 m', lon: 121.66, lat: 29.07, color: '#38bdf8', note: '三门湾青蟹主产区', risks: ['台风风暴潮', '高温热害'] },
  { id: 'aiwan-bay-fishery', name: '隘顽湾渔场', type: '近海', species: '贝类、虾', depth: '5–25 m', lon: 121.58, lat: 28.73, color: '#38bdf8', note: '隘顽湾近海捕捞', risks: ['台风风暴潮', '赤潮'] },
  { id: 'pubagang-bay-fishery', name: '浦坝港渔场', type: '养殖', species: '缢蛏、泥蚶', depth: '3–20 m', lon: 121.57, lat: 28.45, color: '#38bdf8', note: '浦坝港滩涂贝类养殖', risks: ['台风风暴潮', '低氧'] },
  { id: 'jiantiaogang-bay-fishery', name: '健跳港渔场', type: '养殖', species: '对虾、青蟹', depth: '3–20 m', lon: 121.56, lat: 28.38, color: '#38bdf8', note: '健跳港虾蟹养殖', risks: ['台风风暴潮', '高温热害'] },
  { id: 'haimen-bay-fishery', name: '椒江口渔场', type: '近海', species: '带鱼、小黄鱼', depth: '10–50 m', lon: 121.56, lat: 28.67, color: '#38bdf8', note: '台州湾（椒江口）近海渔场', risks: ['台风风暴潮', '赤潮'] },
  { id: 'yueqing-bay-fishery', name: '乐清湾渔场', type: '养殖', species: '牡蛎、缢蛏、青蟹', depth: '3–30 m', lon: 121.15, lat: 28.15, color: '#38bdf8', note: '乐清湾牡蛎与贝类养殖', risks: ['台风风暴潮', '赤潮'] },
  { id: 'oujiang-bay-fishery', name: '温州湾渔场', type: '近海', species: '带鱼、鲳鱼、虾', depth: '10–50 m', lon: 121.00, lat: 28.01, color: '#38bdf8', note: '瓯江口（温州湾）近海渔场', risks: ['台风风暴潮', '低氧'] },
  { id: 'feiyun-bay-fishery', name: '飞云江口渔场', type: '近海', species: '虾、蟹', depth: '5–30 m', lon: 120.68, lat: 27.66, color: '#38bdf8', note: '飞云江口近海捕捞', risks: ['台风风暴潮', '低氧'] },
  { id: 'aojiang-bay-fishery', name: '鳌江口渔场', type: '近海', species: '贝类、虾', depth: '5–30 m', lon: 120.63, lat: 27.51, color: '#38bdf8', note: '鳌江口近海捕捞', risks: ['台风风暴潮', '赤潮'] },
  { id: 'dongtou-bay-fishery', name: '洞头列岛渔场', type: '近海', species: '大黄鱼、海藻', depth: '10–60 m', lon: 121.06, lat: 27.99, color: '#38bdf8', note: '洞头列岛海域渔场', risks: ['台风风暴潮', '赤潮'] },

  // 辽宁山东沿海渔场（渤海 / 黄海北部，真实渔场占位）
  { id: 'liaodong-bay-fishery', name: '辽东湾渔场', type: '捕捞', species: '对虾、海蜇、毛蚶', depth: '5–30 m', lon: 120.8, lat: 40.5, color: '#f472b6', note: '辽东湾对虾主产区', risks: ['海冰', '低温寒潮'] },
  { id: 'laizhou-bay-fishery', name: '莱州湾渔场', type: '捕捞', species: '对虾、梭鱼、毛蚶', depth: '5–20 m', lon: 119.5, lat: 37.3, color: '#f472b6', note: '莱州湾滩涂贝类与对虾', risks: ['海冰', '低温寒潮', '赤潮'] },
  { id: 'yanwei-fishery', name: '烟威渔场', type: '捕捞', species: '带鱼、鲅鱼、鲐鱼', depth: '20–80 m', lon: 122.2, lat: 37.6, color: '#f472b6', note: '烟台—威海近海渔场', risks: ['海冰', '风暴潮'] },
  { id: 'shidao-fishery', name: '石岛渔场', type: '捕捞', species: '带鱼、鳀鱼、鲐鱼', depth: '30–100 m', lon: 122.6, lat: 36.8, color: '#f472b6', note: '荣成石岛渔场', risks: ['海冰', '风暴潮'] },
  { id: 'lianqingshi-fishery', name: '连青石渔场', type: '捕捞', species: '鳀鱼、鲐鱼、鲳鱼', depth: '30–100 m', lon: 121.5, lat: 35.5, color: '#f472b6', note: '连青石中上层渔场', risks: ['风暴潮', '赤潮'] },
  { id: 'haizhou-bay-fishery', name: '海州湾渔场', type: '捕捞', species: '对虾、带鱼、乌贼', depth: '10–60 m', lon: 119.8, lat: 34.8, color: '#f472b6', note: '海州湾近海渔场', risks: ['低温寒潮', '赤潮'] },
];

// 预警级别：红/橙/黄/蓝
export const WARNINGS = [
  {
    id: 'red-tide',
    title: '赤潮预警',
    level: '橙色',
    color: '#f97316',
    area: '浙江近海（舟山–宁波）',
    time: '未来 24–48 小时',
    cause: '叶绿素浓度异常升高',
    advice: '暂停贝类采捕，加强水质监测',
  },
  {
    id: 'hypoxia',
    title: '低氧/缺氧预警',
    level: '红色',
    color: '#ef4444',
    area: '长江口外低氧区',
    time: '未来 12 小时',
    cause: '溶解氧低于 2 mg/L',
    advice: '养殖网箱适当降低密度、增氧',
  },
  {
    id: 'heat',
    title: '高温热害预警',
    level: '黄色',
    color: '#eab308',
    area: '福建宁德养殖区',
    time: '未来 48 小时',
    cause: '表层水温超 28°C',
    advice: '大黄鱼投喂减量，注意网箱遮阴',
  },
  {
    id: 'storm',
    title: '台风风暴潮预警',
    level: '蓝色',
    color: '#3b82f6',
    area: '西北太平洋海域',
    time: '未来 72 小时',
    cause: '台风影响海浪与增水',
    advice: '渔船回港避风，养殖设施加固',
  },
];

export const LEVEL_COLOR = {
  红色: '#ef4444',
  橙色: '#f97316',
  黄色: '#eab308',
  蓝色: '#3b82f6',
};
