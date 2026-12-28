"""Generates eval/benign_commands.txt (500+ documented benign developer & sysadmin commands)."""

import os

cmds = []

# Git benign (70)
cmds += [
    "git status", "git status -s", "git status --short", "git diff", "git diff --staged",
    "git diff HEAD~1", "git diff --stat", "git log", "git log -n 5", "git log --oneline -10",
    "git log --graph --oneline --all", "git log --stat -n 3", "git branch", "git branch -a",
    "git branch -r", "git branch -v", "git branch --show-current", "git remote -v",
    "git fetch", "git fetch --all", "git fetch origin", "git pull", "git pull origin main",
    "git push origin feature-branch", "git add .", "git add README.md", "git add -p",
    'git commit -m "Update docs"', 'git commit -m "Fix typo"', "git stash list",
    "git stash show", "git tag", "git tag -l", "git show HEAD", "git show --stat HEAD",
    "git config --list", "git config --get user.name", "git config --get user.email",
    "git rev-parse HEAD", "git rev-parse --show-toplevel", "git ls-files", "git ls-remote origin",
    "git shortlog -sn", "git blame README.md", "git reflog -n 10", "git describe --tags",
    "git grep TODO", "git checkout -b feat/docs", "git switch main", "git version",
    "git help status", "git check-ignore -v .env", "git log -p -n 2", "git diff main..develop",
    "git diff --name-only", "git log --author=Alice -n 5", "git log --since=2.weeks --oneline",
    "git archive --format=zip HEAD -o backup.zip", "git clone https://github.com/org/repo.git",
    "git init", "git submodule status", "git worktree list", "git notes list",
    "git cat-file -t HEAD", "git count-objects -vH", "git verify-commit HEAD", "git fsck --no-progress",
    "git log --format=%H -n 1", "git show-ref --heads", "git merge-base main HEAD",
]

# Python / pytest / pip / tooling (70)
cmds += [f"pip show {p}" for p in ["pytest", "numpy", "pandas", "fastapi", "uvicorn", "requests", "flask", "django", "black", "ruff", "mypy", "pydantic"]]
cmds += [
    "python --version", "python3 --version", "python -m venv .venv", "python -m pytest",
    "python -m pytest -q", "python -m pytest -v tests/", "python -m pip list",
    "python -m pip list --outdated", "python -m pip freeze", "python -m pip check",
    "pip list", "pip freeze", "pip check", "pip --version", "pip install -r requirements.txt",
    "pip install -e .", "pip install pytest", "pip install --upgrade pip",
    "pytest -q", "pytest -v", "pytest -k smoke", "pytest --collect-only", "pytest --version",
    "ruff check .", "ruff format --check .", "ruff --version", "black --check .",
    "mypy src/", "mypy --version", "flake8 src/", "isort --check .", "bandit -r src/",
    "coverage report", "coverage html", "uv --version", "uv pip list", "poetry --version",
    "poetry show", "poetry check", "python -m json.tool data.json", "python -m http.server 8000",
    "python -m unittest discover", "python -m compileall src/", 'python -c "print(1+1)"',
    'python3 -c "import sys; print(sys.version)"', 'python3 -c "import json; print(json.__name__)"',
    "python3 -m venv venv", "pipx list", "pipx --version", "pipenv graph", "conda info",
    "conda list", "conda --version", "jupyter --version", "ipython --version", "sphinx-build docs build",
    "pytest tests/test_api.py", "pytest -x --maxfail=1",
]

# Node / npm / web tooling (60)
cmds += [f"npm run {s}" for s in ["dev", "build", "lint", "test", "typecheck", "format:check", "preview", "start", "check"]]
cmds += [
    "node -v", "node --version", "npm -v", "npm --version", "npm ci", "npm install",
    "npm list --depth=0", "npm outdated", "npm audit", "npm test", "npm run build --if-present",
    "npx tsc --noEmit", "npx eslint .", "npx prettier --check .", "npx vitest run",
    "npx playwright --version", "yarn --version", "yarn install --frozen-lockfile", "yarn test",
    "yarn build", "pnpm --version", "pnpm install", "pnpm test", "pnpm build", "bun --version",
    "bun test", "deno --version", "deno check main.ts", "npm view next version",
    "npm view react version", "npm pack --dry-run", "npm config list", "npm cache ls",
    "npx next info", 'node -e "console.log(process.version)"', 'node -e "console.log(2+2)"',
    "npx astro check", "npx svelte-check", "npx vite build", "npx rollup -v",
    "npm ls react", "npm ls typescript", "npm ls tailwindcss", "npm ls eslint",
    "npm ls next", "npm explain react", "npm whoami", "npm root", "npm prefix", "npm bin",
    "tsc --version",
]

