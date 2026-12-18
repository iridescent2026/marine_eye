"""运行时目录解析：源码运行与打包成桌面软件后共用同一套后端代码。

- 源码运行（start.cmd / vite dev）：仓库根目录既可读也可写，行为与原来一致。
- 打包运行（PyInstaller，sys.frozen）：安装目录只读，只读资源从解包目录（_MEIPASS）取，
  运行期缓存（tiles/ 栅格与 3D Tiles）改写到 %LOCALAPPDATA%\\MarineEye\\tiles，
  可用环境变量 MARINE_EYE_DATA_DIR 覆盖整个可写目录。
"""
import json
import os
import sys

APP_DIR_NAME = "MarineEye"


def is_frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def resource_dir(*parts: str) -> str:
    """只读资源根：源码 = 仓库根；打包后 = PyInstaller 解包目录。"""
    root = getattr(sys, "_MEIPASS", None) if is_frozen() else None
    if root is None:
        root = os.path.normpath(
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
        )
    return os.path.join(root, *parts)


def data_dir(*parts: str) -> str:
    """可写数据根：源码 = 仓库根；打包后 = %LOCALAPPDATA%/MarineEye。"""
    override = os.environ.get("MARINE_EYE_DATA_DIR")
    if override:
        base = os.path.abspath(override)
    elif is_frozen():
        local = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
        base = os.path.join(local, APP_DIR_NAME)
    else:
        base = resource_dir()
    return os.path.join(base, *parts)


def frontend_dist():
    """前端构建产物目录；没有构建过返回 None（此时后端只提供 API）。"""
    candidates = (
        [resource_dir("webui")] if is_frozen() else [resource_dir("frontend", "dist")]
    )
    for candidate in candidates:
        if os.path.isfile(os.path.join(candidate, "index.html")):
            return candidate
    return None


def mobile_dist():
    """移动端前端构建产物（marine-app，挂在 /m/ 下）；没有构建过返回 None。"""
    candidates = (
        [resource_dir("mobileweb")] if is_frozen() else [resource_dir("marine-app", "dist")]
    )
    for candidate in candidates:
        if os.path.isfile(os.path.join(candidate, "index.html")):
            return candidate
    return None


def app_version() -> str:
    """版本号唯一来源：仓库根 package.json（打包时随资源带进解包目录）。"""
    try:
        with open(resource_dir("package.json"), encoding="utf-8") as f:
            return str(json.load(f).get("version") or "0.0.0")
    except Exception:
        return "0.0.0"
