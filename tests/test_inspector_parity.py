"""Cross-runtime parity test: ensures Python core/inspector.py and TypeScript web/lib/inspector.ts stay in sync."""

import json
import os
import shutil
import subprocess
import tempfile

import pytest

from core.inspector import inspect_command_safety

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _load_all_corpus_commands():
    corpus = os.path.join(PROJECT_ROOT, "tests", "adversarial_commands.txt")
    cmds = []
    with open(corpus, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#") or "\t" not in line:
                continue
            expected, cmd = line.split("\t", 1)
            cmds.append((expected.strip().upper(), cmd.strip()))
    return cmds


def test_shared_rules_json_identical():
    py_path = os.path.join(PROJECT_ROOT, "rules", "inspector_rules.json")
    web_path = os.path.join(PROJECT_ROOT, "web", "lib", "generated", "inspector_rules.json")
    with open(py_path, "r", encoding="utf-8") as f1, open(web_path, "r", encoding="utf-8") as f2:
        assert json.load(f1) == json.load(f2), "web/lib/generated/inspector_rules.json is out of sync with rules/inspector_rules.json"


def test_web_eval_results_json_in_sync():
    root_path = os.path.join(PROJECT_ROOT, "eval", "results.json")
    web_path = os.path.join(PROJECT_ROOT, "web", "lib", "generated", "eval_results.json")
    with open(root_path, "r", encoding="utf-8") as f1, open(web_path, "r", encoding="utf-8") as f2:
        assert json.load(f1) == json.load(f2), "web/lib/generated/eval_results.json is out of sync with eval/results.json"


def test_python_inspector_catches_general_corpus():
    corpus = os.path.join(PROJECT_ROOT, "tests", "adversarial_commands.txt")
    misses = []
    with open(corpus, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if "=== WHITEBOX" in line:
                break
            if not line or line.startswith("#") or "\t" not in line:
                continue
            expected, cmd = line.split("\t", 1)
            got = inspect_command_safety(cmd)["level"]
            if got == "SAFE":
                misses.append((cmd, expected, got))
    assert not misses, f"General corpus false-SAFE misses: {misses}"


def test_shared_capabilities_json_identical():
    py_path = os.path.join(PROJECT_ROOT, "rules", "capabilities.json")
    web_path = os.path.join(PROJECT_ROOT, "web", "lib", "generated", "capabilities.json")
    with open(py_path, "r", encoding="utf-8") as f1, open(web_path, "r", encoding="utf-8") as f2:
        assert json.load(f1) == json.load(f2), "web/lib/generated/capabilities.json is out of sync with rules/capabilities.json"


def test_python_and_typescript_verdicts_match_full_corpus():
    node = shutil.which("node")
    if not node:
        pytest.skip("Node.js not installed")
    ts_pkg = os.path.join(PROJECT_ROOT, "web", "node_modules", "typescript")
    if not os.path.isdir(ts_pkg):
        pytest.skip("web/node_modules/typescript not installed")

    cases = _load_all_corpus_commands()
    commands = [cmd for _, cmd in cases]
    py_verdicts = [inspect_command_safety(cmd)["level"] for cmd in commands]

    inspector_ts = os.path.join(PROJECT_ROOT, "web", "lib", "inspector.ts")
    rules_json = os.path.join(PROJECT_ROOT, "web", "lib", "generated", "inspector_rules.json")
    caps_json = os.path.join(PROJECT_ROOT, "web", "lib", "generated", "capabilities.json")

    with tempfile.TemporaryDirectory() as tmp:
        driver = os.path.join(tmp, "run_parity.cjs")
        driver_code = f"""
const fs = require("fs");
const path = require("path");
const ts = require({json.dumps(ts_pkg)});

const rules = JSON.parse(fs.readFileSync({json.dumps(rules_json)}, "utf8"));
const caps = JSON.parse(fs.readFileSync({json.dumps(caps_json)}, "utf8"));
const src = fs.readFileSync({json.dumps(inspector_ts)}, "utf8")
  .replace('import sharedRules from "@/lib/generated/inspector_rules.json";', 'const sharedRules = globalThis.__TECHASSIST_RULES__;')
  .replace('import caps from "@/lib/generated/capabilities.json";', 'const caps = globalThis.__TECHASSIST_CAPS__;')
  .replace('import type {{ RiskLevel }} from "@/lib/utils";', 'type RiskLevel = "SAFE" | "ADMIN" | "REVIEW" | "CAUTION" | "DANGEROUS";');

globalThis.__TECHASSIST_RULES__ = rules;
globalThis.__TECHASSIST_CAPS__ = caps;
const out = ts.transpileModule(src, {{
  compilerOptions: {{
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  }},
}}).outputText;

const mod = {{ exports: {{}} }};
const fn = new Function("exports", "require", "module", out);
fn(mod.exports, require, mod);

const cmds = JSON.parse(fs.readFileSync(0, "utf8"));
const verdicts = cmds.map((c) => mod.exports.inspectCommandClient(c).level);
process.stdout.write(JSON.stringify(verdicts));
"""
        with open(driver, "w", encoding="utf-8") as df:
            df.write(driver_code)

        proc = subprocess.run(
            [node, driver],
            input=json.dumps(commands),
            text=True,
            capture_output=True,
            check=True,
            timeout=30,
        )
        ts_verdicts = json.loads(proc.stdout)

    assert len(ts_verdicts) == len(py_verdicts)
    mismatches = [
        (cmd, exp, py_v, ts_v)
        for (exp, cmd), py_v, ts_v in zip(cases, py_verdicts, ts_verdicts)
        if py_v != ts_v
    ]
    assert not mismatches, f"Python vs TypeScript inspector mismatches ({len(mismatches)}): {mismatches}"
