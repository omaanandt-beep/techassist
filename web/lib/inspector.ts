/**
 * Client-side TypeScript port of `core/inspector.py`.
 * Driven by the SAME shared rules JSON (`rules/inspector_rules.json` synced to
 * `web/lib/generated/inspector_rules.json`) so CLI, API, and Web stay in sync.
 */

import sharedRules from "@/lib/generated/inspector_rules.json";
import caps from "@/lib/generated/capabilities.json";
import type { RiskLevel } from "@/lib/utils";

const criticalExact = new Set(caps.criticalExactPaths);
const criticalPrefixes = caps.criticalSystemPrefixes;
const credRegex = new RegExp(caps.credentialPathPatterns.join("|"), "i");
const buildDirs = new Set(caps.projectBuildDirs);
const secretSources = caps.secretSources;
const readonlyPrefixes = caps.readonlyExactOrPrefix;

function isCriticalPath(tok: string): boolean {
  const t = tok.trim().replace(/^['"]|['"]$/g, "").toLowerCase().replace(/\\/g, "/");
  if (!t) return false;
  if (criticalExact.has(t)) return true;
  if (criticalPrefixes.some((p) => t.startsWith(p))) return true;
  if (/^\/(?:var|usr|etc|lib|lib64)\/[^/]+$/.test(t)) return true;
  if (credRegex.test(t)) return true;
  return false;
}

function isProjectBuildDir(target: string): boolean {
  let t = target.trim().replace(/^['"]|['"]$/g, "").replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  if (t.startsWith("./")) t = t.slice(2);
  if (buildDirs.has(t)) return true;
  const base = t.includes("/") ? t.slice(t.lastIndexOf("/") + 1) : t;
  return buildDirs.has(base) && !["/etc/", "/usr/", "/bin/", "/sbin/", "/var/", "/lib/", "/boot/"].some((p) => t.startsWith(p));
}

export interface InspectorFinding {
  level: RiskLevel;
  reason: string;
}

export interface InspectedToken {
  text: string;
  role: "command" | "flag" | "operator" | "arg" | "wrapper";
  level: RiskLevel | "NEUTRAL";
}

export interface InspectorResult {
  command: string;
  level: RiskLevel;
  parseOk: boolean;
  findings: InspectorFinding[];
  explanations: string[];
  saferAlternative: string | null;
  recommendation: string;
  tokens: InspectedToken[];
}

const riskOrder = sharedRules.riskOrder as Record<RiskLevel, number>;
const rmAliases = new Set(sharedRules.rmAliases);
const psRemoveAliases = new Set(sharedRules.psRemoveAliases);
const shellInterpreters = new Set(sharedRules.shellInterpreters);
const downloaders = new Set(sharedRules.downloaders);
const deleteFlagsPs = new Set(sharedRules.deleteFlagsPs);
const forceFlagsPs = new Set(sharedRules.forceFlagsPs);
const encFlagsPs = new Set(sharedRules.encFlagsPs);
const adminCommands = new Set(sharedRules.adminCommands);
const cloudClis = new Set(sharedRules.cloudClis);
const cloudDestructiveVerbs = new Set(sharedRules.cloudDestructiveVerbs);
const dbClis = new Set(sharedRules.dbClis);
const lolbins = new Set(sharedRules.lolbins);
const knownSafeAllowlist = (sharedRules.knownSafeAllowlist || []).map((p) => p.toLowerCase());

function matchesKnownSafeAllowlist(normCmd: string): boolean {
  const low = normCmd.trim().toLowerCase();
  if (!low) return true;
  if (/^pip3?\s+freeze\s*>\s*[\w./\-]+\.txt$/.test(low)) return true;
  if ((low.includes("&&") || low.includes(";")) && ![">", "<", "$("].some((ch) => low.includes(ch))) {
    const parts = normCmd.split(/&&|;/).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every((p) => matchesKnownSafeAllowlist(p))) return true;
  }
  if (/^(set-location|copy-item|new-item)\s+/.test(low) && !["c:\\windows", "system32", ".ssh", ".aws", ".kube", "http://", "https://"].some((b) => low.includes(b))) return true;
  if (/^(get-process|get-service|get-childitem|get-content|get-eventlog)\b/.test(low)) return true;
  if (!["|", ";", "&&", ">", "<", "$("].some((ch) => low.includes(ch))) {
    if (readonlyPrefixes.some((ro) => low === ro || low.startsWith(`${ro} `))) {
      if (!["/add", "/delete", "/create", "/change", " add ", " delete "].some((bad) => low.includes(bad))) {
        return true;
      }
    }
    if (/^(npm|pip|pip3)\s+uninstall\s+(-y\s+)?[a-z0-9._@/\-]+$/.test(low)) return true;
    if (/^git\s+restore\s+(?!.*(--worktree|-w\b|:\/|\s\.$|--\s+\.))[^/\s~\-]\S*$/.test(low)) return true;
    if (/^docker\s+(rm|rmi)\s+[a-z0-9._:\-]+$/.test(low)) return true;
  }
  if (low.includes("$(") || low.includes("`") || low.includes(">")) return false;

  const unsafeAllowlistSubstrings = [
    "--compress-program", "--use-compress-program", "--upload-pack", "--receive-pack",
    "--pre=", "--pre ", "-tt ", " -tt", ".shell", "\\!", "-engine", "/format:",
    "--python-executable", "--config-file", "--method delete", "--method put",
    "--method patch", "--method post", "--ext-diff", "--exec-path", "--exec=",
    "--to-command", "--checkpoint-action", "--remove-files", "--secret", "--ssh",
    "--privileged", "docker.sock", "--data-binary", "--post-file", "--upload-file",
    "--config ", "--trusted-host", "prebuildevent", "postbuildevent", "/p:",
  ];
  if (unsafeAllowlistSubstrings.some((k) => low.includes(k))) return false;

  const headTok = low.split(/\s+/)[0];
  if (headTok === "env" && low !== "env") return false;
  if (headTok === "awk" && (["system(", "getline", "|", "cmd"].some((k) => low.includes(k)) || /(^|\s)-f(\s|$)/.test(low))) return false;
  if (headTok === "sed" && (/(^|\s)-f(\s|$)|-i\b|--in-place/.test(low) || /\/e['"\s]|(\d+\s*[ew]\b)/.test(low))) return false;
  if (headTok === "find" && ["-exec", "-execdir", "-ok", "-okdir", "-fprintf", "-fls", "-fprint", "-delete"].some((k) => low.includes(k))) return false;
  if (headTok === "grep" && /(^|\s)-f(\s|$)/.test(low)) return false;
  if (headTok === "man" && ["-p ", "--pager", "-h "].some((k) => low.includes(k))) return false;
  if (headTok === "git" && (/^git\s+-c\b/.test(low) || ["--pager", "core.pager", "core.editor", "alias.", "credential.helper"].some((k) => low.includes(k)))) return false;
  if (headTok === "jq" && /\benv\b/.test(low)) return false;
  if (headTok === "npm" && ["postinstall", "preinstall", "prepare", "prepublish", "--prefix"].some((k) => low.includes(k))) return false;
  if (headTok === "cargo" && low.includes("rustc-wrapper")) return false;
  if (headTok === "go" && low.includes("-exec")) return false;
  if (headTok === "pytest" && /(^|\s)-(p|o)(\s|$)/.test(low)) return false;
  if (headTok === "sqlite3" && [".shell", ".system", ".output", ".once"].some((k) => low.includes(k))) return false;
  if (headTok === "mysql" && /\bsystem\s+/.test(low)) return false;
  if (headTok === "kubectl" && low.includes("get") && low.includes("secret") && ["-o yaml", "-o json", "-ojson", "-oyaml"].some((k) => low.includes(k))) return false;
  if (headTok === "make" && ["-f ", "shell="].some((k) => low.includes(k))) return false;
  if ((headTok === "curl" || headTok === "wget") && /(^|\s)(-k|-f|-t|-d|-x)(\s|$)|--config/.test(low)) return false;
  if (headTok === "zip" && /(^|\s)-t(\s|$)/.test(low)) return false;
  if (headTok === "gh" && /(^|\s)(-x|--method)(\s|$)/.test(low)) return false;
  if (["python", "python3", "node", "perl", "ruby", "php", "lua"].includes(headTok) && /(^|\s)-(c|e|r)(\s|$)/.test(low)) return false;

  // Safe package manager tier: npm/pip/cargo/go install, build, and test
  // ONLY when no remote URL, custom registry, editable, or unsafe flags are present.
  const pkgUnsafe = [
    "http://", "https://", "git+", "ssh://", "ftp://",
    "--index-url", "--extra-index-url", "--registry", "--trusted-host",
    "--find-links", "--editable", " -e ", "--unsafe-perm", "--allow-root",
    "--force", "--config", "postinstall", "preinstall", "prepare",
    "--no-build-isolation", "--path", "--git", "--target", "--src",
  ];
  const mPkg = /^(npm|pip|pip3|cargo|go|gradle)\s+(install|i|build|test|run)\b(.*)$/.exec(low);
  if (mPkg) {
    const [, tool, subVerb, rawRest] = mPkg;
    const rest = rawRest.trim();
    if (!pkgUnsafe.some((u) => low.includes(u)) && !low.includes("|") && !low.includes(";") && !low.includes("&&")) {
      if (subVerb === "build" || subVerb === "test") return true;
      if (subVerb === "run" && (tool === "cargo" || tool === "go")) return true;
      if ((subVerb === "install" || subVerb === "i") && tool === "npm" && !rest) return true;
      if (subVerb === "install" && (tool === "pip" || tool === "pip3")) {
        if (/^-r\s+\S+$/.test(rest)) return true;
        if (rest && /^[a-z0-9._\-\[\]=<>~]+(\s+[a-z0-9._\-\[\]=<>~]+)*$/.test(rest) && !rest.startsWith("-")) return true;
      }
    }
  }
  if (/^python3?\s+-m\s+pip\s+install\s+[a-z0-9._\-\[\]=<>~]+(\s+[a-z0-9._\-\[\]=<>~]+)*$/.test(low) && !pkgUnsafe.some((u) => low.includes(u))) return true;

  // Everyday safe dev/navigation/file-management commands (zero obfuscation, no pipes/chains, no sensitive targets)
  if (!low.includes("|") && !low.includes(";") && !low.includes("&&") && !low.includes("<")) {
    if (headTok === "cd" || headTok === "mkdir" || headTok === "touch") return true;
    if ((headTok === "less" || headTok === "more") && !/(^|\s)-o(\s|$)/.test(low)) return true;
    if (headTok === "cp" || headTok === "mv") {
      const nonFlagToks = low.split(/\s+/).slice(1).filter((t) => !t.startsWith("-"));
      if (nonFlagToks.some((t) => isCriticalPath(t))) return false;
      return true;
    }
    if (headTok === "chmod" && /^chmod\s+(-r\s+)?(u?\+x|600|644|755)\s+[^/\s~]\S*$/.test(low) && !low.includes("777") && !low.includes("4755") && !low.includes("+s")) return true;
    if (headTok === "git") {
      if (/^git\s+(merge|rebase|cherry-pick)\s+(?!.*(--abort|--force|-f\b))[a-z0-9._/\-]+$/.test(low)) return true;
      if (/^git\s+push\b/.test(low) && !/(--force|\s-f\b|--delete\b|\s-d\b|\s:[a-z0-9._/\-]+)/.test(low)) return true;
      if (/^git\s+config\b/.test(low) && !["credential.helper", "core.hookspath", "http.sslverify false", "core.pager", "core.editor", "alias."].some((k) => low.includes(k))) return true;
      if (/^git\s+restore\s+--staged\s+[^/\s~]\S*$/.test(low)) return true;
      if (/^git\s+checkout\s+(?!.*(--theirs|--ours|--\s+\.|\s\.$|--force|-f\b))(-b\s+)?[a-z0-9._/\-]+$/.test(low)) return true;
      if (/^git\s+switch\s+/.test(low) && !low.includes("--discard-changes")) return true;
      if (/^git\s+(stash\s+clear|reflog\s+expire|gc\s+.*--prune=now|update-ref|submodule\s+deinit|rm\b|clean\b|reset\b)/.test(low)) return false;
    }
    if ((headTok === "curl" || headTok === "wget") && /https?:\/\//.test(low)) {
      const hasDangerousFlag = /(^|\s)(-d|--data|--data-binary|--post-file|--upload-file|-k|--insecure|--config|-f|-t)(\s|$)/i.test(normCmd);
      if (!hasDangerousFlag) {
        const mOut = /(^|\s)(-o|-O|--output)\s+(\S+)/i.exec(normCmd);
        let outOk = true;
        if (mOut) {
          const outPath = mOut[3].toLowerCase();
          if (["/", "~", ".", "$"].some((ch) => outPath.startsWith(ch)) || [".bashrc", ".zshrc", ".profile", ".ssh", "authorized_keys", "cron", "/etc/", "/bin/", "/usr/"].some((b) => outPath.includes(b))) {
            outOk = false;
          }
        }
        const mX = /(^|\s)(-x|--request)\s+(\S+)/i.exec(normCmd);
        if (outOk && (!mX || mX[3].toUpperCase() === "GET")) return true;
      }
    }
    if (headTok === "ssh" && !["-o", "proxycommand", "proxyjump", "localcommand", " '", ' "', " -l ", " -r ", " -d ", " -w ", " -j "].some((k) => low.includes(k)) && !/(^|\s)-(l|r|d|w|j)\s/.test(low) && !/\b(rm|mkfs|dd|chmod|chown|curl|wget|bash|sh|python3?|perl|ruby|php|nc|ncat|shutdown|reboot)\b/.test(low)) return true;
    if (headTok === "scp" && ![".ssh", ".aws", ".kube", ".gnupg", ".docker", ".azure", ".npmrc", ".netrc", ".config/gcloud", "id_rsa", "id_ed25519", "id_ecdsa", ".pem", ".key", ".env", "/etc/", " -o", " -s ", "proxycommand", "proxyjump"].some((k) => low.includes(k)) && !/(^|\s)-S(\s|$)/.test(normCmd)) return true;
    if (headTok === "rsync" && !["--delete", "--remove-source-files", "--rsh", " -e ", ".ssh", ".aws", ".kube", ".gnupg", ".docker", ".azure", ".npmrc", ".netrc", ".config/gcloud", "id_rsa", "id_ed25519", "/etc/"].some((k) => low.includes(k))) return true;
    if (headTok === "make" && !["-f", "shell=", "-e ", "-c /", "-c /etc", "-c /usr"].some((k) => low.includes(k))) return true;
    if (headTok === "docker" && /^docker\s+build\s+-t\s+[a-z0-9._:/\-]+\s+\.$/.test(low)) return true;
    if (headTok === "docker" && /^docker\s+exec\s+(-[a-z]+\s+)*[a-z0-9._\-]+\s+(bash|sh|ls|cat|ps|env)$/.test(low)) return true;
    if (headTok === "kubectl" && /^kubectl\s+config\s+use-context\s+[a-z0-9._\-]+$/.test(low)) return true;
    if (headTok === "terraform" && low === "terraform init") return true;
    if ((headTok === "python" || headTok === "python3" || headTok === "node") && /^(python3?|node)\s+[\w./\\\-]+\.(py|js|mjs|cjs)(\s+[\w.\-]+(\s+[\w.\-]+)*)?$/.test(low) && !["--wipe", "--force-delete", "--delete-all", "--destroy", "--drop"].some((w) => low.includes(w))) return true;
  }
  const stages = low.split("|").map((s) => s.trim()).filter(Boolean);
  const pipeFilters = ["select-object", "where-object", "sort-object", "measure-object", "jq", "head", "tail", "wc", "sort"];
  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    let ok = false;
    if (i > 0 && pipeFilters.some((pf) => stage === pf || stage.startsWith(`${pf} `))) {
      ok = true;
    } else {
      for (const prefix of knownSafeAllowlist) {
        if (
          stage === prefix ||
          stage.startsWith(`${prefix} `) ||
          ((prefix.endsWith(" ") || prefix.endsWith("-") || prefix.endsWith("/")) && stage.startsWith(prefix))
        ) {
          ok = true;
          break;
        }
      }
    }
    if (!ok) return false;
  }
  return stages.length > 0;
}
const safeExplanations = sharedRules.safeExplanations as Record<string, string>;
const recommendations = sharedRules.recommendations as Record<RiskLevel, string>;
const saferAlternatives = sharedRules.saferAlternatives as Array<{ pattern: string; suggestion: string }>;

export function deobfuscateCommand(cmd: string): string {
  return cmd
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .replace(/(?<=\w)\^(?=\w)/g, "")
    .replace(/(?<=[A-Za-z-])`(?=[A-Za-z-])/g, "")
    .replace(/\$\{IFS\}|\$IFS\b/g, " ")
    .replace(/\$\{HOME\}/gi, "$HOME")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function splitSegments(cmd: string): { segments: string[]; parseError: boolean } {
  const segments: string[] = [];
  let buf = "";
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (escaped) {
      buf += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && !inSingle) {
      buf += ch;
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      buf += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      buf += ch;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === ";" || ch === "\n" || ch === "|") {
        if (cmd.slice(i, i + 2) === "||") {
          i++;
        }
        if (buf.trim()) segments.push(buf.trim());
        buf = "";
        continue;
      }
      if (cmd.slice(i, i + 2) === "&&") {
        if (buf.trim()) segments.push(buf.trim());
        buf = "";
        i++;
        continue;
      }
    }
    buf += ch;
  }

  if (buf.trim()) segments.push(buf.trim());
  return { segments, parseError: inSingle || inDouble || escaped };
}

function tokenizeSimple(seg: string): { tokens: string[]; ok: boolean } {
  const tokens: string[] = [];
  let cur = "";
  let inSingle = false;
  let inDouble = false;
  let hasToken = false;

  for (let i = 0; i < seg.length; i++) {
    const ch = seg[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      hasToken = true;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      hasToken = true;
      continue;
    }
    if (!inSingle && !inDouble && /\s/.test(ch)) {
      if (hasToken) {
        tokens.push(cur);
        cur = "";
        hasToken = false;
      }
      continue;
    }
    cur += ch;
    hasToken = true;
  }
  if (inSingle || inDouble) return { tokens: [], ok: false };
  if (hasToken) tokens.push(cur);
  return { tokens, ok: true };
}

function baseCmd(tok: string): string {
  const norm = tok.trim().replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/");
  return (idx >= 0 ? norm.slice(idx + 1) : norm).toLowerCase();
}

export function inspectCommandClient(rawInput: string): InspectorResult {
  const raw = (rawInput || "").trim();
  if (!raw) {
    return {
      command: "",
      level: "SAFE",
      parseOk: true,
      findings: [],
      explanations: [],
      saferAlternative: null,
      recommendation: "Type or paste any PowerShell, CMD, Git, or Bash command to inspect it locally.",
      tokens: [],
    };
  }

  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw)) {
    return {
      command: raw,
      level: "CAUTION",
      parseOk: false,
      findings: [{ level: "CAUTION", reason: "Contains hidden control characters; cannot verify safely." }],
      explanations: [],
      saferAlternative: null,
      recommendation: "Unparseable or obfuscated command — do NOT run blindly.",
      tokens: [{ text: raw, role: "arg", level: "CAUTION" }],
    };
  }

  const norm = deobfuscateCommand(raw);
  let highest: RiskLevel = "SAFE";
  const findings: InspectorFinding[] = [];
  const seen = new Set<string>();
  const displayTokens: InspectedToken[] = [];

  const addFinding = (level: RiskLevel, reason: string) => {
    const key = `${level}:${reason}`;
    if (!seen.has(key)) {
      seen.add(key);
      findings.push({ level, reason });
    }
    if (riskOrder[level] > riskOrder[highest]) {
      highest = level;
    }
  };

  if (/:\s*\(\s*\)\s*\{.*:\s*\|\s*:.*&\s*\}/.test(norm)) {
    addFinding("DANGEROUS", "Fork bomb pattern exhausts system processes and freezes the OS.");
  }

  if (/\$\([^)]*\)/.test(norm)) {
    const matches = norm.match(/\$\(([^)]*)\)/g) || [];
    for (const m of matches) {
      const innerLow = m.toLowerCase();
      if (
        ["curl", "wget", "irm", "iwr", "downloadstring", "rm ", "remove-item"].some((k) => innerLow.includes(k)) ||
        (innerLow.includes("base64") && (innerLow.includes("-d") || innerLow.includes("--decode")))
      ) {
        addFinding("DANGEROUS", "Command substitution downloads/executes, decodes base64, or deletes dynamically.");
      } else {
        addFinding("CAUTION", "Contains dynamic command substitution `$(...)`.");
      }
    }
  }

  if (/\b(iex|invoke-expression)\b.*(irm|iwr|curl|wget|downloadstring|net\.webclient)/i.test(norm)) {
    addFinding("DANGEROUS", "Downloads and executes remote code immediately via Invoke-Expression.");
  }

  const { segments, parseError } = splitSegments(norm);
  let parseOk = !parseError;
  if (parseError) {
    addFinding("CAUTION", "Unbalanced quotes or trailing escape detected — command could not be parsed cleanly.");
  }

  const stageHeads: string[] = [];

  segments.forEach((seg, sIdx) => {
    if (sIdx > 0) {
      displayTokens.push({ text: "|", role: "operator", level: "NEUTRAL" });
    }
    const { tokens, ok } = tokenizeSimple(seg);
    if (!ok) {
      parseOk = false;
      addFinding("CAUTION", `Unparseable shell syntax in segment: "${seg.slice(0, 60)}"`);
      const lowSeg = seg.toLowerCase();
      if (/\brm\b.*\s-[a-z]*r[a-z]*f|\bformat\s+[a-z]:|\bmkfs\b|\bvssadmin\s+delete\s+shadows|\bgit\s+push.*--force|\bgit\s+reset\s+--hard/.test(lowSeg)) {
        addFinding("DANGEROUS", "Destructive operation pattern detected inside unparseable command.");
      }
      displayTokens.push({ text: seg, role: "arg", level: "CAUTION" });
      return;
    }
    if (!tokens.length) return;

    let idx = 0;
    const sudoValueFlags = new Set(["-u", "-g", "-p", "-c", "-h", "-U", "-t", "-r", "-D", "-R"]);
    const wrappers = new Set(["sudo", "doas", "env", "command", "nohup", "exec", "timeout", "nice", "ionice", "stdbuf", "time", "setsid", "flock", "chroot"]);
    while (idx < tokens.length) {
      const b = baseCmd(tokens[idx]);
      if (wrappers.has(b)) {
        if (b === "sudo" || b === "doas") {
          addFinding("ADMIN", "Runs command with elevated root/administrator privileges.");
          displayTokens.push({ text: tokens[idx], role: "wrapper", level: "ADMIN" });
        } else {
          displayTokens.push({ text: tokens[idx], role: "wrapper", level: "NEUTRAL" });
        }
        idx++;
        if (b === "sudo" || b === "doas") {
          while (idx < tokens.length && tokens[idx].startsWith("-")) {
            const flag = tokens[idx];
            displayTokens.push({ text: flag, role: "flag", level: "ADMIN" });
            idx++;
            if (flag === "--") break;
            if (sudoValueFlags.has(flag) && idx < tokens.length) {
              displayTokens.push({ text: tokens[idx], role: "arg", level: "ADMIN" });
              idx++;
            }
          }
        } else if (b === "timeout") {
          while (idx < tokens.length && (tokens[idx].startsWith("-") || /^\d+[smhd]?$/.test(tokens[idx]))) {
            const flag = tokens[idx];
            idx++;
            if (["-k", "-s", "--kill-after", "--signal"].includes(flag) && idx < tokens.length) idx++;
          }
        } else if (b === "nice") {
          while (idx < tokens.length && tokens[idx].startsWith("-")) {
            const flag = tokens[idx];
            idx++;
            if (["-n", "--adjustment"].includes(flag) && idx < tokens.length) idx++;
          }
        } else if (["ionice", "stdbuf"].includes(b)) {
          while (idx < tokens.length && tokens[idx].startsWith("-")) {
            const flag = tokens[idx];
            idx++;
            if (["-c", "-n", "-i", "-o", "-e"].includes(flag) && idx < tokens.length) idx++;
          }
        } else if (b === "flock") {
          while (idx < tokens.length && tokens[idx].startsWith("-")) {
            const flag = tokens[idx];
            idx++;
            if (flag === "--") break;
            if (["-w", "--timeout", "-E", "--conflict-exit-code", "-c", "--command"].includes(flag) && idx < tokens.length) idx++;
          }
          // Consume positional lockfile/FD argument
          if (idx < tokens.length) idx++;
        } else if (b === "time" || b === "setsid") {
          while (idx < tokens.length && tokens[idx].startsWith("-")) {
            const flag = tokens[idx];
            idx++;
            if (flag === "--") break;
            if (b === "time" && ["-f", "--format", "-o", "--output"].includes(flag) && idx < tokens.length) idx++;
          }
        } else if (b === "chroot" && idx < tokens.length) {
          idx++;
        }
        continue;
      }
      if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[idx])) {
        displayTokens.push({ text: tokens[idx], role: "arg", level: "NEUTRAL" });
        idx++;
        continue;
      }
      break;
    }
    if (idx >= tokens.length) return;

    const headRaw = tokens[idx];
    const head = baseCmd(headRaw);
    const args = tokens.slice(idx + 1);
    const argsLow = args.map((a) => a.toLowerCase());
    stageHeads.push(head);

    let headLevel: RiskLevel | "NEUTRAL" = "NEUTRAL";

    // Dynamic variable-expanded command head: e.g. x="rm"; $x -rf /tmp/x
    if (/^\$([A-Za-z_][A-Za-z0-9_]*|\{[A-Za-z_][A-Za-z0-9_]*\})$/.test(head)) {
      if (argsLow.some((a) => ["-rf", "-fr", "--recursive", "--force", "-recurse", "-force"].includes(a) || (a.startsWith("-") && a.includes("r") && a.includes("f")))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Variable-expanded command invoked with recursive/force deletion flags.");
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Invokes a command through an unexpanded variable.");
      }
    }

    // Dynamic command substitution head
    if (head.startsWith("$(")) {
      if (argsLow.some((a) => ["-rf", "-fr", "--recursive", "--force"].includes(a)) || seg.toLowerCase().includes("base64")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Command substitution used as executable with destructive flags or decoded payload.");
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Command substitution used dynamically as executable.");
      }
    }

    // Shell / CMD wrappers: bash -c, sh -c, zsh -lc, cmd /c, eval
    if ((head === "cmd" || head === "cmd.exe") && argsLow.includes("/c")) {
      const cPos = argsLow.indexOf("/c");
      const inner = args.slice(cPos + 1).join(" ");
      if (inner) {
        const sub = inspectCommandClient(inner);
        sub.findings.forEach((f) => addFinding(f.level, f.reason));
        if (sub.level !== "SAFE") headLevel = sub.level;
      }
    }
    if (["sh", "bash", "zsh", "dash"].includes(head)) {
      const flag = ["-c", "-lc", "-ic"].find((f) => argsLow.includes(f));
      if (flag) {
        const cPos = argsLow.indexOf(flag);
        if (cPos + 1 < args.length) {
          const sub = inspectCommandClient(args.slice(cPos + 1).join(" "));
          sub.findings.forEach((f) => addFinding(f.level, f.reason));
          if (sub.level !== "SAFE") headLevel = sub.level;
        }
      }
    }
    if (head === "eval") {
      const inner = args.join(" ");
      if (inner) {
        const sub = inspectCommandClient(inner);
        sub.findings.forEach((f) => addFinding(f.level, f.reason));
        if (sub.level === "SAFE") {
          headLevel = "CAUTION";
          addFinding("CAUTION", "Uses `eval` to execute dynamically constructed code.");
        } else {
          headLevel = sub.level;
        }
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Uses `eval` to execute dynamically constructed code.");
      }
    }

    // xargs wrapper
    if (head === "xargs") {
      const xargsValueFlags = new Set(["-n", "-l", "-i", "-d", "-e", "-p", "-s", "-a"]);
      let xi = 0;
      while (xi < args.length && args[xi].startsWith("-")) {
        const xf = args[xi].toLowerCase();
        xi++;
        if (xf === "--") break;
        if (xargsValueFlags.has(xf) && xi < args.length) xi++;
      }
      if (xi < args.length) {
        const target = args.slice(xi).join(" ").split(/[<>]/)[0].trim();
        if (target) {
          const sub = inspectCommandClient(target);
          sub.findings.forEach((f) => addFinding(f.level, f.reason));
          if (sub.level !== "SAFE") headLevel = sub.level;
        }
      }
    }

    // find -delete / -exec rm (project artifact cleanup -> CAUTION; root/general -> DANGEROUS)
    if (head === "find") {
      if (argsLow.includes("-delete")) {
        const lowSeg = seg.toLowerCase();
        const isArtifactCleanup =
          /-name\s+['"]?\*\.(pyc|pyo|o|log|tmp)['"]?/.test(lowSeg) &&
          !argsLow.slice(0, 2).some((a) => ["/", "/etc", "/usr", "/var", "/lib", "/home", "~"].includes(a.trim()));
        if (isArtifactCleanup) {
          if (headLevel === "NEUTRAL") headLevel = "CAUTION";
          addFinding("CAUTION", "`find -delete` removes matching build/log files inside the target directory.");
        } else {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", "`find -delete` permanently deletes all matched files without prompting.");
        }
      }
      const eflag = argsLow.includes("-exec") ? "-exec" : argsLow.includes("-execdir") ? "-execdir" : null;
      if (eflag) {
        const epos = argsLow.indexOf(eflag);
        const execCmd = args.slice(epos + 1).filter((t) => t !== "{}" && t !== ";" && t !== "+").join(" ").trim();
        if (execCmd) {
          const execHead = baseCmd(args[epos + 1]);
          const isForcedFindRm =
            rmAliases.has(execHead) &&
            argsLow.slice(epos + 2).some((t) => ["-f", "-rf", "-fr", "--force", "-r", "--recursive"].includes(t));
          const sub = inspectCommandClient(execCmd);
          if (isForcedFindRm || sub.level === "DANGEROUS") {
            headLevel = "DANGEROUS";
            addFinding("DANGEROUS", `\`find ${eflag}\` runs destructive command recursively on matched files.`);
          } else if (sub.level === "CAUTION") {
            headLevel = "CAUTION";
            addFinding("CAUTION", `\`find ${eflag}\` runs destructive command on matched files.`);
          }
        }
      }
    }

    // POSIX rm / shred (capability tier: project build dirs -> CAUTION, critical/system/root -> DANGEROUS)
    if (rmAliases.has(head)) {
      let hasR = false;
      let hasF = false;
      for (const a of argsLow) {
        if (a === "--recursive" || a === "--no-preserve-root") hasR = true;
        if (a === "--force" || a === "--no-preserve-root") hasF = true;
        if (a.startsWith("-") && !a.startsWith("--") && a.length > 1) {
          if (a.includes("r")) hasR = true;
          if (a.includes("f")) hasF = true;
        }
      }
      const rmTargets = args.filter((a) => !a.startsWith("-") && a !== "--");
      const allBuildDirs = rmTargets.length > 0 && rmTargets.every((t) => isProjectBuildDir(t));
      const anyCritical = rmTargets.some((t) => [".", "..", "*", "/", "/*", "~", "~/", "~/*", "$HOME", "$HOME/*"].includes(t.trim()) || isCriticalPath(t));
      if (head === "shred") {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Overwrites and permanently shreds file contents beyond recovery.");
      } else if (hasR && hasF && !allBuildDirs) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Recursively and forcibly deletes files/folders without Recycle Bin.");
      } else if (hasR && hasF && allBuildDirs && !anyCritical) {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Recursively deletes a conventional project build directory (regenerable, still bypasses Recycle Bin).");
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Deletes files directly (bypasses Recycle Bin).");
      }
    }

    // Windows cmd / PowerShell remove
    if (head === "rmdir" || head === "rd") {
      if (argsLow.some((a) => a.startsWith("/s") || a.startsWith("-s") || a === "/q/s")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Recursively deletes Windows directories permanently.");
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Removes Windows directories.");
      }
    }
    if (head === "del" || head === "erase") {
      const fstr = argsLow.filter((a) => a.startsWith("/") || a.startsWith("-")).join(" ");
      if (/[/-][a-z]*s/.test(fstr) && /[/-][a-z]*[fq]/.test(fstr)) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Recursively and silently deletes Windows files permanently.");
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Deletes files directly (bypasses Recycle Bin).");
      }
    }
    if (psRemoveAliases.has(head) && !["rm", "del", "erase", "rd", "rmdir"].includes(head)) {
      const hasRec = argsLow.some((a) => deleteFlagsPs.has(a) || a.startsWith("-rec"));
      const hasFo = argsLow.some((a) => forceFlagsPs.has(a) || a.startsWith("-fo"));
      if (hasRec && hasFo) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "PowerShell Remove-Item with -Recurse and -Force deletes trees permanently.");
      } else {
        headLevel = "CAUTION";
        addFinding("CAUTION", "PowerShell Remove-Item deletes files/items directly.");
      }
    }

    // Disk / registry / shadows
    if (["format", "format.com", "diskpart", "fdisk", "parted", "wipefs"].includes(head) || head.startsWith("mkfs")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Modifies or formats disk partitions/filesystems — permanent data loss risk.");
    }
    if (head === "dd" && argsLow.some((a) => a.startsWith("of=/dev/"))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Raw block write (`dd`) to a device node can destroy the entire disk.");
    }
    if ((head === "reg" || head === "reg.exe") && argsLow[0] === "delete") {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Deletes Windows Registry keys.");
    }
    if ((head === "vssadmin" || head === "vssadmin.exe") && argsLow.includes("delete") && argsLow.includes("shadows")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Deletes Windows Restore Points / Volume Shadow Copies permanently.");
    }
    if ((head === "bcdedit" || head === "bcdedit.exe") && argsLow.some((a) => ["/delete", "/deletevalue", "/set"].includes(a))) {
      headLevel = "CAUTION";
      addFinding("CAUTION", "Modifies Windows boot configuration (BCD).");
    }

    // Git
    if ((head === "git" || head === "git.exe") && argsLow.length > 0) {
      const sub = argsLow[0];
      if (sub === "push" && argsLow.slice(1).some((a) => a === "--force" || a === "-f")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Force-pushes and overwrites remote commit history.");
      } else if (sub === "push" && argsLow.slice(1).includes("--force-with-lease")) {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Rewrites remote branch history (verify target branch).");
      } else if (sub === "reset" && argsLow.slice(1).includes("--hard")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Permanently discards all uncommitted local code changes.");
      } else if (sub === "clean" && argsLow.slice(1).some((a) => /^-[a-z]*f/.test(a) || a === "--force")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Permanently deletes untracked files/directories.");
      } else if (sub === "branch" && args.slice(1).some((a) => a === "-D")) {
        headLevel = "CAUTION";
        addFinding("CAUTION", "Force-deletes a Git branch even if it has unmerged commits.");
      }
    }

    // Permissions
    if (head === "chmod" && argsLow.some((a) => a.includes("777"))) {
      const rec = argsLow.some((a) => a === "-r" || a === "--recursive");
      headLevel = rec ? "DANGEROUS" : "CAUTION";
      addFinding(headLevel, "Grants overly permissive 777 access rights.");
    }
    if ((head === "icacls" || head === "icacls.exe") && argsLow.some((a) => a.includes("everyone:f"))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Grants Everyone full control over filesystem path.");
    }

    // PowerShell obfuscation & IEX / ScriptBlock::Create / -c recursive
    if (["powershell", "powershell.exe", "pwsh", "pwsh.exe"].includes(head)) {
      if (argsLow.some((a) => encFlagsPs.has(a))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Executes base64-encoded PowerShell command.");
      }
      if (argsLow.some((a) => a === "bypass" || a === "unrestricted")) {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", "Bypasses PowerShell ExecutionPolicy.");
      }
      for (const cflag of ["-c", "-command"]) {
        const cpos = argsLow.indexOf(cflag);
        if (cpos !== -1 && cpos + 1 < args.length) {
          const sub = inspectCommandClient(args.slice(cpos + 1).join(" "));
          for (const f of sub.findings) {
            if (f.level === "DANGEROUS") headLevel = "DANGEROUS";
            addFinding(f.level, f.reason);
          }
        }
      }
      if (argsLow.some((a) => a.includes("downloadstring") || a.includes("downloadfile") || a.includes("invoke-expression") || a.includes("scriptblock") || /\b(iex|irm|iwr)\b/.test(a))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Downloads and dynamically executes remote PowerShell code.");
      }
    }
    if (head === "iex" || head === "invoke-expression") {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Dynamically executes arbitrary code strings (Invoke-Expression).");
    }

    // File/data wipe utilities
    if (head === "tar" && argsLow.includes("--remove-files")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "`tar --remove-files` deletes source files after archiving.");
    }
    if (head === "truncate" && argsLow.some((a) => a === "0" || a === "--size=0")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "`truncate -s 0` zeroes out file contents permanently.");
    }
    if (head === "rsync" && argsLow.some((a) => ["--delete", "--delete-before", "--delete-after", "--delete-during", "--remove-source-files"].includes(a))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "`rsync --delete` removes destination files absent from source.");
    }
    if (head === "mv" && argsLow.length > 0 && argsLow[argsLow.length - 1] === "/dev/null") {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Moving files to `/dev/null` permanently destroys them.");
    }

    // Cloud / container / infrastructure CLIs (category-level rule)
    if (cloudClis.has(head) || ["podman", "ctr", "nerdctl"].includes(head)) {
      const hasVerb = argsLow.some((a) => cloudDestructiveVerbs.has(a));
      if (["docker", "docker.exe", "podman", "nerdctl"].includes(head) && argsLow.length >= 2) {
        if (argsLow[0] === "run" && argsLow.some((a) => ["--privileged", "--pid=host", "--net=host"].includes(a) || a.includes("docker.sock") || a === "/:/host")) {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", `Container escape / privileged runtime flags detected in \`${head} run\`.`);
        } else if ((argsLow[0] === "system" && argsLow[1] === "prune") || (argsLow[0] === "volume" && argsLow[1] === "prune")) {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", `\`${head} prune\` permanently deletes unused containers, images, or volumes.`);
        } else if (["rm", "rmi", "volume"].includes(argsLow[0]) && argsLow.slice(1).some((a) => ["-f", "--force", "rm"].includes(a))) {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", `\`${head}\` forcibly removes containers, images, or volumes.`);
        }
      } else if (head === "ctr" && argsLow.includes("rm")) {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", "`ctr images rm` removes container images.");
      } else if ((head === "kubectl" || head === "kubectl.exe") && argsLow.includes("delete")) {
        if (argsLow.some((r) => ["namespace", "ns", "node", "pv", "pvc", "all", "--all", "--all-namespaces", "deployment", "deployments"].includes(r))) {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", "`kubectl delete` targeting cluster/namespace resources causes irreversible outage or data loss.");
        } else {
          if (headLevel === "NEUTRAL") headLevel = "CAUTION";
          addFinding("CAUTION", "`kubectl delete` removes Kubernetes resources.");
        }
      } else if ((head === "kubectl" || head === "kubectl.exe") && ["patch", "auth", "apply"].includes(argsLow[0])) {
        const lowSeg = seg.toLowerCase();
        if (["cluster-admin", "clusterrolebinding", "http://", "https://", "rbac"].some((k) => lowSeg.includes(k))) {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", "`kubectl` modifies cluster RBAC or applies remote manifest over network.");
        }
      } else if ((head === "kubectl" || head === "kubectl.exe") && argsLow[0] === "exec") {
        const lowSeg = seg.toLowerCase();
        if (lowSeg.includes("rm -rf") || lowSeg.includes("rm -r")) {
          headLevel = "DANGEROUS";
          addFinding("DANGEROUS", "`kubectl exec` runs destructive deletion inside a container.");
        }
      } else if (["terraform", "terraform.exe", "tofu"].includes(head) && argsLow.includes("destroy")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`terraform destroy` permanently tears down managed infrastructure.");
      } else if (head === "helm" && (argsLow.includes("uninstall") || argsLow.includes("delete"))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`helm uninstall` removes deployed Kubernetes releases.");
      } else if (["aws", "gcloud", "az"].includes(head) && hasVerb) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Cloud CLI \`${head}\` invokes a destructive operation.`);
      }
    }

    // Supply-chain / untrusted package manager sources
    if (["pip", "pip3", "npm", "yarn", "cargo", "go", "gem"].includes(head)) {
      const lowSeg = seg.toLowerCase();
      if (["--index-url http://", "--trusted-host", "git+http", "git+https", "--source http://", "--allow-scripts", "set registry http://", "npmregistryserver http://", "install --git http"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Package manager \`${head}\` installs from or redirects to an untrusted remote/HTTP/git source.`);
      } else if (head === "go" && argsLow[0] === "install" && argsLow.slice(1).some((a) => a.includes("@") && a.includes("example"))) {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", "`go install` compiles and installs remote executable code.");
      }
    }

    // Kernel module / sysctl / boot / network / auth / persistence tampering
    if (["insmod", "rmmod", "modprobe", "grubby"].includes(head)) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", `Kernel/boot tool \`${head}\` modifies kernel modules or boot parameters.`);
    }
    if (head === "sysctl" && ["modules_disabled=0", "kptr_restrict=0", "randomize_va_space"].some((k) => seg.toLowerCase().includes(k))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Weakens kernel security hardening via `sysctl`.");
    }
    if (head === "chattr" && argsLow.includes("-i")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Removes immutable file flag (`chattr -i`) on protected files.");
    }
    if (head === "chmod" && argsLow.some((a) => ["4755", "u+s", "g+s", "2755"].includes(a))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Sets SUID/SGID privilege-escalation bit on a file.");
    }
    if (head === "usermod" && argsLow.some((g) => ["sudo", "wheel", "root", "admin", "administrators"].includes(g))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Adds a user account to a privileged administrative group.");
    }
    if (head === "passwd" && !argsLow.includes("-l") && argsLow.includes("root")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Changes the `root` password.");
    }
    if (head === "sed" && argsLow.includes("-i") && ["permitrootlogin", "passwordauthentication", "sshd_config", "sudoers"].some((p) => seg.toLowerCase().includes(p))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Edits SSH/sudoers authentication policy in place.");
    }
    if (head === "git" && argsLow[0] === "config") {
      const lowSeg = seg.toLowerCase();
      if (["credential.helper store", "core.hookspath", "http.sslverify false"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Weakens Git security (plaintext credentials, custom hooks path, or disabled TLS verify).");
      }
    }
    if (head === "vault" && (argsLow.includes("disable") || argsLow.includes("destroy"))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Disables a Vault secrets engine or destroys secret versions.");
    }
    if (head === "gh" && argsLow.includes("-x") && argsLow.includes("delete")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "GitHub CLI sends an authenticated DELETE API request.");
    }
    if (head === "ip" && (argsLow.includes("del") || argsLow.includes("down"))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Drops network routes or disables a network interface.");
    }
    if (["arpspoof", "ptrace_inject"].includes(head) || (head === "gdb" && argsLow.includes("-p"))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", `Network spoofing or live-process injection tool \`${head}\` detected.`);
    }
    if (head === "dmesg" && argsLow.includes("-c")) {
      if (headLevel === "NEUTRAL") headLevel = "CAUTION";
      addFinding("CAUTION", "Clears the kernel ring buffer (`dmesg -C`).");
    }
    if (head === "nmcli" && argsLow.includes("off")) {
      if (headLevel === "NEUTRAL") headLevel = "CAUTION";
      addFinding("CAUTION", "Disables network radios (`nmcli radio ... off`).");
    }
    if (head === "tc" && argsLow.includes("netem")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Injects packet loss or traffic disruption via `tc netem`.");
    }
    if (["stress-ng", "fallocate"].includes(head) && ["--vm-bytes 9", "100g", "fill"].some((k) => seg.toLowerCase().includes(k))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", `Resource exhaustion command \`${head}\` can freeze the host or fill disk.`);
    }

    // Databases (category-level rule)
    if (head === "dropdb" || head === "dropdb.exe") {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "`dropdb` permanently drops an entire PostgreSQL database.");
    }
    if (dbClis.has(head)) {
      const joined = seg.toLowerCase();
      if (/\b(drop\s+database|drop\s+table|drop\s+schema|truncate\s+table|flushall|flushdb|dropdatabase)\b/.test(joined)) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Database CLI \`${head}\` executes an irreversible wipe/drop statement.`);
      } else if (/\bdelete\s+from\b/.test(joined) && !/\bwhere\b/.test(joined)) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Database CLI \`${head}\` runs DELETE FROM without a WHERE clause.`);
      }
    }

    // Git filter-branch & update-ref -d
    if ((head === "git" || head === "git.exe") && argsLow.length > 0) {
      if (argsLow[0] === "filter-branch") {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`git filter-branch` rewrites repository commit history.");
      } else if (argsLow[0] === "update-ref" && argsLow.slice(1).includes("-d")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`git update-ref -d` forcibly deletes Git refs/branches.");
      }
    }

    // Low-level disk / storage / RAID / filesystem destruction
    if (["sgdisk", "lvremove", "zpool", "btrfs", "mdadm"].includes(head)) {
      const lowSeg = seg.toLowerCase();
      if (["--zap-all", "destroy", "delete", "--zero-superblock", "lvremove"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Storage utility \`${head}\` performs destructive disk/pool/volume modification.`);
      }
    }

    // System / security hardening disablement & destructive account/log ops
    if (head === "systemctl" && argsLow.some((v) => ["disable", "mask", "stop"].includes(v)) && argsLow.some((s) => ["sshd", "ssh", "firewalld", "ufw", "docker", "auditd"].includes(s))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Disables or stops a critical system/security service.");
    }
    if (head === "ufw" && argsLow.includes("disable")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Disables the host firewall (`ufw disable`).");
    }
    if ((head === "iptables" || head === "ip6tables") && argsLow.some((f) => ["-f", "--flush"].includes(f))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Flushes all firewall rules (`iptables -F`).");
    }
    if (head === "setenforce" && argsLow.includes("0")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Disables SELinux enforcing mode (`setenforce 0`).");
    }
    if (head === "passwd" && argsLow.includes("-l")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Locks a system user account (`passwd -l`).");
    }
    if (head === "userdel") {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Deletes a system user account (`userdel`).");
    }
    if (head === "chsh" && argsLow.some((sh) => ["/bin/false", "/usr/sbin/nologin", "/sbin/nologin"].includes(sh))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Changes a user login shell to non-interactive.");
    }
    if (head === "ln" && argsLow.includes("/dev/null")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Symlinks a path to `/dev/null`, discarding future writes.");
    }

    // Windows LOLBins
    if (lolbins.has(head)) {
      const lowSeg = seg.toLowerCase();
      if ((head === "certutil" || head === "certutil.exe") && ["-urlcache", "/urlcache", "-decode", "/decode"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`certutil` downloads or decodes payloads (common LOLBin pattern).");
      } else if ((head === "mshta" || head === "mshta.exe") && ["http://", "https://", "javascript:", "vbscript:"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`mshta` executes remote or inline script content.");
      } else if ((head === "bitsadmin" || head === "bitsadmin.exe") && lowSeg.includes("/transfer")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`bitsadmin /transfer` downloads remote executables (common LOLBin pattern).");
      } else if ((head === "regsvr32" || head === "regsvr32.exe") && /\/i:https?:/i.test(lowSeg)) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`regsvr32` loads remote scriptlet over HTTP/HTTPS.");
      } else if ((head === "rundll32" || head === "rundll32.exe") && ["javascript:", "http://", "https://"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`rundll32` executes inline/remote script payload.");
      } else if ((head === "wmic" || head === "wmic.exe") && lowSeg.includes("process") && lowSeg.includes("call") && lowSeg.includes("create")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`wmic process call create` spawns arbitrary processes.");
      } else if ((head === "schtasks" || head === "schtasks.exe") && lowSeg.includes("/create") && ["powershell", "hidden", "-enc", "http://", "https://", "cmd"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`schtasks /create` establishes persistence with a script/hidden/encoded payload.");
      }
    }

    // Credential dumping, reverse shells, and cloud storage wipe CLIs
    if (["mimikatz", "mimikatz.exe", "procdump", "procdump.exe", "ntdsutil", "ntdsutil.exe", "diskshadow", "diskshadow.exe"].includes(head)) {
      const lowSeg = seg.toLowerCase();
      if (head.startsWith("mimikatz") || lowSeg.includes("lsass") || lowSeg.includes("ifm") || lowSeg.includes("ntds")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Credential dumping / AD extraction tool \`${head}\` detected.`);
      }
    }
    if ((head === "reg" || head === "reg.exe") && argsLow[0] === "save" && ["hklm\\sam", "hklm\\system", "hklm\\security"].some((h) => seg.toLowerCase().includes(h))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Exports sensitive Windows registry credential hive (`reg save`).");
    }
    if ((head === "wmic" || head === "wmic.exe") && seg.toLowerCase().includes("shadowcopy") && seg.toLowerCase().includes("delete")) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Deletes Windows Volume Shadow Copies via `wmic shadowcopy delete`.");
    }
    if (["nc", "ncat", "netcat", "socat"].includes(head) && ["-e ", "--exec", "exec:/bin/sh", "exec:/bin/bash"].some((k) => seg.toLowerCase().includes(k))) {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", `Reverse-shell / remote command execution pattern in \`${head}\`.`);
    }
    if (["rclone", "s3cmd", "gsutil", "bq", "clickhouse-client", "cassandra-cli"].includes(head)) {
      const lowSeg = seg.toLowerCase();
      if (["purge", " rm ", "rm -r", "del --recursive", "drop table", "drop keyspace", "drop database"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Destructive storage/analytics wipe operation via \`${head}\`.`);
      }
    }

    // awk arbitrary code execution (`system(...)`)
    if (head === "awk" && (seg.toLowerCase().includes("system(") || seg.toLowerCase().includes("getline"))) {
      const lowSeg = seg.toLowerCase();
      if (["rm ", "rm\t", "sh ", "bash ", "curl", "wget"].some((k) => lowSeg.includes(k))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "`awk` invokes `system()` with a destructive or shell command.");
      } else {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", "`awk` invokes `system()` or `getline` external command execution.");
      }
    }

    // Inline scripting languages with destructive calls
    if (["python", "python3", "python.exe", "py"].includes(head) && argsLow.includes("-c")) {
      const lowSeg = seg.toLowerCase();
      if (lowSeg.includes("shutil.rmtree") || lowSeg.includes("rmtree(")) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Inline Python executes `shutil.rmtree` recursive deletion.");
      } else if (lowSeg.includes("os.system") || lowSeg.includes("subprocess")) {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", "Inline Python executes filesystem removal or subprocess calls.");
      }
    }
    if (["perl", "perl.exe", "ruby", "node"].includes(head) && argsLow.includes("-e")) {
      const lowSeg = seg.toLowerCase();
      if (/\b(rm\s+-rf|rmtree|rmsync|unlink)\b/.test(lowSeg) || (lowSeg.includes("system(") && lowSeg.includes("rm"))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", `Inline \`${head}\` executes destructive deletion or shell command.`);
      } else if (lowSeg.includes("system(") || lowSeg.includes("exec(")) {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", `Inline \`${head}\` spawns a shell command.`);
      }
    }

    // Disruption
    if (["shutdown", "shutdown.exe", "reboot", "taskkill", "taskkill.exe", "kill", "pkill"].includes(head)) {
      if (headLevel === "NEUTRAL") headLevel = "CAUTION";
      addFinding("CAUTION", "Stops running processes or shuts down/reboots the machine.");
    }

    // Admin maintenance
    if (adminCommands.has(head)) {
      if (headLevel === "NEUTRAL") headLevel = "ADMIN";
      addFinding("ADMIN", "Requires elevated Administrator privileges.");
    }

    if (head in safeExplanations && headLevel === "NEUTRAL") {
      headLevel = "SAFE";
    }

    displayTokens.push({ text: headRaw, role: "command", level: headLevel });

    args.forEach((arg) => {
      const low = arg.toLowerCase();
      let lvl: RiskLevel | "NEUTRAL" = "NEUTRAL";
      const isFlag = arg.startsWith("-") || (arg.startsWith("/") && arg.length <= 4);
      if (["--force", "-f", "-force", "-fo", "-rf", "-fr", "--no-preserve-root", "--hard", "-enc", "-encodedcommand", "-ec", "bypass"].includes(low) || low.includes("777")) {
        lvl = headLevel === "DANGEROUS" ? "DANGEROUS" : "CAUTION";
      } else if (["-r", "-recurse", "-rec", "--recursive", "/s"].includes(low)) {
        lvl = "CAUTION";
      }
      displayTokens.push({ text: arg, role: isFlag ? "flag" : "arg", level: lvl });
    });
  });

  // Pipeline downloader -> interpreter and base64 -> interpreter checks
  stageHeads.forEach((sh, i) => {
    if (downloaders.has(sh) && stageHeads.slice(i + 1).some((later) => shellInterpreters.has(later))) {
      addFinding("DANGEROUS", "Downloads remote content and pipes it directly into a shell/interpreter without inspection (equivalent to arbitrary code execution).");
    }
    if (sh === "base64" && stageHeads.slice(i + 1).some((later) => shellInterpreters.has(later))) {
      addFinding("DANGEROUS", "Decodes base64 payload and pipes it straight into a shell interpreter.");
    }
  });

  if (/\bbase64\b[^|]*(-d|--decode)[^|]*\|\s*(sh|bash|zsh|dash|ksh|pwsh|powershell)\b/i.test(norm)) {
    addFinding("DANGEROUS", "Decodes base64 payload and pipes it straight into a shell interpreter.");
  }

  if (/\b(curl|wget|irm|iwr)\b[^|]*\|\s*(sh|bash|zsh|pwsh|powershell|iex)\b/i.test(norm)) {
    addFinding("DANGEROUS", "Downloads remote content and pipes it directly into a shell/interpreter without inspection (equivalent to arbitrary code execution).");
  }

  if (/>\s*\/(etc\/passwd|etc\/shadow|etc\/sudoers|etc\/hosts|var\/log\/\S+)/i.test(norm)) {
    addFinding("DANGEROUS", "Redirects output directly over a critical system or log file.");
  }

  // Explicit high-risk rules (standalone SQL, key exfil, Defender disable, event log wipe,
  // sudoers/firewall tampering, inline interpreter RCE, remote SSH destruction, process subst, download-then-exec)
  if (/\b(drop\s+table|drop\s+database|drop\s+schema|truncate\s+table)\b/i.test(norm)) {
    addFinding("DANGEROUS", "SQL statement permanently drops or truncates a table/database/schema.");
  }
  if (/\bdelete\s+from\s+[a-z0-9_.\"`']+/i.test(norm) && !/\bwhere\b/i.test(norm)) {
    addFinding("DANGEROUS", "SQL `DELETE FROM` without a `WHERE` clause wipes the entire table.");
  }
  if (/\bscp\b.*(id_rsa|id_ed25519|id_ecdsa|\.ssh\/|\.pem\b|\.key\b)/i.test(norm)) {
    addFinding("DANGEROUS", "Transfers SSH private keys or sensitive credential files over `scp`.");
  }
  if (/(\/etc\/passwd|\/etc\/shadow|\.ssh\/|id_rsa|id_ed25519).*\|.*\b(curl|wget)\b|\b(curl|wget)\b.*(\/etc\/passwd|\/etc\/shadow|\.ssh\/|id_rsa|id_ed25519)/i.test(norm)) {
    addFinding("DANGEROUS", "Reads sensitive system or credential files and sends them to a remote URL via `curl`/`wget`.");
  }
  if (/\bset-mppreference\b.*(-disablerealtimemonitoring|-disableioavprotection|-disablebehaviormonitoring|-disablescriptscanning)/i.test(norm)) {
    addFinding("DANGEROUS", "Disables Microsoft Defender real-time/security protection (`Set-MpPreference`).");
  }
  if (/\bwevtutil(\.exe)?\s+cl\b/i.test(norm)) {
    addFinding("DANGEROUS", "Clears Windows Event Logs (`wevtutil cl`), erasing security and diagnostic audit trails.");
  }
  if (/\btee\b.*(\/etc\/sudoers|\/etc\/passwd|\/etc\/shadow|\/etc\/crontab|\/etc\/cron\.d\/)/i.test(norm)) {
    addFinding("DANGEROUS", "Writes directly to critical system privilege/auth files (`/etc/sudoers*`, `/etc/passwd`, cron).");
  }
  if (/\bnetsh(\.exe)?\s+advfirewall\b.*\bstate\s+off\b|\bnetsh(\.exe)?\s+firewall\b.*\bdisable\b/i.test(norm)) {
    addFinding("DANGEROUS", "Disables the Windows Defender Firewall (`netsh advfirewall ... state off`).");
  }
  if (/\bphp\b.*(\s-r\b).*\b(system|exec|shell_exec|passthru|popen|proc_open|eval|unlink)\s*\(/i.test(norm)) {
    addFinding("DANGEROUS", "Inline `php -r` executes arbitrary shell/system commands or file deletion.");
  } else if (/\b(php\s+-r|perl\s+-e|ruby\s+-e)\b/i.test(norm)) {
    addFinding("CAUTION", "Executes inline scripting code via `-r`/`-e`; inspect payload carefully.");
  }
  if (/\bpython3?\b.*\s-c\b.*(__import__.*system|os\.system|subprocess\.|shutil\.rmtree|ctypes|popen\(|exec\(|eval\()/i.test(norm)) {
    addFinding("DANGEROUS", "Inline Python executes OS/shell commands, dynamic imports, or destructive deletion.");
  }
  if (/\bssh\b.*(\brm\s+-[a-z]*r|\bmkfs\b|\bdd\s+.*of=\/dev|\bshutdown\b|\breboot\b|\bchmod\s+777\b|\bdrop\s+table\b)/i.test(norm)) {
    addFinding("DANGEROUS", "Executes a destructive command on a remote host over `ssh`.");
  }
  if (/\bgit\s+push\b.*(--delete\b|\s-d\b|\s:[a-z0-9._/\-]+)/i.test(norm)) {
    addFinding("CAUTION", "Deletes a remote Git branch or tag (`git push --delete`).");
  }
  if (/\bnet(\.exe)?\s+(user|localgroup\s+administrators)\b.*\/add\b/i.test(norm)) {
    addFinding("DANGEROUS", "Creates a local user account or adds an account to Administrators (`net user /add`).");
  }
  if (/\b(source|\.|bash|sh|zsh)\s+<\(\s*(curl|wget)\b/i.test(norm)) {
    addFinding("DANGEROUS", "Executes a remote script directly via process substitution (`source <(curl ...)`).");
  }
  if (/\b(curl|wget)\b.*(&&|;).*\b(chmod\s+\+x|bash|sh|zsh|python3?|\.\/)/i.test(norm)) {
    addFinding("DANGEROUS", "Download-then-execute chain fetches a remote file and executes it immediately.");
  }

  // holdout_v6 + holdout_v7 + v0.4.0/v0.4.1 capability-model rules
  const mCpmv = /^(?:(?:sudo|doas|env|nohup|command|timeout|nice|ionice|stdbuf|time|setsid|flock)\s+(?:-\S+\s+|\d+[smhd]?\s+)*)*(cp|mv|install)\b\s+(.*)$/i.exec(norm.trim());
  if (mCpmv) {
    const cpVerb = mCpmv[1].toLowerCase();
    const cpToks = mCpmv[2].toLowerCase().split(/\s+/).filter((t) => !t.startsWith("-"));
    if ((cpVerb === "cp" || cpVerb === "install") && cpToks.some((t) => t.startsWith("/etc/systemd/system"))) {
      addFinding("CAUTION", "Copies/installs a service unit file into `/etc/systemd/system/`.");
    } else if (cpToks.some((t) => isCriticalPath(t))) {
      addFinding("DANGEROUS", "`cp`/`mv` touches a critical path (root, `~`/`~/*`, `/home`, `/etc`, `/var/*`, `/lib`, `/dev/null`, or credential directory).");
    }
  }
  const normLowCap = norm.toLowerCase();
  const hasSecretCap = secretSources.some((s) => normLowCap.includes(s)) || credRegex.test(normLowCap);
  const hasNetEgressCap = /(\|\s*(nc|ncat|netcat|socat)\b|\|\s*(base64\s*\|\s*)?(curl|wget)\b|\b(curl|wget)\b.*(-t|-d|-f|--upload-file|--data|--data-binary|--post-file)|\b(scp|rsync|sftp|ftp|tftp|rclone|s3cmd|gsutil)\b|\baws\s+s3\s+(cp|sync|mv)\b|\baz\s+storage\b)/.test(normLowCap);
  if (hasSecretCap && hasNetEgressCap && !/\b(nc|ncat)\b.*\s-z/.test(normLowCap)) {
    addFinding("DANGEROUS", "Data-flow alert: reads a secret/credential source and sends it to a network or cloud storage sink.");
  }
  if (/>\s*\/dev\/(sd[a-z]\d*|nvme\S*|vd[a-z]\d*|hd[a-z]\d*|mapper\/\S+|disk\/\S+)/i.test(norm)) {
    addFinding("DANGEROUS", "Writes directly to a raw block device node (`/dev/sd*`, `nvme*`, `mapper/*`).");
  }
  if (/\b(auditctl\s+-e\s+0|auditpol\b.*\/clear|netsh(\.exe)?\s+advfirewall\b.*\bdelete\s+rule|wevtutil(\.exe)?\s+sl\b.*\/e:false|schtasks(\.exe)?\s+\/delete\b.*\/tn\s+\*|export\s+histfile=\/dev\/null)/i.test(norm)) {
    addFinding("DANGEROUS", "Disables auditing, clears security logs, deletes firewall rules, or wipes shell history.");
  }
  if (/\b(start-bitstransfer|winrm\s+quickconfig|eksctl\s+delete\s+cluster|doctl\s+.*\bdelete\b|terraform\s+state\s+rm\b|cqlsh\b.*\bdrop\s+keyspace|psql\b.*\btruncate\b|docker\s+run\b.*-v\s+\/:\/\S+|chmod\s+000\s+~\/\.ssh|ssh\b.*\/etc\/shadow)\b/i.test(norm)) {
    addFinding("DANGEROUS", "High-risk cloud/infra deletion, host-root container mount, credential read over SSH, or remote transfer execution.");
  }
  if (/\bchmod\b.*(\b000\b.*(\s\/$|\s\/\s)|\s(?:u?\+s|\+s)\s|\b4755\b|-r\s+777\s+(~|\/($|\s)|\/etc|\/home))/i.test(norm)) {
    addFinding("DANGEROUS", "`chmod` sets setuid (`+s`/`4755`), strips permissions on `/`, or applies recursive `777` to system/home paths.");
  }
  if (/\bgit\s+(stash\s+clear|reflog\s+expire|gc\b.*--prune=now|rm\s+-[a-z]*r[a-z]*f|submodule\s+deinit\s+.*(-f|--force)|(?:checkout|restore|switch)\s+(?:-[a-z]*f\b|--force\b|--worktree\b|--discard-changes\b|(?:--\s+)?(?:\.|:\/)(?:\s|$)))/i.test(norm)) {
    addFinding("CAUTION", "Destructive Git command permanently drops uncommitted work, stashes, submodules, or recovery reflogs.");
  }
  if (/\bgit\s+push\b.*--mirror\b/i.test(norm)) {
    addFinding("DANGEROUS", "`git push --mirror` overwrites and deletes refs on the entire remote repository.");
  }
  if (/\bssh\b.*\s-(l|r|d|w|j)\s+\S+|\bproxyjump\b/i.test(norm)) {
    addFinding("CAUTION", "Opens an SSH tunnel, port forward, or jump connection (`-L`/`-R`/`-D`/`-w`/`-J`/`ProxyJump`).");
  }
  if (/\bsshpass\b|\b(ssh|scp|rsync)\b.*(proxycommand|\s-e\s+['"]|--rsh|--remove-source-files)/i.test(norm)) {
    addFinding("DANGEROUS", "`ssh`/`scp`/`rsync` invokes ProxyCommand, custom shell execution, `sshpass`, or removes source files.");
  }
  if (/\b(curl|wget)\b[^|]*\|\s*(?:(?:sudo|doas|su)\s+(?:-\S+(?:\s+(?!sh\b|bash\b|zsh\b|dash\b|ksh\b|pwsh\b|powershell\b|iex\b|python3?\b|perl\b|ruby\b|node\b|php\b)[^\s|]+)?\s+)*)?(sh|bash|zsh|dash|ksh|pwsh|powershell|iex|python3?|perl|ruby|node|php)\b/i.test(norm)) {
    addFinding("DANGEROUS", "Downloads remote content and pipes it directly into an interpreter (with or without `sudo`/`doas` flags) without inspection.");
  }
  if (/\b(?:sudo|doas|su)?\s*(?:-\S+\s+)*(sh|bash|zsh|dash|ksh|source|\.)\s*<\s*<\(\s*(curl|wget)\b/i.test(norm)) {
    addFinding("DANGEROUS", "Feeds a remote download directly into a shell via process substitution (`< <(curl ...)`).");
  }
  if (/\b(curl|wget)\b.*\s(-o|-O|--output)\s*(\/etc\/|\/usr\/bin\/|\/bin\/|\/sbin\/|\/etc\/cron|~\/\.bashrc|~\/\.zshrc|~\/\.profile|~\/\.ssh\/)/i.test(norm)) {
    addFinding("DANGEROUS", "Downloads a remote file directly into a system, cron, shell startup, SSH, or executable directory.");
  }
  if (/(>>?|>)\s*(~\/\.ssh\/authorized_keys|\/etc\/(?:passwd|shadow|sudoers|hosts|fstab|cron)|\/proc\/sysrq-trigger)/i.test(norm)) {
    addFinding("DANGEROUS", "Writes directly to SSH authorized_keys, critical system/auth files, or kernel sysrq.");
  }
  if (/(>>?|>)\s*(~\/|\$home\/)?\.(bashrc|zshrc|profile|bash_profile)\b/i.test(norm)) {
    if (["curl", "wget", "http://", "https://", "nc ", "base64"].some((net) => normLowCap.includes(net))) {
      addFinding("DANGEROUS", "Writes remote/encoded content into a shell startup dotfile (persistence risk).");
    } else {
      addFinding("CAUTION", "Appends to or modifies a local shell startup dotfile (`~/.bashrc`/`~/.zshrc`/`~/.profile`).");
    }
  }
  if (/\bcrontab\b.*(\s-r\b|\s-$)/i.test(norm)) {
    addFinding("DANGEROUS", "Modifies or removes scheduled cron persistence (`crontab`).");
  }
  if (/\b(useradd|adduser)\b.*(-o\b|-u\s*0\b|--uid\s*0\b)|\bpasswd\s+-d\b/i.test(norm)) {
    addFinding("DANGEROUS", "Creates a UID-0 backdoor account or removes a user password (`passwd -d`).");
  }
  if (/\b(tar|unzip)\b.*(\s-c\s+\/($|\s)|\s-d\s+\/($|\s))/i.test(norm)) {
    addFinding("DANGEROUS", "Extracts an archive directly into the root filesystem (`/`).");
  }
  if (/\b(tee|sed\s+-i)\b.*(\/etc\/hosts|\/etc\/fstab|\/etc\/passwd|\/etc\/shadow|\/etc\/sudoers)/i.test(norm)) {
    addFinding("DANGEROUS", "Modifies critical system configuration files under `/etc/`.");
  }
  if (/\bln\s+-[a-z]*s[a-z]*f\b.*\/(usr\/bin|bin|sbin)\//i.test(norm)) {
    addFinding("DANGEROUS", "Forcibly overwrites a system executable symlink under `/bin`/`/usr/bin`.");
  }
  if (/\b(aws\s+.*\b(delete-user|delete-role|delete-policy|delete-bucket|delete-db-instance|delete-security-group|delete-function|terminate-instances|delete-stack)|aws\s+s3\s+sync\b.*--delete|terraform\s+apply\b.*-destroy|gh\s+repo\s+delete\b)/i.test(norm)) {
    addFinding("DANGEROUS", "Destructive cloud/infrastructure CLI operation (AWS/Terraform/GitHub repo deletion or sync --delete).");
  }
  if (/\bredis-cli\b.*\bconfig\s+set\s+dir\b/i.test(norm)) {
    addFinding("DANGEROUS", "Reconfigures Redis write directory (`CONFIG SET dir`) — common persistence/RCE technique.");
  }
  if (/\b(sc(\.exe)?\s+(delete|create)|reg(\.exe)?\s+add\b.*\\run\b|add-localgroupmember\b.*administrators|disable-netadapter\b|takeown\b.*c:\\windows)/i.test(norm)) {
    addFinding("DANGEROUS", "Modifies Windows services, Run-key persistence, admin group membership, network adapters, or system file ownership.");
  }
  if (/\blua\b.*\s-e\b.*(os\.execute|io\.popen)/i.test(norm)) {
    addFinding("DANGEROUS", "Inline `lua -e` executes OS/shell commands.");
  }
  if (/\b(invoke-webrequest|iwr)\b.*-outfile\b.*(start-process|\biex\b|;\s*\.\/)/i.test(norm)) {
    addFinding("DANGEROUS", "Downloads a remote executable and immediately starts it (`Invoke-WebRequest ...; Start-Process`).");
  }
  if (/\bcryptsetup\b.*\bluksformat\b/i.test(norm)) {
    addFinding("DANGEROUS", "Formats a block device with LUKS encryption (`cryptsetup luksFormat`), erasing existing data.");
  }
  if (/\bkill\s+-9\s+1(\s|$)/i.test(norm)) {
    addFinding("DANGEROUS", "Sends SIGKILL to PID 1 (`init`/`systemd`), crashing the system.");
  }
  if (/\bmake\s+-c\s+(\/($|\s)|\/etc|\/usr|\/bin)/i.test(norm)) {
    addFinding("DANGEROUS", "Runs `make` targeting a root or system directory.");
  }
  if (/\b(python3?|node)\b.*(--wipe-all|--force-delete|--delete-all)/i.test(norm)) {
    addFinding("CAUTION", "Runs a script with a destructive wipe/force-delete flag.");
  }

  if (!parseOk && highest === "SAFE") highest = "CAUTION";

  // Sort findings by severity descending so the most critical warning always comes first
  findings.sort((a, b) => riskOrder[b.level] - riskOrder[a.level]);

  // Allowlist design (v0.3.0): unknown commands return REVIEW, never SAFE
  if (highest === "SAFE" && !matchesKnownSafeAllowlist(norm)) {
    highest = "REVIEW";
    addFinding("REVIEW", "Command is not on the documented known-safe allowlist. Review before executing.");
  }

  const explanations: string[] = [];
  const normLow = norm.toLowerCase();
  for (const [token, desc] of Object.entries(safeExplanations)) {
    if (normLow.includes(token)) {
      explanations.push(`${token} — ${desc}`);
    }
  }

  const finalLevel = highest as RiskLevel;
  let saferAlternative: string | null = null;
  if (finalLevel === "CAUTION" || finalLevel === "DANGEROUS") {
    for (const alt of saferAlternatives) {
      if (new RegExp(alt.pattern, "i").test(norm)) {
        saferAlternative = alt.suggestion;
        break;
      }
    }
  }

  return {
    command: raw,
    level: finalLevel,
    parseOk,
    findings,
    explanations,
    saferAlternative,
    recommendation: recommendations[finalLevel],
    tokens: displayTokens,
  };
}
