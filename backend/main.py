import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from backend.api.routers import config, fishery, isoexport, profile, raster, times, vector, volume, weather
from backend.core import paths

STATIC_DIR = paths.resource_dir("backend", "static")
TILES_DIR = paths.data_dir("tiles")
FRONTEND_DIR = paths.frontend_dist()
MOBILE_DIR = paths.mobile_dist()
APP_VERSION = paths.app_version()
os.makedirs(TILES_DIR, exist_ok=True)
os.makedirs(STATIC_DIR, exist_ok=True)

app = FastAPI(title="Marine Eye API", version=APP_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(config.router, prefix="/api", tags=["config"])
app.include_router(times.router, prefix="/api", tags=["times"])
app.include_router(raster.router, prefix="/api", tags=["raster"])
app.include_router(volume.router, prefix="/api", tags=["volume"])
app.include_router(isoexport.router, prefix="/api", tags=["isoexport"])
app.include_router(profile.router, prefix="/api", tags=["profile"])
app.include_router(weather.router, prefix="/api", tags=["weather"])
app.include_router(vector.router, prefix="/api", tags=["vector"])
app.include_router(fishery.router, prefix="/api", tags=["fishery"])


@app.get("/api/health")
def health():
    """启动器与打包自检用的健康检查。"""
    return {"status": "ok", "version": APP_VERSION, "ui": bool(FRONTEND_DIR), "mobile": bool(MOBILE_DIR)}


app.mount("/tiles", StaticFiles(directory=TILES_DIR, check_dir=True), name="tiles")
app.mount("/static", StaticFiles(directory=STATIC_DIR, check_dir=True), name="static")

if MOBILE_DIR:
    # 工作台主页面（marine-app）挂在 /m/，APK 壳与手机浏览器访问这里
    app.mount("/m", StaticFiles(directory=MOBILE_DIR, html=True), name="mobile")

if FRONTEND_DIR:
    # 三维海图挂在 /map/（frontend 构建时 base=/map/），根路径让给工作台主页面
    app.mount("/map", StaticFiles(directory=FRONTEND_DIR, html=True), name="webui")


@app.get("/")
def root():
    # 入口页 = 工作台主页面；再由主页面「进入可视化系统」进 /map/index.html
    if MOBILE_DIR:
        return RedirectResponse("/m/index.html")
    return {"message": "Marine Eye FastAPI Server Running"}
