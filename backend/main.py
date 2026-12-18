import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.api.routers import config, fishery, isoexport, profile, raster, times, vector, volume, weather

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TILES_DIR = os.path.normpath(os.path.join(BASE_DIR, "..", "tiles"))
STATIC_DIR = os.path.join(BASE_DIR, "static")
os.makedirs(TILES_DIR, exist_ok=True)
os.makedirs(STATIC_DIR, exist_ok=True)

app = FastAPI(title="Marine Eye API", version="1.0.0")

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

app.mount("/tiles", StaticFiles(directory=TILES_DIR, check_dir=True), name="tiles")
app.mount("/static", StaticFiles(directory=STATIC_DIR, check_dir=True), name="static")


@app.get("/")
def root():
    return {"message": "Marine Eye FastAPI Server Running"}
