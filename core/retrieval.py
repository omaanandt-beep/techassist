"""
TechAssist — Core Retrieval Engine (`core/retrieval.py`).

Supports pluggable retrieval strategies over the verified FAQ knowledge base:
  - "word":         Word n-gram (1,2) TF-IDF + cosine similarity
  - "char":         Character n-gram (char_wb 3,5) TF-IDF + cosine similarity
  - "hybrid":       Blended Word + Char TF-IDF with overlap guard
  - "hybrid+dense": Hybrid TF-IDF + small ONNX dense retriever (BAAI/bge-small-en-v1.5)
"""

import json
import logging
import os
import re
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from nlp_preprocessing import TextPreprocessor

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SIMILARITY_THRESHOLD = 0.25
DEFAULT_FAQ_PATH = os.path.join(_PROJECT_ROOT, "data", "faqs.json")
DEFAULT_CUSTOM_FAQ_PATH = os.path.join(_PROJECT_ROOT, "data", "custom_faqs.json")
DEFAULT_DENSE_MODEL = "BAAI/bge-small-en-v1.5"

# Default set to the highest balanced-accuracy performer on eval/dataset.json (see data/benchmark_results.json)
DEFAULT_STRATEGY = "hybrid+dense"

STRATEGY_THRESHOLDS: Dict[str, float] = {
    "word": 0.38,
    "char": 0.50,
    "hybrid": 0.41,
    "hybrid+dense": 0.57,
}

HTML_TAG_PATTERN = re.compile(r"<\s*(script|iframe|img|svg|object|embed)\b", flags=re.IGNORECASE)


class FAQValidationError(Exception):
    """Raised when the FAQ dataset contains structural or semantic errors."""


