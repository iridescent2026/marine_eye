from fastapi import APIRouter

from backend.core import config

router = APIRouter()


@router.get("/config")
def get_config():
    return {
        "variables": config.VARIABLES,
        "vector_variables": config.VECTOR_VARIABLES,
        "depths": config.DEPTHS,
        "regions": config.REGIONS,
        "time_steps": config.TIME_STEPS,
        "time_step_minutes": config.TIME_STEP_MINUTES,
        "start_time": config.START_TIME,
    }
