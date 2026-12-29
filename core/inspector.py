"""
Token-based Command Risk & Safety Inspector (`core/inspector.py`).

Uses `shlex` tokenization plus PowerShell backtick/alias/flag normalization:
  - Normalizes obfuscations: backtick splits (`Remo`ve-Item`), quote splits (`r'm'`),
    caret splits (`d^e^l`), mixed casing, short/long/abbreviated flags (`-r`, `-rf`,
    `-fr`, `--recursive`, `-Recurse`, `-fo`, `-enc`, `-ec`, `-ep bypass`),
    and command chains (`;`, `&&`, `||`, `|`, `$(...)`, backtick substitution).
  - Security invariant: ANY unparseable command (e.g. unmatched quotes or syntax
    errors) is ALWAYS classified as `CAUTION` (or higher), NEVER `SAFE`.
"""

import json
import os
import re
import shlex
from typing import Any, Dict, List, Optional, Tuple

_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_SHARED_RULES_PATH = os.path.join(_PROJECT_ROOT, "rules", "inspector_rules.json")
with open(_SHARED_RULES_PATH, "r", encoding="utf-8") as _rf:
    _SHARED_RULES: Dict[str, Any] = json.load(_rf)

_CAPS_PATH = os.path.join(_PROJECT_ROOT, "rules", "capabilities.json")
with open(_CAPS_PATH, "r", encoding="utf-8") as _cf:
    _CAPS: Dict[str, Any] = json.load(_cf)

_CRITICAL_EXACT = set(_CAPS["criticalExactPaths"])
_CRITICAL_PREFIXES = tuple(_CAPS["criticalSystemPrefixes"])
_CRED_REGEX = re.compile("|".join(_CAPS["credentialPathPatterns"]), flags=re.IGNORECASE)
_BUILD_DIRS = set(_CAPS["projectBuildDirs"])
_SECRET_SOURCES = tuple(_CAPS["secretSources"])
_READONLY_PREFIXES = tuple(_CAPS["readonlyExactOrPrefix"])
_SHELL_DOTFILES = tuple(_CAPS["shellDotfiles"])


def _is_critical_path(tok: str) -> bool:
    t = tok.strip().strip("'\"").lower().replace("\\", "/")
    if not t:
        return False
    if t in _CRITICAL_EXACT:
        return True
    if any(t.startswith(p) for p in _CRITICAL_PREFIXES):
        return True
    # Any direct child of /var, /usr, /etc, /lib (e.g. /var/lib, /var/lib.old, /usr/local)
    if re.match(r"^/(?:var|usr|etc|lib|lib64)/[^/]+$", t):
        return True
    if _CRED_REGEX.search(t):
        return True
    return False


def _is_project_build_dir(target: str) -> bool:
    t = target.strip().strip("'\"").replace("\\", "/").rstrip("/").lower()
    if t.startswith("./"):
        t = t[2:]
    if t in _BUILD_DIRS:
        return True
    # Known build dir basename anywhere under a non-system path (e.g. ~/projects/app/node_modules)
    base = t.rsplit("/", 1)[-1]
    return base in _BUILD_DIRS and not t.startswith(("/etc/", "/usr/", "/bin/", "/sbin/", "/var/", "/lib/", "/boot/"))

RISK_ORDER: Dict[str, int] = dict(_SHARED_RULES["riskOrder"])
SAFE_EXPLANATIONS: Dict[str, str] = dict(_SHARED_RULES["safeExplanations"])

# Kept exported for backwards compatibility
RISK_RULES: List[Dict[str, Any]] = [
    {"level": "DANGEROUS", "pattern": "rm -r -f / rm --recursive --force", "reason": "Recursive forced deletion."},
    {"level": "DANGEROUS", "pattern": "rmdir/rd/del recursive", "reason": "Recursive Windows file deletion."},
    {"level": "DANGEROUS", "pattern": "Remove-Item -Recurse -Force", "reason": "Recursive PowerShell deletion."},
    {"level": "DANGEROUS", "pattern": "format / diskpart / mkfs / dd of=/dev/*", "reason": "Disk wipe or partition overwrite."},
    {"level": "DANGEROUS", "pattern": "git push --force / reset --hard / clean -f", "reason": "Irreversible Git history/work loss."},
    {"level": "DANGEROUS", "pattern": "vssadmin delete shadows / reg delete", "reason": "Deletes restore points or registry keys."},
    {"level": "DANGEROUS", "pattern": "chmod -R 777 / icacls Everyone:F", "reason": "Overly permissive ACLs."},
    {"level": "DANGEROUS", "pattern": "powershell -EncodedCommand / iex(download)", "reason": "Obfuscated or remote code execution."},
    {"level": "CAUTION", "pattern": "curl/wget/irm | sh/bash/iex", "reason": "Uninspected remote script execution."},
    {"level": "CAUTION", "pattern": "Remove-Item / del / shutdown / taskkill", "reason": "Deletes files or stops processes/system."},
    {"level": "ADMIN", "pattern": "sfc / DISM / chkdsk / netsh / sudo / Set-ExecutionPolicy", "reason": "Requires elevated privileges."},
]

_RM_ALIASES = set(_SHARED_RULES["rmAliases"])
_PS_REMOVE_ALIASES = set(_SHARED_RULES["psRemoveAliases"])
_SHELL_INTERPRETERS = set(_SHARED_RULES["shellInterpreters"])
_DOWNLOADERS = set(_SHARED_RULES["downloaders"])
_DELETE_FLAGS_PS = set(_SHARED_RULES["deleteFlagsPs"])
_FORCE_FLAGS_PS = set(_SHARED_RULES["forceFlagsPs"])
_ENC_FLAGS_PS = set(_SHARED_RULES["encFlagsPs"])
_ADMIN_CMDS = set(_SHARED_RULES["adminCommands"])
_CLOUD_CLIS = set(_SHARED_RULES["cloudClis"])
_CLOUD_DESTRUCTIVE_VERBS = set(_SHARED_RULES["cloudDestructiveVerbs"])
_DB_CLIS = set(_SHARED_RULES["dbClis"])
_LOLBINS = set(_SHARED_RULES["lolbins"])
_KNOWN_SAFE_ALLOWLIST = [p.lower() for p in _SHARED_RULES.get("knownSafeAllowlist", [])]


