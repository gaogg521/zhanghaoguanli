# 开发指南

## 环境要求

- **Node.js** 18+（前端）
- **Python** 3.11+（后端）
- 可选：MySQL 5.7+ / 8（生产库，本地可用 SQLite）

## 安装

### 后端

```powershell
cd app\backend
# 建议使用项目级 venv（与 start_all 一致则用 app\.venv）
python -m venv ..\..\app\.venv
..\..\app\.venv\Scripts\activate
pip install -r requirements.txt
```

若使用项目根下已有 `.venv`（在 `app` 目录同级或 `app\.venv`）：

```powershell
cd app
.\.venv\Scripts\activate   # 或根据实际路径
cd backend
pip install -r requirements.txt
```

### 前端

```powershell
cd app\frontend
npm install
```

## 环境变量

- 复制 `backend/.env.example` 为 `backend/.env`。
- 常用项：
  - `DB_URL`：默认 `sqlite:///./app.db`；MySQL 示例：`mysql+pymysql://user:pass@127.0.0.1:3306/contenthub`
  - `JWT_SECRET`：登录签发 token 用，生产务必修改。
  - `CORS_ORIGINS`：前端地址，默认含 `http://localhost:3000,http://127.0.0.1:3000`。

## 启动

### 方式一：一键启动（Windows）

在 `app` 目录下：

```powershell
powershell -ExecutionPolicy Bypass -File .\start_all.ps1
```

- 后端：http://127.0.0.1:8000  
- 前端：http://127.0.0.1:3000  
- API 文档：http://127.0.0.1:8000/docs  

### 方式二：分别启动

**后端：**

```powershell
cd app\backend
# 使用与 start_all 一致的 Python 环境
..\..\app\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**前端：**

```powershell
cd app\frontend
npm run dev -- --host 127.0.0.1 --port 3000
```

## 测试

- **后端**：在 `backend` 下用 pytest（若已配置），或通过 `http://127.0.0.1:8000/docs` 手动调 API。
- **前端**：`cd frontend && npm run build` 做生产构建；若有测试脚本则 `npm test`。

## 构建与部署

- **前端生产包**：`cd frontend && npm run build`，输出在 `frontend/dist`。
- **后端**：以 uvicorn/gunicorn 运行 `app.main:app`，并配置 `DB_URL`、`JWT_SECRET` 等环境变量。

## 创建管理员

```powershell
cd app\backend
set PYTHONPATH=.
..\..\app\.venv\Scripts\python scripts\create_admin.py
```

默认账号：`admin@example.com` / `admin123`（可通过环境变量覆盖）。

## 种子数据（可选）

- **平台**：`python -m app.scripts.seed_v1` — 写入 YouTube、TikTok、抖音、快手、小红书、视频号、公众号、B站、X 等平台。
- **角色**：`python -m app.scripts.seed_roles` — 写入超级管理员、团队管理员、运营专员三种预设角色。

## 数据库迁移

当前无 Alembic 时，表结构由 `Base.metadata.create_all()` 在启动时创建。新增模型后重启后端即可建新表。后续可接入 Alembic 做版本化迁移。
