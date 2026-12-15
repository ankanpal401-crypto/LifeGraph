from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.sqlite_db import get_db
from app.utils.security import get_current_user
from app.models.user import User
from app.services.graph_service import (
    create_or_get_node,
    create_relationship,
    get_user_graph
)


router = APIRouter(
    prefix="/api/graph",
    tags=["Knowledge Graph"]
)


@router.get("/")
def get_graph(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    graph = get_user_graph(db, current_user.id)

    return {
        "success": True,
        "nodes": [
            {
                "id": node.id,
                "name": node.name,
                "description": node.description,
                "node_type": node.node_type
            }
            for node in graph["nodes"]
        ],
        "relationships": [
            {
                "id": relationship.id,
                "source": relationship.source_node_id,
                "target": relationship.target_node_id,
                "relationship_type": relationship.relationship_type,
                "strength": relationship.strength
            }
            for relationship in graph["relationships"]
        ]
    }


@router.post("/nodes")
def add_node(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        node = create_or_get_node(
            db=db,
            user_id=current_user.id,
            name=data.get("name", ""),
            description=data.get("description"),
            node_type=data.get("node_type", "concept")
        )

        db.commit()
        db.refresh(node)

        return {
            "success": True,
            "message": "Graph node created successfully",
            "node": {
                "id": node.id,
                "name": node.name,
                "description": node.description,
                "node_type": node.node_type
            }
        }

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.post("/relationships")
def add_relationship(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        relationship = create_relationship(
            db=db,
            user_id=current_user.id,
            source_node_id=data.get("source_node_id"),
            target_node_id=data.get("target_node_id"),
            relationship_type=data.get(
                "relationship_type",
                "related_to"
            ),
            strength=data.get("strength", 1.0)
        )

        db.commit()
        db.refresh(relationship)

        return {
            "success": True,
            "message": "Relationship created successfully",
            "relationship": {
                "id": relationship.id,
                "source_node_id": relationship.source_node_id,
                "target_node_id": relationship.target_node_id,
                "relationship_type": relationship.relationship_type,
                "strength": relationship.strength
            }
        }

    except (ValueError, TypeError) as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )