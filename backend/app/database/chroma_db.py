from pathlib import Path

import chromadb

from app.config.settings import settings


# ==========================================
# CHROMA DATABASE CONFIGURATION
# ==========================================

_chroma_client = None
_memory_collection = None


# ==========================================
# GET CHROMA CLIENT
# ==========================================

def get_chroma_client():
    global _chroma_client

    if _chroma_client is None:
        storage_path = Path(settings.CHROMA_PATH)
        storage_path.mkdir(parents=True, exist_ok=True)

        _chroma_client = chromadb.PersistentClient(
            path=str(storage_path)
        )

    return _chroma_client


# ==========================================
# GET MEMORY COLLECTION
# ==========================================

def get_memory_collection():
    global _memory_collection

    if _memory_collection is None:
        client = get_chroma_client()

        _memory_collection = client.get_or_create_collection(
            name="lifegraph_memories",
            metadata={"hnsw:space": "cosine"}
        )

    return _memory_collection
