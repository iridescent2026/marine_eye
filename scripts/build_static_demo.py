#!/usr/bin/env python
"""构建「静态演示站点」：无后端，纯静态文件，供演示/手机 APK 壳加载。

流程：
1. 用本地 FastAPI（mock 数据）预生成接口数据 → build/static-demo/demo-data/
   （栅格 PNG、矢量场、等值面 3D Tiles、剖面/天气夹具），生成计划见 scripts/static-demo-plan.json
2. 构建三维海图前端（VITE_STATIC_DEMO=1，/api/* 改读 /demo-data 静态文件）
3. 构建移动端前端（marine-app，挂在 /m/）
4. 合并进 build/static-demo/site/：可直接上传任意静态托管（Qoder Sites 等）

用法（仓库根目录）：
    .venv/Scripts/python.exe scripts/build_static_demo.py
"""
import io
import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAN_PATH = os.path.join(ROOT, "scripts", "static-demo-plan.json")
BUILD = os.path.join(ROOT, "build", "static-demo")
WORK_DATA = os.path.join(BUILD, "demo-data")
SITE = os.path.join(BUILD, "site")
# Qoder Sites 部署包上限约 50 MiB（raw 与 zip 都算），留一点余量
MAX_BYTES = 48 * 1024 * 1024

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass


def dir_size(path: str) -> int:
    total = 0
    for base, _, files in os.walk(path):
        for name in files:
            total += os.path.getsize(os.path.join(base, name))
    return total


def shrink_png(png: bytes, colors: int = 256) -> bytes:
    """栅格/装饰大图压成调色板 PNG（体积降一个量级，演示够用）"""
    from PIL import Image

    image = Image.open(io.BytesIO(png))
    if image.mode != "RGBA":
        image = image.convert("RGBA")
    try:
        quantized = image.quantize(colors=colors, method=Image.Quantize.FASTOCTREE)
    except Exception:
        return png
    buf = io.BytesIO()
    quantized.save(buf, format="PNG", optimize=True)
    out = buf.getvalue()
    return out if len(out) < len(png) else png


def write_file(path: str, data: bytes) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)


