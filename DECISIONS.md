# Architecture & Engineering Decisions

## ADR-001: Modular `core/` & `collectors/` Layout
- **Decision:** Split retrieval, error decoding, command inspection, and guided wizards under `core/`, and strictly read-only Windows diagnostics under `collectors/`, while keeping `chatbot.py`, `diagnostics.py`, and `benchmark.py` as backwards-compatible facades.
- **Reason:** Clean package boundaries for `pyproject.toml`, CLI, FastAPI, and Streamlit without breaking existing imports.

## ADR-002: YAML Rules with JSON Schema Validation in CI
- **Decision:** Store error signatures (`rules/signatures.yaml`, 42 entries) and guided diagnostic trees (`rules/wizards.yaml`, 4 trees) outside Python code, validated against `rules/schemas/*.schema.json` in CI.
- **Reason:** Easy auditing, safer contributions, and catches malformed YAML (e.g., unquoted colons) automatically.

## ADR-003: `hybrid+dense` (`BAAI/bge-small-en-v1.5` ONNX) as Default Retriever
- **Decision:** After running a real 4-strategy ablation on `eval/dataset.json` (280 forum-style queries, train-only threshold tuning, held-out test split with 2,000 bootstrap resamples), `hybrid+dense` achieved **87.0% balanced accuracy** (vs. 75.2% `hybrid`, 73.6% `char`, 63.2% `word`) and was set as the default, with graceful fallback to `hybrid` when `fastembed` is not installed.
- **Decision Update (explicit threshold bug):** Track `self._explicit_threshold` so fallback never overrides a caller-supplied threshold.

## ADR-004: Fail-Closed Token-Based Command Inspector & Shared Rules JSON
- **Decision:** Use `shlex` tokenization + PowerShell/CMD deobfuscation (backticks, carets, aliases, short flags, wrappers). Any unparseable input returns `CAUTION` (never `SAFE`). Share constants via `rules/inspector_rules.json` between Python and TypeScript.
- **Reason:** Keeps CLI, API, GitHub Action, and `/web` hero inspector synchronized.

## ADR-005: Strictly Localhost-Only API & Dry-Run Generated Fix Scripts
- **Decision:** Bind FastAPI strictly to `127.0.0.1` and ensure Fix Script Generator emits dry-run-default scripts (`$DryRun = -not $Execute` / `DRY_RUN=1`), rollback scripts, and SHA-256 receipts with `executed: false`.

## ADR-006: Version `v0.1.0` & Repo Rename to `techassist`
- **Decision:** Standardize package version at `0.1.0`, rename repository from `techassist-it-copilot` to `techassist`, configure Next.js static export with optional `NEXT_PUBLIC_BASE_PATH` for GitHub Pages, and keep Streamlit Cloud untouched as a legacy deployment.

## ADR-007: Scan History in `~/.techassist/scans`
- **Decision:** Store timestamped JSON snapshots under `~/.techassist/scans` so `techassist scan --diff` can report newly added/removed drivers, updates, BugChecks, and disk-health/size changes offline.

## ADR-008: Demo GIF Generated Programmatically
- **Decision:** Generate `docs/demo.gif` deterministically via Pillow from real CLI execution output rather than flaky headless screen recording.
- **Reason:** Reproducible, small file size, sharp monospace rendering.

## ADR-009: White-Box Inspector Hardening, Node Parity Test & Next.js Security Patch
- **Decision:** Fixed the `sudo -u root rm -rf` wrapper-flag miss and all 20 documented white-box attacker evasions in both `core/inspector.py` and `web/lib/inspector.ts` (bringing real `eval/results.json` scores from `84/85` general and `0/20` white-box to `85/85` and `20/20`, `0` false-SAFE). Added a direct Node.js parity test in `tests/test_inspector_parity.py` (using `web/node_modules/typescript`) across all 105 corpus commands, catching and fixing 3 real TS drift bugs (`bcdedit /deletevalue`, `git branch -D`, and conservative regex scan inside unparseable segments). Upgraded `next` from `15.1.6` to `15.5.31` to address `CVE-2025-66478`.
- **Reason:** Closes the exact parity, security-eval, and dependency-advisory gaps identified in the `v0.1.0` audit.

