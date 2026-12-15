import logging

from app.config.settings import settings
from app.models.memory import Memory

logger = logging.getLogger(__name__)


def safely_index_memory(memory):
    """
    Index a memory only when AI features are enabled.
    """

    if not settings.ENABLE_AI_FEATURES:
        return False

    try:
        from app.services.search_service import index_memory

        return index_memory(memory)

    except Exception:
        logger.exception(
            "Could not index memory ID %s",
            memory.id
        )
        return False


def safely_delete_memory_embedding(memory_id, user_id):
    """
    Delete an embedding only when AI features are enabled.
    """

    if not settings.ENABLE_AI_FEATURES:
        return False

    try:
        from app.services.search_service import delete_memory_embedding

        delete_memory_embedding(
            memory_id=memory_id,
            user_id=user_id
        )

        return True

    except Exception:
        logger.exception(
            "Could not delete embedding for memory ID %s",
            memory_id
        )
        return False


def sync_user_memories(db, user_id):
    """
    Synchronize a user's memories with ChromaDB.
    """

    if not settings.ENABLE_AI_FEATURES:
        return {
            "enabled": False,
            "total_memories": 0,
            "indexed_count": 0,
            "failed_count": 0,
            "stale_embeddings_removed": 0
        }

    if user_id is None:
        raise ValueError("User ID is required.")

    from app.services.search_service import index_memory
    from app.database.chroma_db import get_memory_collection

    user_id = int(user_id)

    memories = (
        db.query(Memory)
        .filter(Memory.user_id == user_id)
        .all()
    )

    expected_ids = {
        f"{user_id}:{memory.id}"
        for memory in memories
    }

    indexed_count = 0
    failed_count = 0

    for memory in memories:
        try:
            if index_memory(memory):
                indexed_count += 1
        except Exception:
            failed_count += 1
            logger.exception(
                "Could not index memory ID %s",
                memory.id
            )

    collection = get_memory_collection()

    existing = collection.get(
        where={"user_id": user_id},
        include=["metadatas"]
    )

    existing_ids = existing.get("ids", [])

    stale_ids = [
        embedding_id
        for embedding_id in existing_ids
        if embedding_id not in expected_ids
    ]

    if stale_ids:
        try:
            collection.delete(ids=stale_ids)
        except Exception:
            logger.exception(
                "Could not remove stale embeddings for user ID %s",
                user_id
            )

    return {
        "enabled": True,
        "total_memories": len(memories),
        "indexed_count": indexed_count,
        "failed_count": failed_count,
        "stale_embeddings_removed": len(stale_ids)
    }
