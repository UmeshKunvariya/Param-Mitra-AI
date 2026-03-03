"""
RAG Engine — Document ingestion (PDF/Image) and vector search.
Uses Gemini embeddings + numpy cosine similarity (no C++ dependencies needed).
Each user's documents are stored in a JSON file for persistence.

Empathy features:
- Stores emotional memories at low threshold (severity >= 2) for richer context
- Time-weighted recall: recent emotional memories rank higher
- Positive moment storage: happy/excited moments are saved too
"""

import os
import json
import hashlib
import numpy as np
from typing import List
from config import CHROMA_PERSIST_DIR, GEMINI_API_KEY

# Text extraction
import fitz  # PyMuPDF

# Image OCR — optional, gracefully degrades
try:
    import pytesseract
    from PIL import Image
    HAS_OCR = True
except Exception:
    HAS_OCR = False

# Gemini embeddings
import google.generativeai as genai

# LangChain text splitting
from langchain_text_splitters import RecursiveCharacterTextSplitter

# Ensure storage dir exists
os.makedirs(CHROMA_PERSIST_DIR, exist_ok=True)

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=800,
    chunk_overlap=150,
    separators=["\n\n", "\n", ". ", " ", ""],
)


def _get_store_path(user_id: int) -> str:
    """Get the JSON store path for a user's vectors."""
    return os.path.join(CHROMA_PERSIST_DIR, f"user_{user_id}_vectors.json")


def _load_store(user_id: int) -> dict:
    """Load user's vector store from disk."""
    path = _get_store_path(user_id)
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"documents": [], "embeddings": [], "metadatas": [], "ids": []}


def _save_store(user_id: int, store: dict):
    """Save user's vector store to disk."""
    path = _get_store_path(user_id)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(store, f, ensure_ascii=False)


def _get_embedding(text: str) -> list:
    """Get embedding for text using Gemini."""
    if not GEMINI_API_KEY:
        # Fallback: simple TF-IDF-like hash embedding
        return _simple_embedding(text)
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        result = genai.embed_content(
            model="models/text-embedding-004",
            content=text,
        )
        return result['embedding']
    except Exception:
        return _simple_embedding(text)


def _simple_embedding(text: str, dim: int = 256) -> list:
    """Fallback: simple hash-based embedding when API is unavailable."""
    words = text.lower().split()
    vec = np.zeros(dim)
    for i, word in enumerate(words):
        h = int(hashlib.md5(word.encode()).hexdigest(), 16)
        indices = [(h >> (j * 8)) % dim for j in range(4)]
        for idx in indices:
            vec[idx] += 1.0 / (1 + i * 0.01)
    # Normalize
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec.tolist()


def _cosine_similarity(a: list, b: list) -> float:
    """Compute cosine similarity between two vectors."""
    a, b = np.array(a), np.array(b)
    dot = np.dot(a, b)
    norm = np.linalg.norm(a) * np.linalg.norm(b)
    return float(dot / norm) if norm > 0 else 0.0


def _extract_pdf_text(file_path: str) -> str:
    doc = fitz.open(file_path)
    text = ""
    for page in doc:
        text += page.get_text() + "\n"
    doc.close()
    return text.strip()


def _extract_image_text(file_path: str) -> str:
    if not HAS_OCR:
        return f"[Image file: {os.path.basename(file_path)} — OCR not available. Install pytesseract for text extraction.]"
    img = Image.open(file_path)
    return pytesseract.image_to_string(img).strip()


def _make_doc_id(file_path: str, chunk_idx: int) -> str:
    file_hash = hashlib.md5(file_path.encode()).hexdigest()[:12]
    return f"{file_hash}_chunk_{chunk_idx}"


def ingest_document(file_path: str, doc_type: str, user_id: int) -> int:
    """Ingest a document into the vector store. Returns the number of chunks created."""
    if doc_type == "pdf":
        raw_text = _extract_pdf_text(file_path)
    elif doc_type == "image":
        raw_text = _extract_image_text(file_path)
    else:
        raise ValueError(f"Unsupported doc type: {doc_type}")

    if not raw_text.strip():
        raise ValueError("No text could be extracted from the document.")

    chunks = text_splitter.split_text(raw_text)
    store = _load_store(user_id)

    for i, chunk in enumerate(chunks):
        doc_id = _make_doc_id(file_path, i)
        embedding = _get_embedding(chunk)
        
        store["ids"].append(doc_id)
        store["documents"].append(chunk)
        store["embeddings"].append(embedding)
        store["metadatas"].append({
            "source": os.path.basename(file_path),
            "file_path": file_path,
            "chunk_index": i,
            "total_chunks": len(chunks),
        })

    _save_store(user_id, store)
    return len(chunks)


