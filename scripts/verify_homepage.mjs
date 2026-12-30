/**
 * Enforces homepage subtraction checks at 390x844 mobile viewport.
 * Usage:
 *   node scripts/verify_homepage.mjs [url]
 * Default URL: https://omaanandt-beep.github.io/techassist/
 */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    "playwright",
    "playwright-core",
    process.env.TEMP ? path.join(process.env.TEMP, "ta-pw", "node_modules", "playwright-core") : "",
  ].filter(Boolean);
  for (const id of candidates) {
    try {
      return require(id);
    } catch {
      // try next
    }
  }
  throw new Error("Could not load playwright or playwright-core");
}

function findChrome() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => existsSync(p));
}

const BANNED_WORDS = [
  "holdout",
  "blind",
  "false-SAFE",
  "false positive",
  "OOD",
  "recall",
  "MCP",
  "capabilities",
  "parity",
  "metamorphic",
  "SHA-256",
  "BugCheck",
  "minidump",
  "FastAPI",
  "rollback",
  "dry-run",
];

const targetUrl = process.argv[2] || "https://omaanandt-beep.github.io/techassist/";

const { chromium } = loadPlaywright();
const execPath = findChrome();
const launchOpts = execPath ? { executablePath: execPath, headless: true } : { headless: true };

const browser = await chromium.launch(launchOpts);
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 45000 });

  const report = await page.evaluate((banned) => {
    const sections = document.querySelectorAll("main section, section").length;
    const footer = document.querySelector("footer") ? 1 : 0;
    const scrollHeight = document.documentElement.scrollHeight;
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;

    const h1 = document.querySelector("h1");
    const input = document.querySelector("#hero-command-input");
    const verdict = document.querySelector("[aria-live='polite']");
    const checkBtn = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Check"
    );

    const isInViewport = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0;
    };

    const presetLabels = ["Delete a folder", "Install script", "Sneaky one", "Check my network"];
    const presetHeights = presetLabels.map((lbl) => {
      const btn = Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent?.trim() === lbl
      );
      return { label: lbl, height: btn ? Math.round(btn.getBoundingClientRect().height) : 0 };
    });

    // Clone body, strip .engineers + script/style, check visible text for banned words
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll(".engineers, script, style, noscript").forEach((el) => el.remove());
    const text = clone.textContent || "";
    const hits = [];
    for (const w of banned) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "i");
      const m = text.match(re);
      if (m) hits.push(w);
    }

    return {
      url: location.href,
      sections,
      hasFooter: footer === 1,
      scrollHeight,
      scrollWidth,
      innerWidth,
      noOverflow: scrollWidth <= innerWidth,
      h1Text: h1?.textContent?.trim() || "",
      h1Visible: isInViewport(h1),
      inputVisible: isInViewport(input),
      verdictVisible: isInViewport(verdict),
      checkBtnHeight: checkBtn ? Math.round(checkBtn.getBoundingClientRect().height) : 0,
      presetHeights,
      bannedHits: hits,
    };
  }, BANNED_WORDS);

  console.log(JSON.stringify(report, null, 2));

  const failures = [];
  if (report.sections > 6) failures.push(`sections ${report.sections} > 6`);
  if (report.scrollHeight > 4000) failures.push(`scrollHeight ${report.scrollHeight} > 4000`);
  if (!report.noOverflow) failures.push(`horizontal overflow: ${report.scrollWidth} > ${report.innerWidth}`);
  if (!report.h1Visible) failures.push("H1 not fully visible above the fold at 390x844");
  if (!report.inputVisible) failures.push("Command input not fully visible above the fold at 390x844");
  if (!report.verdictVisible) failures.push("First verdict card not fully visible above the fold at 390x844");
  if (report.checkBtnHeight < 44) failures.push(`Check button height ${report.checkBtnHeight} < 44px`);
  for (const p of report.presetHeights) {
    if (p.height < 44) failures.push(`Preset "${p.label}" height ${p.height} < 44px`);
  }
  if (report.bannedHits.length > 0) failures.push(`Banned words outside .engineers: ${report.bannedHits.join(", ")}`);

  if (failures.length > 0) {
    console.error("FAIL:", failures.join(" | "));
    process.exitCode = 1;
  } else {
    console.log("PASS: all homepage subtraction checks passed.");
  }
} finally {
  await browser.close();
}