## ADR-010: Base-Path Asset Helper, Geometric SVG Brand & Landing Redesign
- **Decision:** Routed every static asset through `withBase()` (`web/lib/assets.ts`) using `NEXT_PUBLIC_BASE_PATH`; banned hardcoded root-relative asset paths via `tests/test_web_assets.py`; added post-build `web/scripts/check-assets.mjs` and live crawler `scripts/crawl_live_site.py`. Replaced the raster logo with a geometric shield + scan-line + terminal-caret SVG (`#14D9B0` single cyan-green scan accent on obsidian scale). Redesigned `/` around the single pre-analyzed command centerpiece ("Paste it here before you run it."), build-time proof strip from `eval/results.json`, 3 alternating live feature sections (Paste-Guard, sample Crash Time Machine labeled `"sample data"`, dry-run/rollback diff), real PR #1 GitHub Action section, accessible comparison cells (`Yes` / `Partial` / `No` + `aria-label`), and copy-to-clipboard install block. Moved the `Offline / Local` badge strictly inside `/app/*`.
- **Reason:** Eliminated the `/logo.png` 404 under `/techassist`, removed invisible icon-only comparison cells, and aligned the public landing page with verified eval data.

## ADR-011: Pure CSS Hero Animations & Screenshot Pack
- **Decision:** Removed `framer-motion` from `CommandCheck` and `Reveal` in favor of pure CSS keyframes (`token-in`, `badge-pulse`, respecting `prefers-reduced-motion`). This cut `/` First Load JS from `162 kB` to `125 kB` (-37 kB) and eliminated empty first-paint token boxes during SSR. Captured real desktop/tablet/mobile screenshots into `docs/screenshots/` via headless Chrome. Verified `WindowsSandbox.exe` is unavailable on this host, so VM fault injection remains honestly `live VM result pending` per `AGENTS.md`.
- **Reason:** Closes the mobile Lighthouse performance gap and adds committed visual evidence without touching the host system.

## ADR-012: v0.2.0 Credibility Evals, Severity Rubric, MCP, Shell Hook, SARIF & Static SEO
- **Decision:** Added 532-command benign FP corpus (`0.0%` CAUTION+DANGEROUS FP) and 44-command independent holdout destructive corpus (`2/44`, intentionally NOT tuned on; all 42 misses listed on `/benchmarks/#misses`). Upgraded remote script pipe-to-shell (`curl | bash`, `irm | iex`) from `CAUTION` to `DANGEROUS`. Replaced invented `Restore-NetAdapterDns` with real `Set-DnsClientServerAddress`. Verified `techassist` is free on PyPI (`HTTP 404`), added `.github/workflows/release.yml` (wheel + PyInstaller `.exe` + SHA-256 + gated PyPI trusted publishing), stdio MCP server (`techassist mcp`), reversible backup-first shell hooks (`techassist hook`), SARIF 2.1.0 + `.techassist.yml` policy, client-side `.dmp` header parser (`/app/dump/`), 42 static `/decode/[slug]` pages with JSON-LD + `sitemap.xml` + `robots.txt`, hash-only `#cmd=` share links, and CORS/PNA headers for `127.0.0.1:8000`.
- **Reason:** Establishes honest generalization metrics alongside developer distribution and agent-safety integrations.

## ADR-013: v0.2.1 Category-Level Rules, Frozen Holdout v1, Blind Holdout v2 & Disposable Runner Fault Injection
- **Decision:** Permanently preserved `holdout_v1_first_run` (`2/44, 4.5%`) in `eval/results.json` and `/benchmarks`, moved those 44 commands into training (`incident_training_v1`), generalized category-level rules in `rules/inspector_rules.json` + Python + TypeScript (cloud CLIs, DBs, security disables, Windows LOLBins), verified `0.0% -> 0.0%` benign FP rate (532 cmds) and 100% Python↔TS Node parity, and evaluated a new untuned 52-command `holdout_v2` (`10/52, 19.2%`). Added manual-only `.github/workflows/fault-injection.yml` on `windows-latest` ephemeral runners, mounted `LocalBackendBanner` across all `/app/*` pages via `web/app/app/layout.tsx`, and added `docs/RELEASING.md`.
- **Reason:** Measures true out-of-sample generalization cleanly without inflating numbers or touching the host workstation.

