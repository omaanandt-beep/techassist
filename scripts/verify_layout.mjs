/**
 * TechAssist Layout Overflow, Screenshot & Axe Verification Script.
 *
 * Uses playwright-core + system Chrome/Edge + axe-core.
 * Resolves playwright-core and axe-core from NODE_PATH or %TEMP%/ta-pw/node_modules.
 *
 * Usage:
 *   node scripts/verify_layout.mjs --mode overflow --out docs/overflow-baseline.json
 *   node scripts/verify_layout.mjs --mode overflow --base-url https://omaanandt-beep.github.io/techassist --out docs/overflow-live.json
 *   node scripts/verify_layout.mjs --mode screenshots --out-dir docs/screenshots
 *   node scripts/verify_layout.mjs --mode axe --out docs/axe-results.json
 */

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";

const require = createRequire(import.meta.url);

function loadPkg(name) {
  try {
    return require(name);
  } catch {
    const tempPkg = path.join(os.tmpdir(), "ta-pw", "node_modules", name);
    return require(tempPkg);
  }
}

const { chromium } = loadPkg("playwright-core");

function findBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("No system Chrome/Edge/Chromium found.");
}

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {
    mode: "overflow",
    baseUrl: null,
    outFile: null,
    outDir: "docs/screenshots",
    prefix: "",
    limitDecode: false,
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--mode") out.mode = args[++i];
    else if (a === "--base-url") out.baseUrl = args[++i].replace(/\/+$/, "");
    else if (a === "--out") out.outFile = args[++i];
    else if (a === "--out-dir") out.outDir = args[++i];
    else if (a === "--prefix") out.prefix = args[++i];
    else if (a === "--limit-decode") out.limitDecode = true;
  }
  return out;
}

const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

