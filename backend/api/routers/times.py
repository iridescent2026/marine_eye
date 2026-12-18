import numpy as np
from fastapi import APIRouter

from backend.core import config

router = APIRouter()


@router.get("/times")
def get_times():
    start = np.datetime64(config.START_TIME)
    return [
        str(start + np.timedelta64(int(i * config.TIME_STEP_MINUTES), "m"))
        for i in range(config.TIME_STEPS)
    ]