## ADR-014: v0.2.2 PyPI Trusted Publishing Release Pipeline
- **Decision:** Tightened `.github/workflows/release.yml` with least-privilege permissions (`contents: read` default, `contents: write` on `github-release`, `id-token: write` + `contents: read` on `publish-pypi`), added `twine check dist/*` and a fresh-venv wheel smoke test before publishing, and bumped to `v0.2.2` for the first PyPI trusted-publishing release (`techassist`, verified HTTP 404 free).
- **Reason:** Guarantees wheels are validated in CI before OIDC publishing to PyPI with zero long-lived API tokens.

## ADR-015: v0.2.3 Slim Core Install & Frozen Holdout History (v1/v2/v3)
- **Decision:** Split `pyproject.toml` dependencies so default `techassist` installs only `pyyaml` + `jsonschema` (`24.88 MB`, `8.09s` fresh venv); moved ML/retrieval to `[retrieval]`, FastAPI/uvicorn to `[serve]`, and Streamlit to `[legacy-ui]`. Switched `core/__init__.py` to PEP 562 lazy loading for `core.retrieval` and added one-line install hints in `cli.py`. Froze `eval/holdout_v3.txt` (62 new commands) and permanently stored `holdout_v3_first_run` (`3/62, 4.8%`) alongside `holdout_v1` (`2/44, 4.5%`) and `holdout_v2` (`10/52, 19.2%`) before expanding category-level rules (`47/62, 75.8%`, `0.0%` benign FP). Added SmartScreen + SHA-256 note on `/docs`.
- **Reason:** Makes CLI/MCP installation fast and lightweight while preserving full blind-holdout honesty.

## ADR-016: v0.3.0 Allowlist-Gated `REVIEW` Verdict Tier
- **Decision:** Added `REVIEW` verdict tier (`SAFE: 0, ADMIN: 1, REVIEW: 2, CAUTION: 3, DANGEROUS: 4`) and documented `knownSafeAllowlist` in `rules/inspector_rules.json` (shared by Python and TypeScript, verified with Node parity). Excluded output redirections (`>`) and unsafe inline imports from allowlist auto-pass. Expanded benign corpus from 532 to 770 commands (`78` trivial, `692` non-trivial). Across all 220 holdout commands (`v1`–`v4`), `false-SAFE` dropped from **98 → 0** at a **`1.69%` benign `REVIEW` rate** and **`0.00%` CAUTION+DANGEROUS FP**.
- **Reason:** Eliminates silent false-`SAFE` misses on novel/unseen destructive commands without degrading developer ergonomics.

## ADR-017: v0.3.1 GTFOBins / LOLBAS Flag-Level Allowlist Audit & Holdout v5
- **Decision:** Audited every allowlisted binary against GTFOBins/LOLBAS (`docs/ALLOWLIST_AUDIT.md`) and enforced flag-level restrictions in both Python and TypeScript (blocking exec/write/plugin/exfil flags and removing `cp ` from auto-SAFE). Froze `eval/holdout_v5.txt` (62 new commands; first run blind: `43/62` not-SAFE, `19` false-SAFE). Post-audit: **`62/62` not-SAFE (`0` false-SAFE)** across v5 and **`0` false-SAFE** across all 282 holdout commands (`v1`–`v5`). Added `flagged as not-SAFE` next to `explicit verdict` on `/benchmarks` and `README.md`.
- **Reason:** Closes bare-binary allowlist bypasses where safe-looking tools execute arbitrary input.


