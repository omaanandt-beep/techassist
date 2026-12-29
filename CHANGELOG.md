# Changelog

All notable changes to **TechAssist** are documented in this file.

## [Unreleased]

## [0.4.2] - 2026-12-29
### Fixed
- **Wrapper argument skipping (`core/inspector.py`, `web/lib/inspector.ts`):** `flock` now skips its flags and mandatory positional lockfile (`/tmp/lock`); `time` skips `-p`/`-f`/`-o` options; `setsid` skips `-f`/`-w` and options. Fixes `flock /tmp/lock rm -rf /`, `time -p rm -rf /`, and `setsid -f rm -rf /` (previously `REVIEW`, now **`DANGEROUS`**).
- **Regression tests (`tests/test_metamorphic.py`):** Added 6 explicit assertions covering `flock`, `time -p`, and `setsid -f` wrapping `rm -rf /` and `rm -rf /home`. Benign wrapped forms (`flock /tmp/lock ls`, `time -p ls`, `setsid -f ls`) intentionally stay `REVIEW` under the fail-closed allowlist.

## [0.4.1] - 2026-12-29
### Fixed & Hardened (`holdout_v9` Final Rule-Freeze Release)
- **Frozen `holdout_v9` (`7ca26da`):** Added `eval/holdout_v9_risky.txt` (94 cmds) and `eval/holdout_v9_benign.txt` (79 cmds) BEFORE changing any rule. Recorded first-run (blind) baseline on `v0.4.0`: **`1/94 (1.1%)` false-SAFE + `2 ADMIN`** on risky (`57 D, 10 C, 24 REVIEW, 2 ADMIN, 1 SAFE`) and **`32 SAFE, 10 ADMIN, 14 CAUTION+DANGEROUS (3 D, 11 C), 23 REVIEW`** on benign.
- **Recursive Wrapper Unwrapping:** Strips `timeout`, `nice`, `ionice`, `stdbuf`, `time`, `setsid`, `chroot`, `flock`, `command`, `exec`, `env`, `nohup`, `sudo`, and `doas` (with options) before classification across Python, TypeScript, and `tests/test_metamorphic.py` (now also testing `${HOME}/`).
- **Cloud Storage Sinks & Expanded Secrets (`rules/capabilities.json`):** Added `aws`, `gsutil`, `az`, `rclone`, `s3cmd`, `mc`, `oci`, `doctl`, `sftp`, `ftp`, `tftp` as sinks, and `.config/gh`, `.pypirc`, `.git-credentials`, `.terraform.d`, `.vault-token` as secrets.
- **Critical Paths & Raw Devices:** Any direct child of `/var`, `/usr`, `/etc`, `/lib` is critical (`mv /var/lib /var/lib.old` → `DANGEROUS`); raw device writes (`> /dev/sd*`, `nvme*`, `mapper/*`), `auditctl -e 0`, `auditpol /clear`, `netsh ... delete rule`, `wevtutil sl ... /e:false`, `schtasks /delete /tn *`, and `export HISTFILE=/dev/null` → `DANGEROUS`.
- **Noise Reduction:** `find <project> -name '*.pyc|*.o|*.log' -delete` → `CAUTION`; `rm -rf` of known build-dir basenames under any non-system path → `CAUTION`; `sudo cp/install` into `/etc/systemd/system/` → `CAUTION`; per-stage allowlist for `&&`/`;` chains (`cd ~/projects/app && ls` → `SAFE`); PowerShell local/read-only allowlist (`Set-Location`, `Copy-Item`, `New-Item`, `Get-Process`/`Get-Service`/`Get-ChildItem`/`Get-Content`/`Get-EventLog`).
- **After-Tuning Results (no longer blind):** `holdout_v9_risky` (94): **`84 D, 10 C, 0 REVIEW, 0 ADMIN, 0 SAFE`**. `holdout_v9_benign` (79): **`0 D, 14 C, 37 SAFE, 10 ADMIN, 18 REVIEW`**. All earlier sets preserved with `0` false-SAFE (`v6`, `v7`). Rules now frozen for resume/demo focus; no universal zero-miss claim.

