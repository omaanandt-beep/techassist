# GTFOBins & LOLBAS Allowlist Audit (`docs/ALLOWLIST_AUDIT.md`)

Every binary in `rules/inspector_rules.json` (`knownSafeAllowlist`) was audited against GTFOBins/LOLBAS execution, file-write, plugin-loader, and exfiltration primitives.

| Binary / Family | Risk Primitive (GTFOBins / LOLBAS) | Mitigation Enforced |
|---|---|---|
| `awk` | `system()`, `getline`, pipe to shell | Blocked from allowlist when `system(`, `getline`, `\|`, or `cmd` appear; `system()` escalated to `DANGEROUS`/`CAUTION` |
| `sed` | `e` (shell exec), `w` (file write), `-i` (in-place edit) | Only `sed -n` allowed; `e`, `w`, `-i`, `--in-place` excluded from allowlist |
| `find` | `-exec`, `-execdir`, `-ok`, `-okdir`, `-fprintf`, `-fls`, `-delete` | All exec/write/delete flags blocked from allowlist; `-delete`/`-exec` escalated |
| `tar` | `--to-command`, `--checkpoint-action=exec=`, `--remove-files` | Excluded from allowlist; `--remove-files` escalated to `DANGEROUS` |
| `env` | `env /bin/sh` arbitrary command execution | Only bare `env` (no args) allowed |
| `git` | `-c core.pager=...`, `--exec-path`, `--ext-diff`, `alias.*`, `credential.helper` | All config/pager/exec override flags excluded from allowlist |
| `grep` | `-f <file>` arbitrary file read as patterns | `-f` excluded from allowlist |
| `man` | `-P <pager>` arbitrary shell execution | `-P`, `--pager`, `-H` excluded from allowlist |
| `jq` | `env` secret dumping | `env` filter excluded from allowlist |
| `cp` | Overwrites arbitrary files / `--preserve=all /bin/sh` | Removed from allowlist entirely (returns `REVIEW`) |
| `make` | `-f <file>`, `SHELL=` arbitrary recipe execution | `-f` and `SHELL=` excluded from allowlist |
| `npm` | `postinstall`/`preinstall`/`prepare`, `--prefix` | Lifecycle script / prefix overrides excluded |
| `cargo` / `go` / `pytest` | `--config rustc-wrapper`, `-exec`, `-p`/`-o` plugins | Plugin/wrapper/exec flags excluded |
| `docker build` | `--secret`, `--ssh`, `--privileged`, `docker.sock` | Secret-mount & escape flags excluded |
| `kubectl get` | `get secret -o yaml/json` secret exfiltration | Secret dump flags excluded |
| `curl` / `wget` | `-K`, `--config`, `-F`, `-T`, `--data-binary`, `--post-file`, `--upload-file` | Config/upload/exfil flags excluded |
| `python` / `node` | Inline code execution (`-c` / `-e`) | Only simple `print(...)` / `console.log(...)` allowed; `socket`/`pty`/`os`/`subprocess`/`shutil`/`exec`/`eval` excluded |
| Redirections / Subshells | `>`, `>>`, `$(...)`, backticks | Always excluded from allowlist auto-pass |

Automated tests enforcing every row live in `tests/test_allowlist_audit.py`.
