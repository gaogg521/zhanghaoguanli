# 数据库与存储方案

当前采用 **关系型数据库**（默认 SQLite，可切换 MySQL），由 SQLAlchemy ORM 建模，启动时 `Base.metadata.create_all()` 建表。

## 使用本地 MySQL（openclaw）

1. 在本地 MySQL 中新建空数据库，例如命名为 **openclaw**，字符集建议 **utf8mb4**、排序规则 **utf8mb4_0900_ai_ci**（与图形化工具中「编辑数据库」一致）。
2. 在 `backend` 目录下复制 `.env.example` 为 `.env`（若尚无），并配置：
   ```env
   DB_URL=mysql+pymysql://用户名:密码@127.0.0.1:3306/openclaw?charset=utf8mb4
   ```
   将 `用户名`、`密码` 换成你的 MySQL 账号；数据库名与第 1 步一致（如 `openclaw`）。
3. 安装依赖后启动后端：
   ```bash
   cd backend
   pip install -r requirements.txt   # 已含 pymysql
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
4. 启动时会自动执行 `Base.metadata.create_all()`，在 **openclaw** 中创建本系统所需全部表（users、platforms、accounts、assets、channel_videos_cache 等）；无需手动建表。

## 核心表结构

### 已实现（MVP）

| 表名 | 说明 | 关键字段 |
|------|------|----------|
| **users** | 用户/登录 | email, name, role, password_hash |
| **platforms** | 平台 | key, name, default_username/default_password(占位) |
| **accounts** | 账号矩阵 | platform_id, handle, display_name, status, region |
| **assets** | 素材库 | platform_id, title, type, path_or_url, tags, status |
| **content_drafts** | 稿件 | account_id, asset_id, title, body, status, review_note |
| **distribution_tasks** | 分发任务 | draft_id, platform_id, account_id, scheduled_at, status |
| **publish_tasks** | 发布任务（旧） | account_id, asset_id, title, status |

### 扩展骨架（已建表，接口可后续补齐）

| 表名 | 说明 | 关键字段 |
|------|------|----------|
| **account_metrics** | 数据回收（账号日维度） | account_id, date, followers_new, plays, likes, comments, … |
| **leads** | 线索 | account_id, platform_id, contact, source, status, user_info(JSON) |
| **kpi_tasks** | 绩效/考核任务 | assignee_id, metric_type, target_value, period_start, period_end, status |

### 权限/角色

- 当前：`users.role` 取值如 admin / editor / reviewer。
- 后续可扩展：独立 `roles` 表 + 数据权限/功能权限字段，与 README2 中「超级管理员/团队管理员/运营专员」对齐。

## 存储与扩容

- **素材文件**：当前为路径/URL 存库，实际文件在本地或对象存储；后续可接 OSS/S3，容量按 README2 要求可扩展（如 1TB+）。
- **数据库**：生产建议 MySQL/PostgreSQL；SQLite 仅用于本地/单机 MVP。

## 索引与约束

- 外键：account → platform；draft → account, asset；distribution_task → draft, platform, account。
- 常用查询：platform(key)、account(platform_id, handle)、distribution_tasks(draft_id, status)。
