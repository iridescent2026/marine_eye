"""读取真实 CMEMS 海风 (eastward_wind/northward_wind) 数据，供前端粒子流渲染。

数据源：CMEMS WIND_GLO_PHY_L4_MY_012_006（0.125° 逐时全球再分析），
变量 eastward_wind（东向风速）/ northward_wind（北向风速），10m 风，单位 m/s。
已重采样到 0.25° 逐日、对齐叶绿素网格并套用陆地掩膜（见 tmp/regrid_wind.py）。
文件路径可用环境变量 MARINE_EYE_WIND_NC 覆盖。
陆地格点被掩码（_FillValue），读取时转为 NaN。
"""
import os

import netCDF4 as nc
import numpy as np

_DATA_PATH = os.environ.get(
    "MARINE_EYE_WIND_NC",
    r"G:\marine_eye_data\raw\wind_2022.nc",
)
_CACHE_MAX = 8

_ds = None
_cache = {}
_mask = None


def available():
    return os.path.isfile(_DATA_PATH)


def _open():
    global _ds
    if _ds is None:
        if not available():
            raise FileNotFoundError(
                f"海风数据文件不存在：{_DATA_PATH}（可用环境变量 MARINE_EYE_WIND_NC 覆盖）"
            )
        _ds = nc.Dataset(_DATA_PATH, "r")
    return _ds


def get_coords():
    """返回 (lon, lat) 一维 float64 数组，匹配 (lat, lon) 场轴。"""
    ds = _open()
    lon = ds.variables["longitude"][:].astype(np.float64)
    lat = ds.variables["latitude"][:].astype(np.float64)
    return lon, lat


def get_vector_field(time_index):
    """返回表层 (u, v)，各为 (lat, lon) float32，掩码处为 NaN。"""
    time_index = int(time_index)
    if time_index in _cache:
        return _cache[time_index]

    ds = _open()
    u = ds.variables["eastward_wind"][time_index, :, :].filled(np.nan).astype(np.float32)
    v = ds.variables["northward_wind"][time_index, :, :].filled(np.nan).astype(np.float32)

    if len(_cache) >= _CACHE_MAX:
        oldest = next(iter(_cache))
        _cache.pop(oldest, None)
    _cache[time_index] = (u, v)
    return u, v


def get_mask():
    """返回 (lat, lon) 布尔掩码，True 表示有效海洋格点（u/v 均有观测）。"""
    global _mask
    if _mask is None:
        u, v = get_vector_field(0)
        _mask = ~(np.isnan(u) | np.isnan(v))
    return _mask