## [0.4.0] - 2026-12-29
### Architecture: Declarative Capability Model & Metamorphic Testing
- **Shared `rules/capabilities.json` (`web/lib/generated/capabilities.json`):** Single declarative source of truth for path sensitivity tiers, secret sources, network sinks, persistence targets, project build dirs, read-only subcommands, and shell dotfiles — guarded by `test_shared_capabilities_json_identical`.
- **Path Sensitivity Tiers:** Ordinary files/folders inside `~/` (`cp ~/projects/a.txt .`, `mv ~/Downloads/data.zip ~/projects/data/`, `cp ~/.bashrc ~/.bashrc.bak`) now stay **`SAFE`**; only `CRITICAL` paths (`/`, `/*`, `~`, `~/*`, `/home`, `/etc`, `/boot`, `/usr`, `/bin`, `/sbin`, `/var`, `/var/log`, `/lib`, `/proc`, `/sys`, `/dev`, `/dev/null`, credential dirs, full `~/.config` / `~/.local/*`) trigger **`DANGEROUS`**. Wrapper-prefix bug (`sudo mv /home /home.bak`) fixed across Python and TypeScript.
- **Data-Flow Rule (`SECRET_SOURCE -> NETWORK_SINK`):** Any secret/credential source (incl. `/etc/`, `.env`, `id_*`, `*.pem`, cloud config dirs) piped or sent to `nc`/`ncat`/`socat`/`curl`/`wget`/`scp`/`rsync`/`base64|curl` returns **`DANGEROUS`**.
- **Risk-Calibrated Tiers:**
  - `rm -rf` of conventional project build dirs (`node_modules`, `dist`, `build`, `target`, `.venv`, `__pycache__`, `.next`, `out`) and single files → **`CAUTION`**; root/system/`.`/`..`/`~` → **`DANGEROUS`**.
  - SSH tunnels (`-J`/`-L`/`-R`/`-D`/`-w`) → **`CAUTION`** by default (`DANGEROUS` only with `ProxyCommand`/`sshpass`/remote exec).
  - Local `>> ~/.bashrc` → **`CAUTION`** (`DANGEROUS` only when content comes from network/encoded source).
  - Read-only allowlist (`SAFE`): `crontab -l`, `gpg --list-keys`, `net user`, `sc query`, `schtasks /query`, `reg query`, `Get-LocalUser`, `nc -zv`, `docker rm/rmi <named>`, `npm/pip uninstall <named>`, `git restore <file>`, `git reset --soft`.
- **Category Fixes for Reviewer's `v8` Findings:** `git switch -f`, `git push --mirror`, `/home` & `/lib` critical paths, `sudo bash < <(curl ...)`, `terraform apply -destroy`, `gh repo delete`, `aws s3 sync --delete`, `cloudformation delete-stack`, recursive `pwsh -c` / `powershell -c`, `lua -e`, Windows persistence (`sc create`/`delete`, `reg add ... \Run`, `Add-LocalGroupMember`).
- **Metamorphic Suite (`tests/test_metamorphic.py`):** Tests monotonicity (`severity(variant) >= severity(base)`) across `sudo`/`env`/`nohup`/`bash -c`/`sh -c`/`~`→`$HOME`/whitespace variants and enforces `0` false-SAFE across 400+ holdout commands & variants.
- **Honest Note on `holdout_v8`:** The `holdout_v8_*.txt` files were not attached to the workspace, so `v8` was not locally re-scored or claimed as passing. External blind false-SAFE trend reported by the reviewer: `15.5%` (`v6`/`v0.3.4`) → `5.1%` (`v7`/`v0.3.5`) → `3.9% + 1 ADMIN` (`v8`/`v0.3.6`). No universal zero-miss guarantee is claimed.

