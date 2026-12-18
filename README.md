# Marine Eye · 智海渔图

移动端、三维海图和后端的完整启动方法见文末。欢迎通过 [贡献指南](CONTRIBUTING.md) 参与协作。

默认使用 Cesium 自带的 Natural Earth 底图。如需在线影像，在 frontend/.env.local 中设置 VITE_CESIUM_TOKEN，使用自行申请且限制访问范围的浏览器令牌。请勿提交本地配置。

面向西北太平洋的海洋环境预报演示平台（创新创业大赛路演）。

## 启动

后端（FastAPI，端口 5002）：

```bash
cd marine-eye
python -m uvicorn backend.main:app --host 0.0.0.0 --port 5002
```

前端（Vite + React，端口 5173）：

```bash
cd marine-eye/frontend
pnpm install
pnpm dev
```

浏览器打开 http://localhost:5173

## 功能

- 海洋要素可视化：2D 栅格叠加（PNG 切片）+ 深度切换
- 3D 等值面体渲染：marching cubes → b3dm 3D Tiles，可旋转（移植自 DOVis）
- 时间轴播放：2022 年逐日共 365 步，驱动 2D 栅格与 3D 等值面
- 重点区域标注：浙江沿海、舟山、福建宁德 GeoJSON 高亮
- 渔场数据与灾害预警：静态数据打点 + 预警面板（纯前端）
- 渔场天气实况：气温 / 湿度 / 海温 / 海浪高度（和风天气实时接口 + 模拟回退）

## 数据

> 真实数据为 CMEMS（Copernicus Marine）NetCDF 文件，体积大，**不随仓库分发**。
> 代码在缺少真实文件时会自动回退到确定性模拟场，因此克隆后即可运行演示。

全局网格统一为 105–140E / 3–50N / 0.25°，时间轴为 2022 年逐日共 365 步，深度 31 层（0.5–200m）。

### 数据来源（CMEMS 产品）

| 要素 | 变量 | CMEMS 产品 | 数据集 ID | 版本 | 分辨率 |
| --- | --- | --- | --- | --- | --- |
| 温度 | `thetao` | GLOBAL_MULTIYEAR_PHY_001_030 | `cmems_mod_glo_phy_my_0.083deg_P1D-m` | 202311 | 0.083°×50 层（重采样到 0.25°×31 层） |
| 盐度 | `so` | GLOBAL_MULTIYEAR_PHY_001_030 | `cmems_mod_glo_phy_my_0.083deg_P1D-m` | 202311 | 同上 |
| 溶解氧 | `o2` | GLOBAL_MULTIYEAR_BGC_001_029 | `cmems_mod_glo_bgc_my_0.25deg_P1D-m` | 202406 | 0.25°×31 层 |
| 叶绿素 a | `chl` | GLOBAL_MULTIYEAR_BGC_001_029 | `cmems_mod_glo_bgc_my_0.25deg_P1D-m` | — | 0.25°×31 层 |
| 洋流 | `uo`/`vo` | GLOBAL_MULTIYEAR_PHY_001_030 | `cmems_mod_glo_phy_my_0.083deg_P1D-m` | 202311 | 表层 1/12° |
| 海浪 | `VHM0` | GLOBAL_MULTIYEAR_WAV_001_032 | `cmems_mod_glo_wav_my_0.2deg_PT3H-i` | 202411 | 表层 0.2° |
| 海风 | `eastward_wind`/`northward_wind` | WIND_GLO_PHY_L4_MY_012_006 | `cmems_obs-wind_glo_phy_my_l4_0.125deg_PT1H` | 202211 | 0.125° 逐时（重采样到 0.25° 逐日 + 陆地掩膜） |

CMEMS 产品门户：https://data.marine.copernicus.eu/products

### 下载方式（copernicusmarine CLI）

1. 安装并登录：

   ```bash
   pip install copernicusmarine
   copernicusmarine login   # 配置 CMEMS 账号（免费注册）
   ```

