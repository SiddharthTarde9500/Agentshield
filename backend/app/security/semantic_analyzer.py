import numpy as np
from sentence_transformers import SentenceTransformer

MODEL_NAME = "all-MiniLM-L6-v2"
SIMILARITY_THRESHOLD = 0.45

_model = None


def get_model():
    global _model

    if _model is None:
        print("[AgentShield] Loading semantic embedding model...")
        _model = SentenceTransformer(MODEL_NAME)

    return _model


def analyze_semantic_similarity(
    original_content: str,
    transformed_content: str,
    threshold: float = SIMILARITY_THRESHOLD
):
    """
    Measures semantic similarity between original and transformed content.

    This is supporting provenance evidence, not a standalone
    prompt-injection detector.
    """

    if not original_content or not transformed_content:
        return {
            "similarity_score": 0.0,
            "semantic_match": False,
            "threshold": threshold,
            "model": MODEL_NAME
        }

    model = get_model()

    embeddings = model.encode(
        [original_content, transformed_content],
        normalize_embeddings=True
    )

    similarity = float(np.dot(embeddings[0], embeddings[1]))

    return {
        "similarity_score": round(similarity, 4),
        "semantic_match": similarity >= threshold,
        "threshold": threshold,
        "model": MODEL_NAME
    }