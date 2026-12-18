// 打包配置自检（纯静态，不起服务）：把「出包链路上踩过 / 容易断的约定」钉成断言。
// 用法：node scripts/check-package.mjs
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(path.join(root, rel), 'utf8')
const exists = (rel) => existsSync(path.join(root, rel))

let fails = 0
const ok = (cond, msg) => {
  if (cond) console.log(`  OK   ${msg}`)
  else {
    fails += 1
    console.log(`  FAIL ${msg}`)
  }
}

const pkg = JSON.parse(read('package.json'))
const iss = read('desktop/marine-eye.iss')
const launcher = read('desktop/launcher.py')
const buildExe = read('desktop/build_exe.py')
const mainPy = read('backend/main.py')
const pathsPy = read('backend/core/paths.py')
const tilesetPy = read('backend/services/tileset_service.py')
const workflow = read('.github/workflows/windows-release.yml')
const readme = read('README.md')
const gitignore = read('.gitignore')
const indexHtml = read('frontend/index.html')

// ---- 版本号唯一来源 ----
ok(/^\d+\.\d+\.\d+$/.test(pkg.version), `package.json 版本号是 x.y.z（当前 ${pkg.version}）`)
ok(buildExe.includes("os.path.join(ROOT, \"package.json\")"), 'build_exe.py 从仓库根 package.json 读版本号')
ok(pathsPy.includes('resource_dir("package.json")'), '后端版本号也读 package.json（/api/health 回传）')
ok(workflow.includes("require('./package.json').version"), '工作流从 package.json 读版本号')
ok(workflow.includes('GITHUB_REF_NAME') && workflow.includes('不一致'), 'tag 与 package.json 版本不一致时直接失败')

// ---- 安装包脚本 ----
ok(iss.includes('OutputBaseFilename=MarineEye-Setup'), '安装包产物名固定为 MarineEye-Setup（latest 下载链接不变）')
ok(
  iss.includes('#define AppNameEn "MarineEye"') && iss.includes('#define AppExe "MarineEye.exe"') &&
    iss.includes('Source: "..\\dist\\{#AppNameEn}\\*"'),
  '安装包收集 PyInstaller 的 dist/MarineEye 目录'
)
ok(iss.includes('Filename: "{app}\\{#AppExe}"'), '快捷方式指向 MarineEye.exe')
ok(iss.includes('PrivilegesRequired=lowest'), '按当前用户安装，不弹管理员权限框')
ok(exists('desktop/icon.ico') && iss.includes('SetupIconFile=icon.ico'), '安装包图标 desktop/icon.ico 存在')
ok(
  exists('desktop/languages/ChineseSimplified.isl') &&
    iss.includes('languages\\ChineseSimplified.isl'),
  '中文安装界面语言文件已随仓库携带'
)

// ---- 启动器 ----
ok(launcher.includes('/api/health'), '启动器用 /api/health 等服务就绪后再开窗')
ok(launcher.includes('--app='), '启动器用 Edge 应用窗口模式打开（独立窗口，不是标签页）')
ok(launcher.includes('MARINE_EYE_NO_WINDOW'), '启动器支持无窗口自检模式')
ok(launcher.includes('MARINE_EYE_PORT'), '启动器支持固定端口（自检用）')
ok(launcher.includes('proc.wait()') && launcher.includes('should_exit = True'), '关闭应用窗口后服务随之退出')
ok(launcher.includes('base_url + "/m/index.html"'), '桌面版启动器打开主页面 /m/index.html（再由主页面进入三维海图）')
ok(read('frontend/src/components/AppShell.jsx').includes('返回工作台') && read('frontend/src/components/AppShell.jsx').includes('href="/"'), '三维海图顶栏有「返回工作台」入口（回根路径主页面）')
ok(read('frontend/vite.config.js').includes("'/map/'"), '三维海图构建挂在 /map/（dev 仍为根）')
ok(read('marine-app/vite.config.js').includes('MARINE_APP_BASE'), '移动端构建支持 MARINE_APP_BASE 切换根路径 / /m/')
ok(read('marine-app/src/Mobile.jsx').includes("'/map/index.html'"), '主页面「进入可视化系统」指向 /map/index.html')
const landscapeCss = read('marine-app/src/landscape.css')
ok(landscapeCss.includes('(orientation: landscape)') && read('marine-app/src/main.jsx').includes("import './landscape.css'"), '移动端主页面有横屏适配样式并已引入')
ok(landscapeCss.includes('grid-template-areas') && landscapeCss.includes('"hero  head"'), '横屏首页是左右两栏布局（主视觉 + 巡测数据）')

// ---- 可执行目录 ----
ok(buildExe.includes('--windowed') && buildExe.includes('--onedir'), 'PyInstaller 用 onedir + windowed')
ok(buildExe.includes("os.path.join(ROOT, 'frontend', 'dist')") && buildExe.includes("webui"), '前端 dist 带进包内 webui/')
ok(buildExe.includes("os.path.join(ROOT, 'marine-app', 'dist')") && buildExe.includes("mobileweb"), '移动端 marine-app dist 带进包内 mobileweb/')
ok(buildExe.includes("os.path.join(ROOT, 'backend', 'static')"), 'backend/static 带进包内')
ok(buildExe.includes('uvicorn.protocols.http.auto'), 'uvicorn 动态加载的模块已写进 hidden-import')

