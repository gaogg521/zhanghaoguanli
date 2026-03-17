# 项目结构（多平台账号全链路矩阵营销运营系统）

仓库根目录：`主Agent/app`（与 README2.MD 需求对应）。

## 目录概览

```
app/
├── backend/                 # FastAPI 后端
│   ├── app/
│   │   ├── core/            # 配置、安全
│   │   ├── db/              # 数据库会话、依赖
│   │   ├── models/          # SQLAlchemy 模型
│   │   ├── routers/         # API 路由
│   │   ├── schemas/         # Pydantic 请求/响应
│   │   ├── scripts/         # 脚本（建管理员、种子数据）
│   │   └── main.py
│   ├── alembic/             # 可选：迁移（当前用 create_all）
│   └── .env.example
├── frontend/                # Vite + React 前端
│   ├── src/
│   │   ├── pages/           # 页面（平台/账号/素材/稿件/分发任务等）
│   │   └── ...
│   └── package.json
├── docs/                    # 文档
│   ├── STRUCTURE.md         # 本文件
│   ├── DATABASE.md          # 数据库与表结构
│   ├── DEV_GUIDE.md         # 安装/启动/测试/构建
│   └── ITERATION.md         # 后续迭代任务列表
├── start_all.ps1            # 一键启动前后端（Windows）
├── README.md                # 项目说明与快速开始
└── README2.MD               # 完整需求（产品规格）
```

## 模块与职责

| 模块 | 目录/入口 | 说明 |
|------|-----------|------|
| 账号矩阵 | backend: platforms, accounts | 平台与账号 CRUD、列表、筛选 |
| 内容运营 | backend: content_drafts, distribution_tasks | 稿件、审核、分发任务 |
| 素材 | backend: assets | 素材库 CRUD、类型/标签 |
| 发布任务（旧） | backend: tasks (PublishTask) | 可逐步迁移到 content_drafts + distribution_tasks |
| 数据回收 | backend: models/account_metric | 账号日维度数据（骨架） |
| 线索 | backend: models/lead | 线索表（骨架） |
| 绩效任务 | backend: models/kpi_task | 考核任务（骨架） |
| 权限/角色 | backend: user.role | 当前 role 字段，可扩展为 roles 表 |

前端对应：平台、账号、素材、稿件、分发任务等页面，见 `frontend/src/pages/`。

## 共享与约定

- **环境变量**：后端 `backend/.env`（见 `.env.example`），前端如需可加 `frontend/.env`。
- **API 基址**：前端开发时通常代理到 `http://127.0.0.1:8000`。
- **数据库**：默认 SQLite `./app.db`（在 backend 运行目录下），可改为 MySQL 等（见 DEV_GUIDE）。
