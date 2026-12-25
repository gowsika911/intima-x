"""Multilingual embedding helper (multilingual-e5 / bge-m3) with safe fallback."""
from __future__ import annotations

import logging
import math
from functools import lru_cache
from typing import Any

import httpx

from .config import get_settings

logger = logging.getLogger(__name__)


def _normalize_vector(values: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in values))
    if norm <= 0.0:
        return values
    return [v / norm for v in values]


def vector_cosine_similarity(first: list[float], second: list[float]) -> float:
    """Compute cosine similarity between two equal-length embedding vectors."""
    if not first or not second or len(first) != len(second):
        return 0.0
    dot = sum(a * b for a, b in zip(first, second, strict=True))
    norm_a = math.sqrt(sum(a * a for a in first))
    norm_b = math.sqrt(sum(b * b for b in second))
    if norm_a <= 0.0 or norm_b <= 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


@lru_cache(maxsize=2)
def _load_sentence_transformer(model_name: str) -> Any | None:
    """Load SentenceTransformer lazily; return None if unavailable."""
    try:
        from sentence_transformers import SentenceTransformer

        return SentenceTransformer(model_name)
    except Exception:
        logger.warning(
            "Embedding model '%s' unavailable; falling back to lexical/ML paths.",
            model_name,
        )
        return None


def _ollama_embed(text: str, model: str, base_url: str, timeout: float) -> list[float] | None:
    try:
        response = httpx.post(
            f"{base_url.rstrip('/')}/api/embed",
            json={"model": model, "input": text},
            timeout=timeout,
        )
        response.raise_for_status()
        embeddings = response.json().get("embeddings")
        if isinstance(embeddings, list) and embeddings and isinstance(embeddings[0], list):
            return _normalize_vector([float(x) for x in embeddings[0]])
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        logger.warning("Ollama embedding request failed; retaining fallback.", exc_info=True)
    return None


def embed_text(text: str, *, kind: str = "passage") -> list[float] | None:
    """Return a normalized multilingual embedding vector, or None if unavailable."""
    cleaned = text.strip()
    if not cleaned:
        return None
    settings = get_settings()
    if not settings.embeddings_enabled:
        return None

    if settings.ollama_embed_model:
        vec = _ollama_embed(
            cleaned,
            settings.ollama_embed_model,
            settings.ollama_base_url,
            settings.ollama_timeout_seconds,
        )
        if vec is not None and len(vec) == settings.embedding_dim:
            return vec
        if vec is not None:
            logger.warning(
                "Ollama embedding dimension %d != configured %d; ignoring vector.",
                len(vec),
                settings.embedding_dim,
            )

    model = _load_sentence_transformer(settings.embedding_model)
    if model is None:
        return None
    try:
        formatted = (
            f"{'query' if kind == 'query' else 'passage'}: {cleaned}"
            if "e5" in settings.embedding_model.lower()
            else cleaned
        )
        encoded = model.encode(formatted, normalize_embeddings=True)
        vec = [float(x) for x in encoded.tolist()]
        if len(vec) != settings.embedding_dim:
            logger.warning(
                "Embedding dimension %d != configured %d; ignoring vector.",
                len(vec),
                settings.embedding_dim,
            )
            return None
        return _normalize_vector(vec)
    except Exception:
        logger.warning("Embedding inference failed; falling back safely.", exc_info=True)
        return None
