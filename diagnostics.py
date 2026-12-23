"""Backwards-compatible facade re-exporting TechAssist core diagnostic modules."""

from core.decoder import ERROR_SIGNATURES, decode_error_text
from core.inspector import RISK_ORDER, RISK_RULES, SAFE_EXPLANATIONS, inspect_command_safety
from core.wizards import DIAGNOSTIC_TREES

__all__ = [
    "DIAGNOSTIC_TREES",
    "ERROR_SIGNATURES",
    "RISK_ORDER",
    "RISK_RULES",
    "SAFE_EXPLANATIONS",
    "decode_error_text",
    "inspect_command_safety",
]
