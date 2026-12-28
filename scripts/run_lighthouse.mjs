/**
 * Run Lighthouse (mobile + desktop) 5 times per route/preset against local web/out.
 * Computes and saves the MEDIAN (never best run) for every category.
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import os from "node:os";
import { spawn } from "node:child_process";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

const RUNS = 5;
const outDir = path.resolve("web/out");
const basePath = "/techassist";
const lhBin = path.join(os.tmpdir(), "ta-pw", "node_modules", "lighthouse", "cli", "index.js");
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

function runOne(url, preset, tmpReport) {
  return new Promise((resolve, reject) => {
    const args = [
      lhBin,
      url,
      "--output=json",
      `--output-path=${tmpReport}`,
      "--only-categories=performance,accessibility,best-practices,seo",
      "--chrome-flags=--headless=new --no-sandbox",
      "--quiet",
    ];
    if (preset === "desktop") args.push("--preset=desktop");
    const child = spawn(process.execPath, args, {
      stdio: ["ignore", "ignore", "pipe"],
      env: { ...process.env, CHROME_PATH: chromePath },
    });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Lighthouse exited ${code}: ${stderr.slice(0, 400)}`));
    });
  });
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || "/").split("?")[0];
  let rel = decodeURIComponent(reqUrl);
  if (rel.startsWith(basePath)) rel = rel.slice(basePath.length) || "/";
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

const allRoutes = [
  { name: "home", path: "/" },
  { name: "benchmarks", path: "/benchmarks/" },
  { name: "docs", path: "/docs/" },
  { name: "command", path: "/app/command/" },
];
const routeFilter = process.argv[2] ? process.argv[2].split(",") : null;
const routes = routeFilter
  ? allRoutes.filter((r) => routeFilter.includes(r.name))
  : allRoutes;

server.listen(0, "127.0.0.1", async () => {
  const port = server.address().port;
  const results = [];
  const tmpReport = path.join(os.tmpdir(), "lh-report-med.json");

  try {
    for (const r of routes) {
      for (const preset of ["mobile", "desktop"]) {
        const url = `http://127.0.0.1:${port}${basePath}${r.path}`;
        const perfRuns = [];
        const a11yRuns = [];
        const bpRuns = [];
        const seoRuns = [];
        let lastDiag = {};

        for (let i = 0; i < RUNS; i++) {
          await runOne(url, preset, tmpReport);
          const data = JSON.parse(fs.readFileSync(tmpReport, "utf8"));
          perfRuns.push(Math.round((data.categories.performance?.score ?? 0) * 100));
          a11yRuns.push(Math.round((data.categories.accessibility?.score ?? 0) * 100));
          bpRuns.push(Math.round((data.categories["best-practices"]?.score ?? 0) * 100));
          seoRuns.push(Math.round((data.categories.seo?.score ?? 0) * 100));
          lastDiag = {
            fcp: data.audits["first-contentful-paint"]?.displayValue,
            lcp: data.audits["largest-contentful-paint"]?.displayValue,
            tbt: data.audits["total-blocking-time"]?.displayValue,
            cls: data.audits["cumulative-layout-shift"]?.displayValue,
          };
        }

        const entry = {
          route: r.path,
          preset,
          runs: RUNS,
          performance: median(perfRuns),
          performanceRuns: perfRuns,
          accessibility: median(a11yRuns),
          bestPractices: median(bpRuns),
          seo: median(seoRuns),
          sampleMetrics: lastDiag,
        };
        results.push(entry);
        console.log(
          `LH MEDIAN [${preset}] ${r.path}: P=${entry.performance} (${perfRuns.join(",")}) A=${entry.accessibility} BP=${entry.bestPractices} SEO=${entry.seo} | ${lastDiag.fcp} / ${lastDiag.lcp} / ${lastDiag.tbt}`
        );
      }
    }
    fs.mkdirSync("docs", { recursive: true });
    fs.writeFileSync("docs/lighthouse-median.json", JSON.stringify(results, null, 2));
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