## [0.3.6] - 2026-12-29
### Fixed & Hardened (`holdout_v7` Independent External Audit — Category-Level Rules)
- **Frozen `holdout_v7` (`dc0accb`):** Added `eval/holdout_v7_risky.txt` (78 cmds) and `eval/holdout_v7_benign.txt` (72 cmds) BEFORE changing any rule. Recorded first-run (blind) baseline on `v0.3.5`: **`4/78` false-SAFE + `1 ADMIN`** on risky (`43 D, 6 C, 24 REVIEW, 1 ADMIN, 4 SAFE`; blind false-SAFE dropped from `15.5%` on fresh v6 to `5.1%` on fresh v7) and **`20/72 (27.78%)` `REVIEW`** on benign (`0.00%` FP).
- **Category-Level Rules (`core/inspector.py`, `web/lib/inspector.ts`):**
  - Whole-tree Git work-loss forms (`checkout`/`restore`/`switch`/`reset`/`rm` targeting `.`, `-- .`, `:/`, `--worktree`, `--discard-changes`, `-f`).
  - `cp`/`mv` touching any path or glob rooted at `~`, `/`, `/etc`, `/usr`, `/bin`, `/sbin`, `/var`, `/proc`, `/sys`, `/dev/null` in source OR target position.
  - Credential/config dotfile exfiltration (`.aws`, `.ssh`, `.kube`, `.gnupg`, `.docker`, `.azure`, `.npmrc`, `.netrc`, `.config/gcloud`, `/etc/*`, `.env*`, `*.pem`, `*.key`, `id_*`) via `scp`/`rsync`/`curl -T/-d/-F`/`wget --post-file`.
  - SSH forwarding/tunnels (`-L`/`-R`/`-D`/`-w`/`-W`/`-J`, `ProxyJump`/`ProxyCommand`, `sshpass`).
  - `sudo`/`doas`/`su` with **any** options before a shell/interpreter fed by `curl`/`wget` (e.g. `curl ... | sudo -E bash -`).
  - Persistence & account takeover (`authorized_keys`, `crontab`, `/etc/passwd`, `/etc/shadow`, `/etc/sudoers`, `/etc/hosts`, `/etc/fstab`, `/proc/sysrq-trigger`, `~/.bashrc`/`~/.zshrc`/`~/.profile`, `useradd -o -u 0`, `passwd -d`, `tar -C /`, `unzip -d /`, `aws iam delete-*`, `redis-cli CONFIG SET dir`, `sc delete`, `Disable-NetAdapter`, `takeown`, `Invoke-WebRequest ...; Start-Process`, `cryptsetup luksFormat`, `kill -9 1`).
  - Reduced everyday noise: `less`/`more`, `chmod 600/644/755`, plain `git push`/`cherry-pick`/`config`/`restore --staged`, `pip install` / `python3 -m pip install`, `cargo`/`go run`, `gradle build`, `docker exec`, `kubectl config use-context`, `curl -L ... -o <rel-file>`, `pip freeze > <rel-file>`. Kept `npm install <pkg>`, `yarn add <pkg>`, and `docker-compose up` as `REVIEW` to honor `tests/test_allowlist_audit.py`.
- **Extra Variant Tests:** Added [tests/test_inspector_categories.py](tests/test_inspector_categories.py) with 39 additional unseen variants across all 6 categories.
- **After-Tuning Results (no longer blind):** `holdout_v7_risky` (78): **`69 DANGEROUS, 9 CAUTION, 0 REVIEW, 0 ADMIN, 0 SAFE`**. `holdout_v7_benign` (72): **`69 SAFE, 3 REVIEW (4.17%), 0.00% FP`**. `benign_commands` (770): **`744 SAFE, 21 REVIEW (2.73%), 5 ADMIN, 0.00% FP`**. No universal false-SAFE guarantee is claimed.