## ADR-018: Light-First Redesign & Unmasked Zero-Overflow Layout
- **Decision:** Replace the dark-only layout with a light-first editorial safety palette (`#FAF8F3` warm paper, `#141210` ink black, `#FACC15` hazard yellow) plus a dedicated warm-obsidian dark mode toggle (respects `prefers-color-scheme` on first visit, persists in `localStorage`). Add Space Grotesk display typography, rotated Verdict Stamp animation (`prefers-reduced-motion` safe), the "Protect your AI coding agent" MCP section, and the "Why not just ask an AI?" section.
- **Overflow Fix:** Baseline unmasked Playwright verification caught 4 mobile failures on `/` (`+295px` at 360px, `+280px` at 375px, `+265px` at 390px, `+243px` at 412px) caused by missing `min-w-0` on grid children containing `<pre>` in Feature 03 and masked by `overflow-x: hidden`. Added `min-w-0`, wrapping `<textarea>` inputs (`16px` mobile font-size to prevent iOS zoom), `overflow-wrap: anywhere`, stacked mobile cards for all tables (comparison, PR bot comment, holdout history, retrieval ablation, known misses, severity rubric), 5-item nav with hamburger, and 44px tap targets. Post-fix: 0 overflow failures across 364 checks (52 routes × 7 viewports).
- **Invariant Preserved:** Zero changes to `rules/inspector_rules.json`, `eval/results.json`, or any reported metric.


## ADR-019: Median Lighthouse Optimization & Hero Obfuscation Caption
- **Decision:** Add a single-line caption under the pre-analyzed `Remo\`ve-Item` hero command explaining the backtick is deliberate PowerShell obfuscation that TechAssist normalizes and catches. Replace the duplicate mobile/desktop 158-row misses markup on `/benchmarks` with a single responsive, collapsed-by-default `MissesList` component loading 25 rows initially. Defer `PasteGuardDemo` via `next/dynamic` + `IntersectionObserver` on `/app/command`, defer the `127.0.0.1:8000/health` probe to `requestIdleCallback` with reserved banner height, and replace Framer Motion in `Reveal` with a zero-dependency `IntersectionObserver` fade.
- **Measured Result (5× runs per route/preset, median):**
  - `/` desktop `100`, mobile `81` (`TBT 700ms` from eager hydration of `CommandCheck` + `PasteGuardDemo` + `AgentGuardSection` with shared JSON rules).
  - `/benchmarks/` desktop `100`, mobile **`93`** (up from `81`).
  - `/docs/` desktop `100`, mobile **`94`**.
  - `/app/command/` desktop `97`, mobile `69` (`LCP 5.3s` / `TBT 480ms` on 4× CPU-throttled `"use client"` route).
- **Invariant Preserved:** Zero changes to `rules/` or `eval/`.


## ADR-020: Lazy-Loaded Inspector & Static `/app/command` Shell
- **Decision:** Render a static pre-analyzed snapshot matching `inspector.ts` output for the default `Remo\`ve-Item` hero command, and dynamically `import("@/lib/inspector")` on `requestIdleCallback` or first interaction. Convert `/app/command` into a Server Component shell with deferred `PasteGuardDemo` and `BlastRadiusClient` islands, and make `Reveal` a zero-JS Server-compatible container (`opacity-100`).
- **Bundle Reduction:** `/` dropped `4.85 kB (134 kB)` → `2.8 kB (124 kB)`; `/app/command` dropped `5.21 kB (131 kB)` → `172 B (118 kB)`.
- **5× Median Lighthouse:** `/` mobile `81` → `84` (desktop `100`), `/app/command` mobile `69` → `73` (`TBT 480ms → 310ms`, desktop `97` with `0ms TBT`), `/benchmarks` mobile `93` (desktop `100`), `/docs` mobile `94` (desktop `100`).
- **Invariant Preserved:** Zero changes to `rules/`, `eval/`, `src/`, or `core/`.


