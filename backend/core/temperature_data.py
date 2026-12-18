"""读取真实 CMEMS 温度 (thetao) 数据。

数据源：CMEMS GLOBAL_MULTIYEAR_PHY_001_030（1/12° 逐日再分析），
变量 thetao（海温），已重采样到 0.25° × 31 层（见 tmp/regrid_temp_sal.py）。
文件路径可用环境变量 MARINE_EYE_TEMP_NC 覆盖。
陆地与无观测格点被 NetCDF 掩码（_FillValue），读取时转为 NaN。
"""
import os

import netCDF4 as nc
import numpy as np

_DATA_PATH = os.environ.get(
    "MARINE_EYE_TEMP_NC",
    r"G:\marine_eye_data\raw\temperature_2022.nc",
)
_CACHE_MAX = 8

_ds = None
_cache = {}


def available():
    return os.path.isfile(_DATA_PATH)


def _open():
    global _ds
    if _ds is None:
        if not available():
            raise FileNotFoundError(
                f"温度数据文件不存在：{_DATA_PATH}（可用环境变量 MARINE_EYE_TEMP_NC 覆盖）"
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
    arr = ds.variables["thetao"][time_index, :, :, :].filled(np.nan).astype(np.float32)

    if len(_cache) >= _CACHE_MAX:
        oldest = next(iter(_cache))
        _cache.pop(oldest, None)
    _cache[time_index] = arr
    return arr


def get_slice(time_index, depth_index):
    return get_field(time_index)[int(depth_index)]
