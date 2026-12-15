
import uuid
from pathlib import Path

import fitz
from docx import Document as DocxDocument

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
)
from sqlalchemy.orm import Session

from app.config.settings import settings
from app.database.sqlite_db import get_db
from app.models.memory import Memory
from app.models.user import User
from app.utils.security import get_current_user

from app.services.memory_index_service import (
    safely_index_memory,
    safely_delete_memory_embedding
)


# ==========================================
# ROUTER CONFIGURATION
# ==========================================

router = APIRouter(
    prefix="/api/documents",
    tags=["Documents"]
)


# ==========================================
# DOCUMENT CONFIGURATION
# ==========================================

STORAGE_DIR = Path(settings.DOCUMENT_STORAGE)

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx"
}

MAX_FILE_SIZE = 10 * 1024 * 1024


# ==========================================
# EXTRACT DOCUMENT TEXT
# ==========================================

def extract_document_text(file_path: Path) -> str:

    extension = file_path.suffix.lower()

    if extension == ".pdf":

        with fitz.open(file_path) as pdf:

            text = "\n".join(
                page.get_text()
                for page in pdf
            )

    elif extension == ".docx":

        document = DocxDocument(file_path)

        text = "\n".join(
            paragraph.text
            for paragraph in document.paragraphs
        )

    else:

        raise HTTPException(
            status_code=400,
            detail="Unsupported document format"
        )

    return text.strip()


# ==========================================
# DOCUMENT RESPONSE
# ==========================================

def document_response(memory: Memory):

    return {
        "id": memory.id,
        "title": memory.title,
        "filename": memory.source_file,
        "extracted_text": memory.extracted_text,
        "created_at": memory.created_at,
        "updated_at": memory.updated_at
    }


# ==========================================
# UPLOAD DOCUMENT
# ==========================================

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    extension = Path(
        file.filename or ""
    ).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:

        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported"
        )

    STORAGE_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    stored_name = (
        f"{uuid.uuid4().hex}{extension}"
    )

    file_path = STORAGE_DIR / stored_name

    try:

        # Read uploaded file with size protection.
        content = await file.read(
            MAX_FILE_SIZE + 1
        )

        if not content:

            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty"
            )

        if len(content) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Maximum document size is 10 MB"
            )

        # Save physical document.
        file_path.write_bytes(content)

        # Extract document text.
        extracted_text = extract_document_text(
            file_path
        )

        if not extracted_text:

            raise HTTPException(
                status_code=400,
                detail=(
                    "No readable text was found "
                    "in the document"
                )
            )

        original_name = Path(
            file.filename or "document"
        ).name

        # Create SQLite memory record.
        memory = Memory(
            user_id=current_user.id,
            title=Path(original_name).stem,
            content=extracted_text[:5000],
            source_type="document",
            source_file=stored_name,
            extracted_text=extracted_text,
            metadata_json={
                "original_filename": original_name,
                "extension": extension
            }
        )

        db.add(memory)
        db.commit()
        db.refresh(memory)

    except HTTPException:

        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise

    except Exception:

        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Could not process the document"
        )

    finally:

        await file.close()

    # Index after successful SQLite commit.
    # Indexing failures are logged by the helper
    # and do not undo the saved document.
    safely_index_memory(memory)

    return {
        "success": True,
        "message": "Document uploaded successfully",
        "document": document_response(memory)
    }


# ==========================================
# GET ALL USER DOCUMENTS
# ==========================================

@router.get("")
def get_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    documents = (
        db.query(Memory)
        .filter(
            Memory.user_id == current_user.id,
            Memory.source_type == "document"
        )
        .order_by(
            Memory.created_at.desc()
        )
        .all()
    )

    return {
        "success": True,
        "total": len(documents),
        "documents": [
            document_response(document)
            for document in documents
        ]
    }


# ==========================================
# GET SINGLE DOCUMENT
# ==========================================

@router.get("/{document_id}")
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = (
        db.query(Memory)
        .filter(
            Memory.id == document_id,
            Memory.user_id == current_user.id,
            Memory.source_type == "document"
        )
        .first()
    )

    if document is None:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    return {
        "success": True,
        "document": document_response(document)
    }


# ==========================================
# DELETE DOCUMENT
# ==========================================

@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = (
        db.query(Memory)
        .filter(
            Memory.id == document_id,
            Memory.user_id == current_user.id,
            Memory.source_type == "document"
        )
        .first()
    )

    if document is None:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # Remember the physical file path.
    file_path = (
        STORAGE_DIR / Path(document.source_file).name
        if document.source_file
        else None
    )

    try:

        # Delete SQLite record first.
        db.delete(document)
        db.commit()

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Could not delete document"
        )

    # Delete corresponding ChromaDB embedding.
    safely_delete_memory_embedding(
        memory_id=document_id,
        user_id=current_user.id
    )

    # Delete physical document after database deletion.
    if file_path and file_path.exists():

        try:
            file_path.unlink()

        except OSError:
            # Keep the database deletion successful.
            # Physical file cleanup can be retried later.
            pass

    return {
        "success": True,
        "message": "Document deleted successfully"
    }
