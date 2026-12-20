# fisheries-ai · 渔业智能助手

FastAPI 服务：根据养殖品种与城市获取天气，检索品种知识库，由 DeepSeek 生成每日养殖建议，并支持知识库问答。前端为 `static/` 下的单页应用。

## 目录

- `main.py`：接口入口，提供 `/static/chat.html` 页面、`/api/daily-advice`、`/api/chat`、`/health`
- `config.py`：读取 `.env`（`DEEPSEEK_API_KEY`、`QWEATHER_API_KEY` 等）
- `rag_engine.py` / `vector_store.py` / `weather.py`：检索生成、向量库与天气查询
- `knowledge/`：品种知识库原文
- `chroma_db/`：预构建的品种向量库
- `static/`：前端页面（`chat.html` 对话页、`index.html` 落地页、`mascot.png` 吉祥物等）

## 本地运行

1. 复制 `.env.example` 为 `.env`，填入自己的密钥（`.env` 不入库）。
2. 安装依赖（Python 3.12 下验证通过）：

   ```powershell
   python -m venv .venv
   .venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

   > 如在国内下载依赖较慢，可改用镜像：`-i https://pypi.tuna.tsinghua.edu.cn/simple`；本机运行时 PyTorch 使用 CPU 版（体积更小）。

3. 启动服务（端口默认 8000，与智海渔图主页面入口一致）：

   ```powershell
   .venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
   ```

4. 浏览器访问：<http://127.0.0.1:8000/static/chat.html>

## 说明

- 首次请求会加载嵌入模型 `BAAI/bge-large-zh-v1.5`，需联网下载并缓存。国内环境可设置：

  ```powershell
  $env:HF_ENDPOINT = 'https://hf-mirror.com'
  $env:HF_HOME = '<可写目录>'
  ```

- `.venv/`、`.env`、`.hf/` 等本地文件已由根仓库 `.gitignore` 忽略，不会提交。
- 智海渔图主页面右下角的吉祥物按钮会跳转到 `/static/chat.html`，地址可通过构建环境变量 `VITE_FISHERIES_AI_URL` 覆盖。