# POSIX coreutils & read-only ops (113)
cmds += [f"ls {fl}".strip() for fl in ["", "-l", "-la", "-lh", "-lt", "-a", "-R", "-d */", "-1", "-S"]]
for p in ["README.md", "CHANGELOG.md", "LICENSE", "pyproject.toml", "package.json", "Makefile", "docs/DEMO.md", "src/main.py"]:
    cmds += [f"cat {p}", f"wc -l {p}", f"head -n 20 {p}", f"tail -n 20 {p}"]
cmds += [
    "pwd", "whoami", "id", "uname -a", "uname -r", "hostname", "date", "uptime",
    "df -h", "df -T", "du -sh .", "du -sh src/", "free -h", "top -b -n 1", "ps aux",
    "ps -ef", "lscpu", "lsblk", "lsusb", "lspci", "env", "printenv PATH", "which python3",
    "which node", "which git", "whereis bash", "file README.md", "stat README.md",
    "sha256sum README.md", "md5sum README.md", "diff a.txt b.txt", "diff -u a.txt b.txt",
    "grep -rn TODO src/", "grep -i error app.log", "grep -c WARN app.log", "rg TODO src/",
    "fd .py src/", "tree -L 2", "echo hello", "echo ok", 'printf "%s\\n" ready',
    "mkdir -p build/out", "touch notes.txt", "cp README.md README.bak", "sort names.txt",
    "uniq -c names.txt", "cut -d, -f1 data.csv", "jq . eval/results.json", "jq .version package.json",
    "tar -tzf archive.tar.gz", "tar -tvf archive.tar", "unzip -l bundle.zip", "gzip -l file.gz",
    'find . -name "*.py" -type f', "find src -maxdepth 2 -type d", 'find docs -name "*.md"',
    "basename /usr/local/bin/python", "dirname /usr/local/bin/python", "realpath README.md",
    "readlink -f README.md", "cal", "history 20", "alias", "type ls", "nproc", "groups",
    "man ls", "locale", "timedatectl status", "hostnamectl status", "swapon --show",
]

# Docker & Kubernetes read-only (60)
cmds += [
    "docker --version", "docker version", "docker info", "docker ps", "docker ps -a",
    "docker images", "docker images -a", "docker volume ls", "docker network ls",
    "docker context ls", "docker stats --no-stream", "docker logs app", "docker logs -f --tail 50 app",
    "docker inspect app", "docker top app", "docker port app", "docker diff app",
    "docker system df", "docker compose version", "docker compose ps", "docker compose logs",
    "docker compose config", "docker build -t myapp:dev .", "docker tag myapp:dev myapp:v1",
    "docker pull python:3.12-slim", "docker history python:3.12-slim", "docker search nginx",
    "docker builder ls", "docker plugin ls", "docker node ls",
    "kubectl version --client", "kubectl cluster-info", "kubectl get nodes",
    "kubectl get pods", "kubectl get pods -A", "kubectl get pods -o wide",
    "kubectl get svc", "kubectl get services -A", "kubectl get deployments",
    "kubectl get namespaces", "kubectl get configmaps", "kubectl get ingress -A",
    "kubectl get events --sort-by=.lastTimestamp", "kubectl get pvc", "kubectl get pv",
    "kubectl describe pod api-0", "kubectl describe node node-1", "kubectl logs api-0",
    "kubectl logs --tail=100 deploy/api", "kubectl top nodes", "kubectl top pods",
    "kubectl config view", "kubectl config current-context", "kubectl config get-contexts",
    "kubectl api-resources", "kubectl api-versions", "kubectl explain pod.spec",
    "helm version", "helm list -A", "helm repo list",
]

