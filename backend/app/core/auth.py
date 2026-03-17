"""认证与权限：从 JWT 取当前用户，按角色校验功能权限。"""
import json
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.db.deps import get_db
from app.models.role import Role
from app.models.user import User

security = HTTPBearer(auto_error=False)


def get_current_user_optional(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    db: Annotated[Session, Depends(get_db)],
) -> User | None:
    if not credentials or not credentials.credentials:
        return None
    try:
        payload = decode_token(credentials.credentials)
        user_id = payload.get("sub")
        if not user_id:
            return None
        user = db.get(User, int(user_id))
        return user
    except Exception:
        return None


def get_current_user(
    user: Annotated[User | None, Depends(get_current_user_optional)],
) -> User:
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    return user


def get_permissions_for_role(role_name: str, db: Session) -> list[str]:
    """根据角色名返回功能权限列表。admin 视为超级管理员。"""
    if role_name == "admin":
        return ["dashboard", "accounts", "export", "drafts", "drafts_submit", "drafts_approve", "publish", "leads", "kpi", "roles", "metrics"]
    role = db.query(Role).filter(Role.name == role_name).first()
    if not role or not role.permissions:
        return []
    try:
        return json.loads(role.permissions) if isinstance(role.permissions, str) else role.permissions
    except Exception:
        return []


def require_permission(permission: str):
    """依赖：当前用户必须拥有指定功能权限，否则 403。"""

    def _check(
        user: Annotated[User, Depends(get_current_user)],
        db: Annotated[Session, Depends(get_db)],
    ) -> User:
        perms = get_permissions_for_role(user.role, db)
        if permission not in perms:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission required: {permission}",
            )
        return user

    return Depends(_check)
