import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = (() => {
  try {
    return require("playwright-core");
  } catch {
    return require(path.join(os.tmpdir(), "ta-pw", "node_modules", "playwright-core"));
  }
})();

const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

const publicDir = path.resolve("web/public");
const logoSvg = fs.readFileSync(path.join(publicDir, "logo.svg"), "utf8");

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();

  // Render square PNG icons from logo.svg
  for (const [name, size] of [
    ["favicon-32x32.png", 32],
    ["apple-touch-icon.png", 180],
    ["logo.png", 256],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<!doctype html><html><body style="margin:0;padding:0;background:transparent;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${logoSvg.replace(/width="64"\s+height="64"/, `width="${size}" height="${size}"`)}</body></html>`
    );
    await page.screenshot({ path: path.join(publicDir, name), omitBackground: true });
    console.log(`Rendered ${name} (${size}x${size})`);
  }

  // Render 1200x630 OG image in warm paper + ink black + hazard yellow
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!doctype html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;width:1200px;height:630px;background:#FAF8F3;color:#141210;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;position:relative;overflow:hidden;background-image:linear-gradient(to right,#E7E1D4 1px,transparent 1px),linear-gradient(to bottom,#E7E1D4 1px,transparent 1px);background-size:40px 40px;">
  <div style="height:14px;width:100%;background:repeating-linear-gradient(-45deg,#FACC15,#FACC15 14px,#141210 14px,#141210 28px);"></div>
  <div style="padding:56px 72px;display:flex;flex-direction:column;justify-content:space-between;height:calc(100% - 14px);box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:18px;">
      <div style="width:62px;height:62px;border-radius:14px;border:3px solid #141210;overflow:hidden;display:flex;">${logoSvg.replace(/width="64"\s+height="64"/, 'width="62" height="62"')}</div>
      <div style="font-size:34px;font-weight:800;letter-spacing:-0.03em;">TechAssist</div>
      <div style="margin-left:auto;border:2px solid #141210;background:#FACC15;padding:8px 18px;border-radius:999px;font-family:ui-monospace,monospace;font-size:18px;font-weight:700;">LOCAL · ZERO CLOUD LLMs</div>
    </div>

    <div style="max-width:860px;">
      <div style="font-size:66px;font-weight:800;line-height:1.04;letter-spacing:-0.04em;">Paste it here<br>before you run it.</div>
      <div style="margin-top:22px;font-size:26px;color:#403B36;line-height:1.35;">Checks shell &amp; PowerShell commands, protects AI coding agents via MCP, and decodes Windows crashes.</div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;border:3px solid #141210;background:#FFFFFF;border-radius:16px;padding:20px 28px;box-shadow:6px 6px 0 #141210;">
      <div style="font-family:ui-monospace,monospace;font-size:24px;font-weight:600;color:#141210;"><span style="color:#854D0E;margin-right:10px;">$</span>Remo\`ve-Item -Recurse -Force C:\\temp</div>
      <div style="transform:rotate(-5deg);border:4px solid #B91C1C;background:#FEE2E2;color:#7F1D1D;padding:8px 20px;border-radius:10px;font-size:26px;font-weight:900;letter-spacing:0.06em;">DANGEROUS</div>
    </div>
  </div>
</body>
</html>`);
  await page.screenshot({ path: path.join(publicDir, "og-image.png") });
  console.log("Rendered og-image.png (1200x630)");

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
