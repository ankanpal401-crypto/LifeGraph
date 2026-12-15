
from sqlalchemy.orm import Session

from app.models.memory import Memory


def create_memory(
    db: Session,
    title: str,
    content: str,
    source_type: str,
    source_file: str = None,
    extracted_text: str = None,
    metadata_json: dict = None
):
    memory = Memory(
        title=title,
        content=content,
        source_type=source_type,
        source_file=source_file,
        extracted_text=extracted_text,
        metadata_json=metadata_json
    )

    try:
        db.add(memory)
        db.commit()
        db.refresh(memory)
        return memory

    except Exception:
        db.rollback()
        raise


def get_memory(db: Session, memory_id: int):
    return db.query(Memory).filter(
        Memory.id == memory_id
    ).first()


def get_all_memories(db: Session):
    return db.query(Memory).order_by(
        Memory.created_at.desc()
    ).all()


def delete_memory(db: Session, memory_id: int):
    memory = get_memory(db, memory_id)

    if memory is None:
        return False

    try:
        db.delete(memory)
        db.commit()
        return True

    except Exception:
        db.rollback()
        raise
