"""下载 CMEMS 温度/盐度/溶解氧，供 Marine Eye 温度/盐度/DO 要素使用。

用法：
    python backend/tmp/download_cmems_temp_sal_oxygen.py

依赖：本机 copernicusmarine CLI（默认 D:/miniconda/Scripts/copernicusmarine.exe），
需已用 `copernicusmarine login` 配置 CMEMS 凭据。

产物（写入本地 D 盘，因 U 盘为 FAT32 单文件上限 4GB，thetao/so 各 4.37GB 放不下）：
    D:/SRTP/data/downloads/cmems_2022/thetao_2022_1_12.nc
    D:/SRTP/data/downloads/cmems_2022/so_2022_1_12.nc
    D:/SRTP/data/downloads/cmems_2022/oxygen_o2_2022.nc

thetao/so 需再用 regrid_temp_sal.py 重采样到 0.25° × 31 层（产出 ~1.2GB），
再将重采样后的小文件搬到 U 盘。
"""
from __future__ import annotations

import subprocess
from pathlib import Path

RAW_LOCAL = Path("D:/SRTP/data/downloads/cmems_2022")
CLI = Path("D:/miniconda/Scripts/copernicusmarine.exe")

YEAR = 2022
LON_MIN, LON_MAX = "105", "140"
LAT_MIN, LAT_MAX = "3", "50"

# (输出文件名, 数据集 ID, 版本, 变量列表, (最小深度, 最大深度))
JOBS = [
    (
        "thetao_2022_1_12.nc",
        "cmems_mod_glo_phy_my_0.083deg_P1D-m",
        "202311",
        ["thetao"],
        ("0.494", "222.5"),
    ),
    (
        "so_2022_1_12.nc",
        "cmems_mod_glo_phy_my_0.083deg_P1D-m",
        "202311",
        ["so"],
        ("0.494", "222.5"),
    ),
    (
        "oxygen_o2_2022.nc",
        "cmems_mod_glo_bgc_my_0.25deg_P1D-m",
        "202406",
        ["o2"],
        ("0.5", "200"),
    ),
]


def build_command(filename, dataset, version, variables, depth_range):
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
        "--output-directory", str(RAW_LOCAL),
        "--output-filename", filename,
    ]
    for v in variables:
        cmd += ["--variable", v]
    cmd += ["--minimum-depth", depth_range[0], "--maximum-depth", depth_range[1]]
    return cmd


def main():
    RAW_LOCAL.mkdir(parents=True, exist_ok=True)
    if not CLI.is_file():
        raise SystemExit(f"未找到 copernicusmarine CLI：{CLI}，请先安装/配置。")

    for filename, dataset, version, variables, depth_range in JOBS:
        out = RAW_LOCAL / filename
        if out.is_file():
            print(f"[skip] 已存在：{out}")
            continue
        cmd = build_command(filename, dataset, version, variables, depth_range)
        print(f"[download] {filename}  <-  {dataset}")
        print("  $", " ".join(cmd))
        subprocess.run(cmd, check=True)
        print(f"[done] {out}")


if __name__ == "__main__":
    main()