def main() -> int:
    with open(PLAN_PATH, encoding="utf-8") as f:
        plan = json.load(f)

    sys.path.insert(0, ROOT)
    from fastapi.testclient import TestClient
    from backend.main import app

    client = TestClient(app)

    if os.path.isdir(WORK_DATA):
        shutil.rmtree(WORK_DATA)
    os.makedirs(WORK_DATA)

    def get_ok(path: str, timeout=120):
        resp = client.get(path)
        if resp.status_code != 200:
            body = resp.text[:200] if hasattr(resp, "text") else ""
            raise RuntimeError(f"GET {path} -> HTTP {resp.status_code} {body}")
        return resp

    def get_json(path: str):
        return get_ok(path).json()

    # ---------- 1. config / times ----------
    cfg = get_json("/api/config")
    cfg["regions"] = {
        key: value for key, value in cfg["regions"].items() if key == "global"
    }  # 静态演示只开放 global 区域（只有它为全量栅格/等值面预生成数据）
    write_file(os.path.join(WORK_DATA, "config.json"), json.dumps(cfg, ensure_ascii=False).encode("utf-8"))
    write_file(os.path.join(WORK_DATA, "times.json"), get_ok("/api/times").content)

    single = plan["single_time"]
    sample = plan["sample_point"]
    lat, lon = sample["lat"], sample["lon"]

    # ---------- 2. 栅格 PNG ----------
    def raster_png(variable: str, time_index: int, depth_index: int) -> bytes:
        resp = get_ok(
            f"/api/raster?variable={variable}&time_index={time_index}&depth_index={depth_index}&region=global"
        )
        return shrink_png(resp.content)

    count = 0
    for var in plan["raster_variables"]:
        if var not in cfg["variables"]:
            raise RuntimeError(f"行配置有未知要素：{var}")
        if var == "temperature":
            for tt in plan["temperature_times"]:
                for dd in plan["temperature_depths"]:
                    png = raster_png(var, tt, dd)
                    write_file(os.path.join(WORK_DATA, "raster", f"temperature_t{tt}_d{dd}.png"), png)
                    count += 1
        else:
            png = raster_png(var, single, 0)
            write_file(os.path.join(WORK_DATA, "raster", f"{var}_t{single}_d0.png"), png)
            count += 1
    print(f"[demo] 栅格 PNG × {count}")

    # ---------- 3. 矢量场 ----------
    for var in plan["vectors"]:
        if var not in cfg["vector_variables"]:
            raise RuntimeError(f"行配置有未知矢量要素：{var}")
        for tt in plan["vector_times"]:
            resp = get_ok(f"/api/vector?variable={var}&time_index={tt}&region=global")
            write_file(os.path.join(WORK_DATA, f"vector_{var}_t{tt}.json"), resp.content)
    print(f"[demo] 矢量场 × {len(plan['vectors'])} 要素 × {len(plan['vector_times'])} 帧")

    # ---------- 4. 三维体数据（3D 等值面预览用） ----------
    vvar = plan["volume_variable"]
    vol = get_ok(f"/api/volume?variable={vvar}&time_index={single}&region=global")
    shape = vol.headers.get("x-shape")
    if shape != plan["volume_shape"]:
        raise RuntimeError(f"体积数据形状变了：{shape} ≠ {plan['volume_shape']}，请同步 static-demo-plan.json")
    write_file(os.path.join(WORK_DATA, f"volume_{vvar}.f32"), vol.content)
    print(f"[demo] 体数据 {vvar} {shape} ({len(vol.content) / 1e6:.1f} MB)")

    # ---------- 5. 剖面 / 天气 / 渔场夹具（固定示例点位） ----------
    for var in plan["profile_variables"]:
        vertical = get_ok(
            f"/api/profile/vertical?lat={lat}&lon={lon}&variable={var}&time_index={single}"
        )
        write_file(os.path.join(WORK_DATA, f"profile_vertical_{var}.json"), vertical.content)
        ts = get_ok(f"/api/profile/timeseries?lat={lat}&lon={lon}&variable={var}&depth_index=0")
        write_file(os.path.join(WORK_DATA, f"profile_timeseries_{var}.json"), ts.content)
    write_file(
        os.path.join(WORK_DATA, "profile_golden.json"),
        get_ok(f"/api/profile/golden?lat={lat}&lon={lon}&time_index={single}").content,
    )
    write_file(
        os.path.join(WORK_DATA, "fishery_profile.json"),
        get_ok(f"/api/fishery/profile?lat={lat}&lon={lon}").content,
    )
    write_file(
        os.path.join(WORK_DATA, "weather_now.json"),
        get_ok(f"/api/weather/now?lat={lat}&lon={lon}&hour=12").content,
    )
    print("[demo] 剖面 / 渔场 / 天气夹具完成")

    # ---------- 6. 等值面 3D Tiles ----------
    tile_count = 0
    tile_bytes = 0
    for var, isos in plan["isosurfaces"].items():
        for iso in isos:
            resp = client.get(
                f"/api/export_tileset?time_index={single}&iso_value={iso}&variable={var}&region=global"
            )
            if resp.status_code != 200:
                raise RuntimeError(
                    f"等值面 {var}={iso} 生成失败（{resp.text[:120]}）：从 static-demo-plan.json 去掉这个阈值再试"
                )
            result = resp.json()
            key = result["cache_key"]
            src_dir = os.path.join(ROOT, "tiles", key)
            dst_dir = os.path.join(WORK_DATA, "tiles", f"{var}_{iso}")
            os.makedirs(dst_dir, exist_ok=True)
            with open(os.path.join(src_dir, "tileset.json"), encoding="utf-8") as f:
                tileset = json.load(f)
            if tileset["root"]["content"]["uri"] != "iso.b3dm":
                raise RuntimeError(f"{var}={iso} tileset.json 的 content.uri 不是 iso.b3dm")
            for name in ("tileset.json", "iso.b3dm"):
                src = os.path.join(src_dir, name)
                shutil.copyfile(src, os.path.join(dst_dir, name))
                tile_bytes += os.path.getsize(src)
            tile_count += 1
    print(f"[demo] 等值面 3D Tiles × {tile_count}（{tile_bytes / 1e6:.1f} MB）")
    print(f"[demo] demo-data 合计 {dir_size(WORK_DATA) / 1e6:.1f} MB")

    # ---------- 7. 构建前端并合并站点 ----------
    node = shutil.which("node")
    if not node:
        raise RuntimeError("找不到 node")
    if os.path.isdir(SITE):
        shutil.rmtree(SITE)

    frontend_dir = os.path.join(ROOT, "frontend")
    frontend_vite = os.path.join(frontend_dir, "node_modules", "vite", "bin", "vite.js")
    if not os.path.isfile(frontend_vite):
        raise RuntimeError("frontend/node_modules 不完整：先在 frontend 目录执行 npm ci --legacy-peer-deps")
    # 三维海图挂在 /map/（frontend 构建默认 base=/map/，这里显式再指定一次）
    map_site = os.path.join(SITE, "map")
    env = dict(os.environ, VITE_STATIC_DEMO="1", VITE_BASE="/map/")
    subprocess.check_call(
        [node, frontend_vite, "build", "--outDir", map_site, "--emptyOutDir"],
        cwd=frontend_dir,
        env=env,
    )

    shutil.copytree(WORK_DATA, os.path.join(SITE, "demo-data"))
    shutil.copytree(
        os.path.join(ROOT, "backend", "static", "regions"),
        os.path.join(SITE, "static", "regions"),
    )

    # 工作台主页面（marine-app）放站点根：打开站点根路径就是主页面，再由主页面进入 /map/ 的三维海图
    app_dir = os.path.join(ROOT, "marine-app")
    app_vite = os.path.join(app_dir, "node_modules", "vite", "bin", "vite.js")
    if not os.path.isfile(app_vite):
        raise RuntimeError("marine-app/node_modules 不完整：先在 marine-app 目录执行 npm ci")
    env_app = dict(os.environ, MARINE_APP_BASE="/")
    subprocess.check_call([node, app_vite, "build"], cwd=app_dir, env=env_app)
    app_dist = os.path.join(app_dir, "dist")
    for name in os.listdir(app_dist):
        src = os.path.join(app_dist, name)
        dst = os.path.join(SITE, name)
        if os.path.isdir(src):
            shutil.copytree(src, dst, dirs_exist_ok=True)
        else:
            shutil.copyfile(src, dst)
    # 大背景图同样压成调色板 PNG（原图 4 MB+，压完 ~0.3 MB）
    for name in ("brush.png", "coast.png", "ocean.png"):
        path = os.path.join(SITE, name)
        if os.path.isfile(path):
            write_file(path, shrink_png(open(path, "rb").read()))
    # 兼容旧地址 /m/index.html（老 APK、旧链接）：页面里是根绝对路径，复制 html 与相对图即可
    os.makedirs(os.path.join(SITE, "m"), exist_ok=True)
    for name in ("index.html", "logo.png", "app.webmanifest", "brush.png", "coast.png", "ocean.png"):
        src = os.path.join(SITE, name)
        if os.path.isfile(src):
            shutil.copyfile(src, os.path.join(SITE, "m", name))

    # 可选：把从 Release 下下来的 APK 放到 build/static-demo/MarineEye.apk，
    # 站点会顺带提供国内更稳的镜像下载 /download/MarineEye.apk
    apk_src = os.path.join(BUILD, "MarineEye.apk")
    if os.path.isfile(apk_src):
        os.makedirs(os.path.join(SITE, "download"), exist_ok=True)
        shutil.copyfile(apk_src, os.path.join(SITE, "download", "MarineEye.apk"))
        print("[demo] 已附 APK 镜像下载：/download/MarineEye.apk")

    # ---------- 8. 自检 ----------
    required = [
        "index.html",
        "m/index.html",
        "map/index.html",
        "map/cesium/Cesium.js",
        "logo.png",
        "demo-data/config.json",
        "demo-data/times.json",
        "demo-data/weather_now.json",
        "demo-data/fishery_profile.json",
        "demo-data/profile_golden.json",
        "demo-data/volume_" + plan["volume_variable"] + ".f32",
        "static/regions/zhoushan.geojson",
    ]
    for var in plan["raster_variables"]:
        if var == "temperature":
            required.append(f"demo-data/raster/temperature_t{plan['temperature_times'][0]}_d0.png")
        else:
            required.append(f"demo-data/raster/{var}_t{single}_d0.png")
    for var, isos in plan["isosurfaces"].items():
        for iso in isos:
            required += [f"demo-data/tiles/{var}_{iso}/tileset.json", f"demo-data/tiles/{var}_{iso}/iso.b3dm"]
    missing = [rel for rel in required if not os.path.isfile(os.path.join(SITE, rel))]
    if missing:
        raise RuntimeError("站点缺文件：" + ", ".join(missing[:10]))
    root_html = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()
    if "/assets/" not in root_html:
        raise RuntimeError("站点首页（工作台主页面）没有引用打包后的 assets")
    map_html = open(os.path.join(SITE, "map", "index.html"), encoding="utf-8").read()
    if "/map/assets/" not in map_html or "/map/cesium/" not in map_html:
        raise RuntimeError("三维海图页没有挂到 /map/ 下（检查 frontend 构建 base）")

    total = dir_size(SITE)
    print(f"[demo] 站点文件数 {sum(len(f) for _, _, f in os.walk(SITE))}，总大小 {total / 1e6:.1f} MB")
    if total > MAX_BYTES:
        print(f"[demo] 超过 {MAX_BYTES / 1e6:.0f} MB 限额：需要精简 static-demo-plan.json（等值面/时间帧）")
        return 1
    print(f"[demo] 完成：{SITE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