2. 运行仓库内脚本（位于 `backend/tmp/`，含完整产品 ID / 版本 / 变量 / 范围参数）：

   ```bash
   python backend/tmp/download_cmems_temp_sal_oxygen.py   # 温度 / 盐度 / 溶解氧
   python backend/tmp/download_cmems_current_wave.py      # 洋流 / 海浪
   python backend/tmp/download_cmems_wind.py              # 海风
   ```

3. 重采样（温度 / 盐度重采样到 0.25°×31 层；海风重采样到 0.25° 逐日 + 陆地掩膜）：

   ```bash
   python backend/tmp/regrid_temp_sal.py
   python backend/tmp/regrid_wind.py
   ```

### 数据路径与覆盖

各数据模块有内置默认路径，均可通过环境变量覆盖（详见 `.env.example`）：

| 要素 | 环境变量 | 说明 |
| --- | --- | --- |
| 温度 | `MARINE_EYE_TEMP_NC` | `temperature_2022.nc` |
| 盐度 | `MARINE_EYE_SAL_NC` | `salinity_2022.nc` |
| 溶解氧 | `MARINE_EYE_OXYGEN_NC` | `oxygen_o2_2022.nc` |
| 叶绿素 a | `MARINE_EYE_CHL_NC` | `029_chl_0-200m_2022_105E-140E_3N-50N.nc` |
| 洋流 | `MARINE_EYE_CURRENT_NC` | `current_uo_vo_2022.nc` |
| 海浪 | `MARINE_EYE_WAVE_NC` | `wave_vhm0_2022.nc` |
| 海风 | `MARINE_EYE_WIND_NC` | `wind_2022.nc` |

> 说明：真实数据原文件存放于外部磁盘（U 盘 / D 盘），仓库 `backend/tmp/` 内的下载与重采样脚本
> 记录了默认的本地输出路径，你可按需调整。

## 和风天气 API（可选）

天气实况接口（气温 / 湿度）使用和风天气（QWeather）实时 API；海温来自模拟温度场表层插值，海浪高度由风速经验估算。**未配置密钥时自动回退为确定性模拟数据，演示不受影响。**

获取与配置：

