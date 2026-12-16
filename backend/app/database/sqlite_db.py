
import re
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config.settings import settings


# Ensure the SQLite database directory exists before creating the engine.
database_url = make_url(settings.DATABASE_URL)

if database_url.get_backend_name() == "sqlite":
    database_path = database_url.database

    if database_path and database_path != ":memory:":
        Path(database_path).parent.mkdir(
            parents=True,
            exist_ok=True
        )


engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


def init_db():
    # Import models so SQLAlchemy registers their tables.
    from app.models.memory import Memory
    from app.models.user import User
    from app.models.graph_node import GraphNode
    from app.models.graph_relationship import GraphRelationship
    from app.models.notification import Notification
    from app.models.login_event import LoginEvent

    # Create tables that do not exist yet.
    Base.metadata.create_all(bind=engine)

    # Safely add username and role to an existing users table.
    with engine.begin() as connection:

        columns = connection.execute(
            text("PRAGMA table_info(users)")
        ).fetchall()

        column_names = [column[1] for column in columns]

        if "username" not in column_names:
            connection.execute(
                text(
                    "ALTER TABLE users "
                    "ADD COLUMN username VARCHAR(50)"
                )
            )

        users = connection.execute(
            text(
                "SELECT id, email, username "
                "FROM users ORDER BY id"
            )
        ).fetchall()

        # Preserve usernames that already exist.
        used_names = {
            row.username.lower()
            for row in users
            if row.username
        }

        for user in users:

            if user.username:
                continue

            email_prefix = user.email.split("@")[0]

            base_name = re.sub(
                r"[^a-zA-Z0-9_]",
                "_",
                email_prefix
            ).strip("_")

            if not base_name:
                base_name = "user"

            base_name = base_name[:40]

            username = base_name
            counter = 1

            while username.lower() in used_names:
                suffix = f"_{user.id}_{counter}"
                username = base_name[:50 - len(suffix)] + suffix
                counter += 1

            connection.execute(
                text(
                    "UPDATE users "
                    "SET username = :username "
                    "WHERE id = :user_id"
                ),
                {
                    "username": username,
                    "user_id": user.id
                }
            )

            used_names.add(username.lower())

        # Enforce username uniqueness.
        connection.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS "
                "ix_users_username ON users(username)"
            )
        )

        # Safely add role column to existing users.
        columns = connection.execute(
            text("PRAGMA table_info(users)")
        ).fetchall()

        column_names = [column[1] for column in columns]

        if "role" not in column_names:
            connection.execute(
                text(
                    "ALTER TABLE users "
                    "ADD COLUMN role VARCHAR(20) "
                    "NOT NULL DEFAULT 'user'"
                )
            )
