"""下载 CMEMS 海风 (eastward_wind/northward_wind)，供 Marine Eye 海风要素使用。

用法：
    python backend/tmp/download_cmems_wind.py

依赖：本机 copernicusmarine CLI（默认 D:/miniconda/Scripts/copernicusmarine.exe）。

产物（写入本地 D 盘，逐时 0.125°，约 3.7GB）：
    D:/SRTP/data/downloads/cmems_2022/wind_2022_hourly.nc

下载后需再用 regrid_wind.py 重采样到 0.25° 逐日 + 陆地掩膜（产出 ~60MB），
再将小文件搬到 U 盘。
"""
from __future__ import annotations

import subprocess
from pathlib import Path

RAW_LOCAL = Path("D:/SRTP/data/downloads/cmems_2022")
CLI = Path("D:/miniconda/Scripts/copernicusmarine.exe")

YEAR = 2022
LON_MIN, LON_MAX = "105", "140"
LAT_MIN, LAT_MAX = "3", "50"

DATASET = "cmems_obs-wind_glo_phy_my_l4_0.125deg_PT1H"
VERSION = "202211"
VARIABLES = ["eastward_wind", "northward_wind"]
FILENAME = "wind_2022_hourly.nc"


def main():
    RAW_LOCAL.mkdir(parents=True, exist_ok=True)
    if not CLI.is_file():
        raise SystemExit(f"未找到 copernicusmarine CLI：{CLI}，请先安装/配置。")

    out = RAW_LOCAL / FILENAME
    if out.is_file():
        print(f"[skip] 已存在：{out}")
        return

    cmd = [
        str(CLI), "subset",
        "--dataset-id", DATASET,
        "--dataset-version", VERSION,
        "--start-datetime", f"{YEAR}-01-01T00:00:00",
        "--end-datetime", f"{YEAR}-12-31T23:00:00",
        "--minimum-longitude", LON_MIN, "--maximum-longitude", LON_MAX,
        "--minimum-latitude", LAT_MIN, "--maximum-latitude", LAT_MAX,
        "--coordinates-selection-method", "inside",
        "--service", "timeseries",
        "--output-directory", str(RAW_LOCAL),
        "--output-filename", FILENAME,
    ]
    for v in VARIABLES:
        cmd += ["--variable", v]

    print(f"[download] {FILENAME}  <-  {DATASET} v{VERSION}")
    print("  $", " ".join(cmd))
    subprocess.run(cmd, check=True)
    print(f"[done] {out}")


if __name__ == "__main__":
    main()
