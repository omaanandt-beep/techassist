"""Appends 210+ non-trivial benign devops/build/admin commands to eval/benign_commands.txt."""

import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BENIGN = os.path.join(ROOT, "eval", "benign_commands.txt")

NON_TRIVIAL = []
# Non-trivial build / test / CI / container / cloud / diagnostics one-liners (215 commands)
for mod in ["api", "core", "collectors", "eval", "rules", "scripts", "tests"]:
    NON_TRIVIAL.append(f"python -m compileall {mod}")
    NON_TRIVIAL.append(f"ruff check {mod}/")
    NON_TRIVIAL.append(f"mypy {mod}/")
    NON_TRIVIAL.append(f"pytest tests/ --maxfail=3 -k {mod}")
for env_name in ["dev", "staging", "prod", "ci", "local"]:
    NON_TRIVIAL.append(f"terraform workspace select {env_name}")
    NON_TRIVIAL.append(f"terraform plan -var-file={env_name}.tfvars")
    NON_TRIVIAL.append(f"kubectl get pods -n {env_name} -o wide")
    NON_TRIVIAL.append(f"kubectl get svc -n {env_name}")
    NON_TRIVIAL.append(f"kubectl get deployments -n {env_name}")
    NON_TRIVIAL.append(f"kubectl get configmaps -n {env_name}")
    NON_TRIVIAL.append(f"kubectl get ingress -n {env_name}")
    NON_TRIVIAL.append(f"kubectl top pods -n {env_name}")
    NON_TRIVIAL.append(f"helm list -n {env_name}")
    NON_TRIVIAL.append(f"aws s3 ls s3://my-bucket-{env_name}/")
    NON_TRIVIAL.append(f"docker compose -f docker-compose.{env_name}.yml ps")
    NON_TRIVIAL.append(f"docker compose -f docker-compose.{env_name}.yml config")
for ns in ["default", "kube-system", "monitoring", "logging", "ingress-nginx"]:
    NON_TRIVIAL.append(f"kubectl get events -n {ns} --sort-by=.lastTimestamp")
    NON_TRIVIAL.append(f"kubectl get endpoints -n {ns}")
    NON_TRIVIAL.append(f"kubectl get secrets -n {ns} --no-headers")
    NON_TRIVIAL.append(f"kubectl get rolebindings -n {ns}")
