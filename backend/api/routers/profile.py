import numpy as np
from fastapi import APIRouter, HTTPException

from backend.core import config, data_source
from backend.core.profile import interp_point

router = APIRouter()


def _clean(v):
    if v is None or (isinstance(v, float) and np.isnan(v)):
        return None
    return v


def _field_and_coords(variable, time_index):
    field = data_source.get_field(variable, int(time_index), "global")  # (depth, lat, lon)
    lon, lat, depths = data_source.get_coords(variable, "global")
    return field, lon, lat, depths


@router.get("/profile/vertical")
def get_vertical(lat: float, lon: float, variable: str = "oxygen", time_index: int = 0):
    if variable not in config.VARIABLES:
        raise HTTPException(404, f"unknown variable: {variable}")
    if not (0 <= time_index < config.TIME_STEPS):
        raise HTTPException(400, "time_index out of range")

    field, clon, clat, depths = _field_and_coords(variable, time_index)
    values = [_clean(interp_point(field[iz], clon, clat, lon, lat)) for iz in range(len(depths))]

    return {
        "variable": variable,
        "unit": config.VARIABLES[variable]["unit"],
        "depths": [float(d) for d in depths],
        "values": values,
        "location": {"lat": lat, "lon": lon},
    }


@router.get("/profile/golden")
def get_golden_layer(lat: float, lon: float, time_index: int = 180):
    """黄金养殖层：温度 + 溶解氧同时满足适宜阈值的连续深度带。"""
    if not (0 <= time_index < config.TIME_STEPS):
        raise HTTPException(400, "time_index out of range")

    temp_field, clon, clat, depths = _field_and_coords("temperature", time_index)
    oxy_field, _, _, _ = _field_and_coords("oxygen", time_index)

    temp = [_clean(interp_point(temp_field[iz], clon, clat, lon, lat)) for iz in range(len(depths))]
    oxy = [_clean(interp_point(oxy_field[iz], clon, clat, lon, lat)) for iz in range(len(depths))]

    T_MIN, T_MAX = 15.0, 25.0
    DO_MIN = 100.0

    ok = []
    for iz in range(len(depths)):
        t, o = temp[iz], oxy[iz]
        if t is None or o is None:
            ok.append(False)
        else:
            ok.append(T_MIN <= t <= T_MAX and o >= DO_MIN)

    bands = []
    i = 0
    while i < len(ok):
        if ok[i]:
            j = i
            while j + 1 < len(ok) and ok[j + 1]:
                j += 1
            bands.append({"top": float(depths[i]), "bottom": float(depths[j])})
            i = j + 1
        else:
            i += 1

    golden = None
    for b in bands:
        if b["bottom"] - b["top"] >= 5.0:
            golden = b
            break
    if golden is None and bands:
        golden = bands[0]

    return {
        "location": {"lat": lat, "lon": lon},
        "time_index": time_index,
        "temp_range": [T_MIN, T_MAX],
        "do_threshold": DO_MIN,
        "depths": [float(d) for d in depths],
        "temperature": temp,
        "oxygen": oxy,
        "bands": bands,
        "golden": golden,
    }


@router.get("/profile/timeseries")
def get_timeseries(lat: float, lon: float, variable: str = "oxygen", depth_index: int = 0):
    if variable not in config.VARIABLES:
        raise HTTPException(404, f"unknown variable: {variable}")
    if not (0 <= depth_index < len(config.DEPTHS)):
        raise HTTPException(400, "depth_index out of range")

    _, clon, clat, _ = _field_and_coords(variable, 0)

    values = []
    for t in range(config.TIME_STEPS):
        field = data_source.get_field(variable, t, "global")
        values.append(_clean(interp_point(field[int(depth_index)], clon, clat, lon, lat)))

    start = np.datetime64(config.START_TIME)
    times = [
        str(start + np.timedelta64(int(i * config.TIME_STEP_MINUTES), "m"))
        for i in range(config.TIME_STEPS)
    ]

    return {
        "variable": variable,
        "unit": config.VARIABLES[variable]["unit"],
        "times": times,
        "values": values,
        "location": {"lat": lat, "lon": lon},
    }
