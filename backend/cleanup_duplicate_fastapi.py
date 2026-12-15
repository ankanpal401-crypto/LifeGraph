from app.database.sqlite_db import SessionLocal
from app.models.user import User
from app.models.graph_node import GraphNode
from app.models.graph_relationship import GraphRelationship

db = SessionLocal()

try:
    with db.begin():
        original = db.query(GraphNode).filter(
            GraphNode.id == 2,
            GraphNode.user_id == 5
        ).first()

        duplicate = db.query(GraphNode).filter(
            GraphNode.id == 3,
            GraphNode.user_id == 5
        ).first()

        if not original or not duplicate:
            raise ValueError("Original or duplicate node not found.")

        old_relationships = db.query(GraphRelationship).filter(
            GraphRelationship.user_id == 5,
            (
                (GraphRelationship.source_node_id == 3) |
                (GraphRelationship.target_node_id == 3)
            )
        ).all()

        for old in old_relationships:
            new_source = 2 if old.source_node_id == 3 else old.source_node_id
            new_target = 2 if old.target_node_id == 3 else old.target_node_id

            if new_source != new_target:
                existing = db.query(GraphRelationship).filter(
                    GraphRelationship.user_id == 5,
                    GraphRelationship.source_node_id == new_source,
                    GraphRelationship.target_node_id == new_target,
                    GraphRelationship.relationship_type == old.relationship_type
                ).first()

                if existing:
                    existing.strength = max(existing.strength, old.strength)
                else:
                    db.add(GraphRelationship(
                        user_id=5,
                        source_node_id=new_source,
                        target_node_id=new_target,
                        relationship_type=old.relationship_type,
                        strength=old.strength
                    ))

            db.delete(old)

        db.delete(duplicate)

    print("SUCCESS: Duplicate Fastapi node cleaned up.")
    print("Original node preserved: ID 2 (FastAPI)")
    print("Duplicate node removed: ID 3")

except Exception as error:
    print("CLEANUP FAILED:", error)
    raise

finally:
    db.close()
