"""
TechAssist — Reproducible Retrieval Evaluation & Benchmark Suite.

Compares three retrieval strategies on the same labeled evaluation set:
  1. Word TF-IDF Baseline (unigram + bigram)
  2. Character N-gram TF-IDF Baseline (char_wb 3–5)
  3. TechAssist Hybrid Engine (Word + Char + Overlap Guard)

Reports Top-1 Accuracy, Top-3 Recall, Typo Rescue Rate, Out-of-Domain Rejection Rate,
and p50 / p95 inference latency (ms). Saves metrics to data/benchmark_results.json.
"""

import json
import os
import statistics
import time
from typing import Any, Dict, List, Tuple

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

from chatbot import FAQChatbot

# Labeled evaluation suite covering: exact, paraphrased, typo, Hinglish, and out-of-domain queries
IN_DOMAIN_CASES: List[Tuple[str, str, str]] = [
    # (query, expected_faq_id, bucket)
    ("Why is my Windows 10/11 Disk Usage stuck at 100% in Task Manager?", "red-01", "exact"),
    ("task manager disk 100 percent system process", "red-01", "paraphrase"),
    ("my C drive is full out of nowhere where did space go", "red-02", "paraphrase"),
    ("start menu won't open windows 11 taskbar frozen", "red-03", "paraphrase"),
    ("windows search bar blank cannot type", "red-04", "paraphrase"),
    ("blue screen MEMORY_MANAGEMENT 0x0000001A", "red-05", "exact"),
    ("irql not less or equal bsod driver crash", "red-06", "paraphrase"),
    ("critical process died boot loop windows", "red-07", "paraphrase"),
    ("dpc watchdog violation freeze bsod", "red-08", "paraphrase"),
    ("whea uncorrectable error 0x00000124 hardware", "red-09", "paraphrase"),
    ("pc crashes waking up from sleep driver power state", "red-10", "paraphrase"),
    ("laptop plugged in not charging stuck at 80", "red-11", "paraphrase"),
    ("usb devices keep disconnecting and reconnecting sound", "red-12", "paraphrase"),
    ("black screen with only mouse cursor after login", "red-13", "paraphrase"),
    ("second monitor blurry wrong resolution scaling", "red-14", "paraphrase"),
    ("chrome eating all my ram memory slow laptop", "red-15", "paraphrase"),
    ("bluetooth headphones audio lag delay lip sync", "red-16", "paraphrase"),
    ("laptop wakes up inside my backpack sleep drain", "red-17", "paraphrase"),
    ("ethernet does not have valid ip configuration", "red-18", "paraphrase"),
    ("DNS_PROBE_FINISHED_NXDOMAIN website not loading", "red-19", "exact"),
    ("wifi fast on phone slow on laptop 2.4ghz", "red-20", "paraphrase"),
    ("external hard drive showing RAW asks to format", "red-21", "paraphrase"),
    ("cannot delete folder file open in another program", "red-22", "paraphrase"),
    ("fake virus warning popup call microsoft scam", "red-23", "paraphrase"),
    ("chrome hijacked search keeps changing yahoo", "red-24", "paraphrase"),
    ("clicked phishing link entered password what to do", "red-25", "paraphrase"),
    ("passkeys vs password 2fa which is safer", "red-26", "paraphrase"),
    ("check if laptop has ssd or hdd health", "red-27", "paraphrase"),
    ("update all windows apps at once winget", "red-28", "paraphrase"),
    ("ModuleNotFoundError no module named pandas", "dev-01", "paraphrase"),
    ("powershell running scripts disabled Activate.ps1", "dev-02", "paraphrase"),
    ("how to fix git merge conflict markers", "dev-03", "paraphrase"),
    ("undo last git commit without losing code", "dev-04", "paraphrase"),
    ("git push rejected non fast forward fetch first", "dev-05", "paraphrase"),
    ("detached head state git how to save commits", "dev-06", "paraphrase"),
    ("port 8501 already in use EADDRINUSE kill process", "dev-07", "paraphrase"),
    ("cannot connect to docker daemon windows", "dev-08", "paraphrase"),
    ("pip install ssl certificate verify failed", "dev-10", "paraphrase"),
    ("pytorch cuda out of memory gpu vram", "dev-11", "paraphrase"),
    ("144hz gaming monitor stuck at 60hz", "gam-01", "paraphrase"),
    ("game fps drops stuttering windows", "gam-02", "paraphrase"),
    ("enable tpm 2.0 secure boot valorant van9003", "gam-04", "paraphrase"),
    ("controller analog stick drift fix", "gam-09", "paraphrase"),
    ("discord mic quiet muffled cutting out", "gam-10", "paraphrase"),
    # Typo-heavy cases (tests char n-gram resilience!)
    ("modulenotfounderrr no moduel named", "dev-01", "typo"),
    ("wfi fster on phne slw on lptop", "red-20", "typo"),
    ("chrom eatin all ram memry", "red-15", "typo"),
    ("git mrge cnflct markers", "dev-03", "typo"),
    ("dcker daemn not runing", "dev-08", "typo"),
    ("pasword phishing link clickd", "red-25", "typo"),
    # Hinglish / conversational cases
    ("laptop bahut garam ho raha hai fan aawaz", "hw-03", "hinglish"),
    ("mera laptop bahut dheere chal raha hai", "hw-01", "hinglish"),
]

