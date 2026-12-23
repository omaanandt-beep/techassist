/**
 * Client-side TypeScript port of `core/inspector.py`.
 * Driven by the SAME shared rules JSON (`rules/inspector_rules.json` synced to
 * `web/lib/generated/inspector_rules.json`) so CLI, API, and Web stay in sync.
 */

import sharedRules from "@/lib/generated/inspector_rules.json";
import type { RiskLevel } from "@/lib/utils";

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
const safeExplanations = sharedRules.safeExplanations as Record<string, string>;
const recommendations = sharedRules.recommendations as Record<RiskLevel, string>;
const saferAlternatives = sharedRules.saferAlternatives as Array<{ pattern: string; suggestion: string }>;

export function deobfuscateCommand(cmd: string): string {
  return cmd
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .replace(/(?<=\w)\^(?=\w)/g, "")
    .replace(/(?<=[A-Za-z-])`(?=[A-Za-z-])/g, "")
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
      displayTokens.push({ text: seg, role: "arg", level: "CAUTION" });
      return;
    }
    if (!tokens.length) return;

    let idx = 0;
    while (idx < tokens.length) {
      const b = baseCmd(tokens[idx]);
      if (["sudo", "doas", "env", "command", "nohup"].includes(b)) {
        if (b === "sudo" || b === "doas") {
          addFinding("ADMIN", "Runs command with elevated root/administrator privileges.");
          displayTokens.push({ text: tokens[idx], role: "wrapper", level: "ADMIN" });
        } else {
          displayTokens.push({ text: tokens[idx], role: "wrapper", level: "NEUTRAL" });
        }
        idx++;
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

    // POSIX rm / shred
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
      if (head === "shred" || (hasR && hasF)) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Recursively and forcibly deletes files/folders without Recycle Bin.");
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

    // PowerShell obfuscation & IEX
    if (["powershell", "powershell.exe", "pwsh", "pwsh.exe"].includes(head)) {
      if (argsLow.some((a) => encFlagsPs.has(a))) {
        headLevel = "DANGEROUS";
        addFinding("DANGEROUS", "Executes base64-encoded PowerShell command.");
      }
      if (argsLow.some((a) => a === "bypass" || a === "unrestricted")) {
        if (headLevel === "NEUTRAL") headLevel = "CAUTION";
        addFinding("CAUTION", "Bypasses PowerShell ExecutionPolicy.");
      }
    }
    if (head === "iex" || head === "invoke-expression") {
      headLevel = "DANGEROUS";
      addFinding("DANGEROUS", "Dynamically executes arbitrary code strings (Invoke-Expression).");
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

  // Pipeline downloader -> interpreter check
  stageHeads.forEach((sh, i) => {
    if (downloaders.has(sh) && stageHeads.slice(i + 1).some((later) => shellInterpreters.has(later))) {
      addFinding("CAUTION", "Downloads remote content and pipes it directly into a shell/interpreter without inspection.");
    }
  });

  if (!parseOk && highest === "SAFE") highest = "CAUTION";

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
