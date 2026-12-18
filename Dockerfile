# 智海渔图 · Marine Eye —— 公网部署镜像（FastAPI 后端 + 三维海图 / + 移动端 /m/）
# 构建前先在本地/CI 里构建两个前端：frontend/dist、marine-app/dist
#   docker compose up -d --build
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MARINE_EYE_DATA_DIR=/data

WORKDIR /app

# VTK/pyvista 运行时需要 OpenGL 与 glib 动态库（只做数据计算也要加载）
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements-win313.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend ./backend
COPY frontend/dist ./frontend/dist
COPY marine-app/dist ./marine-app/dist

RUN mkdir -p /data/tiles
VOLUME ["/data"]
EXPOSE 5002

# 单进程即可（缓存写在 /data/tiles，多 worker 反而会重复算等值面）
CMD ["python", "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "5002"]
