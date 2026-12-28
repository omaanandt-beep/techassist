/**
 * Run Lighthouse (mobile + desktop) against a local static server for web/out.
 * Uses async spawn so the embedded HTTP server event loop stays responsive.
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

const outDir = path.resolve("web/out");
const basePath = "/techassist";
const lhBin = path.join(os.tmpdir(), "ta-pw", "node_modules", "lighthouse", "cli", "index.js");
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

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

const routes = [
  { name: "home", path: "/" },
  { name: "benchmarks", path: "/benchmarks/" },
  { name: "docs", path: "/docs/" },
  { name: "command", path: "/app/command/" },
];

server.listen(0, "127.0.0.1", async () => {
  const port = server.address().port;
  const results = [];
  const tmpReport = path.join(os.tmpdir(), "lh-report.json");

  try {
    for (const r of routes) {
      for (const preset of ["mobile", "desktop"]) {
        const url = `http://127.0.0.1:${port}${basePath}${r.path}`;
        await runOne(url, preset, tmpReport);
        const data = JSON.parse(fs.readFileSync(tmpReport, "utf8"));
        const scores = {
          route: r.path,
          preset,
          performance: Math.round((data.categories.performance?.score ?? 0) * 100),
          accessibility: Math.round((data.categories.accessibility?.score ?? 0) * 100),
          bestPractices: Math.round((data.categories["best-practices"]?.score ?? 0) * 100),
          seo: Math.round((data.categories.seo?.score ?? 0) * 100),
        };
        results.push(scores);
        console.log(
          `LH [${preset}] ${r.path}: P=${scores.performance} A=${scores.accessibility} BP=${scores.bestPractices} SEO=${scores.seo}`
        );
      }
    }
    fs.mkdirSync("docs", { recursive: true });
    fs.writeFileSync("docs/lighthouse-redesign.json", JSON.stringify(results, null, 2));
    const below90 = results.filter(
      (s) => s.performance < 90 || s.accessibility < 90 || s.bestPractices < 90 || s.seo < 90
    );
    if (below90.length > 0) process.exitCode = 1;
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