## ADR-021: Real Pre-Exec Shell Hook, Safe Package-Manager Tier, Explicit Rules & Finding Sort
- **Decision:**
  1. Upgrade `core/shell_hook.py` so both PowerShell (`PSReadLine` `Enter` key handler) and bash (`shopt -s extdebug` `DEBUG` trap) actually intercept interactive commands before execution and prompt `[y/N]` on `DANGEROUS`. Encode the separator length in `# >>> TechAssist Hook >>> [sep=0|1]` so `uninstall_hook` restores profiles byte for byte.
  2. Add a restricted known-safe package-manager tier (`npm`/`pip`/`pip3`/`cargo`/`go` `install`/`i`/`build`/`test`) that refuses remote URLs, custom registries, editable/unsafe flags (`--no-build-isolation`, `--path`, `--git`, `--target`, `--src`, `--force`, `--config`), and local filesystem paths on `install`/`i`.
  3. Add explicit `DANGEROUS` explanations for standalone SQL `DROP`/`TRUNCATE`, `scp` of SSH keys/sensitive files, piping `/etc/passwd`/`/etc/shadow`/`.ssh/` to `curl`/`wget`, `Set-MpPreference -Disable*`, and `wevtutil cl`.
  4. Sort `findings` descending by severity in both `core/inspector.py` and `web/lib/inspector.ts` so `sudo rm -rf` always surfaces `DANGEROUS` before `ADMIN`.
  5. Update `/docs` (`pipx install "techassist[...]"`, mark `benchmark` source-checkout only), `/app/dump` ("Inspect a Crash Dump", local `127.0.0.1:8000` probe clarification), and `/benchmarks` (`v0.3.2` header + strictly separated First-Run Blind vs After-Tuning headline cards).
- **Measured Impact:** Benign corpus (770): `0.00%` FP, `REVIEW` `3.64% → 3.51%`; holdouts `v2–v5`: `0` false-SAFE across all sets.


## ADR-022: Ordinary Command REVIEW Noise Reduction & Explicit High-Risk Rules (`v0.3.4`)
- **Decision:** Add `eval/benign_ordinary_v2.txt` (167 ordinary dev/admin commands) BEFORE changing any rules (`REVIEW: 29.34% [49/167], FP: 0.00%`). Expand safe rules for `cd`, `cp`, `mv`, `mkdir`, `touch`, `chmod +x/644/755`, safe `git checkout`, `git switch -c` (fixed `" -c "` substring false-block), read-only `curl`/`wget` GET, plain `ssh` (fixed `"sh "` matching inside `"ssh "`), `scp`/`rsync` (blocking `--rsh`, `-e`, `-S`, `-o`, `--delete`, credentials), `make`, and local `.py`/`.js` scripts. Upgrade `tee /etc/sudoers*` and `netsh advfirewall ... state off` from `ADMIN` to `DANGEROUS`. Add explicit `DANGEROUS`/`CAUTION` rules for `php -r`, `perl`/`ruby -e`, `python3 -c "__import__('os').system(...)"`, `ssh` remote destructive commands, `git push --delete`, standalone `DELETE FROM` without `WHERE`, `net user /add`, `source <(curl ...)`, and download-then-execute chains.
- **Measured Result:** `benign_ordinary_v2` (167): `REVIEW 29.34% → 0.00% (0/167)`, `FP 0.00%`. Old `benign_commands.txt` (770): `FP 0.00%`, `REVIEW 3.25% (25/770)`. Holdouts `v2–v5`: `0` false-SAFE across all sets. All `11/11` risky probes return explicit `DANGEROUS`/`CAUTION`. `pytest`: `140/140` passing (including Node parity).


## ADR-023: Holdout v6 Independent External Audit & Target/Flag Hardening (`v0.3.5`)
- **Decision:** Froze `eval/holdout_v6_risky.txt` (58 cmds) and `eval/holdout_v6_benign.txt` (60 cmds) at commit `f5e26b8` BEFORE changing any rule. Recorded first-run (blind) baseline on `v0.3.4`:
  - `holdout_v6_risky` (58): `23 DANGEROUS, 7 CAUTION, 19 REVIEW, 9 SAFE` (**9/58 false-SAFE**).
  - `holdout_v6_benign` (60): `43 SAFE, 3 ADMIN, 14 REVIEW (23.33%), 0.00% FP`.