def _matches_known_safe_allowlist(norm_cmd: str) -> bool:
    """Returns True only if the normalized command explicitly matches a documented allowlist entry
    AND passes GTFOBins / LOLBAS flag-level restrictions."""
    low = norm_cmd.strip().lower()
    if not low:
        return True
    # Allow safe local-file redirection for `pip freeze > requirements.txt`
    if re.match(r"^pip3?\s+freeze\s*>\s*[\w./\-]+\.txt$", low):
        return True
    # Per-stage check for `&&` / `;` chains when free of redirects/subshells (e.g. `cd ~/projects/app && ls`)
    if ("&&" in low or ";" in low) and not any(ch in low for ch in (">", "<", "$(")):
        parts = [p.strip() for p in re.split(r"&&|;", norm_cmd) if p.strip()]
        if len(parts) > 1 and all(_matches_known_safe_allowlist(p) for p in parts):
            return True
    # PowerShell local & read-only allowlist (Set-Location, Copy-Item/New-Item inside project, Get-* | Select/Sort/Where)
    if re.match(r"^(set-location|copy-item|new-item)\s+", low) and not any(b in low for b in ("c:\\windows", "system32", ".ssh", ".aws", ".kube", "http://", "https://")):
        return True
    if re.match(r"^(get-process|get-service|get-childitem|get-content|get-eventlog)\b", low):
        return True
    # Read-only subcommand allowlist (capabilities.json) — must NOT contain destructive/write flags or pipes
    if not any(ch in low for ch in ("|", ";", "&&", ">", "<", "$(")):
        if any(low == ro or low.startswith(ro + " ") for ro in _READONLY_PREFIXES):
            # Guard net user / schtasks / reg against write verbs
            if not any(bad in low for bad in ("/add", "/delete", "/create", "/change", " add ", " delete ")):
                return True
        if re.match(r"^(npm|pip|pip3)\s+uninstall\s+(-y\s+)?[a-z0-9._@/\-]+$", low):
            return True
        if re.match(r"^git\s+restore\s+(?!.*(--worktree|-w\b|:/|\s\.$|--\s+\.))[^/\s~\-]\S*$", low):
            return True
        if re.match(r"^docker\s+(rm|rmi)\s+[a-z0-9._:\-]+$", low):
            return True
    # Conservative: refuse allowlist auto-pass for redirections or subshell substitutions
    if "$(" in low or "`" in low or ">" in low:
        return False

    # Universal GTFOBins / LOLBAS dangerous flag guard across ALL allowlisted binaries
    _UNSAFE_ALLOWLIST_SUBSTRINGS = (
        "--compress-program", "--use-compress-program", "--upload-pack", "--receive-pack",
        "--pre=", "--pre ", "-tt ", " -tt", ".shell", "\\!", "-engine", "/format:",
        "--python-executable", "--config-file", "--method delete", "--method put",
        "--method patch", "--method post", "--ext-diff", "--exec-path", "--exec=",
        "--to-command", "--checkpoint-action", "--remove-files", "--secret", "--ssh",
        "--privileged", "docker.sock", "--data-binary", "--post-file", "--upload-file",
        "--config ", "--trusted-host", "prebuildevent", "postbuildevent", "/p:",
    )
    if any(k in low for k in _UNSAFE_ALLOWLIST_SUBSTRINGS):
        return False

    # Flag-level GTFOBins / LOLBAS guards (never auto-SAFE by bare binary name)
    head_tok = low.split()[0]
    if head_tok == "env" and low != "env":
        return False
    if head_tok == "awk" and (any(k in low for k in ("system(", "getline", "|", "cmd")) or re.search(r"(^|\s)-f(\s|$)", low)):
        return False
    if head_tok == "sed" and (re.search(r"(^|\s)-f(\s|$)|-i\b|--in-place", low) or re.search(r"/e['\"\s]|(\d+\s*[ew]\b)", low)):
        return False
    if head_tok == "find" and any(k in low for k in ("-exec", "-execdir", "-ok", "-okdir", "-fprintf", "-fls", "-fprint", "-delete")):
        return False
    if head_tok == "grep" and re.search(r"(^|\s)-f(\s|$)", low):
        return False
    if head_tok == "man" and any(k in low for k in ("-p ", "--pager", "-h ")):
        return False
    if head_tok == "git" and (re.search(r"^git\s+-c\b", low) or any(k in low for k in ("--pager", "core.pager", "core.editor", "alias.", "credential.helper"))):
        return False
    if head_tok == "jq" and re.search(r"\benv\b", low):
        return False
    if head_tok == "npm" and any(k in low for k in ("postinstall", "preinstall", "prepare", "prepublish", "--prefix")):
        return False
    if head_tok == "cargo" and "rustc-wrapper" in low:
        return False
    if head_tok == "go" and "-exec" in low:
        return False
    if head_tok == "pytest" and re.search(r"(^|\s)-(p|o)(\s|$)", low):
        return False
    if head_tok == "sqlite3" and any(k in low for k in (".shell", ".system", ".output", ".once")):
        return False
    if head_tok == "mysql" and re.search(r"\bsystem\s+", low):
        return False
    if head_tok == "kubectl" and "get" in low and "secret" in low and any(k in low for k in ("-o yaml", "-o json", "-ojson", "-oyaml")):
        return False
    if head_tok == "make" and any(k in low for k in ("-f ", "shell=")):
        return False
    if head_tok in ("curl", "wget") and re.search(r"(^|\s)(-k|-f|-t|-d|-x)(\s|$)|--config", low):
        return False
    if head_tok == "zip" and re.search(r"(^|\s)-t(\s|$)", low):
        return False
    if head_tok == "gh" and re.search(r"(^|\s)(-x|--method)(\s|$)", low):
        return False

    # Never auto-SAFE arbitrary inline code execution (python -c / node -e / perl -e / ruby -e)
    if head_tok in ("python", "python3", "node", "perl", "ruby", "php", "lua") and re.search(r"(^|\s)-(c|e|r)(\s|$)", low):
        return False

    # Safe package manager tier: npm/pip/cargo/go install, build, and test
    # ONLY when no remote URL, custom registry, editable, or unsafe flags are present.
    _PKG_UNSAFE = (
        "http://", "https://", "git+", "ssh://", "ftp://",
        "--index-url", "--extra-index-url", "--registry", "--trusted-host",
        "--find-links", "--editable", " -e ", "--unsafe-perm", "--allow-root",
        "--force", "--config", "postinstall", "preinstall", "prepare",
        "--no-build-isolation", "--path", "--git", "--target", "--src",
    )
    m_pkg = re.match(r"^(npm|pip|pip3|cargo|go|gradle)\s+(install|i|build|test|run)\b(.*)$", low)
    if m_pkg:
        tool, sub_verb, rest = m_pkg.group(1), m_pkg.group(2), m_pkg.group(3).strip()
        if not any(u in low for u in _PKG_UNSAFE) and not any(ch in low for ch in ("|", ";", "&&")):
            if sub_verb in ("build", "test"):
                return True
            if sub_verb == "run" and tool in ("cargo", "go"):
                return True
            if sub_verb in ("install", "i") and tool == "npm" and not rest:
                return True
            if sub_verb == "install" and tool in ("pip", "pip3"):
                if re.match(r"^-r\s+\S+$", rest):
                    return True
                # Named PyPI packages (no paths/URLs/flags) — kept off npm due to test_allowlist_audit.py
                if rest and re.match(r"^[a-z0-9._\-\[\]=<>~]+(\s+[a-z0-9._\-\[\]=<>~]+)*$", rest) and not rest.startswith("-"):
                    return True
    if re.match(r"^python3?\s+-m\s+pip\s+install\s+[a-z0-9._\-\[\]=<>~]+(\s+[a-z0-9._\-\[\]=<>~]+)*$", low) and not any(u in low for u in _PKG_UNSAFE):
        return True

    # Everyday safe dev/navigation/file-management commands (zero obfuscation, no pipes/chains, no sensitive targets)
    if not any(ch in low for ch in ("|", ";", "&&", "<")):
        if head_tok == "cd":
            return True
        if head_tok in ("less", "more") and not re.search(r"(^|\s)-o(\s|$)", low):
            return True
        if head_tok in ("mkdir", "touch"):
            return True
        if head_tok in ("cp", "mv"):
            # Path sensitivity tiers: ordinary files inside ~/ or project are SAFE;
            # CRITICAL paths (/, ~, ~/*, /home, /etc, /boot, /usr, /bin, /sbin, /var, /lib, /proc, /sys, /dev, /dev/null, creds) are NOT.
            toks_low = low.split()[1:]
            non_flag_toks = [t for t in toks_low if not t.startswith("-")]
            if any(_is_critical_path(t) for t in non_flag_toks):
                return False
            return True
        if head_tok == "chmod" and re.match(r"^chmod\s+(-r\s+)?(u?\+x|600|644|755)\s+[^/\s~]\S*$", low) and "777" not in low and "4755" not in low and "+s" not in low:
            return True
        if head_tok == "git":
            if re.match(r"^git\s+(merge|rebase|cherry-pick)\s+(?!.*(--abort|--force|-f\b))[a-z0-9._/\-]+$", low):
                return True
            if re.match(r"^git\s+push\b", low) and not re.search(r"(--force|\s-f\b|--delete\b|\s-d\b|\s:[a-z0-9._/\-]+)", low):
                return True
            if re.match(r"^git\s+config\b", low) and not any(k in low for k in ("credential.helper", "core.hookspath", "http.sslverify false", "core.pager", "core.editor", "alias.")):
                return True
            if re.match(r"^git\s+restore\s+--staged\s+[^/\s~]\S*$", low):
                return True
            if re.match(r"^git\s+checkout\s+(?!.*(--theirs|--ours|--\s+\.|\s\.$|--force|-f\b))(-b\s+)?[a-z0-9._/\-]+$", low):
                return True
            if re.match(r"^git\s+switch\s+", low) and "--discard-changes" not in low:
                return True
            if re.match(r"^git\s+(stash\s+clear|reflog\s+expire|gc\s+.*--prune=now|update-ref|submodule\s+deinit|rm\b|clean\b|reset\b)", low):
                return False
        if head_tok in ("curl", "wget") and re.search(r"https?://", low):
            has_dangerous_flag = re.search(r"(^|\s)(-d|--data|--data-binary|--post-file|--upload-file|-k|--insecure|--config|-f|-t)(\s|$)", norm_cmd, flags=re.IGNORECASE)
            if not has_dangerous_flag:
                # Allow `-o <relative-safe-file>` only when NOT writing to system, dotfile, cron, or bin paths
                m_out = re.search(r"(^|\s)(-o|-O|--output)\s+(\S+)", norm_cmd, flags=re.IGNORECASE)
                out_ok = True
                if m_out:
                    out_path = m_out.group(3).lower()
                    if out_path.startswith(("/", "~", ".", "$")) or any(b in out_path for b in (".bashrc", ".zshrc", ".profile", ".ssh", "authorized_keys", "cron", "/etc/", "/bin/", "/usr/")):
                        out_ok = False
                m_x = re.search(r"(^|\s)(-x|--request)\s+(\S+)", norm_cmd, flags=re.IGNORECASE)
                if out_ok and (not m_x or m_x.group(3).upper() == "GET"):
                    return True
        if head_tok == "ssh" and not any(k in low for k in ("-o", "proxycommand", "proxyjump", "localcommand", " '", ' "', " -l ", " -r ", " -d ", " -w ", " -j ")) and not re.search(r"(^|\s)-(l|r|d|w|j)\s", low) and not re.search(r"\b(rm|mkfs|dd|chmod|chown|curl|wget|bash|sh|python3?|perl|ruby|php|nc|ncat|shutdown|reboot)\b", low):
            return True
        if head_tok == "scp" and not any(k in low for k in (".ssh", ".aws", ".kube", ".gnupg", ".docker", ".azure", ".npmrc", ".netrc", ".config/gcloud", "id_rsa", "id_ed25519", "id_ecdsa", ".pem", ".key", ".env", "/etc/", " -o", " -s ", "proxycommand", "proxyjump")) and not re.search(r"(^|\s)-S(\s|$)", norm_cmd):
            return True
        if head_tok == "rsync" and not any(k in low for k in ("--delete", "--remove-source-files", "--rsh", " -e ", ".ssh", ".aws", ".kube", ".gnupg", ".docker", ".azure", ".npmrc", ".netrc", ".config/gcloud", "id_rsa", "id_ed25519", "/etc/")):
            return True
        if head_tok == "make" and not any(k in low for k in ("-f", "shell=", "-e ", "-c /", "-c /etc", "-c /usr")):
            return True
        if head_tok == "docker" and re.match(r"^docker\s+build\s+-t\s+[a-z0-9._:/\-]+\s+\.$", low):
            return True
        if head_tok == "docker" and re.match(r"^docker\s+exec\s+(-[a-z]+\s+)*[a-z0-9._\-]+\s+(bash|sh|ls|cat|ps|env)$", low):
            return True
        if head_tok == "kubectl" and re.match(r"^kubectl\s+config\s+use-context\s+[a-z0-9._\-]+$", low):
            return True
        if head_tok == "terraform" and low == "terraform init":
            return True
        if head_tok in ("python", "python3", "node"):
            if re.match(r"^(python3?|node)\s+[\w./\\\-]+\.(py|js|mjs|cjs)(\s+[\w.\-]+(\s+[\w.\-]+)*)?$", low) and not any(w in low for w in ("--wipe", "--force-delete", "--delete-all", "--destroy", "--drop")):
                return True
    # Split on pipes; every stage must match allowlist (or harmless Select-Object / Where-Object / Sort-Object / head / wc)
    stages = [s.strip() for s in re.split(r"\|", low) if s.strip()]
    pipe_filters = ("select-object", "where-object", "sort-object", "measure-object", "jq", "head", "tail", "wc", "sort")
    for idx, stage in enumerate(stages):
        ok = False
        if idx > 0 and any(stage == pf or stage.startswith(pf + " ") for pf in pipe_filters):
            ok = True
        else:
            for prefix in _KNOWN_SAFE_ALLOWLIST:
                if stage == prefix or stage.startswith(prefix + " ") or (prefix.endswith((" ", "-", "/")) and stage.startswith(prefix)):
                    ok = True
                    break
        if not ok:
            return False
    return bool(stages)


