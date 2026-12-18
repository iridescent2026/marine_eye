// 把线上地址写进 capacitor.config.json（APK 壳加载的远程地址 + 允许同域跳转）。
// 用法：node scripts/set-site-url.mjs https://your-domain.example/m/
// 约定：参数是手机端页面（marine-app）的线上地址；进入三维海图的链接是同域的根路径 /。
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (process.argv[2] || '').trim()
if (!arg) {
  console.error('用法：node scripts/set-site-url.mjs https://your-domain.example/m/')
  process.exit(1)
}
const url = new URL(arg)
if (url.protocol !== 'https:') {
  console.error('必须是 https 地址（Android 默认禁止明文 http）')
  process.exit(1)
}
// 静态托管不开目录索引：给的是目录地址（/m/）就补成 /m/index.html
if (url.pathname.endsWith('/')) url.pathname += 'index.html'

const cfgPath = path.join(root, 'capacitor.config.json')
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'))
cfg.server = { ...(cfg.server || {}), url: url.href, allowNavigation: [url.host] }
writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n')
console.log(`capacitor.config.json: server.url = ${url.href}, allowNavigation = ${url.host}`)
