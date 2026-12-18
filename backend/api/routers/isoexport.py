from fastapi import APIRouter, HTTPException

from backend.core import config, data_source
from backend.services import tileset_service

router = APIRouter()


@router.get("/export_tileset")
def export_tileset(
    time_index: int = 0,
    iso_value: float = 100.0,
    variable: str = "temperature",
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

    try:
        return tileset_service.build_tileset_service(
            time_index=time_index,
            iso_value=iso_value,
            variable=variable,
            region=region,
        )
    except Exception as e:
        raise HTTPException(500, str(e)) from e
