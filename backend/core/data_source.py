"""统一数据源：温度/盐度/溶解氧/叶绿素/海浪走真实 CMEMS，洋流/海风走真实 CMEMS
（缺文件时回退模拟场），其余要素走模拟场。

global 网格与真实叶绿素数据一致（105–140E / 3–50N / 0.25°），
因此模拟要素在 global 区域也套用叶绿素反推的陆地掩码，保证陆地被裁剪。
真实洋流/海浪/海风网格可能不同，走各自的 available() 判断与坐标，互不干扰。
"""
import numpy as np

from . import (
    config,
    current_data,
    mock_data,
    oxygen_data,
    real_data,
    salinity_data,
    temperature_data,
    wave_data,
    wind_data,
)

# 真实标量场：variable -> 数据模块（叶绿素、海浪、温度、盐度、溶解氧）
REAL_SCALAR = {
    "chlorophyll": real_data,
    "wave": wave_data,
    "temperature": temperature_data,
    "salinity": salinity_data,
    "oxygen": oxygen_data,
}

# 真实矢量场：variable -> 数据模块（洋流、海风；文件缺失时回退 mock）
REAL_VECTOR = {
    "current": current_data,
    "wind": wind_data,
}


def uses_real_data(variable):
    return variable in REAL_SCALAR and REAL_SCALAR[variable].available()


def get_coords(variable, region="global"):
    """矢量端点用：返回 (lon, lat, depth) 三元组。

    洋流真实数据为表层二维场，depth 用 [0.0] 占位以兼容三元组约定。
    """
    if variable in REAL_VECTOR and REAL_VECTOR[variable].available():
        lon, lat = REAL_VECTOR[variable].get_coords()
        return lon, lat, np.array([0.0], dtype=np.float64)
    return mock_data.get_coords(region)


def _apply_land_mask(field):
    land = real_data.get_land_mask()  # (lat, lon)
    if land is not None and land.any():
        field = np.array(field, dtype=np.float32)
        field[:, land] = np.nan
    return field


def get_field(variable, time_index, region="global"):
    if variable in REAL_SCALAR and REAL_SCALAR[variable].available():
        return REAL_SCALAR[variable].get_field(time_index)
    field = mock_data.get_field(variable, time_index, region)
    if region == "global":
        field = _apply_land_mask(field)
    return field


def get_slice(variable, time_index, depth_index, region="global"):
    if variable in REAL_SCALAR and REAL_SCALAR[variable].available():
        return REAL_SCALAR[variable].get_slice(time_index, depth_index)
    field = mock_data.get_slice(variable, time_index, depth_index, region)
    if region == "global":
        land = real_data.get_land_mask()
        if land is not None and land.any():
            field = np.array(field, dtype=np.float32)
            field[land] = np.nan
    return field


def get_vector_field(variable, time_index, region="global"):
    """矢量场 (u, v) 各为 (lat, lon) float32；无效格点置 0（由掩码剔除）。"""
    if variable in REAL_VECTOR and REAL_VECTOR[variable].available():
        u, v = REAL_VECTOR[variable].get_vector_field(time_index)
        u = np.nan_to_num(u, nan=0.0, posinf=0.0, neginf=0.0).astype(np.float32)
        v = np.nan_to_num(v, nan=0.0, posinf=0.0, neginf=0.0).astype(np.float32)
        return u, v

    u, v = mock_data.get_vector_field(variable, time_index, region)
    if region == "global":
        land = real_data.get_land_mask()
        if land is not None and land.any():
            u = np.where(land, 0.0, u).astype(np.float32)
            v = np.where(land, 0.0, v).astype(np.float32)
    return u, v


def get_vector_mask(variable="current", region="global"):
    """返回 (lat, lon) uint8 掩码，1 = 有效海洋格点。

    洋流真实数据用自身 NaN 反推掩码；其余走叶绿素陆地掩码或全 1。
    """
    if variable in REAL_VECTOR and REAL_VECTOR[variable].available():
        return REAL_VECTOR[variable].get_mask().astype(np.uint8)
    if region != "global":
        lon, lat, _ = mock_data.get_coords(region)
        return np.ones((lat.size, lon.size), dtype=np.uint8)
    land = real_data.get_land_mask()
    if land is None or not land.any():
        return np.ones(land.shape if land is not None else (1, 1), dtype=np.uint8)
    return (~land).astype(np.uint8)