class FAQChatbot:
    """FAQ retrieval engine supporting lexical, character, hybrid, and ONNX dense strategies."""

    def __init__(
        self,
        dataset_path: str = DEFAULT_FAQ_PATH,
        similarity_threshold: Optional[float] = None,
        preprocessor: Optional[TextPreprocessor] = None,
        strategy: Optional[str] = None,
        dense_model_name: str = DEFAULT_DENSE_MODEL,
    ):
        self.dataset_path = dataset_path
        self.strategy = (strategy or DEFAULT_STRATEGY).lower()
        if self.strategy not in STRATEGY_THRESHOLDS:
            raise ValueError(f"Unknown strategy '{self.strategy}'. Choose from {sorted(STRATEGY_THRESHOLDS)}")

        self._explicit_threshold = similarity_threshold is not None
        self.similarity_threshold = (
            float(similarity_threshold)
            if self._explicit_threshold
            else STRATEGY_THRESHOLDS[self.strategy]
        )
        self.dense_model_name = dense_model_name
        self.preprocessor = preprocessor or TextPreprocessor()
        self.custom_faq_path = (
            DEFAULT_CUSTOM_FAQ_PATH
            if os.path.abspath(dataset_path) == os.path.abspath(DEFAULT_FAQ_PATH)
            else None
        )

        # Storage structures
        self.faqs: List[Dict[str, Any]] = []
        self.faq_by_id: Dict[str, Dict[str, Any]] = {}
        self.categories: List[str] = []

        # Indexing structures
        self.indexed_variants: List[str] = []
        self.preprocessed_variants: List[str] = []
        self.variant_to_faq_id: List[str] = []

        self.vectorizer: Optional[TfidfVectorizer] = None
        self.tfidf_matrix: Optional[np.ndarray] = None
        self.char_vectorizer: Optional[TfidfVectorizer] = None
        self.char_tfidf_matrix: Optional[np.ndarray] = None

        # Optional ONNX dense retriever (lazy-initialized)
        self._dense_model: Any = None
        self._dense_matrix: Optional[np.ndarray] = None

        self.load_dataset()

    def validate_faq_records(self, raw_data: Any) -> Tuple[List[Dict[str, Any]], List[str]]:
        """Validates raw dataset entries and returns valid records + diagnostic errors."""
        if not isinstance(raw_data, list):
            raise FAQValidationError(f"FAQ dataset root must be a JSON array, got {type(raw_data).__name__}")
        if len(raw_data) == 0:
            raise FAQValidationError("FAQ dataset is empty. At least one FAQ record is required.")

        valid_records: List[Dict[str, Any]] = []
        errors: List[str] = []
        seen_ids = set()

        for idx, item in enumerate(raw_data):
            if not isinstance(item, dict):
                errors.append(f"Record at index {idx} is not a JSON object.")
                continue

            req_fields = ["id", "category", "question", "alternatives", "answer"]
            missing = [f for f in req_fields if f not in item]
            if missing:
                errors.append(f"Record at index {idx} is missing required fields: {', '.join(missing)}")
                continue

            faq_id = str(item.get("id", "")).strip()
            category = str(item.get("category", "")).strip()
            question = str(item.get("question", "")).strip()
            answer = str(item.get("answer", "")).strip()
            alternatives = item.get("alternatives", [])

            if not faq_id:
                errors.append(f"Record at index {idx} has an empty 'id'.")
                continue
            if faq_id in seen_ids:
                errors.append(f"Duplicate FAQ ID found: '{faq_id}' at index {idx}.")
                continue
            if not category:
                errors.append(f"Record '{faq_id}' has an empty 'category'.")
                continue
            if not question:
                errors.append(f"Record '{faq_id}' has an empty canonical 'question'.")
                continue
            if not answer:
                errors.append(f"Record '{faq_id}' has an empty 'answer'.")
                continue
            if not isinstance(alternatives, list):
                errors.append(f"Record '{faq_id}' 'alternatives' must be a list of strings.")
                continue

            clean_alternatives = [str(alt).strip() for alt in alternatives if str(alt).strip()]
            seen_ids.add(faq_id)
            valid_records.append(
                {
                    "id": faq_id,
                    "category": category,
                    "question": question,
                    "alternatives": clean_alternatives,
                    "answer": answer,
                }
            )

        return valid_records, errors

    def load_dataset(self) -> None:
        """Loads, validates, and builds indexes for the FAQ dataset."""
        if not os.path.exists(self.dataset_path):
            raise FileNotFoundError(f"FAQ dataset file not found at: {self.dataset_path}")

        with open(self.dataset_path, "r", encoding="utf-8") as f:
            try:
                raw_data = json.load(f)
            except json.JSONDecodeError as e:
                raise FAQValidationError(f"Invalid JSON format in {self.dataset_path}: {e}")

        valid_records, validation_errors = self.validate_faq_records(raw_data)
        if validation_errors:
            error_summary = "\n - " + "\n - ".join(validation_errors)
            logger.warning("FAQ validation diagnostics:%s", error_summary)
            if not valid_records:
                raise FAQValidationError(f"No valid records could be extracted due to errors:{error_summary}")

        if self.custom_faq_path and os.path.exists(self.custom_faq_path):
            try:
                with open(self.custom_faq_path, "r", encoding="utf-8") as cf:
                    custom_raw = json.load(cf)
                if isinstance(custom_raw, list) and custom_raw:
                    custom_valid, _ = self.validate_faq_records(custom_raw)
                    existing_ids = {r["id"] for r in valid_records}
                    for rec in custom_valid:
                        if rec["id"] not in existing_ids:
                            valid_records.append(rec)
                            existing_ids.add(rec["id"])
            except Exception as exc:
                logger.warning("Could not load custom FAQs from %s: %s", self.custom_faq_path, exc)

        self.faqs = valid_records
        self.faq_by_id = {faq["id"]: faq for faq in valid_records}
        self.categories = sorted(list({faq["category"] for faq in valid_records}))

        self._build_index()
        logger.info(
            "FAQChatbot initialized with %d FAQs, %d variants across %d categories (strategy=%s).",
            len(self.faqs),
            len(self.indexed_variants),
            len(self.categories),
            self.strategy,
        )

    def _build_index(self) -> None:
        """Constructs word and character TF-IDF matrices (and resets dense cache)."""
        self.indexed_variants = []
        self.preprocessed_variants = []
        self.variant_to_faq_id = []

        for faq in self.faqs:
            faq_id = faq["id"]
            canonical_q = faq["question"]
            self.indexed_variants.append(canonical_q)
            self.preprocessed_variants.append(self.preprocessor.preprocess(canonical_q))
            self.variant_to_faq_id.append(faq_id)

            for alt_q in faq["alternatives"]:
                self.indexed_variants.append(alt_q)
                self.preprocessed_variants.append(self.preprocessor.preprocess(alt_q))
                self.variant_to_faq_id.append(faq_id)

        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            token_pattern=r"(?u)\b\w+\b",
            sublinear_tf=True,
            norm="l2",
        )
        self.tfidf_matrix = self.vectorizer.fit_transform(self.preprocessed_variants)

        self.char_vectorizer = TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 5),
            sublinear_tf=True,
            norm="l2",
        )
        self.char_tfidf_matrix = self.char_vectorizer.fit_transform(self.preprocessed_variants)

        # Invalidate cached dense matrix whenever the corpus changes
        self._dense_matrix = None

    def ensure_dense_index(self) -> bool:
        """Lazily loads the ONNX dense embedding model and encodes all indexed variants."""
        if self._dense_matrix is not None:
            return True
        try:
            from fastembed import TextEmbedding

            if self._dense_model is None:
                logger.info("Loading ONNX dense model: %s", self.dense_model_name)
                self._dense_model = TextEmbedding(model_name=self.dense_model_name)
            vecs = list(self._dense_model.embed(self.indexed_variants))
            mat = np.asarray(vecs, dtype=np.float32)
            norms = np.linalg.norm(mat, axis=1, keepdims=True)
            norms[norms == 0] = 1.0
            self._dense_matrix = mat / norms
            return True
        except Exception as exc:
            logger.warning("Dense ONNX retriever unavailable (%s); falling back to hybrid TF-IDF.", exc)
            return False

    def encode_dense_query(self, raw_query: str) -> Optional[np.ndarray]:
        """Encodes a single raw query using the ONNX dense model (normalized unit vector)."""
        if not self.ensure_dense_index():
            return None
        vec = np.asarray(next(iter(self._dense_model.embed([raw_query]))), dtype=np.float32)
        norm = float(np.linalg.norm(vec))
        return vec / norm if norm > 0 else vec

    def add_custom_faq(
        self,
        category: str,
        question: str,
        answer: str,
        alternatives: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """Adds a custom FAQ entry, persists it locally to custom_faqs.json, and rebuilds indexes."""
        category = (category or "").strip()
        question = (question or "").strip()
        answer = (answer or "").strip()
        clean_alts = [a.strip() for a in (alternatives or []) if a and a.strip()]

        if not category or not question or not answer:
            raise FAQValidationError("Category, question, and answer are all required.")

        existing_ids = set(self.faq_by_id.keys())
        counter = len(self.faqs) + 1
        new_id = f"custom-{counter:03d}"
        while new_id in existing_ids:
            counter += 1
            new_id = f"custom-{counter:03d}"

        record = {
            "id": new_id,
            "category": category,
            "question": question,
            "alternatives": clean_alts,
            "answer": answer,
        }

        if self.custom_faq_path:
            existing_custom: List[Dict[str, Any]] = []
            if os.path.exists(self.custom_faq_path):
                try:
                    with open(self.custom_faq_path, "r", encoding="utf-8") as cf:
                        loaded = json.load(cf)
                        if isinstance(loaded, list):
                            existing_custom = loaded
                except Exception:
                    existing_custom = []
            existing_custom.append(record)
            os.makedirs(os.path.dirname(self.custom_faq_path), exist_ok=True)
            with open(self.custom_faq_path, "w", encoding="utf-8") as cf:
                json.dump(existing_custom, cf, indent=2, ensure_ascii=False)

        self.faqs.append(record)
        self.faq_by_id[new_id] = record
        if category not in self.categories:
            self.categories = sorted(self.categories + [category])
        self._build_index()
        return record

    def _compute_lexical_scores(self, preprocessed_query: str) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Computes adjusted hybrid, raw word, and raw character similarity scores."""
        query_vector = self.vectorizer.transform([preprocessed_query])
        raw_word_scores = cosine_similarity(query_vector, self.tfidf_matrix).flatten()

        char_vector = self.char_vectorizer.transform([preprocessed_query])
        raw_char_scores = cosine_similarity(char_vector, self.char_tfidf_matrix).flatten()

        query_tokens = set(preprocessed_query.split())
        adjusted_scores = np.zeros_like(raw_word_scores)

        for idx in range(len(raw_word_scores)):
            w_score = float(raw_word_scores[idx])
            c_score = float(raw_char_scores[idx])

            if w_score <= 0.0 and c_score < 0.36:
                continue

            variant_tokens = set(self.preprocessed_variants[idx].split())
            overlap = len(query_tokens.intersection(variant_tokens))

            if overlap >= 2:
                blended = (0.45 * w_score) + (0.55 * c_score)
                adjusted_scores[idx] = max(blended, 0.44) if (w_score >= 0.20 or c_score >= 0.36) else blended
            elif overlap == 1 and len(query_tokens) >= 2:
                if c_score >= 0.38:
                    adjusted_scores[idx] = (0.35 * w_score) + (0.65 * c_score)
                else:
                    adjusted_scores[idx] = (0.50 * w_score + 0.50 * c_score) * 0.42
            elif w_score == 0.0 and c_score >= 0.36:
                adjusted_scores[idx] = c_score * 0.85
            else:
                adjusted_scores[idx] = (0.45 * w_score) + (0.55 * c_score)

        return adjusted_scores, raw_word_scores, raw_char_scores

    def _compute_hybrid_scores(self, preprocessed_query: str) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Backwards-compatible alias for _compute_lexical_scores."""
        return self._compute_lexical_scores(preprocessed_query)

    def score_query(
        self,
        raw_query: str,
        preprocessed_query: str,
        strategy: Optional[str] = None,
    ) -> Tuple[np.ndarray, np.ndarray, np.ndarray, str]:
        """Scores all indexed variants using the requested strategy."""
        active = (strategy or self.strategy).lower()
        hybrid_scores, raw_word, raw_char = self._compute_lexical_scores(preprocessed_query)

        if active == "word":
            return raw_word, raw_word, raw_char, "Word TF-IDF"
        if active == "char":
            return raw_char, raw_word, raw_char, "Char N-gram TF-IDF"
        if active == "hybrid+dense":
            q_dense = self.encode_dense_query(raw_query)
            if q_dense is not None and self._dense_matrix is not None:
                dense_scores = self._dense_matrix @ q_dense
                # Fuse semantic dense similarity with lexical/character hybrid signal
                fused = (0.55 * dense_scores) + (0.45 * hybrid_scores)
                return fused, raw_word, raw_char, f"Hybrid + ONNX ({self.dense_model_name})"
        return hybrid_scores, raw_word, raw_char, "Hybrid word + char TF-IDF"

    def _detect_secondary_intents(self, clean_query: str, primary_faq_id: Optional[str]) -> List[Dict[str, Any]]:
        """Detects compound multi-intent queries (e.g. 'Wi-Fi not working and laptop is slow')."""
        clauses = [
            c.strip()
            for c in re.split(r"\b(?:and|also|plus|&)\b|;", clean_query, flags=re.IGNORECASE)
            if len(c.strip().split()) >= 2
        ]
        if len(clauses) < 2:
            return []

        secondary: List[Dict[str, Any]] = []
        seen_ids = {primary_faq_id} if primary_faq_id else set()

        for clause in clauses:
            prep_clause = self.preprocessor.preprocess(clause)
            if not prep_clause.strip():
                continue
            scores, _, _, _ = self.score_query(clause, prep_clause, strategy=self.strategy)
            best_idx = int(np.argmax(scores))
            best_s = float(scores[best_idx])
            fid = self.variant_to_faq_id[best_idx]

            min_clause_threshold = max(self.similarity_threshold, 0.34 if self.strategy != "hybrid+dense" else 0.56)
            if best_s >= min_clause_threshold and fid not in seen_ids:
                faq = self.faq_by_id[fid]
                seen_ids.add(fid)
                secondary.append(
                    {
                        "faq_id": fid,
                        "clause": clause,
                        "score": round(best_s, 4),
                        "confidence": "High" if best_s >= 0.55 else "Medium",
                        "category": faq["category"],
                        "question": faq["question"],
                        "answer": faq["answer"],
                        "matched_variant": self.indexed_variants[best_idx],
                    }
                )
                if len(secondary) >= 2:
                    break

        return secondary

    def match_query(self, user_query: str, strategy: Optional[str] = None) -> Dict[str, Any]:
        """Matches a user query against indexed FAQ variants and returns diagnostic metadata."""
        start_time = time.perf_counter()

        if not user_query or not isinstance(user_query, str) or not user_query.strip():
            return {
                "matched": False,
                "is_fallback": True,
                "score": 0.0,
                "confidence": "None",
                "question": None,
                "matched_variant": None,
                "faq_id": None,
                "category": None,
                "answer": "Please enter a question so I can assist you with technical troubleshooting.",
                "fallback_message": "Please enter a valid technical question.",
                "suggested_questions": self.get_suggested_questions(count=3),
                "preprocessed_query": "",
                "matched_keywords": [],
                "top_candidates": [],
                "secondary_matches": [],
                "response_time_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "match_method": "None",
            }

        clean_query = user_query.strip()[:500]
        if HTML_TAG_PATTERN.search(clean_query):
            return {
                "matched": False,
                "is_fallback": True,
                "score": 0.0,
                "confidence": "None",
                "question": None,
                "matched_variant": None,
                "faq_id": None,
                "category": None,
                "answer": "Please enter a plain-text technical question without HTML or script tags.",
                "fallback_message": "Invalid HTML/script input ignored.",
                "suggested_questions": self.get_suggested_questions(count=3),
                "preprocessed_query": "",
                "matched_keywords": [],
                "top_candidates": [],
                "secondary_matches": [],
                "response_time_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "match_method": "Input guard",
            }

        preprocessed_query = self.preprocessor.preprocess(clean_query)
        if not preprocessed_query.strip():
            return {
                "matched": False,
                "is_fallback": True,
                "score": 0.0,
                "confidence": "None",
                "question": None,
                "matched_variant": None,
                "faq_id": None,
                "category": None,
                "answer": (
                    "I couldn't detect any recognized technical keywords in your question. "
                    "Please try rephrasing with specific details, such as 'slow laptop', 'Wi-Fi disconnected', or 'blue screen error'."
                ),
                "fallback_message": "No recognizable keywords found in query.",
                "suggested_questions": self.get_suggested_questions(count=3),
                "preprocessed_query": "",
                "matched_keywords": [],
                "top_candidates": [],
                "secondary_matches": [],
                "response_time_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "match_method": "None",
            }

        active_strategy = (strategy or self.strategy).lower()
        scores, raw_word_scores, raw_char_scores, method_label = self.score_query(
            clean_query, preprocessed_query, strategy=active_strategy
        )
        # If hybrid+dense fell back to lexical hybrid (e.g. fastembed missing), use hybrid's calibrated threshold
        effective_strategy = (
            "hybrid"
            if active_strategy == "hybrid+dense" and method_label == "Hybrid word + char TF-IDF"
            else active_strategy
        )
        threshold = (
            self.similarity_threshold
            if (strategy is None and (self._explicit_threshold or effective_strategy == active_strategy))
            else STRATEGY_THRESHOLDS.get(effective_strategy, self.similarity_threshold)
        )

        best_variant_idx = int(np.argmax(scores))
        best_score = float(scores[best_variant_idx])

        query_tokens = set(preprocessed_query.split())
        best_variant_tokens = set(self.preprocessed_variants[best_variant_idx].split())
        matched_keywords = sorted(list(query_tokens.intersection(best_variant_tokens)))
        used_typo_rescue = (
            active_strategy == "hybrid"
            and float(raw_word_scores[best_variant_idx]) == 0.0
            and float(raw_char_scores[best_variant_idx]) >= 0.36
        )
        match_method = "Fuzzy char n-gram rescue" if used_typo_rescue else method_label

        top_candidates = self._rank_candidate_faqs(scores, top_n=4)
        if not top_candidates:
            top_candidates = self._rank_candidate_faqs(raw_char_scores, top_n=4)
        elif len(top_candidates) < 3:
            seen_ids = {c["faq_id"] for c in top_candidates}
            for cand in self._rank_candidate_faqs(raw_char_scores, top_n=6):
                if cand["faq_id"] not in seen_ids:
                    top_candidates.append(cand)
                    seen_ids.add(cand["faq_id"])
                if len(top_candidates) >= 4:
                    break

        if best_score < threshold:
            fallback_text = (
                "I couldn't find a high-confidence answer for that in my local knowledge base. "
                "Try rephrasing with a specific device or error term, explore the closest matches below, or export an incident report."
            )
            return {
                "matched": False,
                "is_fallback": True,
                "score": round(best_score, 4),
                "confidence": "Low",
                "question": None,
                "matched_variant": self.indexed_variants[best_variant_idx] if best_score > 0 else None,
                "faq_id": None,
                "category": None,
                "answer": fallback_text,
                "fallback_message": fallback_text,
                "suggested_questions": [cand["question"] for cand in top_candidates[:3]],
                "preprocessed_query": preprocessed_query,
                "matched_keywords": matched_keywords,
                "top_candidates": top_candidates[:3],
                "secondary_matches": [],
                "response_time_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "match_method": match_method,
            }

        parent_faq_id = self.variant_to_faq_id[best_variant_idx]
        parent_faq = self.faq_by_id[parent_faq_id]
        secondary_matches = self._detect_secondary_intents(clean_query, parent_faq_id)
        confidence_level = "High" if best_score >= 0.55 else "Medium"

        return {
            "matched": True,
            "is_fallback": False,
            "score": round(best_score, 4),
            "confidence": confidence_level,
            "faq_id": parent_faq["id"],
            "category": parent_faq["category"],
            "question": parent_faq["question"],
            "matched_variant": self.indexed_variants[best_variant_idx],
            "answer": parent_faq["answer"],
            "suggested_questions": [
                cand["question"] for cand in top_candidates if cand["faq_id"] != parent_faq_id
            ][:3],
            "preprocessed_query": preprocessed_query,
            "matched_keywords": matched_keywords,
            "top_candidates": top_candidates[:3],
            "secondary_matches": secondary_matches,
            "response_time_ms": round((time.perf_counter() - start_time) * 1000, 2),
            "match_method": match_method,
        }

    def _rank_candidate_faqs(self, cosine_scores: np.ndarray, top_n: int = 5) -> List[Dict[str, Any]]:
        """Ranks unique parent FAQs by their highest scoring variant."""
        faq_max_scores: Dict[str, Tuple[float, str]] = {}
        for idx, score in enumerate(cosine_scores):
            if score <= 0.05:
                continue
            faq_id = self.variant_to_faq_id[idx]
            variant_text = self.indexed_variants[idx]
            if faq_id not in faq_max_scores or score > faq_max_scores[faq_id][0]:
                faq_max_scores[faq_id] = (float(score), variant_text)

        ranked = sorted(faq_max_scores.items(), key=lambda x: x[1][0], reverse=True)
        return [
            {
                "faq_id": faq_id,
                "score": round(score, 4),
                "question": self.faq_by_id[faq_id]["question"],
                "category": self.faq_by_id[faq_id]["category"],
                "variant": variant,
            }
            for faq_id, (score, variant) in ranked[:top_n]
        ]

    def get_suggested_questions(self, count: int = 4) -> List[str]:
        """Returns representative questions across distinct categories."""
        if not self.faqs:
            return []
        suggestions: List[str] = []
        seen_cats = set()
        for faq in self.faqs:
            if faq["category"] not in seen_cats:
                suggestions.append(faq["question"])
                seen_cats.add(faq["category"])
                if len(suggestions) >= count:
                    break
        if len(suggestions) < count:
            for faq in self.faqs:
                if faq["question"] not in suggestions:
                    suggestions.append(faq["question"])
                if len(suggestions) >= count:
                    break
        return suggestions[:count]

    def search_faqs(self, query: str = "", category: str = "All") -> List[Dict[str, Any]]:
        """Searches stored FAQs by keyword and category for the explorer view."""
        results = []
        q_norm = query.strip().lower()
        for faq in self.faqs:
            if category != "All" and faq["category"] != category:
                continue
            if not q_norm:
                results.append(faq)
                continue
            if (
                q_norm in faq["question"].lower()
                or q_norm in faq["category"].lower()
                or q_norm in faq["answer"].lower()
                or any(q_norm in alt.lower() for alt in faq["alternatives"])
            ):
                results.append(faq)
        return results

    def get_categories(self) -> List[str]:
        return list(self.categories)

    def get_total_count(self) -> int:
        return len(self.faqs)
