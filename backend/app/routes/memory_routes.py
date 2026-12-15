
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.sqlite_db import get_db
from app.models.memory import Memory
from app.models.user import User
from app.utils.security import get_current_user

from app.services.concept_extractor import extract_concepts

from app.services.memory_index_service import (
    safely_index_memory,
    safely_delete_memory_embedding
)

from app.services.graph_service import (
    create_or_get_node,
    create_relationship
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/api/memories",
    tags=["Memories"]
)


# ==========================================
# MEMORY CREATE SCHEMA
# ==========================================

class MemoryCreate(BaseModel):
    title: str = Field(
        min_length=1,
        max_length=255
    )

    content: str = Field(
        min_length=1
    )

    source_type: str = "note"
    source_file: str | None = None
    extracted_text: str | None = None

    metadata_json: dict | None = None

    topics: list[str] = Field(
        default_factory=list,
        max_length=20
    )


# ==========================================
# MEMORY RESPONSE FORMAT
# ==========================================

def memory_response(memory):
    return {
        "id": memory.id,
        "user_id": memory.user_id,
        "title": memory.title,
        "content": memory.content,
        "source_type": memory.source_type,
        "source_file": memory.source_file,
        "extracted_text": memory.extracted_text,
        "metadata_json": memory.metadata_json,
        "created_at": memory.created_at,
        "updated_at": memory.updated_at
    }


# ==========================================
# CREATE MEMORY
# ==========================================

@router.post("")
def create_memory_endpoint(
    data: MemoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # Clean and normalize user-selected topics.
        selected_topics = extract_concepts(
            "",
            data.topics
        )

        selected_topic_names = [
            topic["name"]
            for topic in selected_topics
        ]

        # Preserve existing metadata.
        memory_metadata = dict(
            data.metadata_json or {}
        )

        # Store custom topics with the memory.
        memory_metadata["topics"] = (
            selected_topic_names
        )

        # Create the memory.
        memory = Memory(
            user_id=current_user.id,
            title=data.title,
            content=data.content,
            source_type=data.source_type,
            source_file=data.source_file,
            extracted_text=data.extracted_text,
            metadata_json=memory_metadata
        )

        db.add(memory)
        db.flush()

        # Combine text for automatic concept detection.
        text_to_analyze = " ".join(
            part
            for part in [
                data.title,
                data.content,
                data.extracted_text or ""
            ]
            if part
        )

        # Merge detected concepts with custom topics.
        concepts = extract_concepts(
            text_to_analyze,
            selected_topic_names
        )

        # Create or reuse graph nodes.
        graph_nodes = []

        for concept in concepts:
            node = create_or_get_node(
                db=db,
                user_id=current_user.id,
                name=concept["name"],
                description=(
                    f"Associated with memory: {data.title}"
                ),
                node_type=concept["node_type"]
            )

            graph_nodes.append(node)

        # Connect concepts appearing in the same memory.
        # Hub-and-spoke structure avoids unnecessary edges.
        if len(graph_nodes) > 1:
            first_node = graph_nodes[0]

            for other_node in graph_nodes[1:]:
                create_relationship(
                    db=db,
                    user_id=current_user.id,
                    source_node_id=first_node.id,
                    target_node_id=other_node.id,
                    relationship_type="mentioned_with",
                    strength=0.7
                )

        # Commit SQLite memory and graph changes.
        db.commit()
        db.refresh(memory)

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Could not create memory and "
                "update knowledge graph"
            )
        )

    # Index only after the SQLite transaction succeeds.
    # The helper catches and logs ChromaDB errors.
    safely_index_memory(memory)

    return {
        "success": True,
        "message": "Memory created successfully",
        "memory": memory_response(memory),
        "extracted_concepts": [
            concept["name"]
            for concept in concepts
        ]
    }


# ==========================================
# GET ALL USER MEMORIES
# ==========================================

@router.get("")
def get_memories_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    memories = (
        db.query(Memory)
        .filter(
            Memory.user_id == current_user.id
        )
        .order_by(
            Memory.created_at.desc()
        )
        .all()
    )

    return {
        "success": True,
        "total": len(memories),
        "memories": [
            memory_response(memory)
            for memory in memories
        ]
    }


# ==========================================
# GET SINGLE MEMORY
# ==========================================

@router.get("/{memory_id}")
def get_memory_endpoint(
    memory_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    memory = (
        db.query(Memory)
        .filter(
            Memory.id == memory_id,
            Memory.user_id == current_user.id
        )
        .first()
    )

    if memory is None:
        raise HTTPException(
            status_code=404,
            detail="Memory not found"
        )

    return {
        "success": True,
        "memory": memory_response(memory)
    }


# ==========================================
# DELETE MEMORY
# ==========================================

@router.delete("/{memory_id}")
def delete_memory_endpoint(
    memory_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find memory belonging to the logged-in user.
    memory = (
        db.query(Memory)
        .filter(
            Memory.id == memory_id,
            Memory.user_id == current_user.id
        )
        .first()
    )

    if memory is None:
        raise HTTPException(
            status_code=404,
            detail="Memory not found"
        )

    try:
        # Delete from SQLite.
        db.delete(memory)
        db.commit()

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not delete memory"
        )

    # Remove corresponding ChromaDB embedding.
    # This runs only after SQLite deletion succeeds.
    safely_delete_memory_embedding(
        memory_id=memory_id,
        user_id=current_user.id
    )

    return {
        "success": True,
        "message": "Memory deleted successfully"
    }