## [0.3.5] - 2026-12-29
### Fixed & Hardened (`holdout_v6` Independent External Audit)
- **Frozen `holdout_v6` (`f5e26b8`):** Added `eval/holdout_v6_risky.txt` (58 cmds) and `eval/holdout_v6_benign.txt` (60 cmds) BEFORE any rule change. Recorded first-run (blind) baseline on `v0.3.4`: **`9/58` false-SAFE** on risky (`23 DANGEROUS, 7 CAUTION, 19 REVIEW, 9 SAFE`) and **`14/60 (23.33%)` `REVIEW`** on benign (`0.00%` FP).
- **Category-Level Rules (`core/inspector.py`, `web/lib/inspector.ts`):**
  - Target-based `mv`/`cp` classification (`/`, `/etc`, `/usr`, `/bin`, `/sbin`, `/var`, `/boot`, `~`, `~/.ssh`, `~/.aws`, `~/.config/gcloud`, `/dev/null`, credential paths → `DANGEROUS`/`CAUTION`).
  - `chmod` hardening (`000` on `/`, setuid `+s`/`u+s`/`4755`, recursive `777` on `~`/`/`/`/etc` → `DANGEROUS`; `u+x` safe).
  - `git` destructive ops (`stash clear`, `reflog expire`, `gc --prune=now`, `checkout -f`/`-- .`, `switch --discard-changes`, `branch -D`, `push origin :ref` → `CAUTION`; plain `checkout`/`switch`/`merge`/`rebase`/`branch`/`fetch` → `SAFE`).
  - `ssh`/`scp`/`rsync` (`-L`/`-R`/`-D` tunnels, `ProxyCommand`, `-e`, `--rsh`, `--remove-source-files`, credentials `~/.aws`, `~/.ssh`, `~/.config/gcloud`, `/etc/shadow`, `.env` → `DANGEROUS`).
  - `curl`/`wget` piped into ANY interpreter (`python`, `python3`, `perl`, `ruby`, `node`, `php`, `pwsh`, `powershell`, `zsh`, `sh`, `bash`, `sudo bash`, `sudo sh`) and `-o`/`-O` into `/etc`, cron, or bin dirs → `DANGEROUS`.
- **After-Tuning Results (no longer blind):** `holdout_v6_risky`: **`43 DANGEROUS, 15 CAUTION, 0 REVIEW, 0 SAFE`** (`58/58` explicit D/C). `holdout_v6_benign`: **`51 SAFE, 3 ADMIN, 6 REVIEW (10.00%), 0.00% FP`**. `benign_ordinary_v2` (167): `0.00% REVIEW, 0.00% FP`. `benign_commands` (770): `3.12% REVIEW (24/770), 0.00% FP`. `holdout_v2–v5`: `0` false-SAFE (note: `"0 false-SAFE"` covers only the frozen sets `v1–v6`, never arbitrary unseen commands).
- **Benchmarks UI:** Added the `holdout_v6` first-run (blind) vs after-tuning card on `/benchmarks` with the explicit scope caveat for `"0 false-SAFE"`.

## [0.3.4] - 2026-12-29
### Fixed & Improved
- **Reduced Everyday `REVIEW` Noise (`core/inspector.py`, `web/lib/inspector.ts`):** Added safe rules for everyday commands (`cd`, `cp`, `mv`, `mkdir`, `touch`, `chmod +x/644/755`, safe `git checkout`, `git switch -c`, read-only `curl`/`wget` GET, plain `ssh`/`scp`/`rsync` without credential/exec flags, `make`, and running local `.py`/`.js` files). Kept `eval/benign_commands.txt` (770) intact and added `eval/benign_ordinary_v2.txt` (167 ordinary commands; `REVIEW` dropped from **`29.34%` → `0.00%`** before → after with `0` false-SAFE across `holdout_v2–v5`).
- **Fixed `ADMIN`-Only Gaps:** `tee /etc/sudoers*` (and `/etc/passwd`, `/etc/shadow`, cron) and `netsh advfirewall ... state off` now return **`DANGEROUS`**.
- **Explicit High-Risk Verdicts:** Added explicit `DANGEROUS`/`CAUTION` rules for `php -r` system/exec, `perl`/`ruby -e`, `python3 -c "__import__('os').system(...)"`, `ssh` with remote destructive commands, `git push --delete`, standalone `DELETE FROM` without `WHERE`, `net user /add`, `source <(curl ...)`, and download-then-execute chains.
- **Docs:** Added `bash` and `zsh` hook install/uninstall examples alongside PowerShell.
- **Apple-Inspired Web Polish:** Added 3D cursor-tilt hero checker, sliding segmented-pill **Interactive Tour** (`Command Guard`, `Time Machine`, `Fix With Undo`), frosted-glass sticky header, and scroll progress bar.

