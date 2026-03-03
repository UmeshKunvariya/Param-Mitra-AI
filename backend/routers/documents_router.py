import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from database import get_db
from models import User, Document
from auth import get_default_user
from config import UPLOAD_DIR
from rag_engine import ingest_document, delete_document_vectors

router = APIRouter(prefix="/api/documents", tags=["documents"])


class DocumentResponse(BaseModel):
    id: int
    filename: str
    doc_type: str
    chunk_count: int
    uploaded_at: str

    class Config:
        from_attributes = True


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db),
):
    # Determine type
    ext = file.filename.lower().split(".")[-1] if file.filename else ""
    if ext == "pdf":
        doc_type = "pdf"
    elif ext in ("png", "jpg", "jpeg", "bmp", "tiff", "webp"):
        doc_type = "image"
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: .{ext}")

    # Save file
    unique_name = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    # Ingest into vector store
    try:
        chunk_count = ingest_document(file_path, doc_type, user.id)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Failed to process document: {str(e)}")

    doc = Document(
        user_id=user.id,
        filename=file.filename,
        doc_type=doc_type,
        chunk_count=chunk_count,
        file_path=file_path,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return DocumentResponse(
        id=doc.id,
        filename=doc.filename,
        doc_type=doc.doc_type,
        chunk_count=doc.chunk_count,
        uploaded_at=doc.uploaded_at.isoformat(),
    )


@router.get("/", response_model=List[DocumentResponse])
def list_documents(user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.user_id == user.id).order_by(Document.uploaded_at.desc()).all()
    return [
        DocumentResponse(
            id=d.id,
            filename=d.filename,
            doc_type=d.doc_type,
            chunk_count=d.chunk_count,
            uploaded_at=d.uploaded_at.isoformat(),
        )
        for d in docs
    ]


@router.delete("/{doc_id}")
def delete_document(doc_id: int, user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Remove vectors
    try:
        delete_document_vectors(doc.file_path, user.id)
    except Exception:
        pass

    # Remove file
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)

    db.delete(doc)
    db.commit()
    return {"detail": "Document deleted"}
