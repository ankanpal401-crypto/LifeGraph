from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.graph_node import GraphNode
from app.models.graph_relationship import GraphRelationship


def create_or_get_node(
    db: Session,
    user_id: int,
    name: str,
    description: str = None,
    node_type: str = "concept"
):
    name = name.strip()

    if not name:
        raise ValueError("Node name cannot be empty")

    if len(name) > 255:
        raise ValueError("Node name cannot exceed 255 characters")

    existing_node = db.query(GraphNode).filter(
        GraphNode.user_id == user_id,
        func.lower(GraphNode.name) == name.lower()
    ).first()

    if existing_node:
        existing_node.name = name
        return existing_node

    node = GraphNode(
        user_id=user_id,
        name=name,
        description=description,
        node_type=node_type
    )

    db.add(node)
    db.flush()

    return node


def create_relationship(
    db: Session,
    user_id: int,
    source_node_id: int,
    target_node_id: int,
    relationship_type: str = "related_to",
    strength: float = 1.0
):
    if source_node_id == target_node_id:
        raise ValueError("A node cannot connect to itself")

    if not 0 <= strength <= 1:
        raise ValueError("Strength must be between 0 and 1")

    source_node = db.query(GraphNode).filter(
        GraphNode.id == source_node_id,
        GraphNode.user_id == user_id
    ).first()

    target_node = db.query(GraphNode).filter(
        GraphNode.id == target_node_id,
        GraphNode.user_id == user_id
    ).first()

    if not source_node or not target_node:
        raise ValueError("One or both nodes were not found")

    existing_relationship = db.query(GraphRelationship).filter(
        GraphRelationship.user_id == user_id,
        GraphRelationship.source_node_id == source_node_id,
        GraphRelationship.target_node_id == target_node_id,
        GraphRelationship.relationship_type == relationship_type
    ).first()

    if existing_relationship:
        return existing_relationship

    relationship = GraphRelationship(
        user_id=user_id,
        source_node_id=source_node_id,
        target_node_id=target_node_id,
        relationship_type=relationship_type,
        strength=strength
    )

    db.add(relationship)
    db.flush()

    return relationship


def get_user_graph(db: Session, user_id: int):
    nodes = db.query(GraphNode).filter(
        GraphNode.user_id == user_id
    ).all()

    relationships = db.query(GraphRelationship).filter(
        GraphRelationship.user_id == user_id
    ).all()

    return {
        "nodes": nodes,
        "relationships": relationships
    }
