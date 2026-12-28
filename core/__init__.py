"""TechAssist core package: error decoding, command safety inspection, guided wizards, and optional retrieval."""

from core.decoder import ERROR_SIGNATURES, decode_error_text
from core.inspector import RISK_ORDER, RISK_RULES, SAFE_EXPLANATIONS, inspect_command_safety
from core.wizards import DIAGNOSTIC_TREES

_RETRIEVAL_EXPORTS = {
    "DEFAULT_CUSTOM_FAQ_PATH",
    "DEFAULT_FAQ_PATH",
    "DEFAULT_SIMILARITY_THRESHOLD",
    "DEFAULT_STRATEGY",
    "FAQChatbot",
    "FAQValidationError",
}


def __getattr__(name: str):
    if name in _RETRIEVAL_EXPORTS:
        from core import retrieval as _retrieval

        return getattr(_retrieval, name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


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
