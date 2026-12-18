"""水平切片 -> PNG 栅格（matplotlib colormap 着色 + 半透明）。"""
import hashlib
import io
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from . import config
from .paths import data_dir

RASTER_DIR = Path(data_dir("tiles", "raster"))


def _cache_key(variable, time_index, depth_index, region):
    text = f"{variable}_{int(time_index)}_{int(depth_index)}_{region}_v5"
    return hashlib.md5(text.encode("utf-8")).hexdigest()


def render_png(variable, time_index, depth_index, region, field):
    key = _cache_key(variable, time_index, depth_index, region)
    path = RASTER_DIR / f"{key}.png"
    if path.exists():
        return path.read_bytes()

    vmeta = config.VARIABLES[variable]
    r = config.REGIONS[region]
    vmin, vmax = vmeta["vmin"], vmeta["vmax"]
    cmap = vmeta["cmap"]

    valid = np.isfinite(field)
    if vmeta.get("log"):
        with np.errstate(divide="ignore", invalid="ignore"):
            norm = np.log10(field / vmin) / np.log10(vmax / vmin)
        norm = np.clip(norm, 0.0, 1.0)
    else:
        norm = np.clip((field - vmin) / (vmax - vmin), 0.0, 1.0)

    cm = plt.get_cmap(cmap)
    cm.set_bad(color=(0, 0, 0, 0))
    rgba = cm(norm)
    rgba[..., 3] = np.where(valid, 0.9, 0.0)

    lon_range = r["lon_max"] - r["lon_min"]
    lat_range = r["lat_max"] - r["lat_min"]

    # 输出分辨率：按区域数据网格 1px/格 渲染（下限 24px/度避免粗网格过糊）；
    # 叶绿素用更细的 display_res
    data_res = vmeta.get("display_res") or r.get("res", 0.25)
    ppd = max(1.0 / data_res, 24.0)
    target_w = int(lon_range * ppd)
    target_h = int(lat_range * ppd)
    max_side = 2000
    if max(target_w, target_h) > max_side:
        s = max_side / max(target_w, target_h)
        target_w = int(target_w * s)
        target_h = int(target_h * s)

    dpi = 100
    fig = plt.figure(figsize=(target_w / dpi, target_h / dpi), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.imshow(
        rgba,
        origin="lower",
        extent=[r["lon_min"], r["lon_max"], r["lat_min"], r["lat_max"]],
        aspect="auto",
        interpolation="bilinear",
    )
    ax.axis("off")

    buf = io.BytesIO()
    fig.savefig(buf, format="png", transparent=True, dpi=100, pad_inches=0)
    plt.close(fig)
    buf.seek(0)
    png = buf.getvalue()

    RASTER_DIR.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)
    return png