OOD_QUERIES: List[str] = [
    "how to bake a chocolate birthday cake",
    "who won the FIFA world cup final",
    "best restaurants near Times Square New York",
    "write a romantic poem about autumn rain",
    "recipe for butter chicken masala at home",
    "what is the capital city of Australia",
    "when does the stock market open tomorrow",
    "recommend a good Bollywood comedy movie",
    "how to train a golden retriever puppy",
    "calculate compound interest for 5 years",
    "weather forecast for Mumbai this weekend",
    "how to tie a Windsor necktie knot",
]


def _score_word_only(bot: FAQChatbot, query: str) -> Tuple[List[str], float, float]:
    t0 = time.perf_counter()
    prep = bot.preprocessor.preprocess(query)
    if not prep.strip():
        return [], 0.0, (time.perf_counter() - t0) * 1000
    vec = bot.vectorizer.transform([prep])
    scores = cosine_similarity(vec, bot.tfidf_matrix).flatten()
    ranked = bot._rank_candidate_faqs(scores, top_n=3)
    best = float(scores.max()) if len(scores) else 0.0
    ms = (time.perf_counter() - t0) * 1000
    return [r["faq_id"] for r in ranked], best, ms


def _score_char_only(bot: FAQChatbot, query: str) -> Tuple[List[str], float, float]:
    t0 = time.perf_counter()
    prep = bot.preprocessor.preprocess(query)
    if not prep.strip():
        return [], 0.0, (time.perf_counter() - t0) * 1000
    vec = bot.char_vectorizer.transform([prep])
    scores = cosine_similarity(vec, bot.char_tfidf_matrix).flatten()
    ranked = bot._rank_candidate_faqs(scores, top_n=3)
    best = float(scores.max()) if len(scores) else 0.0
    ms = (time.perf_counter() - t0) * 1000
    return [r["faq_id"] for r in ranked], best, ms


def _score_hybrid(bot: FAQChatbot, query: str) -> Tuple[List[str], float, float, bool]:
    t0 = time.perf_counter()
    res = bot.match_query(query)
    ms = (time.perf_counter() - t0) * 1000
    ids: List[str] = []
    if res.get("faq_id"):
        ids.append(res["faq_id"])
    for cand in res.get("top_candidates", []):
        if cand["faq_id"] not in ids:
            ids.append(cand["faq_id"])
    return ids[:3], float(res.get("score", 0.0)), ms, bool(res.get("matched"))


