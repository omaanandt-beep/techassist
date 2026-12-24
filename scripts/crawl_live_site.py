"""Live site asset & route crawler for GitHub Pages deployment verification."""

import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from typing import Set, Tuple

DEFAULT_BASE = "https://omaanandt-beep.github.io/techassist/"
INITIAL_PAGES = [
    "",
    "benchmarks/",
    "docs/",
    "security/",
    "app/scan/",
    "app/command/",
    "app/decode/",
    "app/ask/",
    "app/reports/",
]


class AssetExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.refs: Set[str] = set()

    def handle_starttag(self, tag: str, attrs) -> None:
        attr_map = dict(attrs)
        if tag in ("img", "script", "source") and attr_map.get("src"):
            self.refs.add(attr_map["src"])
        if tag == "link" and attr_map.get("href"):
            rel = (attr_map.get("rel") or "").lower()
            if any(k in rel for k in ("stylesheet", "icon", "apple-touch-icon", "manifest", "preload")):
                self.refs.add(attr_map["href"])
        if tag == "meta":
            prop = (attr_map.get("property") or attr_map.get("name") or "").lower()
            if prop in ("og:image", "twitter:image") and attr_map.get("content"):
                self.refs.add(attr_map["content"])


def fetch(url: str) -> Tuple[int, str, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "TechAssist-LiveCrawl/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            ctype = resp.headers.get("Content-Type", "")
            body = resp.read().decode("utf-8", errors="ignore") if "text/html" in ctype or "text/css" in ctype else ""
            return resp.status, ctype, body
    except urllib.error.HTTPError as e:
        return e.code, "", ""
    except Exception as e:
        return 0, str(e), ""


def main() -> int:
    base = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_BASE
    if not base.endswith("/"):
        base += "/"
    parsed_base = urllib.parse.urlparse(base)
    origin = f"{parsed_base.scheme}://{parsed_base.netloc}"

    visited: Set[str] = set()
    to_check_assets: Set[str] = set()
    failures = []

    for rel in INITIAL_PAGES:
        url = urllib.parse.urljoin(base, rel)
        visited.add(url)
        status, ctype, body = fetch(url)
        print(f"[{status}] PAGE  {url}")
        if status != 200:
            failures.append((url, status, "page"))
            continue
        parser = AssetExtractor()
        parser.feed(body)
        for ref in parser.refs:
            if ref.startswith(("data:", "mailto:", "tel:", "javascript:")):
                continue
            full = urllib.parse.urljoin(url, ref)
            if urllib.parse.urlparse(full).netloc == parsed_base.netloc:
                to_check_assets.add(full)

    # Also explicitly verify canonical favicon & brand assets under base path
    for extra in ("favicon.svg", "favicon-32x32.png", "apple-touch-icon.png", "logo.svg", "logo.png", "og-image.png"):
        to_check_assets.add(urllib.parse.urljoin(base, extra))

    for url in sorted(to_check_assets):
        if url in visited:
            continue
        visited.add(url)
        status, ctype, _ = fetch(url)
        if status != 200:
            print(f"[{status}] ASSET {url}  <-- BROKEN")
            failures.append((url, status, "asset"))
        else:
            print(f"[{status}] ASSET {url}")

    print(f"\nCrawled {len(visited)} URLs ({len(INITIAL_PAGES)} pages + {len(visited) - len(INITIAL_PAGES)} assets).")
    if failures:
        print(f"FAILURES ({len(failures)}):")
        for u, s, kind in failures:
            print(f"  - [{s}] {kind}: {u}")
        return 1
    print("ALL URLS RETURNED HTTP 200.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
