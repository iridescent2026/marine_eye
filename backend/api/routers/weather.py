"""渔场点位天气实况：气温 / 湿度 / 海温 / 海浪高度。

气温、湿度来自和风天气（QWeather）实时接口；
海温、海浪高度和风天气不提供（其海洋 API 仅潮汐/潮流），
故海温从模拟温度场表层插值，海浪高度由 QWeather 风速经验估算。
接口失败时整体回退确定性模拟值，保证演示可用。
"""
import os
from datetime import datetime

import numpy as np
import requests
from fastapi import APIRouter, HTTPException

from backend.core import data_source
from backend.core.profile import interp_point

router = APIRouter()

QW_HOST = os.getenv("QW_API_HOST", "mk59ffbngj.re.qweatherapi.com")
QW_API_KEY = os.getenv("QW_API_KEY")


def _surface_temp(lat, lon):
    """表层海温：优先用模拟温度场插值，陆地/越界则返回 None。"""
    try:
        field = data_source.get_field("temperature", 0, "global")
        lon_axis, lat_axis, _ = data_source.get_coords("temperature", "global")
        v = interp_point(field[0], lon_axis, lat_axis, lon, lat)
        if v is None or np.isnan(v):
            return None
        return float(v)
    except Exception:
        return None


def _fallback_sst(lat):
    return 28.0 - 20.0 * (lat - 10.0) / 35.0


def _mock_rng(lat, lon, hour, salt=0):
    key = int(round(lat * 4)) * 100000 + int(round(lon * 4)) * 10 + int(hour) + salt
    return np.random.default_rng(key)


def _qweather_current(lat, lon):
    if not QW_API_KEY:
        return None
    url = f"https://{QW_HOST}/weather/v1/current/{lat}/{lon}"
    try:
        resp = requests.get(url, headers={"X-QW-Api-Key": QW_API_KEY}, timeout=5)
        if resp.status_code != 200:
            return None
        return resp.json()
    except Exception:
        return None


@router.get("/weather/now")
def weather_now(lat: float, lon: float, hour: int | None = None):
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
        raise HTTPException(400, "lat/lon out of range")

    h = hour if hour is not None else datetime.now().hour

    sst = _surface_temp(lat, lon)
    if sst is None:
        sst = _fallback_sst(lat)

    air = None
    humidity = None
    wave = None
    condition = None
    source = "mock"

    qw = _qweather_current(lat, lon)
    if qw:
        try:
            air = float(qw["temperature"]["value"])
        except Exception:
            air = None
        try:
            humidity = float(qw["humidity"]) * 100.0
        except Exception:
            humidity = None
        try:
            wind = float(qw["wind"]["speed"]["value"])
            wave = min(0.028 * wind * wind, 8.0)
        except Exception:
            wave = None
        condition = (qw.get("condition") or {}).get("text")
        source = "qweather"

    if air is None:
        air = sst + float(_mock_rng(lat, lon, h).uniform(-1.5, 1.0))
    if humidity is None:
        humidity = float(_mock_rng(lat, lon, h, 1).uniform(62.0, 92.0))
    if wave is None:
        wave = float(_mock_rng(lat, lon, h, 2).uniform(0.4, 2.4))

    result = {
        "location": {"lat": lat, "lon": lon},
        "air_temp": round(air, 1),
        "air_temp_unit": "°C",
        "humidity": round(humidity, 0),
        "humidity_unit": "%",
        "sea_temp": round(sst, 1),
        "sea_temp_unit": "°C",
        "wave_height": round(wave, 1),
        "wave_height_unit": "m",
        "source": source,
    }
    if condition:
        result["condition_text"] = condition
    return result
