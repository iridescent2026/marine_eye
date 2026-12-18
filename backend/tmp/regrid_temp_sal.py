"""将 PHY 030 的温度/盐度从 1/12° 重采样到 0.25° × config.DEPTHS 31 层。

输入（1/12°，GLORYS12 深度层）：
    G:/marine_eye_data/raw/thetao_2022_1_12.nc
    G:/marine_eye_data/raw/so_2022_1_12.nc

输出（0.25° × 31 层，与叶绿素网格一致）：
    G:/marine_eye_data/raw/temperature_2022.nc
    G:/marine_eye_data/raw/salinity_2022.nc

水平方向：1/12° 网格点与 0.25° 网格点精确对齐（0.25 = 3 × 1/12），取每 3 点采样。
垂直方向：在 GLORYS12 深度层上线性插值到 config.DEPTHS（31 层，0.5–199.8m）。
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import netCDF4 as nc

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from backend.core.config import DEPTHS

RAW = r"D:\SRTP\data\downloads\cmems_2022"

JOBS = [
    ("thetao_2022_1_12.nc", "temperature_2022.nc", "thetao"),
    ("so_2022_1_12.nc", "salinity_2022.nc", "so"),
]


def interp_depth(field, depth_in, depth_out):
    """沿第 0 维（深度）线性插值。field: (n_in, lat, lon)。"""
    depth_in = np.asarray(depth_in, dtype=np.float64)
    depth_out = np.asarray(depth_out, dtype=np.float64)
    idx = np.searchsorted(depth_in, depth_out)
    idx = np.clip(idx, 1, len(depth_in) - 1)
    x0 = depth_in[idx - 1]
    x1 = depth_in[idx]
    frac = (depth_out - x0) / (x1 - x0)
    v0 = field[idx - 1]
    v1 = field[idx]
    return v0 + frac[:, None, None] * (v1 - v0)


def regrid_one(src_name, dst_name, var_name):
    src = nc.Dataset(f"{RAW}\\{src_name}", "r")
    depth_in = src.variables["depth"][:].astype(np.float64)
    lon_in = src.variables["longitude"][:].astype(np.float64)
    lat_in = src.variables["latitude"][:].astype(np.float64)
    n_time = src.variables[var_name].shape[0]

    # 确认升序、stride 采样后与 0.25° 网格对齐
    assert depth_in[0] < depth_in[-1], "深度需升序"
    assert lat_in[0] < lat_in[-1], "纬度需升序"
    assert lon_in[0] < lon_in[-1], "经度需升序"

    lon_out = lon_in[::3]
    lat_out = lat_in[::3]
    n_lon = lon_out.size
    n_lat = lat_out.size
    n_depth = len(DEPTHS)
    print(f"[{var_name}] in: time={n_time} depth={depth_in.size} lat={lat_in.size} lon={lon_in.size}")
    print(f"[{var_name}] out: depth={n_depth} lat={n_lat} lon={n_lon} (lon {lon_out[0]}..{lon_out[-1]})")

    dst_path = f"{RAW}\\{dst_name}"
    dst = nc.Dataset(dst_path, "w", format="NETCDF4")
    dst.createDimension("time", n_time)
    dst.createDimension("depth", n_depth)
    dst.createDimension("latitude", n_lat)
    dst.createDimension("longitude", n_lon)

    t = dst.createVariable("time", "f4", ("time",))
    d = dst.createVariable("depth", "f4", ("depth",))
    la = dst.createVariable("latitude", "f4", ("latitude",))
    lo = dst.createVariable("longitude", "f4", ("longitude",))
    out = dst.createVariable(
        var_name, "f4", ("time", "depth", "latitude", "longitude"),
        fill_value=np.float32(9.96921e36),
    )
    t[:] = src.variables["time"][:].astype(np.float32)
    d[:] = np.asarray(DEPTHS, dtype=np.float32)
    la[:] = lat_out.astype(np.float32)
    lo[:] = lon_out.astype(np.float32)
    out.units = getattr(src.variables[var_name], "units", "")

    for ti in range(n_time):
        # 读单个时间步（掩码→NaN），水平 stride-3 采样
        arr = src.variables[var_name][ti, :, ::3, ::3]
        arr = arr.filled(np.nan).astype(np.float32)  # (n_depth_in, n_lat, n_lon)
        # 垂直插值到 31 层
        res = interp_depth(arr, depth_in, DEPTHS).astype(np.float32)
        out[ti, :, :, :] = res
        if (ti + 1) % 60 == 0:
            print(f"  {var_name} {ti + 1}/{n_time}")

    dst.close()
    src.close()
    print(f"[done] {dst_path}")


def main():
    for src_name, dst_name, var_name in JOBS:
        regrid_one(src_name, dst_name, var_name)


if __name__ == "__main__":
    main()
