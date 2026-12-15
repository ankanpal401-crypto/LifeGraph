from datetime import datetime, timezone

from sqlalchemy import Column, Integer, DateTime, ForeignKey

from app.database.sqlite_db import Base


class LoginEvent(Base):
    __tablename__ = "login_events"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    logged_in_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )

    def __repr__(self):
        return (
            f"<LoginEvent(id={self.id}, "
            f"user_id={self.user_id}, "
            f"logged_in_at={self.logged_in_at})>"
        )
