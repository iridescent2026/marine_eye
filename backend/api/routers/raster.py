from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from backend.core import config, data_source, real_data, raster as raster_core

router = APIRouter()


@router.get("/raster")
def get_raster(
    variable: str = "temperature",
    time_index: int = 0,
    depth_index: int = 0,
    region: str = "global",
):
    if variable not in config.VARIABLES:
        raise HTTPException(404, f"unknown variable: {variable}")
    if region not in config.REGIONS:
        raise HTTPException(404, f"unknown region: {region}")
    if not (0 <= time_index < config.TIME_STEPS):
        raise HTTPException(400, "time_index out of range")
    if not (0 <= depth_index < len(config.DEPTHS)):
        raise HTTPException(400, "depth_index out of range")

    # 真实叶绿素数据仅覆盖 global 网格，统一按 global 处理
    if data_source.uses_real_data(variable):
        region = "global"

    field = data_source.get_slice(variable, time_index, depth_index, region)

    # 叶绿素插值到更细的显示分辨率
    display_res = config.VARIABLES[variable].get("display_res")
    if display_res and data_source.uses_real_data(variable):
        field = real_data.upsample_slice(field, display_res)

    png = raster_core.render_png(variable, time_index, depth_index, region, field)

    r = config.REGIONS[region]
    bounds = f"{r['lon_min']},{r['lat_min']},{r['lon_max']},{r['lat_max']}"
    return Response(content=png, media_type="image/png", headers={"X-Bounds": bounds})