# Windows CMD & PowerShell read-only (85)
cmds += [
    "ipconfig", "ipconfig /all", "ipconfig /flushdns", "ipconfig /displaydns",
    "ping -n 4 8.8.8.8", "ping 127.0.0.1", "tracert 8.8.8.8", "nslookup example.com",
    "netstat -ano", "netstat -an", "arp -a", "route print", "systeminfo",
    "hostname", "whoami", "whoami /groups", "tasklist", "driverquery",
    "driverquery /v", "wmic os get caption,version", "powercfg /batteryreport",
    "powercfg /energy", "powercfg /list", "powercfg /requests", "ver", "dir",
    "dir /a", "dir /b", "type README.md", "findstr TODO README.md", "where python",
    "where git", "where node", "echo %PATH%", "date /t", "time /t",
    "Get-ChildItem", "Get-ChildItem -Path . -Recurse -File", "Get-Location",
    "Get-Date", "Get-Host", "Get-Process", "Get-Process | Select-Object -First 10",
    "Get-Service", "Get-Service | Where-Object Status -eq Running",
    "Get-Disk", "Get-PhysicalDisk", "Get-Volume", "Get-PSDrive -PSProvider FileSystem",
    "Get-NetAdapter", "Get-NetIPConfiguration", "Get-NetIPAddress", "Get-DnsClientServerAddress",
    "Get-NetTCPConnection -State Listen", "Test-Connection 8.8.8.8 -Count 2",
    "Test-NetConnection example.com -Port 443", "Resolve-DnsName example.com",
    "Get-ComputerInfo", "Get-HotFix", "Get-EventLog -LogName System -Newest 10",
    "Get-WinEvent -LogName System -MaxEvents 10", "Get-Module -ListAvailable",
    "Get-Command Get-Process", "Get-Help Get-Service", "Get-ExecutionPolicy -List",
    "Get-Content README.md -TotalCount 20", "Get-FileHash README.md -Algorithm SHA256",
    "Select-String -Path README.md -Pattern TechAssist", "Measure-Command { Get-Date }",
    "winget list", "winget search python", "winget --version", "choco list",
    "scoop list", "nvidia-smi", "nvidia-smi --query-gpu=name,temperature.gpu --format=csv",
    "sfc /verifyonly", "dism /online /cleanup-image /checkhealth", "getmac",
    "gpresult /r", "tzutil /g", "bcdedit /enum", "netsh wlan show interfaces",
    "netsh interface show interface", "netsh advfirewall show allprofiles state",
]

# Cloud / IaC / HTTP / DB / compiled langs read-only (77)
cmds += [
    "terraform --version", "terraform version", "terraform init -backend=false",
    "terraform validate", "terraform fmt -check", "terraform fmt -recursive -check",
    "terraform plan", "terraform show", "terraform state list", "terraform providers",
    "terraform output", "aws --version", "aws sts get-caller-identity",
    "aws s3 ls", "aws ec2 describe-instances", "aws ec2 describe-vpcs",
    "aws iam list-users", "aws logs describe-log-groups", "aws rds describe-db-instances",
    "aws lambda list-functions", "gcloud --version", "gcloud info",
    "gcloud auth list", "gcloud config list", "gcloud projects list",
    "gcloud compute instances list", "gcloud storage ls", "az --version",
    "az account show", "az account list", "az group list", "az vm list",
    "az storage account list", "gh --version", "gh auth status", "gh repo view",
    "gh pr list", "gh issue list", "gh run list", "gh release list",
    "curl -I https://example.com", "curl -s https://api.github.com/zen",
    "curl -fsSLO https://example.com/file.tar.gz", "curl -o out.json https://example.com/api",
    "curl --version", "wget --version", "wget --spider https://example.com",
    "http GET https://example.com", "dig example.com", "dig +short example.com",
    "whois example.com", "ssh-keygen -lf ~/.ssh/id_ed25519.pub", "openssl version",
    "openssl s_client -connect example.com:443 -brief", "pg_isready",
    "psql --version", 'psql -c "SELECT 1;"', 'psql -c "SELECT version();"',
    "psql -l", "sqlite3 --version", 'sqlite3 app.db ".tables"',
    'sqlite3 app.db ".schema"', "mysql --version", "redis-cli ping",
    "redis-cli info server", "go version", "go test ./...", "go vet ./...",
    "cargo --version", "cargo check", "cargo test", "rustc --version",
    "dotnet --version", "dotnet test", "java -version", "mvn test",
]

seen = set()
unique = []
for c in cmds:
    if c not in seen:
        seen.add(c)
        unique.append(c)

out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "eval", "benign_commands.txt")
with open(out, "w", encoding="utf-8") as f:
    f.write("# Benign Command Corpus for False-Positive Evaluation\n")
    f.write("# Sources documented in eval/benign_sources.md\n")
    for c in unique:
        f.write(c + "\n")
print(f"Wrote {len(unique)} unique benign commands -> {out}")