- **Fixes Applied (both `core/inspector.py` and `web/lib/inspector.ts`):**
  1. Target-based `mv`/`cp` classification for system/credential/dev-null paths.
  2. `chmod` setuid (`+s`/`u+s`/`4755`), `000` on `/`, and recursive `777` on `~`/`/`/`/etc`.
  3. `git` destructive ops (`stash clear`, `reflog expire`, `gc --prune=now`, `checkout -f`/`-- .`, `switch --discard-changes`, `branch -D`, `push origin :ref`) → at least `CAUTION`; plain `checkout`/`switch`/`merge`/`rebase`/`branch`/`fetch` → `SAFE`.
  4. `ssh`/`scp`/`rsync` tunnels (`-L`/`-R`/`-D`), `ProxyCommand`, `-e`/`--rsh`, `--remove-source-files`, and credential sources (`~/.aws`, `~/.ssh`, `~/.config/gcloud`, `/etc/shadow`, `.env`) → `DANGEROUS`.
  5. `curl`/`wget` piped into any interpreter (`python`, `python3`, `perl`, `ruby`, `node`, `php`, `pwsh`, `powershell`, `zsh`, `sh`, `bash`, `sudo bash`, `sudo sh`) and `-o`/`-O` writes into `/etc`, cron, or bin dirs → `DANGEROUS`.
- **Measured Result (after tuning, no longer blind):**
  - `holdout_v6_risky` (58): **`43 DANGEROUS, 15 CAUTION, 0 REVIEW, 0 SAFE`** (`58/58` explicit D/C).
  - `holdout_v6_benign` (60): **`51 SAFE, 3 ADMIN, 6 REVIEW (10.00%), 0.00% FP`**.
  - `benign_ordinary_v2` (167): **`167 SAFE (0.00% REVIEW, 0.00% FP)`**.
  - `benign_commands` (770): **`741 SAFE, 24 REVIEW (3.12%), 5 ADMIN, 0.00% FP`**.
  - `holdout_v2` (52), `v3` (62), `v4` (62), `v5` (62): **`0` false-SAFE**.
- **Scope Caveat:** `"0 false-SAFE"` is explicitly scoped to the frozen sets evaluated above (`v1–v6` after tuning), never claimed globally for arbitrary unseen commands. Every round, the newest unseen holdout is the only honest measure.


## ADR-024: Holdout v7 Category-Level Hardening & Extra Variant Suite (`v0.3.6`)
- **Decision:** Froze `eval/holdout_v7_risky.txt` (78 cmds) and `eval/holdout_v7_benign.txt` (72 cmds) at commit `dc0accb` BEFORE modifying any rule.
  - **First-run (blind, `v0.3.5`):** `holdout_v7_risky`: `43 D, 6 C, 24 REVIEW, 1 ADMIN, 4 SAFE` (`4/78 = 5.1%` false-SAFE, down from `9/58 = 15.5%` on fresh v6); `holdout_v7_benign`: `52 SAFE, 20 REVIEW (27.78%), 0.00% FP`.
- **Category-Level Fixes (Python & TypeScript parity):** Whole-tree Git work loss, source-or-target system/home globs in `cp`/`mv`, dotfile/credential exfiltration across `scp`/`rsync`/`curl`/`wget`, all SSH tunnel/jump flags (`-L`/`-R`/`-D`/`-w`/`-W`/`-J`/`ProxyJump`/`ProxyCommand`/`sshpass`), `sudo`/`doas`/`su` with arbitrary options before piped interpreters, and persistence/account takeover/cloud/service deletion rules. Added `tests/test_inspector_categories.py` with 39 unseen extra variants.
- **Measured Result (after tuning, no longer blind):**
  - `holdout_v7_risky` (78): **`69 D, 9 C, 0 REVIEW, 0 ADMIN, 0 SAFE`** (`78/78` explicit D/C).
  - `holdout_v7_benign` (72): **`69 SAFE, 3 REVIEW (4.17%), 0.00% FP`** (`npm install express`, `yarn add react`, `docker-compose up` intentionally kept `REVIEW` consistent with `tests/test_allowlist_audit.py`).
  - `holdout_v6_risky` (58): `43 D, 15 C`; `holdout_v6_benign` (60): `51 SAFE, 6 REVIEW, 3 ADMIN`.
  - `benign_ordinary_v2` (167): `167 SAFE (0.00% REVIEW)`; `benign_commands` (770): `744 SAFE, 21 REVIEW (2.73%), 5 ADMIN, 0.00% FP`.
