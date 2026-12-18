"""生成西北太平洋模拟海洋要素场。

模型不用管，这里用确定性背景场 + 低频正弦叠加的平滑扰动，
按需生成 (depth, lat, lon) 三维场，保证同一参数每次结果一致。
"""
import numpy as np

from . import config

_VARIABLE_SEEDS = {
    "temperature": 101,
    "salinity": 202,
    "chlorophyll": 303,
    "oxygen": 404,
    "wave": 707,
}

_VECTOR_SEEDS = {
    "current": 505,
    "wind": 606,
}

_VMIN = {v: config.VARIABLES[v]["vmin"] for v in config.VARIABLES}
_VMAX = {v: config.VARIABLES[v]["vmax"] for v in config.VARIABLES}
_AMP = {"temperature": 1.2, "salinity": 0.4, "chlorophyll": 0.8, "oxygen": 15.0, "wave": 1.5}


def get_coords(region="global"):
    r = config.REGIONS[region]
    lon = np.arange(r["lon_min"], r["lon_max"] + r["res"] / 2, r["res"])
    lat = np.arange(r["lat_min"], r["lat_max"] + r["res"] / 2, r["res"])
    depth = np.array(config.DEPTHS, dtype=np.float64)
    return lon.astype(np.float64), lat.astype(np.float64), depth


def _smooth_noise(lon, lat, time_index, seed, n_modes=6):
    rng = np.random.default_rng(seed)
    lon_g = lon[None, :]
    lat_g = lat[:, None]
    t = time_index / 12.0
    field = np.zeros((lat.size, lon.size), dtype=np.float64)
    for _ in range(n_modes):
        kx = rng.uniform(0.4, 2.5)
        ky = rng.uniform(0.4, 2.5)
        px = rng.uniform(0.0, 2 * np.pi)
        py = rng.uniform(0.0, 2 * np.pi)
        amp = rng.uniform(0.4, 1.0)
        field += amp * np.sin(kx * lon_g + ky * lat_g + px + 0.2 * t)
        field += amp * np.cos(kx * lon_g * 0.7 + py + 0.15 * t)
    return field / (2 * n_modes)


def _fine_noise(lon, lat, time_index, seed, res, n_modes=6):
    """网格尺度纹理：最小波长约 3 个网格，1km 网格能解析、25km 网格被平滑。"""
    rng = np.random.default_rng(seed + 1000)
    lon_g = lon[None, :]
    lat_g = lat[:, None]
    t = time_index / 12.0
    k_max = 2 * np.pi / (3.0 * res)
    field = np.zeros((lat.size, lon.size), dtype=np.float64)
    for _ in range(n_modes):
        kx = rng.uniform(0.6, 1.0) * k_max
        ky = rng.uniform(0.6, 1.0) * k_max
        px = rng.uniform(0.0, 2 * np.pi)
        py = rng.uniform(0.0, 2 * np.pi)
        amp = rng.uniform(0.5, 1.0)
        field += amp * np.sin(kx * lon_g + ky * lat_g + px + 0.3 * t)
    return field / n_modes


def _background(variable, lon, lat, depth, lat_norm):
    nx, ny, nz = lon.size, lat.size, depth.size
    out = np.zeros((nz, ny, nx), dtype=np.float64)
    for iz, z in enumerate(depth):
        if variable == "temperature":
            surface = 28.0 - 20.0 * lat_norm
            layer = surface[:, None] * np.exp(-z / 120.0) + 4.0 * (1.0 - np.exp(-z / 120.0))
            layer = layer * np.ones((1, nx))
        elif variable == "salinity":
            base = 34.0 + 1.5 * np.exp(-((lat_norm - 0.5) ** 2) / 0.02)
            layer = base[:, None] * np.ones((1, nx)) + 0.3 * np.sin(lon[None, :] * 0.6)
            layer = layer * (1.0 - 0.05 * (z / 600.0))
        elif variable == "chlorophyll":
            coastal = 0.3 + 0.7 * (np.sin(lon[None, :] * 0.4) ** 2)
            layer = (3.0 * coastal * np.exp(-z / 60.0)) * np.ones((ny, 1))
            layer = layer * (1.0 + 0.2 * np.sin(lat[:, None] * 8.0))
        elif variable == "oxygen":
            omz = np.exp(-(((z - 400.0) / 200.0) ** 2))
            layer = (230.0 - 160.0 * omz) * np.ones((ny, nx))
        elif variable == "wave":
            # 表层风浪：近岸增强 + 随纬度波动（无深度变化）
            base = 0.5 + 2.0 * np.exp(-((lon[None, :] - 122.0) / 6.0) ** 2)
            layer = (base * (1.0 + 0.3 * np.sin(lat[:, None] * 6.0))) * np.ones((1, nx))
        else:
            layer = np.zeros((ny, nx))
        out[iz] = layer
    return out


def get_field(variable, time_index, region="global"):
    if variable not in config.VARIABLES:
        raise KeyError(f"unknown variable: {variable}")
    lon, lat, depth = get_coords(region)
    lat_norm = (lat - 10.0) / 35.0
    seed = _VARIABLE_SEEDS.get(variable, 1)
    noise = _smooth_noise(lon, lat, time_index, seed)
    res = config.REGIONS[region]["res"]
    fine = _fine_noise(lon, lat, time_index, seed, res)
    bg = _background(variable, lon, lat, depth, lat_norm)

    amp = _AMP.get(variable, 1.0)
    for iz, z in enumerate(depth):
        decay = np.exp(-z / 200.0) + 0.2
        bg[iz] = bg[iz] + amp * decay * (noise + 0.3 * fine)

    field = np.clip(bg, _VMIN[variable], _VMAX[variable])
    return field.astype(np.float32)


def get_slice(variable, time_index, depth_index, region="global"):
    return get_field(variable, time_index, region)[depth_index]


def get_vector_field(variable, time_index, region="global"):
    """返回表层矢量场 (u, v)，各为 (lat, lon) float32，单位 m/s。

    用流函数 ψ 的梯度构造无辐散流场，涡旋更连贯、接近真实洋流；
    海风叠加纬向背景（西风带）凸显盛行方向。随后缩放到 speed_max。
    """
    if variable not in config.VECTOR_VARIABLES:
        raise KeyError(f"unknown vector variable: {variable}")
    lon, lat, _ = get_coords(region)
    res = config.REGIONS[region]["res"]
    seed = _VECTOR_SEEDS[variable]

    psi = _smooth_noise(lon, lat, time_index, seed, n_modes=10)

    lat_g = lat[:, None]
    lon_g = lon[None, :]
    if variable == "current":
        # 西边界流（黑潮式）：沿 ~121.5E 附近向北的窄带
        jet = 2.5 * np.exp(-((lon_g - 121.5) / 2.0) ** 2)
        psi = psi + np.cumsum(jet, axis=1) * res
    else:
        # 海风：随纬度增强的纬向分量（ψ 随纬度线性 → 恒定东风/西风背景）
        psi = psi + 1.5 * (lat_g - 20.0) / 30.0

    dpsi_dlat, dpsi_dlon = np.gradient(psi, res, res)
    u = -dpsi_dlat
    v = dpsi_dlon

    speed = np.hypot(u, v)
    peak = float(speed.max()) if speed.size else 1.0
    speed_max = config.VECTOR_VARIABLES[variable]["speed_max"]
    if peak > 1e-6:
        scale = speed_max / peak
        u = u * scale
        v = v * scale

    return u.astype(np.float32), v.astype(np.float32)
