# Evaluation Separation & Methodology (`eval/README.md`)

TechAssist enforces a strict separation between **tuned suites** and **blind holdouts** so reported numbers stay honest:

1. **Tuned Training / Regression Suites (`tests/adversarial_commands.txt`):**
   - General evasions (85 commands)
   - White-box attacker evasions (20 commands)
   - `holdout_v1` incident commands (44 commands — originally evaluated blind at **`2/44 (4.5%)`**, preserved permanently as `inspector.holdout_v1_first_run` in `eval/results.json` before moving into the training corpus for v0.2.1 rule generalization).
2. **Blind Holdout v2 (`eval/holdout_v2.txt`, 52 commands):**
   - Written independently from public security references & incident patterns across cloud, DB, container, OS, network, identity, supply-chain, macOS, and Windows categories **without inspecting the inspector rules**.
   - **Never tune rules directly on `holdout_v2.txt`.** Any future fix moves that command into `tests/adversarial_commands.txt` and creates a new holdout.
3. **Benign False-Positive Corpus (`eval/benign_commands.txt`, 532 commands):**
   - Read-only, build, test, and routine CLI commands from official docs (`eval/benign_sources.md`).
   - Reported as false-positive rate per verdict tier (`SAFE`, `ADMIN`, `CAUTION`, `DANGEROUS`).
4. **Independent Retrieval Ablation (`eval/dataset.json`, 280 forum-style queries):**
   - Thresholds tuned strictly on `train` split; reported metrics & 95% bootstrap CIs computed strictly on held-out `test` split.
5. **Disposable Runner Fault Injection (`.github/workflows/fault-injection.yml`):**
   - Runs ONLY on ephemeral GitHub-hosted `windows-latest` runners via manual `workflow_dispatch`. Never runs on this host PC or on PRs from forks.
