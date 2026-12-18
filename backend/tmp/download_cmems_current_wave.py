"""下载 CMEMS 洋流 (uo/vo) 与海浪有效波高 (VHM0)，供 Marine Eye 粒子流 / 海浪要素使用。

用法：
    python backend/tmp/download_cmems_current_wave.py

依赖：本机 copernicusmarine CLI（默认 D:/miniconda/Scripts/copernicusmarine.exe），
需已用 `copernicusmarine login` 配置 CMEMS 凭据。下载前建议先确认数据集存在：

    D:/miniconda/Scripts/copernicusmarine.exe describe --dataset-id cmems_mod_glo_phy_my_0.083deg_P1D-m
    D:/miniconda/Scripts/copernicusmarine.exe describe --dataset-id cmems_mod_glo_wav_my_0.2deg_PT3H-i

产物（写入 D:/SRTP/data/raw/，与 backend/core/current_data.py、wave_data.py 默认路径一致）：
    current_uo_vo_2022.nc   —— 洋流表层 uo/vo（1/12° 逐日，105–140E / 3–50N）
    wave_vhm0_2022.nc       —— 海浪 VHM0（0.2° 逐日，105–140E / 3–50N）
"""
from __future__ import annotations

import subprocess
from pathlib import Path

RAW = Path("D:/SRTP/data/raw")
CLI = Path("D:/miniconda/Scripts/copernicusmarine.exe")

YEAR = 2022
LON_MIN, LON_MAX = "105", "140"
LAT_MIN, LAT_MAX = "3", "50"

# (输出文件名, 数据集 ID, 版本, 变量列表, 是否含深度维)
JOBS = [
    (
        "current_uo_vo_2022.nc",
        "cmems_mod_glo_phy_my_0.083deg_P1D-m",
        "202311",
        ["uo", "vo"],
        True,
    ),
    (
        "wave_vhm0_2022.nc",
        "cmems_mod_glo_wav_my_0.2deg_PT3H-i",
        "202411",
        ["VHM0"],
        False,
    ),
]


def build_command(filename, dataset, version, variables, has_depth):
    cmd = [
        str(CLI), "subset",
        "--dataset-id", dataset,
        "--dataset-version", version,
        "--start-datetime", f"{YEAR}-01-01T00:00:00",
        "--end-datetime", f"{YEAR}-12-31T23:59:59",
        "--minimum-longitude", LON_MIN, "--maximum-longitude", LON_MAX,
        "--minimum-latitude", LAT_MIN, "--maximum-latitude", LAT_MAX,
        "--coordinates-selection-method", "inside",
        "--service", "timeseries",
        "--output-directory", str(RAW),
        "--output-filename", filename,
    ]
    for v in variables:
        cmd += ["--variable", v]
    if has_depth:
        # 仅表层：洋流粒子流只需 depth 0（表面约 0.494 m）
        cmd += ["--minimum-depth", "0.494", "--maximum-depth", "0.5"]
    return cmd


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    if not CLI.is_file():
        raise SystemExit(f"未找到 copernicusmarine CLI：{CLI}，请先安装/配置。")

    for filename, dataset, version, variables, has_depth in JOBS:
        out = RAW / filename
        if out.is_file():
            print(f"[skip] 已存在：{out}")
            continue
        cmd = build_command(filename, dataset, version, variables, has_depth)
        print(f"[download] {filename}  <-  {dataset}")
        print("  $", " ".join(cmd))
        subprocess.run(cmd, check=True)
        print(f"[done] {out}")


if __name__ == "__main__":
    main()
