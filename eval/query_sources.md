# Evaluation Query Sources & Provenance

`eval/dataset.json` contains **280 labeled queries** (234 in-domain + 46 out-of-domain, including 34 tech-adjacent hard negatives), split deterministically into `train` (30%) and `test` (70%) per bucket (`seed=42`).

## Honest Provenance Note

These queries were **authored directly for TechAssist** in realistic community/forum style (symptoms, conversational phrasing, Hinglish, and typos typical of Reddit `r/techsupport`, Super User, and Stack Overflow posts) — **without copying `faqs.json` questions**.

They are **not** scraped dumps from Stack Exchange or third-party datasets, so no CC BY-SA text was copied verbatim. Future expansions that incorporate verbatim Stack Exchange / Super User posts (under **CC BY-SA 4.0**) must append each exact question URL, author attribution, and license note below:

| Query ID Range | Source Type | License | Reference |
| :--- | :--- | :--- | :--- |
| `001–280` (`eval/dataset.json`) | Original forum-style evaluation queries authored for this repo (non-paraphrase symptoms + hard-negative OOD) | MIT (repo license) | `eval/dataset.json` |
