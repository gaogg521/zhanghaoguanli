"""启动时补齐 SQLite 旧库缺失列，避免 500。"""
from sqlalchemy import text


# 表名 -> [(列名, 类型/默认), ...]，仅 SQLite 需要的增量列
SQLITE_ADD_COLUMNS = {
    "platforms": [
        ("owner", "VARCHAR(120) DEFAULT ''"),
        ("purpose", "VARCHAR(512) DEFAULT ''"),
    ],
    "accounts": [
        ("follower_count", "INTEGER DEFAULT 0"),
        ("certification_type", "VARCHAR(64) DEFAULT ''"),
        ("tags", "VARCHAR(512) DEFAULT ''"),
        ("avatar_url", "VARCHAR(512) DEFAULT ''"),
        ("account_type", "VARCHAR(32) DEFAULT ''"),
        ("bound_ip", "VARCHAR(64) DEFAULT ''"),
        ("bound_device", "VARCHAR(120) DEFAULT ''"),
        ("risk_level", "VARCHAR(16) DEFAULT 'none'"),
        ("works_count", "INTEGER DEFAULT 0"),
        ("views", "INTEGER DEFAULT 0"),
        ("likes", "INTEGER DEFAULT 0"),
        ("comments", "INTEGER DEFAULT 0"),
    ],
    "content_drafts": [
        ("cover_url", "VARCHAR(512) DEFAULT ''"),
        ("scheduled_at", "VARCHAR(32) DEFAULT ''"),
    ],
    "account_metrics": [
        ("live_sessions", "INTEGER DEFAULT 0"),
        ("live_viewers", "INTEGER DEFAULT 0"),
        ("live_sales_amount", "INTEGER DEFAULT 0"),
        ("live_sales_count", "INTEGER DEFAULT 0"),
        ("topic_participation", "INTEGER DEFAULT 0"),
        ("topic_exposure", "INTEGER DEFAULT 0"),
        ("leads_count", "INTEGER DEFAULT 0"),
    ],
    "leads": [
        ("city", "VARCHAR(64) DEFAULT ''"),
        ("leave_time", "VARCHAR(32) DEFAULT ''"),
    ],
    "assets": [
        ("account_id", "INTEGER REFERENCES accounts(id)"),
        ("approved_by_account_id", "INTEGER REFERENCES accounts(id)"),
    ],
}


def get_existing_columns(conn, table: str) -> set[str]:
    if conn.dialect.name != "sqlite":
        return set()
    r = conn.execute(text(f"PRAGMA table_info({table})"))
    return {row[1] for row in r}


def run_sqlite_migrate(engine):
    if "sqlite" not in engine.url.drivername:
        return
    with engine.connect() as conn:
        for table, columns in SQLITE_ADD_COLUMNS.items():
            try:
                existing = get_existing_columns(conn, table)
            except Exception:
                continue  # 表可能不存在，create_all 会建
            for col_name, col_def in columns:
                if col_name in existing:
                    continue
                try:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                except Exception:
                    conn.rollback()
                    continue
