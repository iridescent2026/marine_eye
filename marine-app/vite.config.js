import { defineConfig } from 'vite'

// 构建默认挂 /m/（后端同源托管与线上静态站沿用）；
// 静态演示站构建时用 MARINE_APP_BASE=/ 把它直接放到站点根（入口页 = 工作台主页面）
export default defineConfig(({ command }) => ({
  base: process.env.MARINE_APP_BASE || (command === 'build' ? '/m/' : '/'),
}))
