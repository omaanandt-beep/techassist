"""Backwards-compatible facade re-exporting TechAssist core retrieval engine."""

from core.retrieval import (
    DEFAULT_CUSTOM_FAQ_PATH,
    DEFAULT_DENSE_MODEL,
    DEFAULT_FAQ_PATH,
    DEFAULT_SIMILARITY_THRESHOLD,
    DEFAULT_STRATEGY,
    STRATEGY_THRESHOLDS,
    FAQChatbot,
    FAQValidationError,
)

__all__ = [
    "DEFAULT_CUSTOM_FAQ_PATH",
    "DEFAULT_DENSE_MODEL",
    "DEFAULT_FAQ_PATH",
    "DEFAULT_SIMILARITY_THRESHOLD",
    "DEFAULT_STRATEGY",
    "STRATEGY_THRESHOLDS",
    "FAQChatbot",
    "FAQValidationError",
]