// ---- 后端打包适配 ----
ok(mainPy.includes('app.mount("/map", StaticFiles(directory=FRONTEND_DIR, html=True)'), '三维海图挂在 /map/')
ok(mainPy.includes('app.mount("/m", StaticFiles(directory=MOBILE_DIR, html=True)'), '后端把移动端前端挂在 /m/')
ok(mainPy.includes('return RedirectResponse("/m/index.html")'), '根路径重定向到工作台主页面 /m/index.html')
ok(mainPy.includes('@app.get("/api/health")'), '后端提供 /api/health')
ok(!tilesetPy.includes('localhost:5002'), 'tileset_service 不再写死 localhost:5002')
ok(tilesetPy.includes('tileset_url": f"/tiles/{key}/tileset.json"'), 'tileset_url 返回相对路径')
ok(pathsPy.includes('LOCALAPPDATA') && pathsPy.includes('MARINE_EYE_DATA_DIR'), '打包后可写目录落 LOCALAPPDATA，可用 MARINE_EYE_DATA_DIR 覆盖')

// ---- 工作流 ----
ok(workflow.includes('workflow_dispatch') && workflow.includes('- "v*"'), '工作流支持手动触发与 v* tag 触发')
ok(workflow.includes('node-version: "24"') && workflow.includes('python-version: "3.13"'), '工作流用 Node 24 + Python 3.13')
ok(workflow.includes('python desktop/build_exe.py'), '工作流调用 build_exe.py')
ok(workflow.includes('node scripts/smoke-packaged.mjs dist/MarineEye/MarineEye.exe'), '发版前先跑打包产物自检')
ok(workflow.includes('desktop\\\\marine-eye.iss'), '工作流编译安装包脚本')
ok(workflow.includes('gh release') && workflow.includes('MarineEye-Setup.exe'), '工作流把 MarineEye-Setup.exe 挂到 GitHub Release')
ok(workflow.includes('ci-win-log'), '失败时把构建日志推到 ci-win-log 分支（匿名读不到 Actions 日志）')
ok(workflow.includes('permissions:') && workflow.includes('contents: write'), '工作流声明 contents: write（发 Release 与推日志分支）')

// ---- 文档与忽略 ----
const fixedUrl = 'https://github.com/iridescent2026/marine_eye/releases/latest/download/MarineEye-Setup.exe'
ok(readme.includes(fixedUrl), 'README 写明固定下载链接 releases/latest/download/MarineEye-Setup.exe')
ok(/^dist\/?$/m.test(gitignore) && /^build\/?$/m.test(gitignore), '.gitignore 忽略构建产物 dist/ 与 build/')
ok(indexHtml.includes('rel="icon"') && exists('frontend/public/logo.png'), '前端带 favicon（应用窗口/任务栏图标）')

// ---- 静态演示站（Qoder Sites / 任意静态托管） ----
const plan = JSON.parse(read('scripts/static-demo-plan.json'))
const demoMode = read('frontend/src/lib/demoMode.js')
const demoBuild = read('scripts/build_static_demo.py')
const mainJsx = read('frontend/src/main.jsx')
const oceanHook = read('frontend/src/hooks/useOceanField.js')
const capCfg = JSON.parse(read('marine-app/capacitor.config.json'))
ok(
  Array.isArray(plan.temperature_times) && plan.temperature_times.length > 0 &&
    plan.temperature_depths.includes(0) && plan.vector_times.length > 0,
  '静态演示计划有效（温度帧/深度/矢量帧）'
)
ok(
  Object.keys(plan.isosurfaces).length > 0 &&
    Object.keys(plan.isosurfaces).every((v) => ['temperature', 'salinity', 'chlorophyll', 'oxygen'].includes(v)),
  '静态演示计划的等值面要素都在 3D 等值面模块里'
)
ok(plan.volume_shape === '31,189,141', '静态演示体数据形状与后端一致（31,189,141）')
for (const api of [
  '/api/config',
  '/api/times',
  '/api/raster',
  '/api/vector',
  '/api/volume',
  '/api/export_tileset',
  '/api/profile/vertical',
  '/api/profile/timeseries',
  '/api/profile/golden',
  '/api/fishery/profile',
  '/api/weather/now',
]) {
  ok(demoMode.includes(`'${api}'`), `静态演示覆盖接口 ${api}`)
}
ok(mainJsx.includes('installDemoFetch()'), 'main.jsx 在渲染前安装静态演示 fetch 包装')
ok(oceanHook.includes('rasterUrl('), '栅格图片地址走 rasterUrl（Cesium 不经过 fetch 包装）')
ok(
  demoBuild.includes('VITE_STATIC_DEMO') && demoBuild.includes('VITE_BASE="/map/"') &&
    demoBuild.includes('MARINE_APP_BASE="/"') &&
    demoBuild.includes('"map/index.html"') && demoBuild.includes('"m/index.html"') &&
    demoBuild.includes('demo-data'),
  'build_static_demo.py：站点根=主页面、/map/=三维海图、/m/ 兼容旧入口、demo-data 预生成'
)
ok(
  /^https:\/\//.test(capCfg.server.url) && !capCfg.server.url.includes('REPLACE-ME') &&
    Array.isArray(capCfg.server.allowNavigation) &&
    capCfg.server.allowNavigation.includes(new URL(capCfg.server.url).host) &&
    ['/index.html', '/m/index.html'].includes(new URL(capCfg.server.url).pathname),
  `APK server.url 指向线上静态站主页面（${capCfg.server.url}）`
)
ok(
  readme.includes('https://marine-eye-yc5z6ejvpmh.qoder.website/') &&
    readme.includes('marine-eye-yc5z6ejvpmh.qoder.website/map/index.html') &&
    readme.includes('scripts/build_static_demo.py'),
  'README 写明静态演示站地址（根=主页面，/map/=三维海图）与重建命令'
)

console.log(fails === 0 ? '\n[check-package] PASS' : `\n[check-package] FAIL (${fails})`)
process.exit(fails === 0 ? 0 : 1)
