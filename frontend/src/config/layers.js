// 前端要素元信息（与后端 config.py 保持一致，供快速渲染回退使用）
export const VARIABLES = {
  temperature: { label: '温度', unit: '°C', isoDefault: 15, isoMax: 30 },
  salinity: { label: '盐度', unit: 'PSU', isoDefault: 34, isoMax: 36 },
  chlorophyll: { label: '叶绿素 a（初级生产力）', unit: 'mg/m³', isoDefault: 2, isoMax: 15 },
  oxygen: { label: '溶解氧', unit: 'μmol/kg', isoDefault: 150, isoMax: 260 },
};

export const DEFAULT_REGION = 'global';
