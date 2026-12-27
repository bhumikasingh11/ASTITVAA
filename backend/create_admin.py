"""
Explicit CLI utility to provision or promote an Astitva Administrator account.
Usage:
  python create_admin.py --email admin@example.org --name "Astitva Admin" --password "<strong-password>"
Never hardcodes admin credentials in source code.
"""
import argparse
from app.database import Base, SessionLocal, engine
from app import models  # noqa: F401
from app.models.profile import Profile
from app.models.story import Story
from app.models.user import User
from app.services.migrations import run_safe_migrations
from app.services.security import hash_password


def main():
    parser = argparse.ArgumentParser(description="Create or promote an Astitva admin user")
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", default="Astitva Administrator")
    parser.add_argument("--password", required=True)
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    run_safe_migrations(engine)

    db = SessionLocal()
    try:
        email = args.email.strip().lower()
        user = db.query(User).filter(User.email == email).first()
        if user:
            user.role = "admin"
            user.password_hash = hash_password(args.password)
            db.commit()
            print(f"Promoted existing user {email} to admin.")
        else:
            user = User(
                full_name=args.name.strip(),
                email=email,
                password_hash=hash_password(args.password),
                preferred_language="en",
                role="admin",
            )
            db.add(user)
            db.flush()
            db.add(Profile(user_id=user.id))
            db.add(Story(user_id=user.id))
            db.commit()
            print(f"Created admin account: {email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
