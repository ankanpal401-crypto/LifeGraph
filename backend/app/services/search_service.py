
from app.database.chroma_db import get_memory_collection
from app.services.embedding_service import generate_embedding


# ==========================================
# PREPARE MEMORY TEXT
# ==========================================

def prepare_memory_text(memory):

    parts = [
        memory.title or "",
        memory.content or "",
        memory.extracted_text or ""
    ]

    return "\n".join(
        part.strip()
        for part in parts
        if part and part.strip()
    )


# ==========================================
# INDEX A MEMORY
# ==========================================

def index_memory(memory):

    if memory.user_id is None:
        raise ValueError(
            "Memory must belong to a user."
        )

    document = prepare_memory_text(memory)

    if not document.strip():
        return False

    collection = get_memory_collection()

    embedding = generate_embedding(document)

    collection.upsert(
        ids=[
            f"{memory.user_id}:{memory.id}"
        ],
        embeddings=[
            embedding
        ],
        documents=[
            document
        ],
        metadatas=[{
            "user_id": int(memory.user_id),
            "memory_id": int(memory.id),
            "title": memory.title or "",
            "source_type": memory.source_type or "note"
        }]
    )

    return True


# ==========================================
# DELETE MEMORY EMBEDDING
# ==========================================

def delete_memory_embedding(
    memory_id,
    user_id
):

    collection = get_memory_collection()

    collection.delete(
        ids=[
            f"{user_id}:{memory_id}"
        ]
    )


# ==========================================
# SEARCH USER MEMORIES
# ==========================================

def search_memories(
    query,
    user_id,
    limit=10
):

    if not isinstance(query, str) or not query.strip():

        raise ValueError(
            "Search query cannot be empty."
        )

    if not isinstance(limit, int) or isinstance(limit, bool):
        raise ValueError(
            "Search limit must be an integer."
        )

    if limit < 1 or limit > 20:
        raise ValueError(
            "Search limit must be between 1 and 20."
        )

    if user_id is None:
        raise ValueError(
            "User ID is required."
        )

    collection = get_memory_collection()

    # Avoid querying an empty collection.
    total_embeddings = collection.count()

    if total_embeddings == 0:
        return []

    # Generate query embedding.
    embedding = generate_embedding(
        query.strip()
    )

    # Search only within the logged-in user's records.
    results = collection.query(
        query_embeddings=[embedding],
        n_results=min(limit, total_embeddings),
        where={
            "user_id": int(user_id)
        },
        include=[
            "documents",
            "metadatas",
            "distances"
        ]
    )

    matches = []

    ids = results.get("ids", [[]])[0]
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    for index, memory_id in enumerate(ids):

        metadata = metadatas[index] or {}

        distance = distances[index]

        matches.append({
            "memory_id": metadata.get("memory_id"),
            "title": metadata.get("title", ""),
            "source_type": metadata.get(
                "source_type",
                "note"
            ),
            "content": documents[index],
            "similarity": round(
                1 - float(distance),
                4
            )
        })

    return matches
