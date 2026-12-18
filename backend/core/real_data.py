"""读取真实 CMEMS 叶绿素 a（海洋初级生产力代理）数据。

数据源：D:\\SRTP\\data\\raw\\029_chl_0-200m_2022_105E-140E_3N-50N.nc
（Copernicus Marine 029 产品，逐日 0.25°，0–200m，31 层）。
陆地与无观测深度被 NetCDF 掩码（_FillValue），读取时转为 NaN。
"""
import os

import netCDF4 as nc
import numpy as np
from scipy import ndimage

_DATA_PATH = os.environ.get(
    "MARINE_EYE_CHL_NC",
    r"D:\SRTP\data\raw\029_chl_0-200m_2022_105E-140E_3N-50N.nc",
)
_CACHE_MAX = 8

_ds = None
_cache = {}
_land_mask = None


def available():
    return os.path.isfile(_DATA_PATH)


def _open():
    global _ds
    if _ds is None:
        if not os.path.isfile(_DATA_PATH):
            raise FileNotFoundError(
                f"叶绿素数据文件不存在：{_DATA_PATH}（可用环境变量 MARINE_EYE_CHL_NC 覆盖）"
            )
        _ds = nc.Dataset(_DATA_PATH, "r")
    return _ds


def get_coords():
    """返回 (lon, lat, depth) 一维 float64 数组，匹配 (depth, lat, lon) 场轴。"""
    ds = _open()
    lon = ds.variables["longitude"][:].astype(np.float64)
    lat = ds.variables["latitude"][:].astype(np.float64)
    depth = ds.variables["depth"][:].astype(np.float64)
    return lon, lat, depth


def get_field(time_index):
    """返回单个时间步的 (depth, lat, lon) float32 场，掩码处为 NaN。"""
    time_index = int(time_index)
    if time_index in _cache:
        return _cache[time_index]

    ds = _open()
    arr = ds.variables["chl"][time_index, :, :, :]  # masked array (depth, lat, lon)
    arr = arr.filled(np.nan).astype(np.float32)

    if len(_cache) >= _CACHE_MAX:
        oldest = next(iter(_cache))
        _cache.pop(oldest, None)
    _cache[time_index] = arr
    return arr


def get_slice(time_index, depth_index):
    return get_field(time_index)[int(depth_index)]


def get_land_mask():
    """返回 (lat, lon) 布尔掩码，True 表示陆地（地表叶绿素为 NaN 的格点）。"""
    global _land_mask
    if _land_mask is None:
        try:
            surface = get_field(0)[0]
        except FileNotFoundError:
            return np.zeros((189, 141), dtype=bool)
        _land_mask = np.isnan(surface)
    return _land_mask


def upsample_slice(field2d, res):
    """将 (lat, lon) 二维切片双线性插值到更细的 res 度网格，陆地保持 NaN。"""
    lon, lat, _ = get_coords()
    n_lon = int(round((lon[-1] - lon[0]) / res)) + 1
    n_lat = int(round((lat[-1] - lat[0]) / res)) + 1
    zoom_lon = n_lon / lon.size
    zoom_lat = n_lat / lat.size

    mask = np.isnan(field2d)
    fill_val = float(np.nanmean(field2d)) if np.any(~mask) else 0.0
    filled = np.where(mask, fill_val, field2d).astype(np.float64)

    up = ndimage.zoom(filled, (zoom_lat, zoom_lon), order=1)
    mask_up = ndimage.zoom(mask.astype(np.float32), (zoom_lat, zoom_lon), order=0) > 0.5
    up[mask_up] = np.nan
    return up
