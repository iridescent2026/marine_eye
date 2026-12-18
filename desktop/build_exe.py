"""把后端 + 前端构建产物打成 Windows 可执行目录（PyInstaller onedir）。

用法（仓库根目录，先构建过 frontend/dist）：
    python desktop/build_exe.py

产物：dist/MarineEye/MarineEye.exe（整目录交给 desktop/marine-eye.iss 编成安装包）。
版本号读仓库根 package.json，同时写进 exe 的文件属性。
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP_NAME = "MarineEye"


def _version() -> str:
    with open(os.path.join(ROOT, "package.json"), encoding="utf-8") as f:
        return str(json.load(f)["version"])


def _version_tuple(version: str):
    parts = []
    for piece in version.split("."):
        digits = "".join(ch for ch in piece if ch.isdigit())
        parts.append(int(digits) if digits else 0)
    while len(parts) < 4:
        parts.append(0)
    return tuple(parts[:4])


def _version_file(version: str) -> str:
    v = _version_tuple(version)
    return f"""# UTF-8
VSVersionInfo(
  ffi=FixedFileInfo(
    filevers={v},
    prodvers={v},
    mask=0x3f,
    flags=0x0,
    OS=0x40004,
    fileType=0x1,
    subtype=0x0,
    date=(0, 0)
  ),
  kids=[
    StringFileInfo([
      StringTable(
        '080404b0',
        [StringStruct('CompanyName', '智海渔图 Marine Eye'),
         StringStruct('FileDescription', '智海渔图 · 海洋环境预报演示平台'),
         StringStruct('FileVersion', '{version}'),
         StringStruct('InternalName', '{APP_NAME}'),
         StringStruct('OriginalFilename', '{APP_NAME}.exe'),
         StringStruct('ProductName', '智海渔图 · Marine Eye'),
         StringStruct('ProductVersion', '{version}')])
    ]),
    VarFileInfo([VarStruct('Translation', [2052, 1200])])
  ]
)
"""


def main() -> int:
    version = _version()
    dist_index = os.path.join(ROOT, "frontend", "dist", "index.html")
    if not os.path.isfile(dist_index):
        print("[build_exe] 缺少 frontend/dist：先在 frontend 目录执行 npm ci --legacy-peer-deps && npm run build")
        return 1
    mobile_index = os.path.join(ROOT, "marine-app", "dist", "index.html")
    if not os.path.isfile(mobile_index):
        print("[build_exe] 缺少 marine-app/dist：先在 marine-app 目录执行 npm ci && npm run build")
        return 1

    build_dir = os.path.join(ROOT, "build")
    os.makedirs(build_dir, exist_ok=True)
    version_file = os.path.join(build_dir, "version_info.txt")
    with open(version_file, "w", encoding="utf-8") as f:
        f.write(_version_file(version))

    sep = os.pathsep  # Windows 下是 ';'
    # --specpath 指向 build/ 后，PyInstaller 会把相对路径按 spec 所在目录解析，
    # 所以 --add-data / --icon / 入口脚本一律传绝对路径
    cmd = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--name",
        APP_NAME,
        "--onedir",
        "--windowed",
        "--icon",
        os.path.join(ROOT, "desktop", "icon.ico"),
        "--version-file",
        version_file,
        "--paths",
        ROOT,
        "--add-data",
        f"{os.path.join(ROOT, 'frontend', 'dist')}{sep}webui",
        "--add-data",
        f"{os.path.join(ROOT, 'marine-app', 'dist')}{sep}mobileweb",
        "--add-data",
        f"{os.path.join(ROOT, 'backend', 'static')}{sep}backend/static",
        "--add-data",
        f"{os.path.join(ROOT, 'package.json')}{sep}.",
        "--distpath",
        os.path.join(ROOT, "dist"),
        "--workpath",
        build_dir,
        "--specpath",
        build_dir,
        # uvicorn 按字符串动态加载这些模块，PyInstaller 静态分析找不到，必须显式列出
        "--hidden-import",
        "uvicorn.logging",
        "--hidden-import",
        "uvicorn.loops.auto",
        "--hidden-import",
        "uvicorn.loops.asyncio",
        "--hidden-import",
        "uvicorn.protocols.http.auto",
        "--hidden-import",
        "uvicorn.protocols.http.h11_impl",
        "--hidden-import",
        "uvicorn.protocols.websockets.auto",
        "--hidden-import",
        "uvicorn.lifespan.on",
        "--hidden-import",
        "uvicorn.lifespan.off",
        os.path.join(ROOT, "desktop", "launcher.py"),
    ]
    print(f"[build_exe] 版本 {version} → dist/{APP_NAME}/{APP_NAME}.exe")
    print("[build_exe] " + " ".join(cmd))
    return subprocess.call(cmd, cwd=ROOT)


if __name__ == "__main__":
    sys.exit(main())