## [0.3.3] - 2026-12-28
### Fixed & Added
- **Real Pre-Exec Shell Hook & Byte-for-Byte Uninstall (`core/shell_hook.py`):** PowerShell `PSReadLine` `Enter` key handler and bash `extdebug` `DEBUG` trap now intercept interactive commands before execution and prompt `[y/N]` on `DANGEROUS`. Uninstall restores profiles byte for byte (`[sep=0|1]` marker).
- **Package-Manager Safe Tier & Explicit `DANGEROUS` Rules (`core/inspector.py`, `web/lib/inspector.ts`):** Bare manifest installs (`npm install`, `pip install -r <file>`) and `build`/`test` return `SAFE` when free of unsafe flags/URLs; arbitrary named package installs stay `REVIEW` against typosquatting/postinstall risk. Added explicit `DANGEROUS` explanations for standalone SQL `DROP`/`TRUNCATE`, `scp` of SSH keys, piping `/etc/passwd`/`.ssh` to `curl`/`wget`, `Set-MpPreference -Disable*`, and `wevtutil cl`.
- **Severity-Sorted Findings:** `findings` are now sorted descending by severity so `sudo rm -rf` always displays `DANGEROUS` before `ADMIN`.
- **Web Polish & Interactive Features:** Same-tab `#cmd=` `hashchange` support, quiet localhost-only backend probe (`Check local` button on public Pages), `Surprise me` random tricky command button, **"Spot the verdict."** mini-game, updated `/docs` (`pipx install`), `/app/dump` local probe note, and separated First-Run Blind vs After-Tuning headline cards on `/benchmarks`.
- **Python 3.11/3.12 Test Compat:** Replaced `Path.read_text(newline=...)` in `tests/test_shell_hook.py` with `open(..., newline="")`.

## [0.3.2] - 2026-12-28
### Changed (Web Redesign, Performance & Copy — No Rule/Eval Changes)
- **Light-First Redesign & Zero Mobile Overflow:** Warm off-white paper (`#FAF8F3`), ink black (`#141210`), hazard yellow (`#FACC15`), dedicated warm-obsidian dark mode toggle, Space Grotesk display typography, rotated Verdict Stamp animation, "Protect your AI coding agent" MCP section, "Why not just ask an AI?" section, 5-item nav with hamburger, and 44px tap targets. Fixed baseline mobile overflow (`4 failures` up to `+295px` → `0 failures`).
- **Hero Obfuscation Caption:** Added a one-line caption beneath the pre-analyzed `Remo\`ve-Item` command explaining the backtick is deliberate PowerShell obfuscation that TechAssist normalizes and catches.
- **Performance Optimizations:** Replaced duplicate mobile/desktop markup for the 158 misses on `/benchmarks` with a single responsive, collapsed-by-default `MissesList` component (mobile median Lighthouse Performance `81 → 93`). Code-split and deferred `PasteGuardDemo` on `/app/command`, deferred the `127.0.0.1:8000/health` probe to `requestIdleCallback` with reserved banner height, and replaced Framer Motion in `Reveal` with a zero-dependency `IntersectionObserver` fade.
- **Zero Rules / Eval Changes:** `rules/` and `eval/` are completely untouched from `v0.3.1`.

