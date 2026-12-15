
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint
)

from app.database.sqlite_db import Base


class GraphRelationship(Base):
    __tablename__ = "graph_relationships"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    source_node_id = Column(
        Integer,
        ForeignKey("graph_nodes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    target_node_id = Column(
        Integer,
        ForeignKey("graph_nodes.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    relationship_type = Column(
        String(100),
        nullable=False,
        default="related_to"
    )

    strength = Column(
        Float,
        default=1.0,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "source_node_id",
            "target_node_id",
            "relationship_type",
            name="uq_graph_relationship"
        ),
        CheckConstraint(
            "source_node_id != target_node_id",
            name="ck_graph_no_self_relationship"
        ),
        CheckConstraint(
            "strength >= 0 AND strength <= 1",
            name="ck_graph_relationship_strength"
        ),
    )

    def __repr__(self):
        return (
            f"<GraphRelationship(id={self.id}, "
            f"source={self.source_node_id}, "
            f"target={self.target_node_id})>"
        )
