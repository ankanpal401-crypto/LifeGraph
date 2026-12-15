
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.sqlite_db import get_db
from app.models.user import User
from app.utils.security import get_current_user

from app.services.search_service import search_memories

from app.services.memory_index_service import (
    sync_user_memories
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/api/search",
    tags=["Semantic Search"]
)


# ==========================================
# SEARCH REQUEST SCHEMA
# ==========================================

class MemorySearchRequest(BaseModel):

    query: str = Field(
        min_length=1,
        max_length=1000
    )

    limit: int = Field(
        default=10,
        ge=1,
        le=20
    )


# ==========================================
# SEMANTIC MEMORY SEARCH
# ==========================================

@router.post("/memories")
def semantic_memory_search(
    data: MemorySearchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    query = data.query.strip()

    if not query:

        raise HTTPException(
            status_code=400,
            detail="Search query cannot be empty"
        )

    try:

        # Synchronize existing SQLite memories.
        sync_result = sync_user_memories(
            db=db,
            user_id=current_user.id
        )

        # Search only this authenticated user's memories.
        results = search_memories(
            query=query,
            user_id=current_user.id,
            limit=data.limit
        )

        return {
            "success": True,
            "query": query,
            "total": len(results),
            "results": results,
            "sync": sync_result
        }

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Could not perform semantic memory search"
        )
