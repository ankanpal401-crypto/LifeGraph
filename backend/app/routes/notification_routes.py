
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.sqlite_db import get_db
from app.models.notification import Notification
from app.models.user import User
from app.utils.security import get_current_user


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/api/notifications",
    tags=["Notifications"]
)


# ==========================================
# CREATE NOTIFICATION SCHEMA
# ==========================================

class NotificationCreate(BaseModel):
    title: str = Field(
        min_length=1,
        max_length=255
    )

    message: str = Field(
        min_length=1
    )

    notification_type: str = Field(
        default="general",
        max_length=50
    )

    link: str | None = Field(
        default=None,
        max_length=500
    )


# ==========================================
# NOTIFICATION RESPONSE FORMAT
# ==========================================

def notification_response(notification):
    return {
        "id": notification.id,
        "user_id": notification.user_id,
        "title": notification.title,
        "message": notification.message,
        "notification_type": notification.notification_type,
        "is_read": notification.is_read,
        "link": notification.link,
        "created_at": notification.created_at
    }


# ==========================================
# CREATE NOTIFICATION
# ==========================================

@router.post("")
def create_notification(
    data: NotificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notification = Notification(
        user_id=current_user.id,
        title=data.title.strip(),
        message=data.message.strip(),
        notification_type=data.notification_type.strip(),
        link=data.link,
        is_read=False
    )

    if not notification.title or not notification.message:
        raise HTTPException(
            status_code=422,
            detail="Title and message cannot be empty"
        )

    try:
        db.add(notification)
        db.commit()
        db.refresh(notification)

        return {
            "success": True,
            "message": "Notification created successfully",
            "notification": notification_response(notification)
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not create notification"
        )


# ==========================================
# GET ALL NOTIFICATIONS
# ==========================================

@router.get("")
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notifications = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.id
        )
        .order_by(
            Notification.created_at.desc()
        )
        .all()
    )

    return {
        "success": True,
        "total": len(notifications),
        "notifications": [
            notification_response(item)
            for item in notifications
        ]
    }


# ==========================================
# GET UNREAD NOTIFICATION COUNT
# ==========================================

@router.get("/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    count = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False)
        )
        .count()
    )

    return {
        "success": True,
        "unread_count": count
    }


# ==========================================
# MARK ONE NOTIFICATION AS READ
# ==========================================

@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == current_user.id
        )
        .first()
    )

    if notification is None:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    notification.is_read = True

    db.commit()
    db.refresh(notification)

    return {
        "success": True,
        "message": "Notification marked as read",
        "notification": notification_response(notification)
    }


# ==========================================
# MARK ALL NOTIFICATIONS AS READ
# ==========================================

@router.patch("/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    updated = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False)
        )
        .update(
            {
                Notification.is_read: True
            },
            synchronize_session=False
        )
    )

    db.commit()

    return {
        "success": True,
        "message": "All notifications marked as read",
        "updated_count": updated
    }


# ==========================================
# DELETE ONE NOTIFICATION
# ==========================================

@router.delete("/{notification_id}")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == current_user.id
        )
        .first()
    )

    if notification is None:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    db.delete(notification)
    db.commit()

    return {
        "success": True,
        "message": "Notification deleted successfully"
    }


# ==========================================
# DELETE ALL NOTIFICATIONS
# ==========================================

@router.delete("")
def delete_all_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    deleted = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.id
        )
        .delete(
            synchronize_session=False
        )
    )

    db.commit()

    return {
        "success": True,
        "message": "All notifications deleted",
        "deleted_count": deleted
    }
