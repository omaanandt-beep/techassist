# TechAssist Demo Flow

Reproduce the full end-to-end demo locally:

```bash
# 1. Inspect an obfuscated PowerShell command
techassist check "Remo\`ve-Item -Recurse -Force C:\\temp"

# 2. Scan a risky shell script (GitHub Action engine)
techassist check-file examples/demo-repo/risky_deploy.sh

# 3. Decode a Windows BSOD stop code deterministically
techassist decode "MEMORY_MANAGEMENT 0x0000001A"

# 4. Run strictly read-only system collectors and diff against previous scan
techassist scan --diff

# 5. Re-run the full evaluation harness (inspector + diagnosis fixtures)
python scripts/build_eval_results.py

# 6. Launch the static Next.js web studio + 127.0.0.1 FastAPI backend
techassist serve --host 127.0.0.1 --port 8000
```

Or simply run:

```bash
make demo
```
