
import logging

from app.models.memory import Memory

from app.services.search_service import (
    index_memory,
    delete_memory_embedding
)

from app.database.chroma_db import get_memory_collection


logger = logging.getLogger(__name__)


# ==========================================
# SAFELY INDEX A MEMORY
# ==========================================

def safely_index_memory(memory):
    """
    Index a committed SQLite memory in ChromaDB.
    """

    try:
        return index_memory(memory)

    except Exception:

        logger.exception(
            "Could not index memory ID %s in ChromaDB",
            memory.id
        )

        return False


# ==========================================
# SAFELY DELETE MEMORY EMBEDDING
# ==========================================

def safely_delete_memory_embedding(
    memory_id,
    user_id
):
    """
    Remove a deleted memory from ChromaDB.
    """

    try:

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


# ==========================================
# SYNCHRONIZE USER MEMORIES
# ==========================================

def sync_user_memories(db, user_id):
    """
    Synchronize one user's SQLite memories with ChromaDB.

    Existing memories are indexed.
    Stale embeddings belonging to this user are removed.
    Other users' embeddings are never modified.
    """

    if user_id is None:
        raise ValueError("User ID is required.")

    user_id = int(user_id)

    # Load only this user's SQLite memories.
    memories = (
        db.query(Memory)
        .filter(
            Memory.user_id == user_id
        )
        .all()
    )

    expected_ids = {
        f"{user_id}:{memory.id}"
        for memory in memories
    }

    indexed_count = 0
    failed_count = 0

    # Index existing SQLite memories.
    for memory in memories:

        if safely_index_memory(memory):
            indexed_count += 1
        else:
            failed_count += 1

    # Find existing ChromaDB embeddings
    # belonging only to this user.
    collection = get_memory_collection()

    existing = collection.get(
        where={
            "user_id": user_id
        },
        include=[
            "metadatas"
        ]
    )

    existing_ids = existing.get(
        "ids",
        []
    )

    # Remove embeddings without a matching
    # SQLite memory record.
    stale_ids = [
        embedding_id
        for embedding_id in existing_ids
        if embedding_id not in expected_ids
    ]

    if stale_ids:

        try:

            collection.delete(
                ids=stale_ids
            )

        except Exception:

            logger.exception(
                "Could not remove stale embeddings "
                "for user ID %s",
                user_id
            )

    return {
        "total_memories": len(memories),
        "indexed_count": indexed_count,
        "failed_count": failed_count,
        "stale_embeddings_removed": len(stale_ids)
    }