function startStaticServer(outDir, basePath = "/techassist") {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || "/").split("?")[0];
      let rel = decodeURIComponent(reqUrl);
      if (rel === "/") {
        res.writeHead(302, { Location: `${basePath}/` });
        res.end();
        return;
      }
      if (rel.startsWith(basePath)) {
        rel = rel.slice(basePath.length) || "/";
      }
      let filePath = path.join(outDir, rel);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + ".html")) {
        filePath = filePath + ".html";
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}${basePath}` });
    });
  });
}

function discoverRoutes(outDir, limitDecode = false) {
  const routes = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "_next" || entry.name === "404") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name === "index.html") {
        let rel = path.relative(outDir, dir).replace(/\\/g, "/");
        routes.push(rel ? `/${rel}/` : "/");
      }
    }
  }
  walk(outDir);
  routes.sort();
  if (limitDecode) {
    const nonDecode = routes.filter((r) => !r.startsWith("/decode/"));
    const sampleDecode = routes.find((r) => r === "/decode/bsod_memory_mgmt/") || routes.find((r) => r.startsWith("/decode/"));
    return sampleDecode ? [...nonDecode, sampleDecode] : nonDecode;
  }
  return routes;
}

async function runOverflow(browser, baseUrl, routes, outFile) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const failures = [];
  let checked = 0;

  for (const route of routes) {
    const url = `${baseUrl}${route}`;
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(150);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(80);
      checked++;

      const report = await page.evaluate(() => {
        const vw = window.innerWidth;
        const sw = document.documentElement.scrollWidth;
        const culprits = [];

        function isInsideHorizontalScroller(el) {
          let cur = el.parentElement;
          while (cur && cur !== document.body && cur !== document.documentElement) {
            const st = getComputedStyle(cur);
            if (
              (st.overflowX === "auto" || st.overflowX === "scroll" || st.overflowX === "hidden" || st.overflowX === "clip") &&
              cur.getBoundingClientRect().right <= vw + 1
            ) {
              return true;
            }
            cur = cur.parentElement;
          }
          return false;
        }

        if (true) {
          const all = Array.from(document.querySelectorAll("body *"));
          for (const el of all) {
            const st = getComputedStyle(el);
            if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.right > vw + 1 && !isInsideHorizontalScroller(el)) {
              const tag = el.tagName.toLowerCase();
              const cls = typeof el.className === "string" ? el.className.trim().slice(0, 80) : "";
              const txt = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
              culprits.push({
                tag,
                className: cls,
                text: txt,
                right: Math.round(rect.right),
                width: Math.round(rect.width),
                overflowPx: Math.round(rect.right - vw),
              });
            }
          }
          culprits.sort((a, b) => b.overflowPx - a.overflowPx);
        }

        const effectiveOverflow = Math.max(0, sw - vw, culprits.length > 0 ? culprits[0].overflowPx : 0);
        return { vw, sw, docOverflowPx: Math.max(0, sw - vw), overflowPx: effectiveOverflow, culprits: culprits.slice(0, 12) };
      });

      if (report.overflowPx > 0) {
        failures.push({ route, viewport: `${vp.width}x${vp.height}`, ...report });
      }
    }
  }

  await context.close();
  const summary = {
    baseUrl,
    routesChecked: routes.length,
    viewportsPerRoute: VIEWPORTS.length,
    totalChecks: checked,
    failureCount: failures.length,
    failedRoutes: [...new Set(failures.map((f) => f.route))],
    failures,
  };
  if (outFile) {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(summary, null, 2));
  }
  console.log(`OVERFLOW CHECK: ${checked} checks across ${routes.length} routes -> ${failures.length} failures across ${summary.failedRoutes.length} routes.`);
  for (const r of summary.failedRoutes.slice(0, 20)) {
    const rFails = failures.filter((f) => f.route === r);
    const vps = rFails.map((f) => `${f.viewport}(+${f.overflowPx}px)`).join(", ");
    const top = rFails[0].culprits[0];
    console.log(`  FAIL ${r}: ${vps} | top: <${top?.tag} class="${top?.className}"> "${top?.text}"`);
  }
  return summary;
}

async function runScreenshots(browser, baseUrl, outDir, prefix = "") {
  const routes = [
    { name: "home", route: "/" },
    { name: "command", route: "/app/command/" },
    { name: "scan", route: "/app/scan/" },
    { name: "benchmarks", route: "/benchmarks/" },
    { name: "docs", route: "/docs/" },
    { name: "decode-slug", route: "/decode/bsod_memory_mgmt/" },
  ];
  const viewports = [
    { label: "mobile-390", width: 390, height: 844 },
    { label: "desktop-1366", width: 1366, height: 768 },
  ];
  const themes = ["light", "dark"];

  fs.mkdirSync(outDir, { recursive: true });
  const saved = [];

  for (const theme of themes) {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: theme });
      await context.addInitScript((t) => {
        try {
          localStorage.setItem("techassist-theme", t);
        } catch {}
      }, theme);
      const page = await context.newPage();

      for (const item of routes) {
        await page.goto(`${baseUrl}${item.route}`, { waitUntil: "networkidle", timeout: 30000 });
        await page.evaluate((t) => {
          document.documentElement.classList.toggle("dark", t === "dark");
          document.documentElement.dataset.theme = t;
        }, theme);
        await page.waitForTimeout(350);
        const fileName = `${prefix}${item.name}-${vp.label}-${theme}.png`;
        const fullPath = path.join(outDir, fileName);
        await page.screenshot({ path: fullPath, fullPage: item.name === "home" || item.name === "benchmarks" ? false : false });
        saved.push(fullPath);
        if (vp.label === "desktop-1366" && (item.name === "home" || item.name === "benchmarks")) {
          const fullName = `${prefix}${item.name}-${vp.label}-${theme}-full.png`;
          await page.screenshot({ path: path.join(outDir, fullName), fullPage: true });
        }
        console.log(`  SAVED ${fileName}`);
      }
      await context.close();
    }
  }
  return saved;
}

async function runAxe(browser, baseUrl, outFile) {
  const axePath = (() => {
    try {
      return require.resolve("axe-core/axe.min.js");
    } catch {
      return path.join(os.tmpdir(), "ta-pw", "node_modules", "axe-core", "axe.min.js");
    }
  })();
  const axeSrc = fs.readFileSync(axePath, "utf8");
  const routes = ["/", "/app/command/", "/app/scan/", "/benchmarks/", "/docs/", "/security/", "/decode/bsod_memory_mgmt/"];
  const results = [];

  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: theme });
    await context.addInitScript((t) => {
      try {
        localStorage.setItem("techassist-theme", t);
      } catch {}
    }, theme);
    const page = await context.newPage();
    for (const route of routes) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle", timeout: 30000 });
      await page.evaluate((t) => {
        document.documentElement.classList.toggle("dark", t === "dark");
        document.documentElement.dataset.theme = t;
      }, theme);
      await page.addScriptTag({ content: axeSrc });
      const res = await page.evaluate(async () => {
        const r = await window.axe.run();
        return {
          violations: r.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            description: v.description,
            nodes: v.nodes.slice(0, 5).map((n) => ({ target: n.target, html: n.html.slice(0, 140) })),
          })),
        };
      });
      const seriousOrCrit = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      results.push({ route, theme, totalViolations: res.violations.length, seriousOrCriticalCount: seriousOrCrit.length, violations: res.violations });
      console.log(`  AXE [${theme}] ${route}: ${res.violations.length} violations (${seriousOrCrit.length} serious/critical)`);
    }
    await context.close();
  }

  if (outFile) {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
  }
  return results;
}

async function main() {
  const args = parseArgs();
  const outDir = path.resolve("web/out");
  let serverObj = null;
  let baseUrl = args.baseUrl;

  if (!baseUrl) {
    serverObj = await startStaticServer(outDir, "/techassist");
    baseUrl = serverObj.url;
  }

  const browser = await chromium.launch({ executablePath: findBrowser(), headless: true });
  try {
    if (args.mode === "overflow") {
      const routes = discoverRoutes(outDir, args.limitDecode);
      const summary = await runOverflow(browser, baseUrl, routes, args.outFile);
      if (summary.failureCount > 0) process.exitCode = 1;
    } else if (args.mode === "screenshots") {
      await runScreenshots(browser, baseUrl, path.resolve(args.outDir), args.prefix);
    } else if (args.mode === "axe") {
      const res = await runAxe(browser, baseUrl, args.outFile);
      const sc = res.reduce((acc, r) => acc + r.seriousOrCriticalCount, 0);
      if (sc > 0) process.exitCode = 1;
    }
  } finally {
    await browser.close();
    if (serverObj) serverObj.server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