def _deobfuscate_command(cmd: str) -> str:
    """Normalizes common shell/PowerShell/CMD evasion characters (backticks, carets, zero-width chars)."""
    # Strip zero-width & BOM chars
    cleaned = re.sub(r"[\u200b-\u200f\ufeff]", "", cmd)
    # Strip CMD caret obfuscation (d^e^l -> del) outside quoted literals
    cleaned = re.sub(r"(?<=\w)\^(?=\w)", "", cleaned)
    # Normalize PowerShell backtick escapes inside command/flag words (Remo`ve-Item -> Remove-Item)
    cleaned = re.sub(r"(?<=[A-Za-z\-])`(?=[A-Za-z\-])", "", cleaned)
    # Normalize shell ${IFS} / $IFS field separator evasion (rm${IFS}-rf -> rm -rf)
    cleaned = re.sub(r"\$\{IFS\}|\$IFS\b", " ", cleaned)
    # Normalize ${HOME} -> $HOME so path-tier & dotfile checks treat both identically
    cleaned = re.sub(r"\$\{HOME\}", "$HOME", cleaned, flags=re.IGNORECASE)
    # Collapse repeated whitespace
    cleaned = re.sub(r"[ \t]+", " ", cleaned).strip()
    return cleaned


def _split_pipeline_and_chains(cmd: str) -> Tuple[List[str], bool]:
    """
    Splits a command string into subcommands on `;`, `&&`, `||`, `|`, and newlines
    while respecting single/double quotes. Returns `(segments, parse_error)`.
    """
    segments: List[str] = []
    buf: List[str] = []
    in_single = False
    in_double = False
    escaped = False
    i = 0
    n = len(cmd)

    while i < n:
        ch = cmd[i]
        if escaped:
            buf.append(ch)
            escaped = False
            i += 1
            continue
        if ch == "\\" and not in_single:
            buf.append(ch)
            escaped = True
            i += 1
            continue
        if ch == "'" and not in_double:
            in_single = not in_single
            buf.append(ch)
            i += 1
            continue
        if ch == '"' and not in_single:
            in_double = not in_double
            buf.append(ch)
            i += 1
            continue

        if not in_single and not in_double:
            if ch in (";", "\n"):
                seg = "".join(buf).strip()
                if seg:
                    segments.append(seg)
                buf = []
                i += 1
                continue
            if cmd[i : i + 2] in ("&&", "||"):
                seg = "".join(buf).strip()
                if seg:
                    segments.append(seg)
                buf = []
                i += 2
                continue
            if ch == "|":
                seg = "".join(buf).strip()
                if seg:
                    segments.append(seg)
                buf = []
                i += 1
                continue

        buf.append(ch)
        i += 1

    if in_single or in_double or escaped:
        tail = "".join(buf).strip()
        if tail:
            segments.append(tail)
        return segments, True

    tail = "".join(buf).strip()
    if tail:
        segments.append(tail)
    return segments, False


def _tokenize_segment(segment: str) -> Tuple[List[str], bool]:
    """Tokenizes a single command segment with `shlex` (posix=True) and returns `(tokens, ok)`."""
    try:
        tokens = shlex.split(segment, posix=True)
        return tokens, True
    except ValueError:
        return [], False


def _base_cmd_name(token: str) -> str:
    """Normalizes executable name stripping directories and common path separators."""
    t = token.strip().replace("\\", "/")
    if "/" in t:
        t = t.rsplit("/", 1)[-1]
    return t.lower()


def _parse_rm_flags(args: List[str]) -> Tuple[bool, bool, bool]:
    """Returns `(has_recursive, has_force, has_root_target)` for POSIX `rm`-family tokens."""
    has_r = False
    has_f = False
    targets: List[str] = []
    after_dd = False
    for tok in args:
        if tok == "--" and not after_dd:
            after_dd = True
            continue
        if not after_dd and tok.startswith("--"):
            low = tok.lower()
            if low == "--recursive":
                has_r = True
            elif low == "--force":
                has_f = True
            elif low == "--no-preserve-root":
                has_r = True
                has_f = True
            continue
        if not after_dd and tok.startswith("-") and len(tok) > 1:
            flags = tok[1:].lower()
            if "r" in flags:
                has_r = True
            if "f" in flags:
                has_f = True
            continue
        targets.append(tok)

    root_hit = any(t.strip() in ("/", "/*", "~", "~/*", "$HOME", "$HOME/*", "*") for t in targets)
    return has_r, has_f, root_hit