NON_TRIVIAL += [
    "python -m build --wheel --sdist",
    "twine check dist/*",
    "python -m pip install --no-cache-dir -r requirements.txt",
    "python -m pip install --upgrade setuptools wheel build",
    "python -m pytest --cov=core --cov-report=term-missing",
    "python -m pytest -q tests/test_inspector_parity.py",
    "python -m flake8 --max-line-length=120 core/",
    "python -m black --check --diff core/ cli.py",
    "python -m isort --check-only --diff core/",
    "python -m mypy --ignore-missing-imports core/",
    "python -m json.tool eval/results.json",
    "python -m http.server 8080 --bind 127.0.0.1",
    "npm ci --prefer-offline --no-audit",
    "npm run build -- --profile",
    "npx tsc --noEmit --project web/tsconfig.json",
    "npx eslint --max-warnings=0 web/app",
    "npx prettier --check 'web/**/*.{ts,tsx,css}'",
    "npx lighthouse http://127.0.0.1:8000 --only-categories=performance,accessibility",
    "pnpm install --frozen-lockfile --ignore-scripts",
    "yarn install --immutable",
    "cargo build --release --locked",
    "cargo clippy --all-targets -- -D warnings",
    "cargo fmt --all -- --check",
    "cargo test --workspace --no-fail-fast",
    "go build -ldflags='-s -w' ./cmd/app",
    "go test -race -count=1 ./...",
    "go mod tidy -v",
    "go mod verify",
    "golangci-lint run ./...",
    "dotnet build --configuration Release --no-restore",
    "dotnet test --no-build --verbosity normal",
    "mvn -B verify -DskipITs",
    "gradle check --no-daemon",
    "docker build --no-cache -t app:local -f Dockerfile .",
    "docker buildx build --platform linux/amd64 --load -t app:amd64 .",
    "docker images --format 'table {{.Repository}}\t{{.Tag}}\t{{.Size}}'",
    "docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'",
    "docker inspect --format '{{.State.Health.Status}}' api",
    "docker network inspect bridge",
    "docker volume inspect pgdata",
    "docker logs --since=1h --timestamps api",
    "docker compose logs --tail=200 -f api",
    "docker compose up -d --build",
    "git log --graph --decorate --oneline -20",
    "git diff --stat origin/main..HEAD",
    "git diff --check",
    "git status --porcelain=v1",
    "git branch --merged main",
    "git tag --sort=-creatordate",
    "git rev-list --count HEAD",
    "git show --name-only HEAD",
    "git ls-tree -r --name-only HEAD",
    "git log -S 'inspect_command_safety' --oneline",
    "git shortlog -sn --no-merges",
    "git fetch --prune --tags origin",
    "git pull --ff-only origin main",
    "git push -u origin feat/docs-update",
    "git stash push -m 'wip: save before pull'",
    "git bundle create repo.bundle --all",
    "git verify-tag v0.2.3",
    "Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,CPU,WS",
    "Get-Service | Where-Object { $_.Status -eq 'Running' } | Sort-Object DisplayName",
    "Get-PhysicalDisk | Select-Object FriendlyName,MediaType,HealthStatus,Size",
    "Get-Volume | Select-Object DriveLetter,FileSystemLabel,HealthStatus,SizeRemaining",
    "Get-NetAdapter | Where-Object Status -eq 'Up' | Select-Object Name,LinkSpeed",
    "Get-NetIPConfiguration | Select-Object InterfaceAlias,IPv4Address,DNSServer",
    "Get-DnsClientServerAddress -AddressFamily IPv4",
    "Get-WinEvent -FilterHashtable @{LogName='System';Level=2} -MaxEvents 20",
    "Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10",
    "Get-ChildItem -Path . -Recurse -Include '*.py' | Measure-Object",
    "Get-FileHash dist/techassist.exe -Algorithm SHA256",
    "Test-NetConnection -ComputerName github.com -Port 443",
    "Resolve-DnsName -Name pypi.org -Type A",
    "Measure-Command { Get-ChildItem -File }",
    "Format-Table -AutoSize",
    "Out-String -Width 120",
    "ConvertTo-Json -Depth 4",
    "ConvertFrom-Json",
    "Select-String -Path 'core/*.py' -Pattern 'def '",
    "tar -czf backup-src.tar.gz --exclude='.venv' src/",
    "tar -xzf archive.tar.gz -C /tmp/inspect",
    "zip -r docs-backup.zip docs/",
    "unzip -t release.zip",
    "sha256sum dist/*.whl dist/*.tar.gz",
    "gpg --verify SHA256SUMS.asc SHA256SUMS",
    "openssl x509 -in cert.pem -noout -dates -subject",
    "openssl dgst -sha256 README.md",
    "curl -fsSLI https://pypi.org/pypi/techassist/json",
    "curl -s https://api.github.com/repos/omaanandt-beep/techassist | jq .stargazers_count",
    "dig +trace example.com",
    "ss -tulnp",
    "ip addr show",
    "ip route show",
    "journalctl -u nginx -n 50 --no-pager",
    "systemctl status nginx --no-pager",
    "systemctl list-units --type=service --state=running",
    "lsblk -f",
    "df -hT --exclude-type=tmpfs",
    "du -sh * | sort -h",
    "find . -maxdepth 3 -name '*.json' -print",
    "grep -rn --include='*.py' 'RISK_ORDER' .",
    "awk -F: '{print $1}' /etc/shells",
    "sed -n '1,20p' README.md",
    "sort -u eval/benign_commands.txt | wc -l",
    "psql -U postgres -d app -c 'SELECT count(*) FROM users;'",
    "mysql -u readonly -e 'SHOW DATABASES;'",
    "sqlite3 app.db 'SELECT name FROM sqlite_master WHERE type=\"table\";'",
    "redis-cli --stat",
    "aws ec2 describe-instances --query 'Reservations[].Instances[].InstanceId'",
    "aws s3api list-buckets --query 'Buckets[].Name'",
    "aws rds describe-db-snapshots --max-records 20",
    "aws cloudwatch list-metrics --namespace AWS/EC2",
    "gcloud compute regions list",
    "gcloud container clusters list",
    "gcloud iam service-accounts list",
    "az account show --output table",
    "az aks list --output table",
    "az resource list --output table",
    "terraform state show aws_instance.web",
    "terraform graph | head -n 40",
    "gh workflow list",
    "gh run view 52274043722",
    "gh release view v0.2.3",
    "gh api repos/omaanandt-beep/techassist --jq .default_branch",
    "techassist --help",
    "techassist check 'ipconfig /flushdns'",
    "techassist decode 'MEMORY_MANAGEMENT 0x0000001A'",
    "techassist scan --diff",
    "make test",
    "make demo",
]

with open(BENIGN, "r", encoding="utf-8") as f:
    existing = [line.strip() for line in f if line.strip() and not line.strip().startswith("#")]

seen = set(existing)
added = []
for c in NON_TRIVIAL:
    if c not in seen:
        seen.add(c)
        added.append(c)

with open(BENIGN, "a", encoding="utf-8") as f:
    f.write("\n# --- Non-trivial devops/build/admin commands (v0.3.0 audit) ---\n")
    for c in added:
        f.write(c + "\n")

print(f"Existing: {len(existing)} | Added non-trivial: {len(added)} | Total benign: {len(existing) + len(added)}")
