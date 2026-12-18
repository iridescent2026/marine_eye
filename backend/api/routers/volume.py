from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from backend.core import config, data_source

router = APIRouter()


@router.get("/volume")
def get_volume(
    variable: str = "temperature",
    time_index: int = 0,
    region: str = "global",
):
    if variable not in config.VARIABLES:
        raise HTTPException(404, f"unknown variable: {variable}")
    if region not in config.REGIONS:
        raise HTTPException(404, f"unknown region: {region}")
    if not (0 <= time_index < config.TIME_STEPS):
        raise HTTPException(400, "time_index out of range")

    if data_source.uses_real_data(variable):
        region = "global"

    field = data_source.get_field(variable, time_index, region)  # (depth, lat, lon)
    depth, lat, lon = field.shape
    payload = field.astype("<f4").tobytes(order="C")
    return Response(
        content=payload,
        media_type="application/octet-stream",
        headers={
            "X-Shape": f"{depth},{lat},{lon}",
            "X-Dtype": "float32",
            "X-Axis": "depth,lat,lon",
        },
    )