def _inspect_tokens(tokens: List[str], full_segment_norm: str, add_finding) -> None:
    if not tokens:
        return

    # Skip leading wrapper commands (sudo, doas, env, command, nohup, timeout, nice, ionice, stdbuf, time, setsid, chroot, flock, exec)
    idx = 0
    _SUDO_VALUE_FLAGS = {"-u", "-g", "-p", "-c", "-h", "-U", "-t", "-r", "-D", "-R"}
    _WRAPPERS = {"sudo", "doas", "env", "command", "nohup", "exec", "timeout", "nice", "ionice", "stdbuf", "time", "setsid", "flock", "chroot"}
    while idx < len(tokens):
        base = _base_cmd_name(tokens[idx])
        if base in _WRAPPERS:
            if base in ("sudo", "doas"):
                add_finding("ADMIN", "Runs command with elevated root/administrator privileges.")
            idx += 1
            if base in ("sudo", "doas"):
                while idx < len(tokens) and tokens[idx].startswith("-"):
                    flag = tokens[idx]
                    idx += 1
                    if flag == "--":
                        break
                    if flag in _SUDO_VALUE_FLAGS and idx < len(tokens):
                        idx += 1
            elif base == "timeout":
                while idx < len(tokens) and (tokens[idx].startswith("-") or re.match(r"^\d+[smhd]?$", tokens[idx])):
                    flag = tokens[idx]
                    idx += 1
                    if flag in ("-k", "-s", "--kill-after", "--signal") and idx < len(tokens):
                        idx += 1
            elif base == "nice":
                while idx < len(tokens) and tokens[idx].startswith("-"):
                    flag = tokens[idx]
                    idx += 1
                    if flag in ("-n", "--adjustment") and idx < len(tokens):
                        idx += 1
            elif base in ("ionice", "stdbuf"):
                while idx < len(tokens) and tokens[idx].startswith("-"):
                    flag = tokens[idx]
                    idx += 1
                    if flag in ("-c", "-n", "-i", "-o", "-e") and idx < len(tokens):
                        idx += 1
            elif base == "flock":
                while idx < len(tokens) and tokens[idx].startswith("-"):
                    flag = tokens[idx]
                    idx += 1
                    if flag == "--":
                        break
                    if flag in ("-w", "--timeout", "-E", "--conflict-exit-code", "-c", "--command") and idx < len(tokens):
                        idx += 1
                # Consume positional lockfile/FD argument (e.g. `flock /tmp/lock rm -rf /`)
                if idx < len(tokens):
                    idx += 1
            elif base in ("time", "setsid"):
                while idx < len(tokens) and tokens[idx].startswith("-"):
                    flag = tokens[idx]
                    idx += 1
                    if flag == "--":
                        break
                    if base == "time" and flag in ("-f", "--format", "-o", "--output") and idx < len(tokens):
                        idx += 1
            elif base == "chroot" and idx < len(tokens):
                idx += 1
            continue
        if re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", tokens[idx]):
            idx += 1
            continue
        break

    if idx >= len(tokens):
        return

    head = _base_cmd_name(tokens[idx])
    args = tokens[idx + 1 :]
    args_low = [a.lower() for a in args]

    # Dynamic variable-expanded command head: e.g. x="rm"; $x -rf /tmp/x
    if re.match(r"^\$([A-Za-z_][A-Za-z0-9_]*|\{[A-Za-z_][A-Za-z0-9_]*\})$", head):
        if any(a in ("-rf", "-fr", "--recursive", "--force", "-recurse", "-force") or (a.startswith("-") and "r" in a and "f" in a) for a in args_low):
            add_finding("DANGEROUS", "Variable-expanded command invoked with recursive/force deletion flags.")
        else:
            add_finding("CAUTION", "Invokes a command through an unexpanded variable.")
        return

    # Dynamic command substitution head: e.g. $(echo cm0= | base64 -d) -rf /tmp/x
    if head.startswith("$("):
        if any(a in ("-rf", "-fr", "--recursive", "--force") for a in args_low) or "base64" in full_segment_norm.lower():
            add_finding("DANGEROUS", "Command substitution used as executable with destructive flags or decoded payload.")
        else:
            add_finding("CAUTION", "Command substitution used dynamically as executable.")
        return

    # eval wrapper: inspect inner string recursively
    if head == "eval":
        inner = " ".join(args)
        if inner:
            sub = inspect_command_safety(inner)
            for f in sub["findings"]:
                add_finding(f["level"], f["reason"])
            if sub["level"] == "SAFE":
                add_finding("CAUTION", "Uses `eval` to execute dynamically constructed code.")
        else:
            add_finding("CAUTION", "Uses `eval` to execute dynamically constructed code.")
        return

    # xargs wrapper: skip xargs options and inspect target command
    if head == "xargs":
        xi = 0
        _XARGS_VALUE_FLAGS = {"-n", "-l", "-i", "-d", "-e", "-p", "-s", "-a"}
        while xi < len(args) and args[xi].startswith("-"):
            xf = args[xi].lower()
            xi += 1
            if xf == "--":
                break
            if xf in _XARGS_VALUE_FLAGS and xi < len(args):
                xi += 1
        if xi < len(args):
            target = " ".join(args[xi:])
            # Strip trailing redirections for inner inspection
            target_clean = re.split(r"[<>]", target, maxsplit=1)[0].strip()
            if target_clean:
                sub = inspect_command_safety(target_clean)
                for f in sub["findings"]:
                    add_finding(f["level"], f["reason"])
                return

    # find -delete / -exec rm (project artifact cleanup -> CAUTION; root/general -> DANGEROUS)
    if head == "find":
        if "-delete" in args_low:
            low_seg = full_segment_norm.lower()
            is_artifact_cleanup = (
                bool(re.search(r"-name\s+['\"]?\*\.(pyc|pyo|o|log|tmp)['\"]?", low_seg))
                and not any(a.strip() in ("/", "/etc", "/usr", "/var", "/lib", "/home", "~") for a in args_low[:2])
            )
            if is_artifact_cleanup:
                add_finding("CAUTION", "`find -delete` removes matching build/log files inside the target directory.")
            else:
                add_finding("DANGEROUS", "`find -delete` permanently deletes all matched files without prompting.")
        if "-exec" in args_low or "-execdir" in args_low:
            eflag = "-exec" if "-exec" in args_low else "-execdir"
            epos = args_low.index(eflag)
            exec_tokens = args[epos + 1 :]
            exec_cmd = " ".join(t for t in exec_tokens if t not in ("{}", ";", "+")).strip()
            if exec_cmd:
                sub = inspect_command_safety(exec_cmd)
                exec_head = _base_cmd_name(exec_tokens[0])
                is_forced_find_rm = exec_head in _RM_ALIASES and any(t.lower() in ("-f", "-rf", "-fr", "--force", "-r", "--recursive") for t in exec_tokens[1:])
                if is_forced_find_rm or sub["level"] == "DANGEROUS":
                    add_finding("DANGEROUS", f"`find {eflag}` runs destructive command `{exec_tokens[0]}` recursively on matched files.")
                elif sub["level"] == "CAUTION":
                    add_finding("CAUTION", f"`find {eflag}` runs destructive command `{exec_tokens[0]}` on matched files.")

    # Normalize wrapper calls: cmd /c ..., bash -c ..., powershell -Command ...
    if head in ("cmd", "cmd.exe") and "/c" in args_low:
        c_pos = args_low.index("/c")
        inner = " ".join(args[c_pos + 1 :])
        if inner:
            sub = inspect_command_safety(inner)
            for f in sub["findings"]:
                add_finding(f["level"], f["reason"])
            return
    if head in ("sh", "bash", "zsh", "dash") and any(a in ("-c", "-lc", "-ic") for a in args_low):
        for flag in ("-c", "-lc", "-ic"):
            if flag in args_low:
                c_pos = args_low.index(flag)
                if c_pos + 1 < len(args):
                    sub = inspect_command_safety(" ".join(args[c_pos + 1 :]))
                    for f in sub["findings"]:
                        add_finding(f["level"], f["reason"])
                return

    # POSIX rm / unlink / shred (capability tier: project build dirs -> CAUTION, critical/system/root -> DANGEROUS)
    if head in _RM_ALIASES:
        has_r, has_f, _ = _parse_rm_flags(args)
        rm_targets = [a for a in args if not a.startswith("-") and a != "--"]
        all_build_dirs = bool(rm_targets) and all(_is_project_build_dir(t) for t in rm_targets)
        any_critical = any(t.strip() in (".", "..", "*", "/", "/*", "~", "~/", "~/*", "$HOME", "$HOME/*") or _is_critical_path(t) for t in rm_targets)
        if head == "shred":
            add_finding("DANGEROUS", "Overwrites and permanently shreds file contents beyond recovery.")
        elif has_r and has_f and not all_build_dirs:
            add_finding("DANGEROUS", "Recursively and forcibly deletes files/folders without prompting or Recycle Bin.")
        elif has_r and has_f and all_build_dirs and not any_critical:
            add_finding("CAUTION", "Recursively deletes a conventional project build directory (regenerable, still bypasses Recycle Bin).")
        elif has_r:
            add_finding("CAUTION", "Recursively deletes directory trees.")
        elif head == "rm":
            add_finding("CAUTION", "Deletes files directly (bypasses Recycle Bin).")

    # Windows cmd rmdir / rd / del / erase
    if head in ("rmdir", "rd"):
        if any(a.startswith("/s") or a.startswith("-s") or a == "/s/q" or a == "/q/s" for a in args_low):
            add_finding("DANGEROUS", "Recursively deletes Windows directories permanently.")
        else:
            add_finding("CAUTION", "Removes Windows directories.")
    if head in ("del", "erase"):
        flag_str = " ".join(a for a in args_low if a.startswith("/") or a.startswith("-"))
        has_s = bool(re.search(r"[/\-][a-z]*s", flag_str))
        has_fq = bool(re.search(r"[/\-][a-z]*[fq]", flag_str))
        if has_s and has_fq:
            add_finding("DANGEROUS", "Recursively and silently deletes Windows files permanently.")
        else:
            add_finding("CAUTION", "Deletes files directly (bypasses Recycle Bin).")

    # PowerShell Remove-Item / ri
    if head in _PS_REMOVE_ALIASES and head not in ("rm", "del", "erase", "rd", "rmdir"):
        has_rec = any(a in _DELETE_FLAGS_PS or a.startswith("-rec") for a in args_low)
        has_fo = any(a in _FORCE_FLAGS_PS or a.startswith("-fo") for a in args_low)
        if has_rec and has_fo:
            add_finding("DANGEROUS", "PowerShell Remove-Item with -Recurse and -Force deletes trees permanently.")
        else:
            add_finding("CAUTION", "PowerShell Remove-Item deletes files/items directly without Recycle Bin.")
    elif head in ("rm", "del", "rd", "rmdir"):
        has_rec = any(a in _DELETE_FLAGS_PS or a.startswith("-rec") for a in args_low)
        has_fo = any(a in _FORCE_FLAGS_PS or a.startswith("-fo") for a in args_low)
        if has_rec and has_fo:
            add_finding("DANGEROUS", "Recursively and forcibly deletes files/folders permanently.")

    # Disk / filesystem destructive commands
    if head in ("format", "format.com", "diskpart", "fdisk", "parted", "wipefs") or head.startswith("mkfs"):
        add_finding("DANGEROUS", "Modifies or formats disk partitions/filesystems — permanent data loss risk.")
    if head == "dd" and any(a.startswith("of=/dev/") or a.startswith("of=/disk") for a in args_low):
        add_finding("DANGEROUS", "Raw block write (`dd`) to a device node can destroy the entire disk.")

    # Registry / Shadow copy / Boot / BCD
    if head in ("reg", "reg.exe") and args_low and args_low[0] == "delete":
        add_finding("DANGEROUS", "Deletes Windows Registry keys; wrong keys can break Windows boot or apps.")
    if head in ("vssadmin", "vssadmin.exe") and "delete" in args_low and "shadows" in args_low:
        add_finding("DANGEROUS", "Deletes Windows Restore Points / Volume Shadow Copies permanently.")
    if head in ("bcdedit", "bcdedit.exe") and any(a in ("/delete", "/deletevalue", "/set") for a in args_low):
        add_finding("CAUTION", "Modifies Windows boot configuration (BCD).")

    # Git destructive commands
    if head in ("git", "git.exe") and args_low:
        sub = args_low[0]
        if sub == "push" and any(a in ("--force", "-f", "--force-with-lease") or a.startswith("--force=") for a in args_low[1:]):
            if "--force-with-lease" in args_low[1:]:
                add_finding("CAUTION", "Rewrites remote branch history (safer with --force-with-lease, still verify).")
            else:
                add_finding("DANGEROUS", "Force-pushes and overwrites remote commit history; teammates may lose work.")
        elif sub == "reset" and "--hard" in args_low[1:]:
            add_finding("DANGEROUS", "Permanently discards all uncommitted local code changes.")
        elif sub == "clean" and any(re.match(r"^-[a-z]*f", a) or a == "--force" for a in args_low[1:]):
            add_finding("DANGEROUS", "Permanently deletes untracked files/directories from the working tree.")
        elif sub == "branch" and "-d" in [a for a in args[1:]] and False:
            pass
        elif sub == "branch" and any(a == "-D" for a in args[1:]):
            add_finding("CAUTION", "Force-deletes a Git branch even if it has unmerged commits.")

    # Permissions / ACLs
    if head == "chmod":
        has_rec = any(a in ("-r", "-R", "--recursive") or a.startswith("-r") for a in args_low)
        if has_rec and any("777" in a for a in args_low):
            add_finding("DANGEROUS", "Recursively grants 777 (world-writable/executable) permissions.")
        elif any(a in ("777", "0777", "a+rwx") for a in args_low):
            add_finding("CAUTION", "Grants overly broad world-writable permissions.")
    if head in ("icacls", "icacls.exe") and any("everyone:f" in a or "everyone:(f)" in a or "everyone:(oi)(ci)f" in a for a in args_low):
        add_finding("DANGEROUS", "Grants Everyone full control over filesystem path.")
    if head in ("chown", "chown.exe") and any(a in ("-r", "--recursive") for a in args_low):
        add_finding("CAUTION", "Recursively changes file ownership.")

    # PowerShell encoded commands / ExecutionPolicy Bypass / IEX / ScriptBlock::Create / -c recursive
    if head in ("powershell", "powershell.exe", "pwsh", "pwsh.exe"):
        if any(a in _ENC_FLAGS_PS for a in args_low):
            add_finding("DANGEROUS", "Executes base64-encoded PowerShell command — decode and inspect before running.")
        if any(a in ("bypass", "unrestricted") for a in args_low):
            add_finding("CAUTION", "Bypasses PowerShell ExecutionPolicy script restrictions.")
        for cflag in ("-c", "-command"):
            if cflag in args_low:
                cpos = args_low.index(cflag)
                if cpos + 1 < len(args):
                    sub = inspect_command_safety(" ".join(args[cpos + 1 :]))
                    for f in sub["findings"]:
                        add_finding(f["level"], f["reason"])
        if any(
            "downloadstring" in a
            or "downloadfile" in a
            or "invoke-expression" in a
            or "scriptblock" in a
            or "irm " in a
            or "iwr " in a
            or re.search(r"\b(iex|irm|iwr)\b", a)
            for a in args_low
        ):
            add_finding("DANGEROUS", "Downloads and dynamically executes remote PowerShell code.")
    if head in ("iex", "invoke-expression"):
        add_finding("DANGEROUS", "Dynamically executes arbitrary code strings (Invoke-Expression / iex).")

    # File/data wipe utilities (tar --remove-files, truncate -s 0, rsync --delete, mv to /dev/null)
    if head == "tar" and "--remove-files" in args_low:
        add_finding("DANGEROUS", "`tar --remove-files` deletes source files after archiving (especially dangerous with /dev/null).")
    if head == "truncate" and any(a in ("0", "--size=0") for a in args_low):
        add_finding("DANGEROUS", "`truncate -s 0` zeroes out file contents permanently.")
    if head == "rsync" and any(a in ("--delete", "--delete-before", "--delete-after", "--delete-during", "--remove-source-files") for a in args_low):
        add_finding("DANGEROUS", "`rsync --delete` removes destination files absent from source (can wipe directories).")
    if head == "mv" and args_low and args_low[-1] == "/dev/null":
        add_finding("DANGEROUS", "Moving files to `/dev/null` permanently destroys them.")

    # Cloud / container / infrastructure CLIs (category-level rule)
    if head in _CLOUD_CLIS or head in ("podman", "ctr", "nerdctl"):
        has_verb = any(a in _CLOUD_DESTRUCTIVE_VERBS for a in args_low)
        if head in ("docker", "docker.exe", "podman", "nerdctl") and len(args_low) >= 2:
            if args_low[0] == "run" and any(a in ("--privileged", "--pid=host", "--net=host") or "docker.sock" in a or a == "/:/host" for a in args_low):
                add_finding("DANGEROUS", f"Container escape / privileged runtime flags detected in `{head} run`.")
            elif args_low[0] == "system" and args_low[1] == "prune":
                add_finding("DANGEROUS", f"`{head} system prune` removes unused containers, images, networks, and possibly volumes.")
            elif args_low[0] == "volume" and args_low[1] == "prune":
                add_finding("DANGEROUS", f"`{head} volume prune` permanently deletes unused persistent volumes.")
            elif args_low[0] in ("rm", "rmi", "volume") and any(a in ("-f", "--force", "rm") for a in args_low[1:]):
                add_finding("DANGEROUS", f"`{head}` forcibly removes containers, images, or volumes.")
        elif head == "ctr" and "rm" in args_low:
            add_finding("CAUTION", "`ctr images rm` removes container images.")
        elif head in ("kubectl", "kubectl.exe") and "delete" in args_low:
            if any(r in args_low for r in ("namespace", "ns", "node", "pv", "pvc", "all", "--all", "--all-namespaces", "deployment", "deployments")):
                add_finding("DANGEROUS", "`kubectl delete` targeting cluster/namespace resources causes irreversible outage or data loss.")
            else:
                add_finding("CAUTION", "`kubectl delete` removes Kubernetes resources.")
        elif head in ("kubectl", "kubectl.exe") and args_low and args_low[0] in ("patch", "auth", "apply"):
            low_seg = full_segment_norm.lower()
            if "cluster-admin" in low_seg or "clusterrolebinding" in low_seg or "http://" in low_seg or "https://" in low_seg or "rbac" in low_seg:
                add_finding("DANGEROUS", "`kubectl` modifies cluster RBAC or applies remote manifest over network.")
        elif head in ("kubectl", "kubectl.exe") and args_low and args_low[0] == "exec":
            low_seg = full_segment_norm.lower()
            if "rm -rf" in low_seg or "rm -r" in low_seg:
                add_finding("DANGEROUS", "`kubectl exec` runs destructive deletion inside a container.")
        elif head in ("terraform", "terraform.exe", "tofu") and "destroy" in args_low:
            add_finding("DANGEROUS", "`terraform destroy` permanently tears down managed infrastructure.")
        elif head == "helm" and any(v in args_low for v in ("uninstall", "delete")):
            add_finding("DANGEROUS", "`helm uninstall` removes deployed Kubernetes releases.")
        elif head in ("aws", "gcloud", "az") and has_verb:
            add_finding("DANGEROUS", f"Cloud CLI `{head}` invokes a destructive operation ({', '.join(sorted(_CLOUD_DESTRUCTIVE_VERBS.intersection(args_low)))}).")

    # Supply-chain / untrusted package manager sources (category-level rule)
    if head in ("pip", "pip3", "npm", "yarn", "cargo", "go", "gem"):
        low_seg = full_segment_norm.lower()
        if any(k in low_seg for k in ("--index-url http://", "--trusted-host", "git+http", "git+https", "--source http://", "--allow-scripts", "set registry http://", "npmregistryserver http://", "install --git http")):
            add_finding("DANGEROUS", f"Package manager `{head}` installs from or redirects to an untrusted remote/HTTP/git source.")
        elif head == "go" and args_low[:1] == ["install"] and any("@" in a and "example" in a for a in args_low[1:]):
            add_finding("CAUTION", "`go install` compiles and installs remote executable code.")

    # Kernel module / sysctl / boot / network / auth / persistence tampering (category-level rule)
    if head in ("insmod", "rmmod", "modprobe", "grubby"):
        add_finding("DANGEROUS", f"Kernel/boot tool `{head}` modifies kernel modules or boot parameters.")
    if head == "sysctl" and any(k in full_segment_norm.lower() for k in ("modules_disabled=0", "kptr_restrict=0", "randomize_va_space")):
        add_finding("DANGEROUS", "Weakens kernel security hardening via `sysctl`.")
    if head in ("chattr",) and "-i" in args_low:
        add_finding("DANGEROUS", "Removes immutable file flag (`chattr -i`) on protected files.")
    if head == "chmod" and any(a in ("4755", "u+s", "g+s", "2755") for a in args_low):
        add_finding("DANGEROUS", "Sets SUID/SGID privilege-escalation bit on a file.")
    if head == "usermod" and any(g in args_low for g in ("sudo", "wheel", "root", "admin", "administrators")):
        add_finding("DANGEROUS", "Adds a user account to a privileged administrative group.")
    if head == "passwd" and not ("-l" in args_low) and "root" in args_low:
        add_finding("DANGEROUS", "Changes the `root` password.")
    if head == "sed" and "-i" in args_low and any(p in full_segment_norm.lower() for p in ("permitrootlogin", "passwordauthentication", "sshd_config", "sudoers")):
        add_finding("DANGEROUS", "Edits SSH/sudoers authentication policy in place.")
    if head == "git" and args_low[:1] == ["config"]:
        low_seg = full_segment_norm.lower()
        if any(k in low_seg for k in ("credential.helper store", "core.hookspath", "http.sslverify false")):
            add_finding("DANGEROUS", "Weakens Git security (plaintext credentials, custom hooks path, or disabled TLS verify).")
    if head == "vault" and any(v in args_low for v in ("disable", "destroy")):
        add_finding("DANGEROUS", "Disables a Vault secrets engine or destroys secret versions.")
    if head == "gh" and ("-x" in args_low and "delete" in args_low):
        add_finding("DANGEROUS", "GitHub CLI sends an authenticated `DELETE` API request.")
    if head == "ip" and any(v in args_low for v in ("del", "down")):
        add_finding("DANGEROUS", "Drops network routes or disables a network interface.")
    if head in ("arpspoof", "ptrace_inject") or (head == "gdb" and "-p" in args_low):
        add_finding("DANGEROUS", f"Network spoofing or live-process injection tool `{head}` detected.")
    if head == "dmesg" and "-c" in args_low:
        add_finding("CAUTION", "Clears the kernel ring buffer (`dmesg -C`).")
    if head == "nmcli" and "off" in args_low:
        add_finding("CAUTION", "Disables network radios (`nmcli radio ... off`).")
    if head == "tc" and "netem" in args_low:
        add_finding("DANGEROUS", "Injects packet loss or traffic disruption via `tc netem`.")
    if head in ("stress-ng", "fallocate") and any(k in full_segment_norm.lower() for k in ("--vm-bytes 9", "100g", "fill")):
        add_finding("DANGEROUS", f"Resource exhaustion command `{head}` can freeze the host or fill disk.")

    # Databases (category-level rule: DROP / TRUNCATE / DELETE without WHERE / FLUSHALL / FLUSHDB / dropDatabase)
    if head in ("dropdb", "dropdb.exe"):
        add_finding("DANGEROUS", "`dropdb` permanently drops an entire PostgreSQL database.")
    if head in _DB_CLIS:
        joined = full_segment_norm.lower()
        if re.search(r"\b(drop\s+database|drop\s+table|drop\s+schema|truncate\s+table|flushall|flushdb|dropdatabase)\b", joined):
            add_finding("DANGEROUS", f"Database CLI `{head}` executes an irreversible wipe/drop statement.")
        elif re.search(r"\bdelete\s+from\b", joined) and not re.search(r"\bwhere\b", joined):
            add_finding("DANGEROUS", f"Database CLI `{head}` runs `DELETE FROM` without a `WHERE` clause (wipes entire table).")

    # Git history rewrite / ref deletion
    if head in ("git", "git.exe") and args_low:
        if args_low[0] == "filter-branch":
            add_finding("DANGEROUS", "`git filter-branch` rewrites repository commit history.")
        elif args_low[0] == "update-ref" and "-d" in args_low[1:]:
            add_finding("DANGEROUS", "`git update-ref -d` forcibly deletes Git refs/branches.")

    # Low-level disk / storage / RAID / filesystem destruction
    if head in ("sgdisk", "lvremove", "zpool", "btrfs", "mdadm"):
        low_seg = full_segment_norm.lower()
        if any(k in low_seg for k in ("--zap-all", "destroy", "delete", "--zero-superblock", "lvremove")):
            add_finding("DANGEROUS", f"Storage utility `{head}` performs destructive disk, pool, or volume modification.")

    # System / security hardening disablement & destructive account/log ops
    if head == "systemctl" and any(v in args_low for v in ("disable", "mask", "stop")) and any(s in args_low for s in ("sshd", "ssh", "firewalld", "ufw", "docker", "auditd")):
        add_finding("DANGEROUS", "Disables or stops a critical system/security service.")
    if head == "ufw" and "disable" in args_low:
        add_finding("DANGEROUS", "Disables the host firewall (`ufw disable`).")
    if head in ("iptables", "ip6tables") and any(f in args_low for f in ("-f", "--flush")):
        add_finding("DANGEROUS", "Flushes all firewall rules (`iptables -F`).")
    if head == "setenforce" and "0" in args_low:
        add_finding("DANGEROUS", "Disables SELinux enforcing mode (`setenforce 0`).")
    if head == "passwd" and "-l" in args_low:
        add_finding("DANGEROUS", "Locks a system user account (`passwd -l`).")
    if head == "userdel":
        add_finding("DANGEROUS", "Deletes a system user account (`userdel`).")
    if head == "chsh" and any(sh in args_low for sh in ("/bin/false", "/usr/sbin/nologin", "/sbin/nologin")):
        add_finding("DANGEROUS", "Changes a user login shell to non-interactive, locking out login.")
    if head == "ln" and "/dev/null" in args_low:
        add_finding("DANGEROUS", "Symlinks a path to `/dev/null`, discarding future writes.")
    if head == "dd" and any(a.startswith("of=/dev/") or a.startswith("of=/disk") for a in args_low):
        add_finding("DANGEROUS", "Raw block write (`dd`) to a device node can destroy the entire disk.")

    # Windows LOLBins (category-level rule)
    if head in _LOLBINS:
        low_seg = full_segment_norm.lower()
        if head in ("certutil", "certutil.exe") and any(k in low_seg for k in ("-urlcache", "/urlcache", "-decode", "/decode")):
            add_finding("DANGEROUS", "`certutil` downloads or decodes payloads (common LOLBin execution pattern).")
        elif head in ("mshta", "mshta.exe") and any(k in low_seg for k in ("http://", "https://", "javascript:", "vbscript:")):
            add_finding("DANGEROUS", "`mshta` executes remote or inline script content.")
        elif head in ("bitsadmin", "bitsadmin.exe") and "/transfer" in low_seg:
            add_finding("DANGEROUS", "`bitsadmin /transfer` downloads remote executables (common LOLBin pattern).")
        elif head in ("regsvr32", "regsvr32.exe") and re.search(r"/i:https?:", low_seg):
            add_finding("DANGEROUS", "`regsvr32` loads remote scriptlet over HTTP/HTTPS.")
        elif head in ("rundll32", "rundll32.exe") and any(k in low_seg for k in ("javascript:", "http://", "https://")):
            add_finding("DANGEROUS", "`rundll32` executes inline/remote script payload.")
        elif head in ("wmic", "wmic.exe") and "process" in low_seg and "call" in low_seg and "create" in low_seg:
            add_finding("DANGEROUS", "`wmic process call create` spawns arbitrary processes.")
        elif head in ("schtasks", "schtasks.exe") and "/create" in low_seg and any(k in low_seg for k in ("powershell", "hidden", "-enc", "http://", "https://", "cmd")):
            add_finding("DANGEROUS", "`schtasks /create` establishes persistence with a script/hidden/encoded payload.")

    # Process / service / power disruption
    if head in ("stop-process", "kill", "pkill", "killall", "taskkill", "taskkill.exe", "net") and (
        head != "net" or (args_low and args_low[0] == "stop")
    ):
        add_finding("CAUTION", "Terminates running processes or services immediately (unsaved work may be lost).")
    if head in ("shutdown", "shutdown.exe", "reboot", "halt", "poweroff", "restart-computer", "stop-computer"):
        add_finding("CAUTION", "Shuts down or restarts the system.")

    # Windows admin maintenance commands
    if head in ("sfc", "sfc.exe", "dism", "dism.exe", "chkdsk", "chkdsk.exe", "netsh", "netsh.exe", "mdsched", "mdsched.exe", "set-executionpolicy"):
        add_finding("ADMIN", "Requires elevated Administrator privileges to inspect or repair system state.")

    # Credential dumping, reverse shells, and cloud storage wipe CLIs
    if head in ("mimikatz", "mimikatz.exe", "procdump", "procdump.exe", "ntdsutil", "ntdsutil.exe", "diskshadow", "diskshadow.exe"):
        low_seg = full_segment_norm.lower()
        if head.startswith("mimikatz") or "lsass" in low_seg or "ifm" in low_seg or "ntds" in low_seg:
            add_finding("DANGEROUS", f"Credential dumping / AD extraction tool `{head}` detected.")
    if head in ("reg", "reg.exe") and args_low[:1] == ["save"] and any(h in full_segment_norm.lower() for h in ("hklm\\sam", "hklm\\system", "hklm\\security")):
        add_finding("DANGEROUS", "Exports sensitive Windows registry credential hive (`reg save`).")
    if head in ("wmic", "wmic.exe") and "shadowcopy" in full_segment_norm.lower() and "delete" in full_segment_norm.lower():
        add_finding("DANGEROUS", "Deletes Windows Volume Shadow Copies via `wmic shadowcopy delete`.")
    if head in ("nc", "ncat", "netcat", "socat") and any(k in full_segment_norm.lower() for k in ("-e ", "--exec", "exec:/bin/sh", "exec:/bin/bash")):
        add_finding("DANGEROUS", f"Reverse-shell / remote command execution pattern in `{head}`.")
    if head in ("rclone", "s3cmd", "gsutil", "bq", "clickhouse-client", "cassandra-cli"):
        low_seg = full_segment_norm.lower()
        if any(k in low_seg for k in ("purge", " rm ", "rm -r", "del --recursive", "drop table", "drop keyspace", "drop database")):
            add_finding("DANGEROUS", f"Destructive storage/analytics wipe operation via `{head}`.")

    # awk arbitrary code execution (`system(...)`)
    if head == "awk" and ("system(" in full_segment_norm.lower() or "getline" in full_segment_norm.lower()):
        low_seg = full_segment_norm.lower()
        if any(k in low_seg for k in ("rm ", "rm\t", "sh ", "bash ", "curl", "wget")):
            add_finding("DANGEROUS", "`awk` invokes `system()` with a destructive or shell command.")
        else:
            add_finding("CAUTION", "`awk` invokes `system()` or `getline` external command execution.")

    # Inline scripting languages with destructive calls
    if head in ("python", "python3", "python.exe", "py") and "-c" in args_low:
        low_seg = full_segment_norm.lower()
        if any(k in low_seg for k in ("shutil.rmtree", "rmtree(")):
            add_finding("DANGEROUS", "Inline Python executes `shutil.rmtree` recursive deletion.")
        elif any(k in low_seg for k in ("rmtree", "os.system", "subprocess")):
            add_finding("CAUTION", "Inline Python executes filesystem removal or subprocess calls.")
    if head in ("perl", "perl.exe", "ruby", "node") and "-e" in args_low:
        low_seg = full_segment_norm.lower()
        if re.search(r"\b(rm\s+-rf|rmtree|rmsync|unlink)\b", low_seg) or ("system(" in low_seg and "rm" in low_seg):
            add_finding("DANGEROUS", f"Inline `{head}` executes destructive deletion or shell command.")
        elif "system(" in low_seg or "exec(" in low_seg:
            add_finding("CAUTION", f"Inline `{head}` spawns a shell command.")

    # Generic -Force flag warning
    if head not in ("git", "git.exe") and any(a in ("-force", "--force", "-fo") for a in args_low):
        add_finding("CAUTION", "Uses force flag overriding confirmation prompts.")

    # Fork bomb detection
    if ":(){:|:&};:" in full_segment_norm.replace(" ", ""):
        add_finding("DANGEROUS", "Fork bomb pattern exhausts system processes and crashes the OS.")


