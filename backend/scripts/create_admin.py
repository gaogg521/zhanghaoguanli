import os
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import make_engine, make_session_local, Base
from app.models.user import User
from app.core.security import hash_password


def main():
    engine = make_engine(settings.db_url)
    Base.metadata.create_all(bind=engine)
    SessionLocal = make_session_local(engine)

    email = os.getenv("ADMIN_EMAIL", "admin@example.com").lower()
    name = os.getenv("ADMIN_NAME", "Admin")
    password = os.getenv("ADMIN_PASSWORD", "admin123")
    role = os.getenv("ADMIN_ROLE", "admin")

    with SessionLocal() as db:  # type: Session
        if db.query(User).filter(User.email == email).first():
            print("Admin already exists:", email)
            return
        user = User(email=email, name=name, role=role, password_hash=hash_password(password))
        db.add(user)
        db.commit()
        print("Created admin:", email)


if __name__ == "__main__":
    main()
