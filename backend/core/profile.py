"""垂直剖面 / 时间序列插值工具。

给定任意经纬度点，在 (lat, lon) 升序二维场上做双线性插值，
四角含 NaN（陆地）时用有效角加权平均，全 NaN 返回 NaN。
"""
import numpy as np


def interp_point(field2d, lon, lat, plon, plat):
    field2d = np.asarray(field2d, dtype=np.float64)
    nlat, nlon = field2d.shape

    if plon < lon[0] or plon > lon[-1] or plat < lat[0] or plat > lat[-1]:
        return float("nan")

    i_lon = int(np.searchsorted(lon, plon))
    i_lat = int(np.searchsorted(lat, plat))
    i_lon = min(max(i_lon, 1), nlon - 1)
    i_lat = min(max(i_lat, 1), nlat - 1)

    x0, x1 = i_lon - 1, i_lon
    y0, y1 = i_lat - 1, i_lat

    tx = (plon - lon[x0]) / (lon[x1] - lon[x0])
    ty = (plat - lat[y0]) / (lat[y1] - lat[y0])

    vals = np.array([
        field2d[y0, x0], field2d[y0, x1],
        field2d[y1, x0], field2d[y1, x1],
    ])
    weights = np.array([
        (1.0 - tx) * (1.0 - ty), tx * (1.0 - ty),
        (1.0 - tx) * ty, tx * ty,
    ])

    valid = ~np.isnan(vals)
    if not valid.any():
        return float("nan")
    w = weights[valid]
    v = vals[valid]
    if w.sum() == 0:
        return float("nan")
    return float((v * w).sum() / w.sum())