def run_benchmark(save_json: bool = True) -> Dict[str, Any]:
    bot = FAQChatbot()
    threshold = bot.similarity_threshold
    valid_ids = set(bot.faq_by_id.keys())
    cases = [c for c in IN_DOMAIN_CASES if c[1] in valid_ids]

    strategies = {
        "Word TF-IDF Baseline": "word",
        "Char N-gram Baseline": "char",
        "TechAssist Hybrid": "hybrid",
    }

    summary: Dict[str, Any] = {
        "dataset": {
            "total_faqs": bot.get_total_count(),
            "total_variants": len(bot.indexed_variants),
            "categories": len(bot.get_categories()),
            "in_domain_queries": len(cases),
            "ood_queries": len(OOD_QUERIES),
            "threshold": threshold,
        },
        "strategies": {},
    }

    for label, key in strategies.items():
        top1_hits = 0
        top3_hits = 0
        typo_total = 0
        typo_hits = 0
        ood_rejected = 0
        latencies: List[float] = []

        for q, expected_id, bucket in cases:
            if key == "word":
                ids, best, ms = _score_word_only(bot, q)
                matched = best >= threshold
            elif key == "char":
                ids, best, ms = _score_char_only(bot, q)
                matched = best >= 0.42
            else:
                ids, best, ms, matched = _score_hybrid(bot, q)

            latencies.append(ms)
            is_top1 = matched and len(ids) > 0 and ids[0] == expected_id
            is_top3 = expected_id in ids[:3]

            if is_top1:
                top1_hits += 1
            if is_top3:
                top3_hits += 1
            if bucket == "typo":
                typo_total += 1
                if is_top1 or is_top3:
                    typo_hits += 1

        for ood_q in OOD_QUERIES:
            if key == "word":
                _, best, ms = _score_word_only(bot, ood_q)
                matched = best >= threshold
            elif key == "char":
                _, best, ms = _score_char_only(bot, ood_q)
                matched = best >= 0.42
            else:
                _, best, ms, matched = _score_hybrid(bot, ood_q)
            latencies.append(ms)
            if not matched:
                ood_rejected += 1

        lat_sorted = sorted(latencies)
        p95_idx = min(len(lat_sorted) - 1, int(len(lat_sorted) * 0.95))

        summary["strategies"][label] = {
            "top1_accuracy": round(top1_hits / len(cases) * 100, 1),
            "top3_recall": round(top3_hits / len(cases) * 100, 1),
            "typo_recall_at3": round(typo_hits / typo_total * 100, 1) if typo_total else 0.0,
            "ood_rejection_rate": round(ood_rejected / len(OOD_QUERIES) * 100, 1),
            "p50_latency_ms": round(statistics.median(lat_sorted), 2),
            "p95_latency_ms": round(lat_sorted[p95_idx], 2),
        }

    if save_json:
        out_path = os.path.join(os.path.dirname(__file__), "data", "benchmark_results.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)

    return summary


def format_report(summary: Dict[str, Any]) -> str:
    ds = summary["dataset"]
    lines = [
        f"TechAssist Retrieval Benchmark ({ds['total_faqs']} FAQs, {ds['total_variants']} variants, {ds['in_domain_queries']} in-domain + {ds['ood_queries']} OOD queries)",
        "-" * 92,
        f"{'Strategy':<25} {'Top-1 Acc':>10} {'Top-3 Rec':>10} {'Typo R@3':>10} {'OOD Rej':>10} {'p50 ms':>9} {'p95 ms':>9}",
        "-" * 92,
    ]
    for name, m in summary["strategies"].items():
        lines.append(
            f"{name:<25} {m['top1_accuracy']:>9.1f}% {m['top3_recall']:>9.1f}% "
            f"{m['typo_recall_at3']:>9.1f}% {m['ood_rejection_rate']:>9.1f}% "
            f"{m['p50_latency_ms']:>8.2f} {m['p95_latency_ms']:>8.2f}"
        )
    lines.append("-" * 92)
    return "\n".join(lines)


if __name__ == "__main__":
    results = run_benchmark(save_json=True)
    print(format_report(results))
