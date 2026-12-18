"""渔场单点分析：逐月表层海温 + 局地海温场（真实 CMEMS）。

供前端天气框渲染「逐月海温柱状图」与「局地海温热力图」。
逐月序列按 12 个月均匀采样表层温度；局地场取中心点周围
(2*half+1)×(2*half+1) 个 0.25° 格点的表层温度。
"""
import numpy as np
from fastapi import APIRouter, HTTPException

from backend.core import config, data_source
from backend.core.profile import interp_point

router = APIRouter()

MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月",
          "7月", "8月", "9月", "10月", "11月", "12月"]

LOCAL_HALF = 4


@router.get("/fishery/profile")
def fishery_profile(lat: float, lon: float, variable: str = "temperature"):
    if variable not in config.VARIABLES:
        raise HTTPException(404, f"unknown variable: {variable}")

    lon_axis, lat_axis, _ = data_source.get_coords(variable, "global")

    # 逐月表层海温
    n = len(MONTHS)
    time_indices = [int(round(i * (config.TIME_STEPS - 1) / (n - 1))) for i in range(n)]
    monthly = []
    for t in time_indices:
        field = data_source.get_field(variable, t, "global")[0]
        v = interp_point(field, lon_axis, lat_axis, lon, lat)
        monthly.append(None if np.isnan(v) else round(float(v), 1))
    valid = [v for v in monthly if v is not None]
    sea_temp = round(float(np.mean(valid)), 1) if valid else None

    # 局地海温场（热力图）：取盛夏代表时刻，空间梯度更明显
    local_t = int(config.TIME_STEPS // 2)
    field = data_source.get_field(variable, local_t, "global")[0]
    dlon = float(lon_axis[1] - lon_axis[0])
    dlat = float(lat_axis[1] - lat_axis[0])
    i0 = int(np.searchsorted(lon_axis, lon))
    j0 = int(np.searchsorted(lat_axis, lat))
    nlat, nlon = field.shape
    values = []
    for j in range(j0 - LOCAL_HALF, j0 + LOCAL_HALF + 1):
        row = []
        for i in range(i0 - LOCAL_HALF, i0 + LOCAL_HALF + 1):
            if 0 <= j < nlat and 0 <= i < nlon:
                v = field[j, i]
                row.append(None if np.isnan(v) else round(float(v), 1))
            else:
                row.append(None)
        values.append(row)

    return {
        "variable": variable,
        "unit": config.VARIABLES[variable]["unit"],
        "sea_temp": sea_temp,
        "monthly_temp": monthly,
        "months": MONTHS,
        "local": {"values": values, "dlon": dlon, "dlat": dlat},
    }
