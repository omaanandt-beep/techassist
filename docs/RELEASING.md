# Releasing TechAssist (`docs/RELEASING.md`)

> **Status: Active & Verified** — `techassist 0.2.2` is live on PyPI (`https://pypi.org/project/techassist/0.2.2/`) via OIDC Trusted Publishing (zero long-lived API tokens).

TechAssist ships via GitHub Releases (Python wheel/sdist + single-file Windows PyInstaller executable with SHA-256) and **PyPI Trusted Publishing** (`pypa/gh-action-pypi-publish@release/v1`).

## One-Time PyPI Trusted Publishing Setup (Manual)

1. Sign in to **https://pypi.org** and open **Publishing → Add a new pending publisher**:
   - **PyPI Project Name:** `techassist` (verified free / HTTP 404)
   - **Owner:** `omaanandt-beep`
   - **Repository name:** `techassist`
   - **Workflow name:** `release.yml`
   - **Environment name:** `pypi`
2. In GitHub **Settings → Environments**, create an environment named `pypi`.
3. In GitHub **Settings → Secrets and variables → Actions → Variables**, add:
   - `ENABLE_PYPI_TRUSTED_PUBLISH` = `true`

Until that variable is set to `true`, `.github/workflows/release.yml` skips PyPI upload cleanly with an informational log message while still building and publishing the wheel, sdist, and Windows `.exe` to GitHub Releases.

## Cutting a Release

```bash
# 1. Bump version in pyproject.toml and update CHANGELOG.md
# 2. Commit and push to main
git tag -a v0.2.1 -m "TechAssist v0.2.1"
git push origin v0.2.1
```

## Local Build Verification

```bash
python -m build
twine check dist/*
```