def query_documents(question: str, user_id: int, k: int = 5) -> List[dict]:
    """Query the user's document collection. Returns list of {text, source, score}."""
    store = _load_store(user_id)

    if not store["documents"]:
        return []

    question_embedding = _get_embedding(question)

    # Calculate similarities
    scores = []
    for i, emb in enumerate(store["embeddings"]):
        sim = _cosine_similarity(question_embedding, emb)
        scores.append((i, sim))

    # Sort by similarity (descending)
    scores.sort(key=lambda x: x[1], reverse=True)

    results = []
    for idx, score in scores[:k]:
        results.append({
            "text": store["documents"][idx],
            "source": store["metadatas"][idx].get("source", "unknown"),
            "score": round(score, 3),
        })

    return results


def delete_document_vectors(file_path: str, user_id: int):
    """Remove all vectors associated with a file."""
    store = _load_store(user_id)
    
    # Find indices to remove
    to_remove = []
    for i, meta in enumerate(store["metadatas"]):
        if meta.get("file_path") == file_path:
            to_remove.append(i)

    # Remove in reverse order to maintain indices
    for i in reversed(to_remove):
        store["ids"].pop(i)
        store["documents"].pop(i)
        store["embeddings"].pop(i)
        store["metadatas"].pop(i)

    _save_store(user_id, store)


def store_emotional_insight(user_id: int, message: str, mood: str, severity: int, ai_response: str):
    """Auto-store emotional insights as vectors for future recall.
    
    This creates 'emotional memory' — so next time the user is in a similar
    state, the AI can reference what helped before.
    
    Stores at severity >= 2 (was >= 4) for richer emotional context.
    Also stores POSITIVE moments (happy, excited) so the bot can reference
    good times too — e.g., 'Remember how pumped you were last week?'
    """
    # Store positive moods regardless of severity
    positive_moods = ["happy", "excited"]
    is_positive = mood.lower() in positive_moods
    
    if not is_positive and severity < 2:
        return  # Skip only truly trivial neutral moments

    from datetime import datetime
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    
    # Create a structured emotional insight with mood type tag
    mood_label = "Positive Memory" if is_positive else "Emotional Memory"
    insight = (
        f"[{mood_label} - {timestamp}] "
        f"User was feeling {mood} (severity {severity}/10). "
        f"They said: \"{message[:200]}\" "
        f"Param Mitra responded with: \"{ai_response[:300]}\" "
    )

    store = _load_store(user_id)
    doc_id = f"emotional_{hashlib.md5(f'{timestamp}_{message[:50]}'.encode()).hexdigest()[:12]}"
    
    embedding = _get_embedding(insight)
    
    store["ids"].append(doc_id)
    store["documents"].append(insight)
    store["embeddings"].append(embedding)
    store["metadatas"].append({
        "source": "emotional_memory",
        "type": "emotional_memory",
        "mood": mood,
        "severity": severity,
        "date": timestamp,
        "is_positive": is_positive,
    })
    
    _save_store(user_id, store)


def query_emotional_memories(user_id: int, current_message: str, k: int = 3) -> list:
    """Query past emotional patterns for context.
    
    Returns emotional memories relevant to the user's current state.
    Uses TIME-WEIGHTED scoring: recent memories rank higher than old ones,
    just like a real friend remembers yesterday more vividly than 3 months ago.
    
    Also includes positive memories so the bot can reference good times.
    """
    from datetime import datetime
    
    store = _load_store(user_id)
    
    if not store["documents"]:
        return []
    
    # Filter to only emotional memories
    emotional_indices = [
        i for i, meta in enumerate(store["metadatas"])
        if meta.get("type") == "emotional_memory"
    ]
    
    if not emotional_indices:
        return []
    
    query_embedding = _get_embedding(current_message)
    now = datetime.now()
    
    scores = []
    for idx in emotional_indices:
        # Semantic similarity
        sim = _cosine_similarity(query_embedding, store["embeddings"][idx])
        
        # Time-weighted decay: memories lose 5% relevance per day
        # A 1-day-old memory keeps 95%, a 7-day-old keeps ~70%, a 30-day-old keeps ~21%
        date_str = store["metadatas"][idx].get("date", "")
        try:
            # Support both "YYYY-MM-DD" and "YYYY-MM-DD HH:MM" formats
            if " " in date_str:
                mem_date = datetime.strptime(date_str, "%Y-%m-%d %H:%M")
            else:
                mem_date = datetime.strptime(date_str, "%Y-%m-%d")
            days_ago = max((now - mem_date).days, 0)
        except (ValueError, TypeError):
            days_ago = 30  # Default to "old" if date is missing/invalid
        
        time_weight = 0.95 ** days_ago  # Exponential decay
        
        # Combined score: 70% semantic similarity + 30% recency
        combined_score = (0.7 * sim) + (0.3 * time_weight)
        scores.append((idx, combined_score))
    
    scores.sort(key=lambda x: x[1], reverse=True)
    
    results = []
    for idx, score in scores[:k]:
        results.append({
            "text": store["documents"][idx],
            "source": "emotional_memory",
            "score": round(score, 3),
            "mood": store["metadatas"][idx].get("mood", ""),
            "date": store["metadatas"][idx].get("date", ""),
            "is_positive": store["metadatas"][idx].get("is_positive", False),
        })
    
    return results