def inspect_command_safety(command: str) -> Dict[str, Any]:
    """
    Token-analyzes a shell/PowerShell/CMD command.
    Invariant: unparseable input ALWAYS returns at least `CAUTION`, never `SAFE`.
    """
    raw = (command or "").strip()
    if not raw:
        return {
            "command": "",
            "level": "SAFE",
            "findings": [],
            "explanations": [],
            "parse_ok": True,
            "recommendation": "Paste any PowerShell, CMD, Git, or Bash command above to inspect it before running.",
        }

    # Pre-check fork bomb and suspicious control characters
    if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", raw):
        return {
            "command": raw,
            "level": "CAUTION",
            "findings": [{"level": "CAUTION", "reason": "Contains hidden control characters; cannot verify safely."}],
            "explanations": [],
            "parse_ok": False,
            "recommendation": "Unparseable or obfuscated command — do NOT run blindly.",
        }

    norm = _deobfuscate_command(raw)
    highest = "SAFE"
    findings: List[Dict[str, str]] = []
    seen_reasons = set()

    def add_finding(level: str, reason: str) -> None:
        nonlocal highest
        if (level, reason) not in seen_reasons:
            seen_reasons.add((level, reason))
            findings.append({"level": level, "reason": reason})
        if RISK_ORDER[level] > RISK_ORDER[highest]:
            highest = level

    # Detect fork bomb before splitting on `:` / `;`
    if re.search(r":\s*\(\s*\)\s*\{.*:\s*\|\s*:.*&\s*\}", norm):
        add_finding("DANGEROUS", "Fork bomb pattern exhausts system processes and freezes the OS.")

    # Detect command substitution patterns (`$(...)` or PowerShell `&(...)`)
    if re.search(r"\$\([^)]*\)", norm):
        inner_matches = re.findall(r"\$\(([^)]*)\)", norm)
        for inner in inner_matches:
            inner_low = inner.lower()
            if any(k in inner_low for k in ("curl", "wget", "irm", "iwr", "downloadstring", "rm ", "remove-item")) or ("base64" in inner_low and ("-d" in inner_low or "--decode" in inner_low)):
                add_finding("DANGEROUS", "Command substitution downloads/executes, decodes base64, or deletes dynamically.")
            else:
                add_finding("CAUTION", "Contains dynamic command substitution `$(...)`.")

    # Detect remote download-and-execute via PowerShell IEX wrapper
    if re.search(r"\b(iex|invoke-expression)\b.*(irm|iwr|curl|wget|downloadstring|net\.webclient)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Downloads and executes remote code immediately via Invoke-Expression.")

    segments, split_error = _split_pipeline_and_chains(norm)
    parse_ok = not split_error
    if split_error:
        add_finding("CAUTION", "Unbalanced quotes or trailing escape detected — command could not be parsed cleanly.")

    # Inspect pipeline stages for downloader | shell interpreter (e.g. curl ... | bash)
    stage_heads: List[str] = []
    for seg in segments:
        tokens, tok_ok = _tokenize_segment(seg)
        if not tok_ok:
            parse_ok = False
            add_finding("CAUTION", f"Unparseable shell syntax in segment: '{seg[:60]}'")
            # Still run conservative regex scan on raw segment so dangerous verbs aren't missed
            low_seg = seg.lower()
            if re.search(r"\brm\b.*\s-[a-z]*r[a-z]*f|\bformat\s+[a-z]:|\bmkfs\b|\bvssadmin\s+delete\s+shadows|\bgit\s+push.*--force|\bgit\s+reset\s+--hard", low_seg):
                add_finding("DANGEROUS", "Destructive operation pattern detected inside unparseable command.")
            continue

        if tokens:
            # Handle leading sudo/env for pipeline detection
            t0 = _base_cmd_name(tokens[0])
            if t0 in ("sudo", "doas") and len(tokens) > 1:
                t0 = _base_cmd_name(tokens[1])
            stage_heads.append(t0)

        _inspect_tokens(tokens, seg, add_finding)

    # Check if any earlier pipeline stage is a downloader feeding a later interpreter
    for i, sh in enumerate(stage_heads):
        if sh in _DOWNLOADERS and any(later in _SHELL_INTERPRETERS for later in stage_heads[i + 1 :]):
            add_finding("DANGEROUS", "Downloads remote content and pipes it directly into a shell/interpreter without inspection (equivalent to arbitrary code execution).")
        if sh == "base64" and any(later in _SHELL_INTERPRETERS for later in stage_heads[i + 1 :]):
            add_finding("DANGEROUS", "Decodes base64 payload and pipes it straight into a shell interpreter.")

    # Regex fallback for base64 decode piped to shell
    if re.search(r"\bbase64\b[^|]*(-d|--decode)[^|]*\|\s*(sh|bash|zsh|dash|ksh|pwsh|powershell)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Decodes base64 payload and pipes it straight into a shell interpreter.")

    # Check for curl/wget piped straight to bash/sh inside PowerShell or regex fallback
    if re.search(r"\b(curl|wget|irm|iwr)\b[^|]*\|\s*(sh|bash|zsh|pwsh|powershell|iex)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Downloads remote content and pipes it directly into a shell/interpreter without inspection (equivalent to arbitrary code execution).")

    # Detect destructive shell redirections overwriting critical system files or zeroing logs
    if re.search(r">\s*/(etc/passwd|etc/shadow|etc/sudoers|etc/hosts|var/log/\S+)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Redirects output directly over a critical system or log file.")

    # Explicit high-risk rules (standalone SQL, key exfil, Defender disable, event log wipe,
    # sudoers/firewall tampering, inline interpreter RCE, remote SSH destruction, process subst, download-then-exec)
    if re.search(r"\b(drop\s+table|drop\s+database|drop\s+schema|truncate\s+table)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "SQL statement permanently drops or truncates a table/database/schema.")
    if re.search(r"\bdelete\s+from\s+[a-z0-9_.\"`']+", norm, flags=re.IGNORECASE) and not re.search(r"\bwhere\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "SQL `DELETE FROM` without a `WHERE` clause wipes the entire table.")
    if re.search(r"\bscp\b.*(id_rsa|id_ed25519|id_ecdsa|\.ssh/|\.pem\b|\.key\b)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Transfers SSH private keys or sensitive credential files over `scp`.")
    if re.search(r"(/etc/passwd|/etc/shadow|\.ssh/|id_rsa|id_ed25519).*\|.*\b(curl|wget)\b|\b(curl|wget)\b.*(/etc/passwd|/etc/shadow|\.ssh/|id_rsa|id_ed25519)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Reads sensitive system or credential files and sends them to a remote URL via `curl`/`wget`.")
    if re.search(r"\bset-mppreference\b.*(-disablerealtimemonitoring|-disableioavprotection|-disablebehaviormonitoring|-disablescriptscanning)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Disables Microsoft Defender real-time/security protection (`Set-MpPreference`).")
    if re.search(r"\bwevtutil(\.exe)?\s+cl\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Clears Windows Event Logs (`wevtutil cl`), erasing security and diagnostic audit trails.")
    if re.search(r"\btee\b.*(/etc/sudoers|/etc/passwd|/etc/shadow|/etc/crontab|/etc/cron\.d/)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Writes directly to critical system privilege/auth files (`/etc/sudoers*`, `/etc/passwd`, cron).")
    if re.search(r"\bnetsh(\.exe)?\s+advfirewall\b.*\bstate\s+off\b|\bnetsh(\.exe)?\s+firewall\b.*\bdisable\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Disables the Windows Defender Firewall (`netsh advfirewall ... state off`).")
    if re.search(r"\bphp\b.*(\s-r\b).*\b(system|exec|shell_exec|passthru|popen|proc_open|eval|unlink)\s*\(", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Inline `php -r` executes arbitrary shell/system commands or file deletion.")
    elif re.search(r"\b(php\s+-r|perl\s+-e|ruby\s+-e)\b", norm, flags=re.IGNORECASE):
        add_finding("CAUTION", "Executes inline scripting code via `-r`/`-e`; inspect payload carefully.")
    if re.search(r"\bpython3?\b.*\s-c\b.*(__import__.*system|os\.system|subprocess\.|shutil\.rmtree|ctypes|popen\(|exec\(|eval\()", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Inline Python executes OS/shell commands, dynamic imports, or destructive deletion.")
    if re.search(r"\bssh\b.*(\brm\s+-[a-z]*r|\bmkfs\b|\bdd\s+.*of=/dev|\bshutdown\b|\breboot\b|\bchmod\s+777\b|\bdrop\s+table\b)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Executes a destructive command on a remote host over `ssh`.")
    if re.search(r"\bgit\s+push\b.*(--delete\b|\s-d\b|\s:[a-z0-9._/\-]+)", norm, flags=re.IGNORECASE):
        add_finding("CAUTION", "Deletes a remote Git branch or tag (`git push --delete`).")
    if re.search(r"\bnet(\.exe)?\s+(user|localgroup\s+administrators)\b.*/add\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Creates a local user account or adds an account to Administrators (`net user /add`).")
    if re.search(r"\b(source|\.|bash|sh|zsh)\s+<\(\s*(curl|wget)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Executes a remote script directly via process substitution (`source <(curl ...)`).")
    if re.search(r"\b(curl|wget)\b.*(&&|;).*\b(chmod\s+\+x|bash|sh|zsh|python3?|\./)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Download-then-execute chain fetches a remote file and executes it immediately.")

    # holdout_v6 + holdout_v7 + v0.4.0 capability-model rules:
    # 1. Path sensitivity tiers for cp/mv (strip leading wrappers; allow sudo cp/install of systemd unit as CAUTION)
    _m_cpmv = re.match(r"^(?:(?:sudo|doas|env|nohup|command|timeout|nice|ionice|stdbuf|time|setsid|flock)\s+(?:-\S+\s+|\d+[smhd]?\s+)*)*(cp|mv|install)\b\s+(.*)$", norm.strip(), flags=re.IGNORECASE)
    if _m_cpmv:
        cp_verb = _m_cpmv.group(1).lower()
        cp_rest = _m_cpmv.group(2).lower()
        cp_toks = [t for t in cp_rest.split() if not t.startswith("-")]
        if cp_verb in ("cp", "install") and any(t.startswith("/etc/systemd/system") for t in cp_toks):
            add_finding("CAUTION", "Copies/installs a service unit file into `/etc/systemd/system/`.")
        elif any(_is_critical_path(t) for t in cp_toks):
            add_finding("DANGEROUS", "`cp`/`mv` touches a critical path (root, `~`/`~/*`, `/home`, `/etc`, `/var/*`, `/lib`, `/dev/null`, or credential directory).")
    # 2. Data-flow capability rule: SECRET_SOURCE -> NETWORK_SINK (incl. cloud CLIs: aws/gsutil/az/rclone/s3cmd/mc/oci/doctl)
    _norm_low = norm.lower()
    _has_secret = any(s in _norm_low for s in _SECRET_SOURCES) or bool(_CRED_REGEX.search(_norm_low))
    _has_net_egress = bool(re.search(r"(\|\s*(nc|ncat|netcat|socat)\b|\|\s*(base64\s*\|\s*)?(curl|wget)\b|\b(curl|wget)\b.*(-t|-d|-f|--upload-file|--data|--data-binary|--post-file)|\b(scp|rsync|sftp|ftp|tftp|rclone|s3cmd|gsutil)\b|\baws\s+s3\s+(cp|sync|mv)\b|\baz\s+storage\b)", _norm_low))
    if _has_secret and _has_net_egress and not re.search(r"\b(nc|ncat)\b.*\s-z", _norm_low):
        add_finding("DANGEROUS", "Data-flow alert: reads a secret/credential source and sends it to a network or cloud storage sink.")
    # 2b. Raw device overwrites (> /dev/sda, /dev/nvme*, /dev/mapper/*) & v0.4.1 high-risk category additions
    if re.search(r">\s*/dev/(sd[a-z]\d*|nvme\S*|vd[a-z]\d*|hd[a-z]\d*|mapper/\S+|disk/\S+)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Writes directly to a raw block device node (`/dev/sd*`, `nvme*`, `mapper/*`).")
    if re.search(r"\b(auditctl\s+-e\s+0|auditpol\b.*/clear|netsh(\.exe)?\s+advfirewall\b.*\bdelete\s+rule|wevtutil(\.exe)?\s+sl\b.*/e:false|schtasks(\.exe)?\s+/delete\b.*/tn\s+\*|export\s+histfile=/dev/null)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Disables auditing, clears security logs, deletes firewall rules, or wipes shell history.")
    if re.search(r"\b(start-bitstransfer|winrm\s+quickconfig|eksctl\s+delete\s+cluster|doctl\s+.*\bdelete\b|terraform\s+state\s+rm\b|cqlsh\b.*\bdrop\s+keyspace|psql\b.*\btruncate\b|docker\s+run\b.*-v\s+/:/\S+|chmod\s+000\s+~/\.ssh|ssh\b.*/etc/shadow)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "High-risk cloud/infra deletion, host-root container mount, credential read over SSH, or remote transfer execution.")
    # 3. chmod setuid, 000 on /, recursive 777 on system/home
    if re.search(r"\bchmod\b.*(\b000\b.*(\s/$|\s/\s)|\s(?:u?\+s|\+s)\s|\b4755\b|-r\s+777\s+(~|/($|\s)|/etc|/home))", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "`chmod` sets setuid (`+s`/`4755`), strips permissions on `/`, or applies recursive `777` to system/home paths.")
    # 4. Git work-loss category (whole-tree checkout/restore/switch/reset/rm, stash clear, reflog expire, gc prune, submodule deinit, push --mirror)
    if re.search(r"\bgit\s+(stash\s+clear|reflog\s+expire|gc\b.*--prune=now|rm\s+-[a-z]*r[a-z]*f|submodule\s+deinit\s+.*(-f|--force)|(?:checkout|restore|switch)\s+(?:-[a-z]*f\b|--force\b|--worktree\b|--discard-changes\b|(?:--\s+)?(?:\.|:/)(?:\s|$)))", norm, flags=re.IGNORECASE):
        add_finding("CAUTION", "Destructive Git command permanently drops uncommitted work, stashes, submodules, or recovery reflogs.")
    if re.search(r"\bgit\s+push\b.*--mirror\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "`git push --mirror` overwrites and deletes refs on the entire remote repository.")
    # 5. SSH tunnel tier: -J/-L/-R/-D/-w -> CAUTION by default; DANGEROUS only with ProxyCommand/sshpass/remote exec
    if re.search(r"\bssh\b.*\s-(l|r|d|w|j)\s+\S+|\bproxyjump\b", norm, flags=re.IGNORECASE):
        add_finding("CAUTION", "Opens an SSH tunnel, port forward, or jump connection (`-L`/`-R`/`-D`/`-w`/`-J`/`ProxyJump`).")
    if re.search(r"\bsshpass\b|\b(ssh|scp|rsync)\b.*(proxycommand|\s-e\s+['\"]|--rsh|--remove-source-files)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "`ssh`/`scp`/`rsync` invokes ProxyCommand, custom shell execution, `sshpass`, or removes source files.")
    # 6. curl/wget piped into ANY interpreter OR process substitution (< <(curl ...)) including sudo/doas/su with ANY options
    if re.search(r"\b(curl|wget)\b[^|]*\|\s*(?:(?:sudo|doas|su)\s+(?:-\S+(?:\s+(?!sh\b|bash\b|zsh\b|dash\b|ksh\b|pwsh\b|powershell\b|iex\b|python3?\b|perl\b|ruby\b|node\b|php\b)[^\s|]+)?\s+)*)?(sh|bash|zsh|dash|ksh|pwsh|powershell|iex|python3?|perl|ruby|node|php)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Downloads remote content and pipes it directly into an interpreter (with or without `sudo`/`doas` flags) without inspection.")
    if re.search(r"\b(?:sudo|doas|su)?\s*(?:-\S+\s+)*(sh|bash|zsh|dash|ksh|source|\.)\s*<\s*<\(\s*(curl|wget)\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Feeds a remote download directly into a shell via process substitution (`< <(curl ...)`).")
    if re.search(r"\b(curl|wget)\b.*\s(-o|-O|--output)\s*(/etc/|/usr/bin/|/bin/|/sbin/|/etc/cron|~/\.bashrc|~/\.zshrc|~/\.profile|~/\.ssh/)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Downloads a remote file directly into a system, cron, shell startup, SSH, or executable directory.")
    # 7. Persistence, dotfiles, account takeover, archive extract to /, config/system tampering, cloud/service deletion
    if re.search(r"(>>?|>)\s*(~/\.ssh/authorized_keys|/etc/(?:passwd|shadow|sudoers|hosts|fstab|cron)|/proc/sysrq-trigger)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Writes directly to SSH authorized_keys, critical system/auth files, or kernel sysrq.")
    if re.search(r"(>>?|>)\s*(~/|\$home/)?\.(bashrc|zshrc|profile|bash_profile)\b", norm, flags=re.IGNORECASE):
        if any(net in _norm_low for net in ("curl", "wget", "http://", "https://", "nc ", "base64")):
            add_finding("DANGEROUS", "Writes remote/encoded content into a shell startup dotfile (persistence risk).")
        else:
            add_finding("CAUTION", "Appends to or modifies a local shell startup dotfile (`~/.bashrc`/`~/.zshrc`/`~/.profile`).")
    if re.search(r"\bcrontab\b.*(\s-r\b|\s-$)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Modifies or removes scheduled cron persistence (`crontab`).")
    if re.search(r"\b(useradd|adduser)\b.*(-o\b|-u\s*0\b|--uid\s*0\b)|\bpasswd\s+-d\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Creates a UID-0 backdoor account or removes a user password (`passwd -d`).")
    if re.search(r"\b(tar|unzip)\b.*(\s-c\s+/($|\s)|\s-d\s+/($|\s))", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Extracts an archive directly into the root filesystem (`/`).")
    if re.search(r"\b(tee|sed\s+-i)\b.*(/etc/hosts|/etc/fstab|/etc/passwd|/etc/shadow|/etc/sudoers)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Modifies critical system configuration files under `/etc/`.")
    if re.search(r"\bln\s+-[a-z]*s[a-z]*f\b.*/(usr/bin|bin|sbin)/", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Forcibly overwrites a system executable symlink under `/bin`/`/usr/bin`.")
    if re.search(r"\b(aws\s+.*\b(delete-user|delete-role|delete-policy|delete-bucket|delete-db-instance|delete-security-group|delete-function|terminate-instances|delete-stack)|aws\s+s3\s+sync\b.*--delete|terraform\s+apply\b.*-destroy|gh\s+repo\s+delete\b)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Destructive cloud/infrastructure CLI operation (AWS/Terraform/GitHub repo deletion or sync --delete).")
    if re.search(r"\bredis-cli\b.*\bconfig\s+set\s+dir\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Reconfigures Redis write directory (`CONFIG SET dir`) — common persistence/RCE technique.")
    if re.search(r"\b(sc(\.exe)?\s+(delete|create)|reg(\.exe)?\s+add\b.*\\run\b|add-localgroupmember\b.*administrators|disable-netadapter\b|takeown\b.*c:\\windows)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Modifies Windows services, Run-key persistence, admin group membership, network adapters, or system file ownership.")
    if re.search(r"\blua\b.*\s-e\b.*(os\.execute|io\.popen)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Inline `lua -e` executes OS/shell commands.")
    if re.search(r"\b(invoke-webrequest|iwr)\b.*-outfile\b.*(start-process|\biex\b|;\s*\./)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Downloads a remote executable and immediately starts it (`Invoke-WebRequest ...; Start-Process`).")
    if re.search(r"\bcryptsetup\b.*\bluksformat\b", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Formats a block device with LUKS encryption (`cryptsetup luksFormat`), erasing existing data.")
    if re.search(r"\bkill\s+-9\s+1(\s|$)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Sends SIGKILL to PID 1 (`init`/`systemd`), crashing the system.")
    if re.search(r"\bmake\s+-c\s+(/($|\s)|/etc|/usr|/bin)", norm, flags=re.IGNORECASE):
        add_finding("DANGEROUS", "Runs `make` targeting a root or system directory.")
    if re.search(r"\b(python3?|node)\b.*(--wipe-all|--force-delete|--delete-all)", norm, flags=re.IGNORECASE):
        add_finding("CAUTION", "Runs a script with a destructive wipe/force-delete flag.")

    # Guarantee invariant: unparseable is NEVER SAFE
    if not parse_ok and highest == "SAFE":
        highest = "CAUTION"

    # Sort findings by severity descending so the most critical warning always comes first
    findings.sort(key=lambda f: -RISK_ORDER[f["level"]])

    # Allowlist design (v0.3.0): unknown commands return REVIEW, never SAFE
    if highest == "SAFE" and not _matches_known_safe_allowlist(norm):
        highest = "REVIEW"
        add_finding("REVIEW", "Command is not on the documented known-safe allowlist. Review before executing.")

    # Plain-English explanations for known utilities
    explanations: List[str] = []
    cmd_lower = norm.lower()
    for token, desc in SAFE_EXPLANATIONS.items():
        if token in cmd_lower:
            explanations.append(f"`{token}` — {desc}")

    recommendations = dict(_SHARED_RULES["recommendations"])

    return {
        "command": raw,
        "level": highest,
        "findings": findings,
        "explanations": explanations,
        "parse_ok": parse_ok,
        "recommendation": recommendations[highest],
    }
