import requests
from config import QWEATHER_API_KEY, QWEATHER_API_HOST


def _headers():
    # 和风天气 API KEY 认证方式用这个请求头
    return {"X-QW-Api-Key": QWEATHER_API_KEY}


def city_to_location(city_name: str) -> dict:
    """城市名 → 经纬度"""
    url = f"https://{QWEATHER_API_HOST}/geo/v2/city/lookup"
    params = {"location": city_name, "number": 1, "range": "cn"}
    resp = requests.get(url, params=params, headers=_headers(), timeout=10)
    data = resp.json()

    if data.get("code") != "200" or not data.get("location"):
        raise ValueError(f"找不到城市：{city_name}，返回：{data}")

    loc = data["location"][0]
    return {"lat": float(loc["lat"]), "lon": float(loc["lon"]), "name": loc["name"]}


def get_weather_by_city(city_name: str) -> dict:
    """城市名 → 天气摘要"""
    loc = city_to_location(city_name)

    # v7 天气接口：location 参数是 经度,纬度（lon,lat）
    url = f"https://{QWEATHER_API_HOST}/v7/weather/now"
    params = {"location": f"{loc['lon']},{loc['lat']}"}
    resp = requests.get(url, params=params, headers=_headers(), timeout=10)
    data = resp.json()

    if data.get("code") != "200":
        raise ValueError(f"天气查询失败：{data}")

    now = data["now"]
    temp = int(now["temp"])
    text = now["text"]

    return {
        "city": loc["name"],
        "current_temp": temp,
        "condition": text,
        "summary": f"{loc['name']}当前气温 {temp}°C，天气{text}",
    }