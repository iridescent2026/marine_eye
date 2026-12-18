import { defineConfig } from 'vite'

// 构建产物挂在后端同一域名的 /m/ 下（桌面版与线上部署都走 /m/），
// 本地 dev 仍在根路径，方便直接开 http://127.0.0.1:5180/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/m/' : '/',
}))
