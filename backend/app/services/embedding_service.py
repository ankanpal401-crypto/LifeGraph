from sentence_transformers import SentenceTransformer


# ==========================================
# EMBEDDING MODEL CONFIGURATION
# ==========================================

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

_embedding_model = None


# ==========================================
# LOAD MODEL ON DEMAND
# ==========================================

def get_embedding_model():
    global _embedding_model

    if _embedding_model is None:
        _embedding_model = SentenceTransformer(MODEL_NAME)

    return _embedding_model


# ==========================================
# GENERATE SINGLE EMBEDDING
# ==========================================

def generate_embedding(text: str) -> list[float]:
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Text cannot be empty.")

    model = get_embedding_model()

    vector = model.encode(
        text.strip(),
        normalize_embeddings=True
    )

    return vector.tolist()


# ==========================================
# GENERATE MULTIPLE EMBEDDINGS
# ==========================================

def generate_embeddings(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []

    if any(not isinstance(text, str) or not text.strip() for text in texts):
        raise ValueError("All texts must be non-empty strings.")

    model = get_embedding_model()

    vectors = model.encode(
        [text.strip() for text in texts],
        normalize_embeddings=True,
        show_progress_bar=False
    )

    return vectors.tolist()