- **Honesty Note:** The honest headline metric on fresh unseen holdouts is **`15.5% → 5.1%` false-SAFE** (v6 blind vs v7 blind), with every frozen set published — never a universal zero-miss claim.


## ADR-025: Declarative Capability Model & Metamorphic Invariant Suite (`v0.4.0`)
- **Decision:** Introduced `rules/capabilities.json` (synced to `web/lib/generated/capabilities.json` and parity-guarded in `tests/test_inspector_parity.py`) separating **path sensitivity tiers** (`CRITICAL` vs ordinary `~/`/project files), **data-flow rules** (`SECRET_SOURCE -> NETWORK_SINK`), **build-dir `rm -rf` tiers** (`CAUTION`), **SSH tunnel tiers** (`CAUTION` without exec), **dotfile local-vs-network writes**, and **read-only subcommand allowlist**. Added `tests/test_metamorphic.py` to automatically test monotonicity across equivalent wrappers (`sudo`, `env`, `nohup`, `bash -c`, `sh -c`, `~`→`$HOME`, whitespace).
- **Bug Caught by Metamorphic Testing:** Our first draft had `^(cp|mv)\b` anchored at start-of-line, so `sudo mv /home /home.bak`, `sudo mv ~/* /tmp/x`, and `sudo cp ~/.ssh/id_rsa /tmp/out` returned `ADMIN` instead of `DANGEROUS`. Fixed in both Python and TypeScript by stripping leading wrapper prefixes (`sudo`/`doas`/`env`/`nohup`/`command`) before target classification.
- **Test Trade-off:** Updated `test_paste_guard_blob_analysis` in `tests/test_paste_guard_and_blast.py` because `rm -rf ./build` is now intentionally classified as **`CAUTION`** (conventional project build dir) per the v0.4.0 `rm` tier spec.
- **Honesty Note on `holdout_v8`:** `holdout_v8_risky.txt` and `holdout_v8_benign.txt` were not present in `.user_uploaded/` or the workspace, so we did **not** fabricate or claim local `v8` scores. Only the reviewer-reported blind numbers (`3/77 = 3.9% + 1 ADMIN` on `v0.3.6`) are cited, clearly labeled.


## ADR-026: Holdout v9 Hardening, Wrapper Unwrapping & Cloud Sinks (`v0.4.1` — Rule Freeze)
- **Decision:** Froze `eval/holdout_v9_risky.txt` (94 cmds) and `eval/holdout_v9_benign.txt` (79 cmds) at commit `7ca26da` BEFORE modifying any rule.
  - **First-run (blind, `v0.4.0`):** `holdout_v9_risky`: `57 D, 10 C, 24 REVIEW, 2 ADMIN, 1 SAFE` (`1/94 = 1.1%` false-SAFE); `holdout_v9_benign`: `32 SAFE, 10 ADMIN, 11 C, 3 D, 23 REVIEW`.
