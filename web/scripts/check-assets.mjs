/**
 * Post-build static export check (`web/scripts/check-assets.mjs`).
 * Fails if any local asset reference in `web/out` HTML/CSS does not exist on disk
 * under the configured `NEXT_PUBLIC_BASE_PATH`.
 */
import fs from "node:fs";
import path from "node:path";

const WEB_ROOT = path.resolve(process.cwd());
const OUT_DIR = path.join(WEB_ROOT, "out");
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

if (!fs.existsSync(OUT_DIR)) {
  console.error(`ERROR: ${OUT_DIR} does not exist. Run \`npm run build\` first.`);
  process.exit(1);
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(OUT_DIR);
const missing = [];
const checked = new Set();

function verifyLocalRef(rawRef, sourceFile) {
  const ref = rawRef.split("?")[0].split("#")[0].trim();
  if (!ref || /^(https?:|data:|mailto:|tel:|javascript:)/i.test(ref)) return;
  if (!ref.startsWith("/")) return;

  // Enforce basePath prefix when building for GitHub Pages project site
  if (BASE_PATH && !ref.startsWith(`${BASE_PATH}/`) && ref !== BASE_PATH) {
    // Allow Next.js internal link check only if asset extension
    if (/\.(png|jpg|jpeg|svg|webp|ico|css|js|woff2?|ttf|json|txt|xml)$/i.test(ref)) {
      missing.push({ source: path.relative(OUT_DIR, sourceFile), ref, reason: `missing basePath (${BASE_PATH})` });
      return;
    }
    return;
  }

  let rel = BASE_PATH ? ref.slice(BASE_PATH.length) : ref;
  try {
    rel = decodeURIComponent(rel);
  } catch {
    // keep raw rel if malformed
  }
  rel = rel.replace(/^\/+/, "");
  const key = `${ref}`;
  if (checked.has(key)) return;
  checked.add(key);

  const direct = path.join(OUT_DIR, rel);
  const indexHtml = path.join(OUT_DIR, rel, "index.html");
  if (fs.existsSync(direct) || fs.existsSync(indexHtml)) return;

  missing.push({ source: path.relative(OUT_DIR, sourceFile), ref, reason: "file not found in web/out" });
}

for (const file of files) {
  if (!/\.(html|css)$/i.test(file)) continue;
  const content = fs.readFileSync(file, "utf8");

  // HTML src / href / content (for og:image, twitter:image)
  const attrRe = /(?:src|href|content)=["']([^"']+)["']/gi;
  let m;
  while ((m = attrRe.exec(content)) !== null) {
    const val = m[1];
    if (val.startsWith("/") && (/\.(png|jpg|jpeg|svg|webp|ico|css|js|woff2?|json)$/i.test(val.split("?")[0]) || !val.includes(":"))) {
      if (/\.(png|jpg|jpeg|svg|webp|ico|css|js|woff2?|ttf|json|xml)$/i.test(val.split("?")[0])) {
        verifyLocalRef(val, file);
      }
    }
  }

  // CSS url(...)
  const urlRe = /url\(["']?([^"')]+)["']?\)/gi;
  while ((m = urlRe.exec(content)) !== null) {
    verifyLocalRef(m[1], file);
  }
}

if (missing.length > 0) {
  console.error(`ASSET CHECK FAILED (${missing.length} broken references):`);
  for (const item of missing) {
    console.error(`  - ${item.source} -> ${item.ref} (${item.reason})`);
  }
  process.exit(1);
}

console.log(`ASSET CHECK OK: ${checked.size} unique local asset references verified (basePath="${BASE_PATH || "/"}")`);
