"""Exact and near-duplicate detection (word-count cosine similarity)."""
import hashlib
import math
import re
from collections import Counter

from .config import NEAR_DUPLICATE_THRESHOLD
from .embeddings import vector_cosine_similarity


def normalize(text: str) -> str:
    return " ".join(re.findall(r"\w+", text.lower()))


def fingerprint(text: str) -> str:
    return hashlib.sha256(normalize(text).encode("utf-8")).hexdigest()


def cosine_similarity(first: str, second: str) -> float:
    first_counts = Counter(normalize(first).split())
    second_counts = Counter(normalize(second).split())
    if not first_counts or not second_counts:
        return 0.0
    shared = first_counts.keys() & second_counts.keys()
    dot = sum(first_counts[t] * second_counts[t] for t in shared)
    norm_first = math.sqrt(sum(c * c for c in first_counts.values()))
    norm_second = math.sqrt(sum(c * c for c in second_counts.values()))
    return dot / (norm_first * norm_second)


def find_duplicate(
    text: str,
    recent: list[dict],
    query_embedding: list[float] | None = None,
    semantic_threshold: float = 0.86,
) -> tuple[int, str, float] | None:
    """Return (alert_id, kind, similarity) of the first duplicate in `recent`, else None."""
    current_fp = fingerprint(text)
    for row in recent:
        if row["fingerprint"] == current_fp:
            return row["id"], "exact", 1.0
    if query_embedding is not None:
        for row in recent:
            row_emb = row.get("embedding")
            if isinstance(row_emb, list):
                sim = vector_cosine_similarity(query_embedding, row_emb)
                if sim >= semantic_threshold:
                    return row["id"], "semantic", round(sim, 3)
    for row in recent:
        similarity = cosine_similarity(text, row["text"])
        if similarity >= NEAR_DUPLICATE_THRESHOLD:
            return row["id"], "near", round(similarity, 2)
    return None