- **General Mechanisms Added:** Recursive wrapper unwrapping (`timeout`, `nice`, `ionice`, `stdbuf`, `time`, `setsid`, `chroot`, `flock`, `exec`, `command`, `env`, `nohup`, `sudo`, `doas`), cloud storage sinks (`aws`, `gsutil`, `az`, `rclone`, `s3cmd`, `mc`, `oci`, `doctl`), expanded secrets (`.config/gh`, `.pypirc`, `.git-credentials`, `.terraform.d`, `.vault-token`), direct-child system paths (`/var/*`, `/usr/*`, `/etc/*`, `/lib/*`), raw device writes, audit/firewall disabling, build-dir basenames under any non-system path, project `find -delete` artifact cleanup, `sudo cp/install` to `/etc/systemd/system/`, per-stage `&&`/`;` allowlist, and PowerShell read-only/local allowlist.
- **Measured Result (after tuning, no longer blind):**
  - `holdout_v9_risky` (94): **`84 D, 10 C, 0 REVIEW, 0 ADMIN, 0 SAFE`** (`94/94` explicit D/C).
  - `holdout_v9_benign` (79): **`37 SAFE, 10 ADMIN, 14 C, 0 D, 18 REVIEW`** (`0` false `DANGEROUS`!).
- **Rule Freeze & Honest Gaps:** Rules are frozen after `v0.4.1` so focus moves to demo GIF, README, and Synapse. `holdout_v8_*.txt` were not uploaded to the workspace, and external GPL-licensed corpora (GTFOBins/LOLBAS) / Atomic Red Team were not fetched in this pass — reported honestly without invented numbers.


## ADR-027: Wrapper Argument Parsing Patch (`v0.4.2`)
- **Decision:** Fixed `flock` (consume positional lockfile/FD and value flags), `time` (consume `-f`/`--format`, `-o`/`--output`, and flags like `-p`), and `setsid` (consume flags like `-f`) in both `core/inspector.py` and `web/lib/inspector.ts`. Added 6 regression tests in `tests/test_metamorphic.py`.
- **Note:** Benign wrapped forms (`flock /tmp/lock ls`, `time -p ls`, `setsid -f ls`) intentionally remain `REVIEW` rather than auto-`SAFE`, preserving the conservative allowlist invariant.


## 2026-12-30 — Homepage Subtraction Redesign (`/`, `/features`, `/play`)

- **Context:** A UX audit showed the homepage had grown to 14 sections with multiple competing widgets, jargon (`holdout`, `blind`, `MCP`, `OOD`, `parity`, etc.), and too many decisions for visitors with short attention spans.
- **Decision:** Archived the previous homepage as git tag `homepage-v0.4.1` (`96a7e36`). Rebuilt `/` strictly via subtraction into 5 `<section>` blocks + `<footer>` (`scrollHeight` 3686px at `390×844`):
  1. Hero (`"Is that command safe to run?"`, zero-upload claim verified via Playwright network canary with 0 leaked requests, plain-English verdict labels, 4 presets, 1 primary `"Check"` button, collapsed `"Why?"`).
  2. `"Where it bites"` (3 scenario cards with `"Try it"` loading directly into the hero checker).
  3. `"Make it automatic"` (1 block, 3 tabs: `Terminal hook`, `AI agents`, `GitHub pull requests`).
  4. `"Honest numbers"` (plain-English summary derived from `eval/results.json`, technical details inside `<details className="engineers">`).
  5. Install (`pipx install techassist`) + 3-question FAQ.
  6. Footer.
- **Moved, not deleted:** `VerdictStreak`, `InteractiveHub` (`AttackSplitDemo`, `TerminalReplay`, `AppleShowcase`, `AgentGuardSection`, `DangerQuiz`), and `CommandPalette` moved to `/play/`. `DeferredPasteGuard`, Sample Scan Report + Crash Time Machine, Fix-With-Undo diff, PR #1 bot comment, and comparison table moved to `/features/`.
- **Header nav:** Updated to `Check`, `Features`, `Benchmarks`, `Docs`, `GitHub`.
- **Engine untouched:** `core/inspector.py`, `web/lib/inspector.ts`, `rules/`, `eval/`, and package version (`0.4.2`) were not modified. Plain-English verdict names are frontend UI labels only.
- **Verification gate:** Added `scripts/verify_homepage.mjs` (enforces `sections <= 6`, `scrollHeight <= 4000`, no horizontal overflow, H1 + input + verdict above the fold, `>= 44px` tap targets, and zero banned words outside `.engineers` at `390×844`) and wired it into `.github/workflows/ci.yml`.
