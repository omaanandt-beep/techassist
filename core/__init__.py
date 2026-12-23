"""TechAssist core package: retrieval, error decoding, command safety inspection, and guided wizards."""

from core.decoder import ERROR_SIGNATURES, decode_error_text
from core.inspector import RISK_ORDER, RISK_RULES, SAFE_EXPLANATIONS, inspect_command_safety
from core.retrieval import (
    DEFAULT_CUSTOM_FAQ_PATH,
    DEFAULT_FAQ_PATH,
    DEFAULT_SIMILARITY_THRESHOLD,
    DEFAULT_STRATEGY,
    FAQChatbot,
    FAQValidationError,
)
from core.wizards import DIAGNOSTIC_TREES

__all__ = [
    "DIAGNOSTIC_TREES",
    "DEFAULT_CUSTOM_FAQ_PATH",
    "DEFAULT_FAQ_PATH",
    "DEFAULT_SIMILARITY_THRESHOLD",
    "DEFAULT_STRATEGY",
    "ERROR_SIGNATURES",
    "FAQChatbot",
    "FAQValidationError",
    "RISK_ORDER",
    "RISK_RULES",
    "SAFE_EXPLANATIONS",
    "decode_error_text",
    "inspect_command_safety",
]
