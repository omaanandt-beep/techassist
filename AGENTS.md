# AGENTS.md — TechAssist Engineering Guidelines

- **Read-only host invariant:** Collectors (`collectors/`) and Blast Radius (`core/blast_radius.py`) must NEVER modify the host system, registry, services, or files.
- **Never execute scanned/generated commands:** Inspector, Paste-Guard, GitHub Action scanner, and Fix Script Generator only parse or emit text.
- **Fail-closed safety invariant:** Unparseable commands in `core/inspector.py` and `web/lib/inspector.ts` MUST return `CAUTION` or higher, never `SAFE`.
- **Single source of truth:** Shared inspector rules live in `rules/inspector_rules.json`; YAML rules in `rules/*.yaml` must pass `scripts/validate_rules.py`.
- **Honest metrics:** Every reported number must come from real runs stored in `eval/results.json` / `data/benchmark_results.json`. Never invent numbers, and always list misses and limitations explicitly.
- **No host fault injection:** VM fault injection scripts must only run inside an isolated VM or Windows Sandbox.
- **Document decisions:** Log meaningful architectural and trade-off decisions in `DECISIONS.md`.
