// 打包产物自检：起 dist/MarineEye/MarineEye.exe（无窗口模式）→ 逐个探接口 → 结束进程。
// 用法：node scripts/smoke-packaged.mjs [exe 路径]
// 这条自检专门抓「PyInstaller 漏依赖」：matplotlib / scipy / pyvista+vtk / trimesh / pyproj 各走一遍真实接口。
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const exe = path.resolve(root, process.argv[2] || 'dist/MarineEye/MarineEye.exe')
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))

let fails = 0
const ok = (cond, label, extra = '') => {
  if (cond) console.log(`  OK   ${label}${extra ? ' — ' + extra : ''}`)
  else {
    fails += 1
    console.log(`  FAIL ${label}${extra ? ' — ' + extra : ''}`)
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer()
    srv.once('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

async function waitHealth(baseUrl, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`)
      if (res.ok) return await res.json()
    } catch {
      // 服务还没起来，继续等
    }
    await sleep(400)
  }
  return null
}

async function main() {
  if (!existsSync(exe)) {
    console.error('找不到可执行文件:', exe)
    process.exit(1)
  }
  const port = await freePort()
  const dataDir = mkdtempSync(path.join(tmpdir(), 'marine-eye-smoke-'))
  const base = `http://127.0.0.1:${port}`
  console.log(`[smoke] ${path.basename(exe)} @ ${base}  (data: ${dataDir})`)

  const child = spawn(exe, [], {
    env: {
      ...process.env,
      MARINE_EYE_PORT: String(port),
      MARINE_EYE_NO_WINDOW: '1',
      MARINE_EYE_DATA_DIR: dataDir,
    },
    stdio: 'ignore',
  })
  let exited = false
  child.once('exit', () => {
    exited = true
  })

  try {
    const health = await waitHealth(base, 180000)
    ok(health?.status === 'ok', '服务在 180 秒内就绪 /api/health', health ? `v${health.version}` : '超时')
    if (!health) throw new Error('服务未就绪')

    ok(health.ui === true, '/api/health 报告前端已挂载 (ui:true)')
    ok(health.mobile === true, '/api/health 报告移动端已挂载 (mobile:true)')
    ok(health.version === pkg.version, '应用版本号与 package.json 一致', `${health.version} vs ${pkg.version}`)

    // 入口页：根路径重定向到 /m/index.html（工作台主页面）
    const indexRes = await fetch(`${base}/`)
    const html = await indexRes.text()
    ok(
      indexRes.status === 200 && indexRes.url.endsWith('/m/index.html') && html.includes('/m/assets/'),
      'GET / 重定向到工作台主页面 /m/index.html'
    )

    const mobileRes = await fetch(`${base}/m/index.html`)
    const mobileHtml = await mobileRes.text()
    ok(
      mobileRes.status === 200 && mobileHtml.includes('/m/assets/'),
      'GET /m/index.html 返回主页面（资源前缀 /m/）'
    )
    const mobileLogo = await fetch(`${base}/m/logo.png`)
    ok(mobileLogo.status === 200, 'GET /m/logo.png 200')
    await mobileLogo.body?.cancel()

    // 三维海图挪到了 /map/（根路径留给工作台主页面）
    const mapRes = await fetch(`${base}/map/index.html`)
    const mapHtml = await mapRes.text()
    ok(
      mapRes.status === 200 && mapHtml.includes('/map/assets/') && mapHtml.includes('/map/cesium/'),
      'GET /map/index.html 返回三维海图页（资源前缀 /map/）'
    )
    const cesium = await fetch(`${base}/map/cesium/Cesium.js`)
    ok(cesium.status === 200, 'GET /map/cesium/Cesium.js 200（Cesium 静态资源已带入包内）')
    await cesium.body?.cancel()

    const times = await (await fetch(`${base}/api/times`)).json()
    ok(Array.isArray(times) && times.length === 365, 'GET /api/times 返回 365 步', `len=${times?.length}`)

    const cfgRes = await fetch(`${base}/api/config`)
    const cfg = await cfgRes.json()
    ok(cfgRes.status === 200 && Array.isArray(cfg.depths) && cfg.depths.length === 31, 'GET /api/config 返回配置')

    const geo = await fetch(`${base}/static/regions/zhoushan.geojson`)
    ok(geo.status === 200, 'GET /static/regions/zhoushan.geojson 200')
    await geo.body?.cancel()

    const raster = await fetch(
      `${base}/api/raster?variable=temperature&time_index=0&depth_index=0&region=global`
    )
    const png = Buffer.from(await raster.arrayBuffer())
    ok(
      raster.status === 200 && png.length > 1000 && png[0] === 0x89 && png[1] === 0x50,
      'GET /api/raster 返回 PNG（matplotlib 正常）',
      `${png.length} B`
    )

    const vecRes = await fetch(`${base}/api/vector?variable=current&time_index=0&region=global`)
    const vec = await vecRes.json().catch(() => null)
    ok(
      vecRes.status === 200 && vec && Array.isArray(vec.u) && vec.u.length === vec.nx * vec.ny,
      'GET /api/vector 返回矢量场（scipy 正常）'
    )

    // 最重的一条：等值面 → glb → b3dm → tileset，把 pyvista / vtk / trimesh / pygltflib / pyproj 全走一遍
    const expRes = await fetch(
      `${base}/api/export_tileset?time_index=0&iso_value=15&variable=temperature&region=global`
    )
    const exp = await expRes.json().catch(() => null)
    ok(
      expRes.status === 200 && typeof exp?.tileset_url === 'string' && exp.tileset_url.startsWith('/tiles/'),
      'GET /api/export_tileset 生成 3D Tiles（pyvista/vtk/trimesh 正常）',
      exp?.tileset_url || JSON.stringify(exp).slice(0, 120)
    )
    if (typeof exp?.tileset_url === 'string') {
      ok(!/^https?:\/\//.test(exp.tileset_url), 'tileset_url 是相对路径（不写死 5002 端口）')
      const ts = await fetch(base + exp.tileset_url)
      const tsJson = await ts.json().catch(() => null)
      ok(ts.status === 200 && tsJson?.root?.content?.uri === 'iso.b3dm', `GET ${exp.tileset_url} 200`)
      const b3dm = await fetch(base + exp.b3dm_url)
      const bbuf = Buffer.from(await b3dm.arrayBuffer())
      ok(
        b3dm.status === 200 && bbuf.subarray(0, 4).toString() === 'b3dm',
        'GET iso.b3dm 返回 b3dm 字节',
        `${bbuf.length} B`
      )
    }
    ok(!exited, '自检期间进程未崩溃')
  } catch (err) {
    fails += 1
    console.log(`  FAIL 自检异常: ${err.message}`)
  } finally {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    } else {
      child.kill('SIGKILL')
    }
    await sleep(800)
    try {
      rmSync(dataDir, { recursive: true, force: true })
    } catch {
      // 临时目录清不掉不影响结论
    }
  }

  console.log(fails === 0 ? '\n[smoke] PASS' : `\n[smoke] FAIL (${fails})`)
  process.exit(fails === 0 ? 0 : 1)
}

main()
