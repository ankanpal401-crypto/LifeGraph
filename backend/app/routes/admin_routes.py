
from fastapi import APIRouter, Depends
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database.sqlite_db import get_db
from app.models.user import User
from app.models.memory import Memory
from app.models.graph_node import GraphNode
from app.models.graph_relationship import GraphRelationship
from app.models.login_event import LoginEvent
from app.utils.security import require_super_admin


router = APIRouter(
    prefix="/api/admin",
    tags=["Super Admin"]
)


# ==========================================
# ADMIN DASHBOARD OVERVIEW
# ==========================================

@router.get("/overview")
def get_admin_overview(
    db: Session = Depends(get_db),
    admin: User = Depends(require_super_admin)
):
    total_users = db.query(
        func.count(User.id)
    ).scalar() or 0

    total_logins = db.query(
        func.count(LoginEvent.id)
    ).scalar() or 0

    unique_logged_in_users = db.query(
        func.count(func.distinct(LoginEvent.user_id))
    ).scalar() or 0

    total_memories = db.query(
        func.count(Memory.id)
    ).filter(
        or_(
            Memory.source_type.is_(None),
            Memory.source_type != "document"
        )
    ).scalar() or 0

    total_documents = db.query(
        func.count(Memory.id)
    ).filter(
        Memory.source_type == "document"
    ).scalar() or 0

    total_nodes = db.query(
        func.count(GraphNode.id)
    ).scalar() or 0

    total_relationships = db.query(
        func.count(GraphRelationship.id)
    ).scalar() or 0

    return {
        "success": True,
        "statistics": {
            "total_users": total_users,
            "total_logins": total_logins,
            "unique_logged_in_users": unique_logged_in_users,
            "total_memories": total_memories,
            "total_documents": total_documents,
            "total_knowledge_nodes": total_nodes,
            "total_relationships": total_relationships
        }
    }


# ==========================================
# RECENT LOGIN ACTIVITY
# ==========================================

@router.get("/login-activity")
def get_login_activity(
    db: Session = Depends(get_db),
    admin: User = Depends(require_super_admin)
):
    login_events = (
        db.query(LoginEvent, User)
        .join(
            User,
            LoginEvent.user_id == User.id
        )
        .filter(
            User.id != admin.id
        )
        .order_by(
            LoginEvent.logged_in_at.desc()
        )
        .limit(50)
        .all()
    )

    return {
        "success": True,
        "total": len(login_events),
        "login_activity": [
            {
                "login_id": event.id,
                "user_id": user.id,
                "username": user.username,
                "email": user.email,
                "logged_in_at": (
                    event.logged_in_at.isoformat()
                    if event.logged_in_at
                    else None
                )
            }
            for event, user in login_events
        ]
    }
