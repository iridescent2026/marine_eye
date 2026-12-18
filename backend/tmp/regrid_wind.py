"""将海风从 0.125° 逐时重采样到 0.25° 逐日，并对齐叶绿素网格 + 套用陆地掩膜。

输入（0.125°，逐时，含陆地点）：
    D:/SRTP/data/downloads/cmems_2022/wind_2022_hourly.nc

输出（0.25° × 逐日，海洋-only，陆地=NaN）：
    G:/marine_eye_data/raw/wind_2022.nc
    （若 U 盘不可写则退回 D:/SRTP/data/downloads/cmems_2022/wind_2022.nc）

时间：逐时（24 步/天）→ 逐日，取每日 00:00（索引 d*24）。
水平：0.125° → 0.25° 对齐叶绿素网格（105–140E / 3–50N），双线性插值（边界 clamp）。
陆地：用叶绿素表层 NaN 反推陆地掩膜，套到风场上（陆地→NaN）。
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import netCDF4 as nc
from scipy.ndimage import map_coordinates

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

SRC = Path("D:/SRTP/data/downloads/cmems_2022/wind_2022_hourly.nc")
CHL = Path("D:/SRTP/data/raw/029_chl_0-200m_2022_105E-140E_3N-50N.nc")
DST_USB = Path("G:/marine_eye_data/raw/wind_2022.nc")
DST_LOCAL = Path("D:/SRTP/data/downloads/cmems_2022/wind_2022.nc")

N_DAYS = 365


def build_target_grid():
    """目标 0.25° 网格，与叶绿素一致（105–140E / 3–50N）。"""
    lon = np.linspace(105.0, 140.0, 141, dtype=np.float64)
    lat = np.linspace(3.0, 50.0, 189, dtype=np.float64)
    return lon, lat


def get_land_mask():
    """从叶绿素表层反推 (lat, lon) 陆地掩膜，True = 陆地。"""
    chl = nc.Dataset(CHL, "r")
    surface = chl.variables["chl"][0, 0, :, :].filled(np.nan)
    chl.close()
    return np.isnan(surface)


def regrid_2d(field, lon_s, lat_s, lon_t, lat_t):
    """把 (lat_s, lon_s) 场双线性插值到 (lat_t, lon_t) 网格，边界 clamp。"""
    fi = (lon_t - lon_s[0]) / (lon_s[1] - lon_s[0])  # 目标列对应的源分数索引
    fj = (lat_t - lat_s[0]) / (lat_s[1] - lat_s[0])  # 目标行对应的源分数索引
    cols, rows = np.meshgrid(fi, fj)
    coords = np.vstack([rows.ravel(), cols.ravel()])
    out = map_coordinates(field, coords, order=1, mode="nearest")
    return out.reshape(lat_t.size, lon_t.size)


def main():
    if not SRC.is_file():
        raise SystemExit(f"未找到海风逐时文件：{SRC}")

    src = nc.Dataset(SRC, "r")
    lon_s = src.variables["longitude"][:].astype(np.float64)
    lat_s = src.variables["latitude"][:].astype(np.float64)
    n_time = src.variables["eastward_wind"].shape[0]
    print(f"[wind] in: time={n_time} lat={lat_s.size} lon={lon_s.size}")
    print(f"[wind] in: lon {lon_s[0]}..{lon_s[-1]}  lat {lat_s[0]}..{lat_s[-1]}")

    # 逐时 → 逐日步长
    stride = max(1, int(round(n_time / N_DAYS)))
    print(f"[wind] time stride = {stride} (hourly -> daily)")

    lon_t, lat_t = build_target_grid()
    land = get_land_mask()
    print(f"[wind] out: lat={lat_t.size} lon={lon_t.size}  land%={land.mean()*100:.1f}")

    dst_path = DST_USB if DST_USB.parent.is_dir() else DST_LOCAL
    dst = nc.Dataset(str(dst_path), "w", format="NETCDF4")
    dst.createDimension("time", N_DAYS)
    dst.createDimension("latitude", lat_t.size)
    dst.createDimension("longitude", lon_t.size)
    t = dst.createVariable("time", "f4", ("time",))
    la = dst.createVariable("latitude", "f4", ("latitude",))
    lo = dst.createVariable("longitude", "f4", ("longitude",))
    u_out = dst.createVariable("eastward_wind", "f4", ("time", "latitude", "longitude"),
                               fill_value=np.float32(9.96921e36))
    v_out = dst.createVariable("northward_wind", "f4", ("time", "latitude", "longitude"),
                               fill_value=np.float32(9.96921e36))
    t[:] = src.variables["time"][0:N_DAYS * stride:stride].astype(np.float32)
    la[:] = lat_t.astype(np.float32)
    lo[:] = lon_t.astype(np.float32)
    u_out.units = getattr(src.variables["eastward_wind"], "units", "m s-1")
    v_out.units = getattr(src.variables["northward_wind"], "units", "m s-1")

    for d in range(N_DAYS):
        ti = d * stride
        u = src.variables["eastward_wind"][ti, :, :].filled(np.nan).astype(np.float64)
        v = src.variables["northward_wind"][ti, :, :].filled(np.nan).astype(np.float64)
        u_r = regrid_2d(u, lon_s, lat_s, lon_t, lat_t)
        v_r = regrid_2d(v, lon_s, lat_s, lon_t, lat_t)
        u_r[land] = np.nan
        v_r[land] = np.nan
        u_out[d, :, :] = u_r.astype(np.float32)
        v_out[d, :, :] = v_r.astype(np.float32)
        if (d + 1) % 60 == 0:
            print(f"  wind {d + 1}/{N_DAYS}")

    dst.close()
    src.close()
    print(f"[done] {dst_path}")


if __name__ == "__main__":
    main()
