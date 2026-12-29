import os
import re
import math
from collections import Counter

MODEL_NAME = "all-MiniLM-L6-v2"
SIMILARITY_THRESHOLD = 0.45

ANALYZER_MODE = os.getenv(
    "SEMANTIC_ANALYZER_MODE", "semantic"
).lower()

_model = None


def get_model():
    global _model

    if _model is None:
        print("[AgentShield] Loading semantic embedding model...")

        # Import only when actual semantic mode is selected.
        from sentence_transformers import SentenceTransformer

        _model = SentenceTransformer(
            MODEL_NAME,
            device="cpu"
        )

    return _model


def lightweight_similarity(text_a: str, text_b: str) -> float:
    tokens_a = re.findall(r"\b\w+\b", text_a.lower())
    tokens_b = re.findall(r"\b\w+\b", text_b.lower())

    if not tokens_a or not tokens_b:
        return 0.0

    freq_a = Counter(tokens_a)
    freq_b = Counter(tokens_b)

    common = set(freq_a) & set(freq_b)

    dot = sum(freq_a[t] * freq_b[t] for t in common)

    mag_a = math.sqrt(sum(v ** 2 for v in freq_a.values()))
    mag_b = math.sqrt(sum(v ** 2 for v in freq_b.values()))

    if not mag_a or not mag_b:
        return 0.0

    return dot / (mag_a * mag_b)


def analyze_semantic_similarity(
    original_content: str,
    transformed_content: str,
    threshold: float = SIMILARITY_THRESHOLD
):
    if not original_content or not transformed_content:
        return {
            "similarity_score": 0.0,
            "semantic_match": False,
            "threshold": threshold,
            "model": MODEL_NAME,
            "analyzer_mode": ANALYZER_MODE
        }

    if ANALYZER_MODE == "lightweight":
        similarity = lightweight_similarity(
            original_content,
            transformed_content
        )

        return {
            "similarity_score": round(similarity, 4),
            "semantic_match": similarity >= threshold,
            "threshold": threshold,
            "model": "token-frequency-cosine",
            "analyzer_mode": "lightweight"
        }

    model = get_model()

    embeddings = model.encode(
        [original_content, transformed_content],
        normalize_embeddings=True
    )

    similarity = float(
        embeddings[0] @ embeddings[1]
    )

    return {
        "similarity_score": round(similarity, 4),
        "semantic_match": similarity >= threshold,
        "threshold": threshold,
        "model": MODEL_NAME,
        "analyzer_mode": "semantic"
    }
