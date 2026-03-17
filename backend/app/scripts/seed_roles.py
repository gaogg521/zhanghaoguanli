"""Seed 预设角色（超级管理员、团队管理员、运营专员）。"""
from app.db.session import make_engine, make_session_local
from app.core.config import settings
from app.models.role import Role

# 功能权限含 drafts_submit（提审）、drafts_approve（通过/驳回），仅管理员角色拥有 drafts_approve
ROLES = [
    ("super_admin", "超级管理员", "all", '["dashboard","accounts","export","drafts","drafts_submit","drafts_approve","publish","leads","kpi","roles","metrics"]'),
    ("team_admin", "团队管理员", "team", '["dashboard","accounts","export","drafts","drafts_submit","drafts_approve","publish","leads","kpi","metrics"]'),
    ("ops", "运营专员", "self", '["dashboard","accounts","drafts","drafts_submit","publish","leads"]'),
]


def main() -> None:
    engine = make_engine(settings.db_url)
    SessionLocal = make_session_local(engine)
    db = SessionLocal()
    try:
        for name, display_name, data_scope, permissions in ROLES:
            r = db.query(Role).filter(Role.name == name).first()
            if not r:
                db.add(Role(name=name, display_name=display_name, data_scope=data_scope, permissions=permissions))
            else:
                r.display_name = display_name
                r.data_scope = data_scope
                r.permissions = permissions
        db.commit()
        print("roles seed ok")
    finally:
        db.close()


if __name__ == "__main__":
    main()