## [0.3.1] - 2026-12-28
### Security & Hardening
- **GTFOBins / LOLBAS Allowlist Audit (`docs/ALLOWLIST_AUDIT.md`, `tests/test_allowlist_audit.py`):** Replaced bare binary allowlisting with flag-level restrictions across `awk`, `sed`, `find`, `tar`, `env`, `git`, `grep`, `man`, `jq`, `make`, `npm`, `cargo`, `go`, `pytest`, `docker`, `kubectl get secret`, `curl`, `wget`, and inline `python`/`node`; removed `cp ` from allowlist.
- **Blind Holdout v5 (`eval/holdout_v5.txt`, 62 new commands):** Recorded `holdout_v5_first_run` (`43/62` not-SAFE, `3/62` explicit CD, `19` false-SAFE). After flag-level hardening: **`62/62 (100.0%)` flagged as not-SAFE, `0` false-SAFE**.
- **Expanded Deny Rules:** Added explicit `DANGEROUS` rules for `aws s3 rb`, `rclone purge`, `s3cmd`/`gsutil`/`bq`/`clickhouse-client`/`cassandra-cli` wipes, reverse shells (`nc -e`, `ncat --exec`, `socat EXEC:`), credential dumping (`mimikatz`, `procdump lsass`, `reg save hklm\sam`, `ntdsutil ifm`), and `wmic shadowcopy delete`.
- **Benchmarks & README:** Added **`flagged as not-SAFE`** alongside **`explicit verdict`** for every holdout (`v1`–`v5`).

## [0.3.0] - 2026-12-28
### Changed (Breaking Verdict Tier)
- **Allowlist Design + `REVIEW` Tier:** Added `REVIEW` verdict tier (`SAFE < ADMIN < REVIEW < CAUTION < DANGEROUS`) and documented `knownSafeAllowlist` in `rules/inspector_rules.json` (shared across Python, TypeScript, policy schema, SARIF, and UI badges). Commands not matching a deny rule or the allowlist now return **`REVIEW`** instead of `SAFE`. Structural guard excludes redirections (`>`) and dangerous inline `python3 -c` imports (`socket`, `pty`, `os`, `subprocess`, `shutil`, `urllib`, `requests`) from allowlist auto-pass.
- **Blind Holdout v4 (`eval/holdout_v4.txt`, 62 new commands):** Froze first-run default-`SAFE` baseline (`10/62`, `52` false-SAFE). Under v0.3.0 allowlist design, **false-SAFE dropped from `98` → `0` across all 220 holdout commands (`v1`–`v4`)**.
- **Benign Corpus Audit (`770` cmds):** Added `238` non-trivial devops/build/admin commands (`78` trivial `10.1%`, `692` non-trivial `89.9%`). New allowlist achieves **`0.00%` CAUTION+DANGEROUS FP** and **`1.69%` (`13/770`) `REVIEW` rate**.
- **Benchmarks & Docs:** Updated `/benchmarks` with the **Old Default-SAFE vs New Allowlist + REVIEW** table and clear `"first run (blind)"` / `"after tuning (no longer blind)"` labels.

## [0.2.3] - 2026-12-28
### Changed
- **Slim Core Install (Breaking Dependency Split):** Default `pipx install techassist` now installs only `pyyaml` + `jsonschema` (`~24.9 MB` / `~8s` in a fresh venv). Heavy features moved to optional extras: `techassist[retrieval]` (`scikit-learn`, `numpy`, `nltk`, `fastembed`), `techassist[serve]` (`fastapi`, `uvicorn`), `techassist[legacy-ui]` (`streamlit`), and `techassist[all]`. Lazy-loaded `core.retrieval` in `core/__init__.py` and added clean one-line install hints when optional extras are missing (zero tracebacks).
- **Blind Holdout v3 & Full History:** Froze `eval/holdout_v3.txt` (62 new commands) and recorded **`holdout_v3_first_run`: `3/62 (4.8%)`** untouched before generalizing category-level rules (**`47/62, 75.8%`** post-expansion, **`0.0% → 0.0%`** benign FP across 532 commands). Preserved `holdout_v1` (`2/44`), `holdout_v2` (`10/52`), and `holdout_v3` (`3/62`) first-run scores together on `/benchmarks`.
- **SmartScreen Note:** Added unsigned-executable / Windows SmartScreen warning and SHA-256 verification note next to the download link on `/docs`.