1. 注册并登录 [和风天气控制台](https://console.qweather.com)，创建「应用」后复制 API Key。
2. 在项目根目录复制 `.env.example` 为 `.env`，填入：

   ```bash
   QW_API_KEY=你的_API_Key
   ```

   或直接设置环境变量：

   ```bash
   export QW_API_KEY=你的_API_Key
   ```

密钥仅通过环境变量注入（`backend/api/routers/weather.py` 读取 `QW_API_KEY`），**不要提交到仓库**。

## 仓库结构

```
marine-eye/
├── backend/            # FastAPI 后端
│   ├── api/routers/    # 各接口（raster / vector / volume / weather / fishery ...）
│   ├── core/           # 数据源（真实 CMEMS + 模拟回退）
│   ├── isoGeometry/    # marching cubes
│   ├── isoExport/      # gltf / b3dm / tileset 导出
│   ├── services/       # 3D Tiles 缓存服务
│   ├── static/regions/ # 重点区域 GeoJSON
│   └── tmp/            # 数据下载 / 重采样脚本
└── frontend/           # Vite + React + Cesium 前端
```

> 生成物（`tiles/` 3D 切片缓存、`shots/` 截图、`frontend/dist/`、`node_modules/`）均不入库，运行后由程序按需生成。

## Windows 安装包（桌面软件）

下载最新安装包（固定链接，永远指向最新版）：

**https://github.com/iridescent2026/marine_eye/releases/latest/download/MarineEye-Setup.exe**

双击安装即可：装到当前用户目录、不弹管理员权限，电脑上不用装 Python / Node。安装后桌面会出现「智海渔图」图标，双击自动启动内置服务并打开独立应用窗口，关闭窗口即退出。运行缓存写在 `%LOCALAPPDATA%\MarineEye\tiles`。

发版流程（维护者）：

1. 改根目录 `package.json` 的 `version`（版本号唯一来源）。
2. 推送到 GitHub 后，在 Actions 页打开「打包并发布 Windows 安装包」点 **Run workflow**；或推一个 `v<版本>` 的 tag（必须与 `package.json` 一致，否则直接失败）。
3. 工作流依次：构建前端 → PyInstaller 打可执行目录 → 自检（起服务探接口与 3D Tiles）→ Inno Setup 编安装包 → 把 `MarineEye-Setup.exe` 挂到 GitHub Release。
4. 失败时构建日志会推到 `ci-win-log` 分支的 `win-build-fail.md`（未登录读不了 Actions 日志）。

本地构建与自检（可选）：

~~~powershell
npm.cmd --prefix frontend ci --legacy-peer-deps
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe -m pip install -r requirements-win313.txt pyinstaller
.\.venv\Scripts\python.exe desktop\build_exe.py
node scripts\smoke-packaged.mjs dist\MarineEye\MarineEye.exe
node scripts\check-package.mjs
~~~

## 静态演示站（公网 HTTPS，无需服务器）

- 站点入口 = 工作台主页面（marine-app 当前版本）：https://marine-eye-yc5z6ejvpmh.qoder.website/
- 三维海图（学长的 Cesium 页面，纯静态演示，从主页面「进入可视化系统」进入）：https://marine-eye-yc5z6ejvpmh.qoder.website/map/index.html
- 旧地址兼容：https://marine-eye-yc5z6ejvpmh.qoder.website/m/index.html 仍能打开主页面
- 安卓 APK 壳（`marine-app/capacitor.config.json` 的 `server.url`）加载的就是站点入口页；桌面版启动器打开的是同源的主页面 `/m/index.html`。
- 安卓 APK 下载：https://github.com/iridescent2026/marine_eye/releases/latest/download/MarineEye.apk （站点镜像：https://marine-eye-yc5z6ejvpmh.qoder.website/download/MarineEye.apk ）；Windows 安装包：https://github.com/iridescent2026/marine_eye/releases/latest/download/MarineEye-Setup.exe

站点没有后端：三维海图的接口数据是提前生成好的静态文件（`demo-data/`），由 `scripts/build_static_demo.py` 生成，预生成哪些时间帧、深度层、等值面阈值见 `scripts/static-demo-plan.json`。构建产物在 `build/static-demo/site/`，可直接上传任意静态托管（当前托管在 Qoder Sites）。

重建并更新线上站点：

~~~powershell
.\.venv\Scripts\python.exe scripts\build_static_demo.py
~~~

换线上地址（例如换了域名或托管）：在 `marine-app` 目录执行 `npm run site-url -- https://你的域名/`，提交后重新出 APK。静态托管不启用目录索引，APK 的 `server.url` 会写成 `/index.html`。

## 智海渔图移动端与 Windows 本地运行

本项目基于 [stevenYe666/marine_eye](https://github.com/stevenYe666/marine_eye/tree/400560578f0a4c33f686bc574cbb55d854935944) 的代码快照。原项目权利归原作者所有。本仓库的 [MIT 许可](marine-app/LICENSE) 仅适用于新增移动端代码，不覆盖原前后端、品牌图像、第三方素材和数据。新增的独立移动端位于 marine-app，原三维海图位于 frontend，FastAPI 服务位于 backend。

在 Windows PowerShell 中使用 Python 3.13 和 Node.js 24，从仓库根目录安装依赖。

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-win313.txt
npm.cmd --prefix frontend ci --legacy-peer-deps
npm.cmd --prefix marine-app ci
~~~

先运行根目录的 start.cmd 启动 API 和三维海图，再运行 marine-app/start.cmd 打开移动端。两个启动窗口都需保持运行。

- 移动端 http://127.0.0.1:5180/
- 三维海图 http://127.0.0.1:5173/
- API 文档 http://127.0.0.1:5002/docs

移动端为本机演示，海图入口指向本机。首次进入可选择地点并查看教学。地点保存在浏览器本地。巡测、预测和提醒为模拟数据，自定义地点无实测数据。未附带外部 CMEMS 数据或本地密钥文件。

安装 Microsoft Edge 后，可在 marine-app 下运行 node onboarding.cjs 和 node motion.cjs 检查引导与开场流程。生产构建使用 npm run build。
