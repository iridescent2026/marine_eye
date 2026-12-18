"""矢量场（洋流 / 海风）表层场，供前端粒子流渲染。

返回按行优先（lat-major）展平的一维数组，避免嵌套 JSON 过大；
陆地格点 u/v=0 且 mask=0，前端据此剔除。

真实洋流为 1/12° 高分辨率，直接回传会让 JSON 到数 MB，拖慢前端时间轴。
粒子流靠双线性插值采样，无需全分辨率，故抽稀到 ~0.25°（与模拟/叶绿素网格一致）。
"""
import numpy as np
from fastapi import APIRouter, HTTPException
from scipy import ndimage

from backend.core import config, data_source

router = APIRouter()

TARGET_RES = 0.125


def _decimate(u, v, mask, lon, lat):
    """把 (lat, lon) 场抽稀到 ~0.25°，降低回传体积；粗网格原样返回。"""
    res = float(lon[1] - lon[0])
    if res >= TARGET_RES - 1e-9:
        return u, v, mask, lon, lat

    ny, nx = u.shape
    n_lon = int(round(nx * res / TARGET_RES)) + 1
    n_lat = int(round(ny * res / TARGET_RES)) + 1
    z = (n_lat / ny, n_lon / nx)

    lon_new = np.linspace(lon[0], lon[-1], n_lon).astype(np.float64)
    lat_new = np.linspace(lat[0], lat[-1], n_lat).astype(np.float64)
    u2 = ndimage.zoom(u, z, order=1).astype(np.float32)
    v2 = ndimage.zoom(v, z, order=1).astype(np.float32)
    m2 = (ndimage.zoom(mask.astype(np.float32), z, order=0) > 0.5).astype(np.uint8)
    return u2, v2, m2, lon_new, lat_new


@router.get("/vector")
def get_vector(
    variable: str = "current",
    time_index: int = 0,
    region: str = "global",
):
    if variable not in config.VECTOR_VARIABLES:
        raise HTTPException(404, f"unknown vector variable: {variable}")
    if region not in config.REGIONS:
        raise HTTPException(404, f"unknown region: {region}")
    if not (0 <= time_index < config.TIME_STEPS):
        raise HTTPException(400, "time_index out of range")

    lon, lat, _ = data_source.get_coords(variable, region)
    u, v = data_source.get_vector_field(variable, time_index, region)
    mask = data_source.get_vector_mask(variable, region)
    u, v, mask, lon, lat = _decimate(u, v, mask, lon, lat)
    # 只保留 3 位小数（mm/s 精度），把 JSON 体积压到 ~1MB，前端渲染精度绰绰有余
    u = np.round(u.astype(np.float64), 3)
    v = np.round(v.astype(np.float64), 3)

    r = config.REGIONS[region]
    return {
        "variable": variable,
        "unit": config.VECTOR_VARIABLES[variable]["unit"],
        "speed_max": config.VECTOR_VARIABLES[variable]["speed_max"],
        "nx": int(lon.size),
        "ny": int(lat.size),
        "bounds": {
            "lon_min": r["lon_min"],
            "lat_min": r["lat_min"],
            "lon_max": r["lon_max"],
            "lat_max": r["lat_max"],
        },
        "lons": lon.tolist(),
        "lats": lat.tolist(),
        "u": u.flatten().tolist(),
        "v": v.flatten().tolist(),
        "mask": mask.flatten().tolist(),
    }
