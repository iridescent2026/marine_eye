"""Marine Eye 后端配置：区域、深度、时间、要素。"""

REGIONS = {
    "global": {
        "label": "西北太平洋",
        "lon_min": 105.0,
        "lon_max": 140.0,
        "lat_min": 3.0,
        "lat_max": 50.0,
        "res": 0.25,
    },
    "zhejiang": {
        "label": "浙江沿海 1km",
        "lon_min": 120.0,
        "lon_max": 123.0,
        "lat_min": 27.0,
        "lat_max": 31.0,
        "res": 0.01,
    },
    "zhejiang_25km": {
        "label": "浙江沿海 25km",
        "lon_min": 120.0,
        "lon_max": 123.0,
        "lat_min": 27.0,
        "lat_max": 31.0,
        "res": 0.225,
    },
}

# 真实 CMEMS 029 产品的 31 个深度层（0.5–200m，保留 1 位小数用于显示）
DEPTHS = [
    0.5, 1.6, 2.7, 3.9, 5.1, 6.5, 8.1, 9.8, 11.8, 14.0,
    16.5, 19.4, 22.8, 26.6, 30.9, 35.7, 41.2, 47.2, 53.9, 61.1,
    69.0, 77.6, 86.9, 97.0, 108.0, 120.0, 133.1, 147.4, 163.2, 180.5,
    199.8,
]

VARIABLES = {
    "temperature": {"label": "温度", "unit": "°C", "cmap": "RdYlBu_r", "vmin": 0.0, "vmax": 30.0},
    "salinity": {"label": "盐度", "unit": "PSU", "cmap": "viridis", "vmin": 30.0, "vmax": 36.0},
    "chlorophyll": {
        "label": "叶绿素 a（初级生产力）",
        "unit": "mg/m³",
        "cmap": "YlGn",
        "vmin": 0.02,
        "vmax": 15.0,
        "log": True,
        "display_res": 0.02,
    },
    "oxygen": {"label": "溶解氧", "unit": "μmol/kg", "cmap": "Spectral_r", "vmin": 0.0, "vmax": 260.0},
    "wave": {
        "label": "海浪（有效波高）",
        "unit": "m",
        "cmap": "coolwarm",
        "vmin": 0.0,
        "vmax": 8.0,
        "surface_only": True,
    },
}

# 矢量场（洋流 / 海风），用粒子流渲染方向与强度，仅表层（depth 0）
VECTOR_VARIABLES = {
    "current": {"label": "洋流", "unit": "m/s", "speed_max": 2.0},
    "wind": {"label": "海风", "unit": "m/s", "speed_max": 20.0},
}

TIME_STEPS = 365
TIME_STEP_MINUTES = 1440
START_TIME = "2022-01-01T00:00:00"