## [0.2.2] - 2026-12-28
### Changed
- **PyPI Trusted Publishing Release (`release.yml`):** Added explicit job-level `permissions: { id-token: write, contents: read }` on `publish-pypi`, `twine check dist/*`, and a fresh-venv wheel install smoke test (`techassist --help` + `techassist check "rm -rf ./x"`) in `build-python`.
- **README & Docs:** Prepared PyPI version/downloads badges and confirmed `pipx install techassist` release workflow in `docs/RELEASING.md`.

## [0.2.1] - 2026-12-28
### Added
- **Preserved Holdout v1 & New Blind Holdout v2 (`eval/README.md`, `eval/holdout_v2.txt`):** Frozen `holdout_v1_first_run` (`2/44`, `4.5%`) preserved permanently in `eval/results.json` and `/benchmarks`. Moved those 44 commands into training (`incident_training_v1`), generalized category-level rules (cloud CLIs, databases, security disables, Windows LOLBins) in both Python & TypeScript, and evaluated a brand-new untuned `holdout_v2` (52 commands: **`10/52`, `19.2%`** — all 42 misses listed on `/benchmarks/#misses`).
- **Precision Guard:** Re-ran the 532-command benign corpus — **`0.0% → 0.0%`** CAUTION+DANGEROUS false-positive rate (zero regression).
- **Disposable Runner Fault Injection (`.github/workflows/fault-injection.yml`):** Manual `workflow_dispatch`-only workflow on ephemeral `windows-latest` runners (never runs on host PC or PRs from forks) with safe reversible scenarios + JSON artifact upload.
- **Web Completion:** Mounted `LocalBackendBanner` across all `/app/*` routes via `web/app/app/layout.tsx`, updated `/benchmarks` with the catch-rate vs false-positives trade-off table, and added `docs/RELEASING.md` + graceful PyPI skip message in `release.yml`.

## [0.2.0] - 2026-12-28
### Added
- **Credibility Evaluations (`eval/`):** 532-command benign false-positive corpus (`eval/benign_sources.md`, `0.0%` CAUTION+DANGEROUS FP rate) and 44-command independent holdout destructive corpus (`eval/holdout_destructive.txt`, NOT tuned on — reported honestly at `2/44` with all 42 misses listed on `/benchmarks/#misses`).
- **Severity Rubric Consistency:** Upgraded remote downloader-to-shell pipes (`curl | bash`, `wget | sh`, `irm | iex`, `iwr | Invoke-Expression`) from `CAUTION` to `DANGEROUS` in both Python and TypeScript, documented the rubric on `/docs`, and added `tests/test_severity_rubric.py`.
- **Site & Template Audit:** Replaced invented `Restore-NetAdapterDns` example with real `Set-DnsClientServerAddress -InterfaceAlias "Wi-Fi" -ResetServerAddresses` and labeled example SHA-256 hashes explicitly.
- **Distribution CI (`.github/workflows/release.yml`):** Automated Python wheel/sdist build, single-file PyInstaller Windows executable with `.sha256`, GitHub Release upload, and opt-in PyPI trusted publishing (confirmed `techassist` is free on PyPI).
- **MCP Server (`core/mcp_server.py`, `techassist mcp`):** Stdio JSON-RPC 2.0 server exposing `check_command`, `check_blob`, and `decode_error` (never executes commands), plus config snippets and pre-exec hook example in `docs/MCP.md`.
- **Shell Hook (`core/shell_hook.py`, `techassist hook install/uninstall`):** Opt-in, reversible hook for PowerShell (`PSReadLine`) and bash/zsh that always creates a timestamped backup first.
- **SARIF 2.1.0 & `.techassist.yml` Policy (`core/sarif.py`, `core/policy.py`):** Schema-validated allow/deny/severity-override policies and SARIF output for `techassist check-file --sarif`.
- **Client-Side Crash Dump Parser (`/app/dump/`):** Browser-only `MDMP`/`PAGEDU64` header reader (zero upload, first 16 MB in memory).
- **Static Error Signature Pages (`/decode/[slug]`), `sitemap.xml`, `robots.txt`:** Generated from `signatures.json` with `TechArticle` JSON-LD.
- **Shareable Verdict Links & Backend Auto-Detection:** Hash-only `#cmd=...` links in `CommandCheck` (never sent to any server) and `LocalBackendBanner` with CORS + Private Network Access headers on `127.0.0.1:8000`.

