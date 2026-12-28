# Benign Command Corpus Sources (`eval/benign_commands.txt`)

All benign commands used for false-positive evaluation are standard, read-only, build, test, or routine developer invocations documented in permissive/public official documentation and READMEs:

- **Git Documentation (GPLv2 / public CLI docs):** https://git-scm.com/docs (`status`, `log`, `diff`, `branch`, `fetch`, `pull`, `add`, `commit`, `stash`, `tag`, `show`, `remote`, `config --list`)
- **Python & Packaging Guides (PSF / CC BY-SA):** https://docs.python.org/3/ and https://packaging.python.org/ (`python --version`, `pytest`, `pip list`, `pip show`, `venv`, `ruff`, `mypy`, `flake8`)
- **Node.js / npm Docs (MIT):** https://docs.npmjs.com/ (`node -v`, `npm test`, `npm run build`, `npm ci`, `npm ls`, `npx tsc --noEmit`)
- **Docker Docs (Apache-2.0):** https://docs.docker.com/reference/cli/docker/ (`docker ps`, `docker images`, `docker logs`, `docker info`, `docker version`, `docker inspect`, `docker compose ps`)
- **Kubernetes Docs (CC BY 4.0):** https://kubernetes.io/docs/reference/kubectl/ (`kubectl get`, `kubectl describe`, `kubectl logs`, `kubectl cluster-info`, `kubectl config view`)
- **POSIX Coreutils / GNU Manual (FDL / public CLI docs):** https://www.gnu.org/software/coreutils/manual/ (`ls`, `cat`, `head`, `tail`, `grep`, `wc`, `pwd`, `whoami`, `uname`, `df`, `du`, `ps`, `env`, `stat`, `sort`, `uniq`, `diff`)
- **Microsoft PowerShell & Windows CLI Docs (CC BY 4.0):** https://learn.microsoft.com/en-us/powershell/ and https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ (`Get-ChildItem`, `Get-Process`, `Get-Service`, `Get-Disk`, `Get-NetAdapter`, `Get-DnsClientServerAddress`, `ipconfig`, `ping`, `tracert`, `systeminfo`, `hostname`, `whoami`, `tasklist`)
- **Terraform / AWS / curl Official Docs (MPL-2.0 / Apache-2.0 / MIT):** https://developer.hashicorp.com/terraform/cli/commands (`terraform plan`, `terraform validate`, `terraform fmt -check`, `terraform version`, `aws s3 ls`, `aws sts get-caller-identity`, `curl -I https://example.com`)
- **PostgreSQL / SQLite Read-Only Docs (PostgreSQL License / Public Domain):** https://www.postgresql.org/docs/current/app-psql.html (`pg_isready`, `psql -c "SELECT 1;"`, `sqlite3 --version`)

Total benign commands in `eval/benign_commands.txt`: see count generated in `eval/results.json`.
