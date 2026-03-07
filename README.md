# ContentHub (V1)

一个本机可跑的「多平台内容中台」雏形：账号/素材/选题/稿件/审核/发布任务/报表（V1 先打通登录与基础骨架；飞书集成与多平台发布后续补齐）。

## 目录
- `app/backend`：FastAPI 后端（Python）
- `app/frontend`：前端（V1 暂未生成，可后续补）

## 先跑起来（最小可运行）

### 1) 启动后端

在本仓库根目录：

```bat
cd app\backend
..\..\app\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
```

访问：
- Health: http://127.0.0.1:8000/health
- Swagger: http://127.0.0.1:8000/docs

### 2) 默认数据库
- 默认使用 SQLite：`sqlite:///./app.db`
- 想用 MySQL：复制 `.env.example` 为 `.env`，设置 `DB_URL=mysql+pymysql://...`

### 3) 创建管理员（脚本）

```bat
cd app\backend
set PYTHONPATH=.
..\..\app\.venv\Scripts\python scripts\create_admin.py
```

默认会创建：
- email: `admin@example.com`
- password: `admin123`

可通过环境变量覆盖：`ADMIN_EMAIL/ADMIN_PASSWORD/...`

## 状态
- 后端服务：已可启动
- API：`/health`、`/auth/register`、`/auth/login`
- RBAC/业务表/飞书集成/前端：下一步实现