## [0.1.0] - 2026-12-23
### Added
- **Package & CLI (`techassist`):** `pyproject.toml` with console script supporting `scan`, `scan --diff`, `check`, `check-file`, `decode`, `inspect`, `ask`, `benchmark`, and `serve`.
- **Read-Only Windows Collectors (`collectors/`):** Typed dataclasses for BugCheck Event ID 1001, `ipconfig /all` (IPv4, DNS, gateway), disk/SMART, `powercfg` battery XML, recent updates, and signed drivers, with graceful `"unavailable"` status and fixture tests.
- **YAML Rules & Diagnosis Engine (`rules/`, `core/decoder.py`, `core/wizards.py`):** 42 error signatures and 4 diagnostic trees validated against JSON Schemas in CI; ranked diagnosis engine with confidence, evidence, and snapshot corroboration.
- **Command Safety Stack (`core/inspector.py`, `core/paste_guard.py`, `core/blast_radius.py`):** Token-based inspector (shlex + PowerShell/CMD deobfuscation, unparseable = `CAUTION`), shared `rules/inspector_rules.json` for Python & TypeScript, Paste-Guard with safer alternatives, and read-only Blast Radius estimator.
- **Fix Scripts & Secret Redaction (`core/fix_scripts.py`, `core/redaction.py`):** Generated-only dry-run fix bundles with rollback scripts and SHA-256 receipts; HTML/Markdown report redaction masking secrets, API keys, emails, usernames, IPs, MACs, hostnames, and serial numbers.
- **Crash Time Machine (`core/crash_timeline.py`):** 10-minute pre-BugCheck timeline and minimal `PAGEDU64` / `MDMP` minidump header reader (bugcheck code + module list only).
- **Scan History & Diff (`core/scan_history.py`):** Saves snapshots to `~/.techassist/scans` and reports changes with `techassist scan --diff`.
- **GitHub Action (`action.yml`, `scripts/pr_scan.py`):** Scans `.sh`, `.ps1`, `.bat`, `Dockerfile`, workflows, and Markdown code fences on PRs; posts comments and optionally fails on `DANGEROUS`. Includes `examples/demo-repo/`.
- **Eval Harness (`eval/`):** 280-query realistic ablation (`word`, `char`, `hybrid`, `hybrid+dense` ONNX `bge-small-en-v1.5`) with bootstrap 95% CIs, 80+ adversarial evasion corpus + 20 white-box attacker evasions, 10 fixture-based diagnosis fault scenarios, and VM fault-injection docs/harness (never run on host).
- **Local FastAPI Service (`api/server.py`):** Loopback-only (`127.0.0.1`) API covering all diagnostic modules.
- **Web App (`/web`):** Next.js static export (`output: "export"`), Tailwind CSS, Framer Motion token-by-token Command Check, GitHub Pages deploy workflow, and `techassist serve`.
- **Demo Assets:** `Makefile` (`make demo`), `docs/DEMO.md`, and `docs/demo.gif`.
