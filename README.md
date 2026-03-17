# 多平台账号全链路矩阵营销运营系统（ContentHub）

基于 README2.MD 需求的本机可运行 MVP：**账号矩阵管理** + **内容运营管理** 最小闭环（平台/账号/素材/稿件/审核/分发任务），并预留数据回收、线索、绩效等扩展骨架。

## 目录

- `backend/`：FastAPI 后端（Python）
- `frontend/`：Vite + React 前端
- `docs/`：项目结构、数据库设计、开发指南、迭代列表

## 快速开始

**一键启动（Windows）：**

```powershell
# 在 app 目录下
.\start_all.ps1
```

- 前端：http://127.0.0.1:3000  
- 后端 API 文档：http://127.0.0.1:8000/docs  

**创建管理员：**

```powershell
cd backend
set PYTHONPATH=.
..\.venv\Scripts\python scripts\create_admin.py
```

默认：`admin@example.com` / `admin123`（可环境变量覆盖）。

## 文档

- [项目结构](docs/STRUCTURE.md)
- [数据库与表结构](docs/DATABASE.md)
- [开发指南](docs/DEV_GUIDE.md)（安装、启动、测试、构建、环境变量）
- [后续迭代任务](docs/ITERATION.md)

## 状态

- MVP：平台/账号/素材/稿件/分发任务可跑通
- 数据回收、线索、绩效：表结构已建，接口可后续补齐
