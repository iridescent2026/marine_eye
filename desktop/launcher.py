"""智海渔图（Marine Eye）桌面版启动器。

流程：选一个本机空闲端口 → 启动内置 FastAPI（API、三维海图与移动端主页面同源托管）→
用 Edge 的「应用窗口」模式打开主页面 /m/index.html（找不到 Edge 时退回默认浏览器）。
主页面里的「进入可视化系统」通向同源的三维海图 /；关闭应用窗口后服务随之退出，不留后台进程。

环境变量（自检 / 排障用）：
- MARINE_EYE_PORT：固定端口（默认从 5002 起找空闲）
- MARINE_EYE_NO_WINDOW=1：只起服务、不开窗口（CI 自检用，需外部结束进程）
"""
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

HOST = "127.0.0.1"
PREFERRED_PORT = 5002
WINDOW_TITLE = "智海渔图 · Marine Eye"
WINDOW_SIZE = "1500,950"


def _user_dir(*parts: str) -> str:
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
    path = os.path.join(base, "MarineEye", *parts)
    os.makedirs(path, exist_ok=True)
    return path


def _redirect_stdio() -> None:
    """windowed 打包没有控制台，stdout/stderr 为 None；重定向到日志文件，免得 print/logging 报错。"""
    if sys.stdout is not None and sys.stderr is not None:
        return
    stream = open(
        os.path.join(_user_dir("logs"), "launcher.log"),
        "a",
        encoding="utf-8",
        buffering=1,
    )
    if sys.stdout is None:
        sys.stdout = stream
    if sys.stderr is None:
        sys.stderr = stream


def _fatal(message: str) -> None:
    try:
        print(f"[MarineEye] {message}")
    except Exception:
        pass
    if os.name == "nt":
        try:
            import ctypes

            ctypes.windll.user32.MessageBoxW(0, message, WINDOW_TITLE, 0x10)
        except Exception:
            pass


def _free_port(start: int, span: int = 50) -> int:
    for port in range(start, start + span):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind((HOST, port))
            except OSError:
                continue
            return port
    raise RuntimeError(f"{HOST}:{start}-{start + span - 1} 没有空闲端口")


def _wait_ready(base_url: str, timeout: float = 90.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(base_url + "/api/health", timeout=1.5) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.25)
    return False


def _find_edge():
    roots = [
        os.environ.get("ProgramFiles(x86)"),
        os.environ.get("ProgramFiles"),
        os.environ.get("LOCALAPPDATA"),
    ]
    for root in roots:
        if not root:
            continue
        exe = os.path.join(root, "Microsoft", "Edge", "Application", "msedge.exe")
        if os.path.isfile(exe):
            return exe
    return None


def _open_app_window(url: str):
    """用 Edge 应用窗口打开页面；返回进程句柄（关窗即退出），没有 Edge 时退回默认浏览器。"""
    edge = _find_edge()
    if not edge:
        webbrowser.open(url)
        return None
    profile = _user_dir("edge-profile")
    args = [
        edge,
        f"--app={url}",
        f"--user-data-dir={profile}",
        f"--window-size={WINDOW_SIZE}",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-features=Translate,msEdgeSidebarV2",
    ]
    try:
        return subprocess.Popen(args)
    except OSError:
        webbrowser.open(url)
        return None


def main() -> int:
    multiprocessing_fix()
    _redirect_stdio()

    if not getattr(sys, "frozen", False):
        # 源码运行：`python desktop/launcher.py` 也能起，把仓库根放进 import 路径
        repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        if repo_root not in sys.path:
            sys.path.insert(0, repo_root)

    try:
        import uvicorn
        from backend.main import app
    except Exception as exc:  # 启动即失败时给出可见提示，而不是静默退出
        _fatal(f"内置服务加载失败：{exc}")
        return 1

    env_port = os.environ.get("MARINE_EYE_PORT", "").strip()
    try:
        port = int(env_port) if env_port else _free_port(PREFERRED_PORT)
    except Exception as exc:
        _fatal(f"无法确定服务端口：{exc}")
        return 1

    base_url = f"http://{HOST}:{port}"
    no_window = os.environ.get("MARINE_EYE_NO_WINDOW") == "1"

    config = uvicorn.Config(
        app,
        host=HOST,
        port=port,
        log_level="warning",
        access_log=False,
        timeout_graceful_shutdown=3,
    )
    server = uvicorn.Server(config)

    def _watch() -> None:
        if not _wait_ready(base_url, timeout=180.0 if getattr(sys, "frozen", False) else 60.0):
            _fatal("内置服务启动超时，请重试或重新安装。")
            server.should_exit = True
            return
        print(f"[MarineEye] 服务已就绪：{base_url}", flush=True)
        if no_window:
            return
        # 打开「智海渔图工作台」主页面（marine-app，挂在 /m/）；
        # 主页面的「进入可视化系统」再跳到同源根路径的三维海图
        proc = _open_app_window(base_url + "/m/index.html")
        if proc is not None:
            proc.wait()
            server.should_exit = True
        else:
            print("[MarineEye] 未找到 Microsoft Edge，已用默认浏览器打开；关闭本程序即可退出。", flush=True)

    threading.Thread(target=_watch, daemon=True).start()
    server.run()
    return 0


def multiprocessing_fix() -> None:
    try:
        import multiprocessing

        multiprocessing.freeze_support()
    except Exception:
        pass


if __name__ == "__main__":
    sys.exit(main())
