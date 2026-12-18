"""读取真实 CMEMS 海浪有效波高 (VHM0) 数据。

数据源：CMEMS GLOBAL_MULTIYEAR_WAV_001_032（0.2° 全球再分析，3 小时分辨率），
变量 VHM0（海面有效波高），仅表层、无深度维。
文件路径可用环境变量 MARINE_EYE_WAVE_NC 覆盖。
陆地与无观测格点被 NetCDF 掩码（_FillValue），读取时转为 NaN。

前端时间轴为逐日（365 步），而本产品为 3 小时分辨率（8 步/天），
读取时按步长把「每日索引」映射到对应时间步（取每日 00:00 样本）。
"""
import os

import netCDF4 as nc
import numpy as np

_DATA_PATH = os.environ.get(
    "MARINE_EYE_WAVE_NC",
    r"G:\marine_eye_data\raw\wave_vhm0_2022.nc",
)
_CACHE_MAX = 8

_ds = None
_cache = {}
_stride = None


def available():
    return os.path.isfile(_DATA_PATH)


def _open():
    global _ds
    if _ds is None:
        if not available():
            raise FileNotFoundError(
                f"海浪数据文件不存在：{_DATA_PATH}（可用环境变量 MARINE_EYE_WAVE_NC 覆盖）"
            )
        _ds = nc.Dataset(_DATA_PATH, "r")
    return _ds


def get_coords():
    """返回 (lon, lat) 一维 float64 数组，匹配 (lat, lon) 场轴。"""
    ds = _open()
    lon = ds.variables["longitude"][:].astype(np.float64)
    lat = ds.variables["latitude"][:].astype(np.float64)
    return lon, lat


def _get_stride():
    """每日时间步长：3 小时分辨率 → 每日（通常 8 步/天）。"""
    global _stride
    if _stride is None:
        ds = _open()
        n = int(ds.variables["VHM0"].shape[0])
        _stride = max(1, int(round(n / 365.0)))
    return _stride


def get_field(time_index):
    """返回 (lat, lon) float32 有效波高场，掩码处为 NaN。

    time_index 为「每日」索引（0–364），内部映射到 3 小时分辨率时间步。
    """
    daily = int(time_index)
    if daily in _cache:
        return _cache[daily]

    ds = _open()
    arr = ds.variables["VHM0"][daily * _get_stride(), :, :].filled(np.nan).astype(np.float32)

    if len(_cache) >= _CACHE_MAX:
        oldest = next(iter(_cache))
        _cache.pop(oldest, None)
    _cache[daily] = arr
    return arr


def get_slice(time_index, depth_index=0):
    """兼容 raster 接口：海浪无深度维，忽略 depth_index 直接返回表层。"""
    return get_field(time_index)
