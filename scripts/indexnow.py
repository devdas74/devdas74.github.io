"""Submit changed Devdas74 pages to IndexNow after validating the public key."""

from __future__ import annotations

import argparse
import json
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse

SITE_ORIGIN = "https://devdas74.com"
SITE_HOST = "devdas74.com"
SITEMAP_PATH = "sitemap.xml"
KEY = "8a4818f4-e1f3-4db1-b4c1-8bde3c51e3cf"
KEY_PATH = f"{KEY}.txt"
KEY_URL = f"{SITE_ORIGIN}/{KEY_PATH}"
INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
PAGE_DEPENDENCIES = {"index.html", "styles.css", "script.js"}


class IndexNowError(RuntimeError):
    """Raised when URL discovery or IndexNow submission cannot be verified."""


def discover_sitemap_urls(root: Path) -> list[str]:
    """Read and validate all URLs in this site's sitemap."""
    sitemap = root / SITEMAP_PATH
    try:
        document = ET.parse(sitemap).getroot()
    except (OSError, ET.ParseError) as exc:
        raise IndexNowError(f"Cannot read {SITEMAP_PATH}: {exc}") from exc

    namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    if document.tag != "{http://www.sitemaps.org/schemas/sitemap/0.9}urlset":
        raise IndexNowError("sitemap.xml must contain a sitemap urlset.")

    urls: list[str] = []
    for location in document.findall("sm:url/sm:loc", namespace):
        value = (location.text or "").strip()
        parsed = urlparse(value)
        if parsed.scheme != "https" or parsed.netloc != SITE_HOST:
            raise IndexNowError(f"Sitemap URL is outside {SITE_HOST}: {value!r}")
        if value not in urls:
            urls.append(value)
    return urls


def affected_page_urls(root: Path, changed_paths: set[str], *, all_pages: bool = False) -> list[str]:
    """Return homepage URLs affected by changed source/dependency files."""
    urls = discover_sitemap_urls(root)
    if all_pages or "sitemap.xml" in changed_paths or KEY_PATH in changed_paths:
        return urls
    if changed_paths.intersection(PAGE_DEPENDENCIES):
        return urls
    return []


def _request(url: str, *, data: bytes | None = None, headers: dict[str, str] | None = None) -> tuple[int, bytes]:
    request = urllib.request.Request(url, data=data, headers=headers or {}, method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read()
    except (urllib.error.URLError, TimeoutError) as exc:
        raise IndexNowError(f"Network request failed: {exc}") from exc


def submit_urls(urls: list[str], *, retries: int = 18, retry_interval: int = 10) -> int:
    """Verify the hosted key, then submit only canonical URLs for this host."""
    unique_urls = list(dict.fromkeys(urls))
    if not unique_urls:
        print("No public Devdas74 pages changed; skipping IndexNow.")
        return 0

    for value in unique_urls:
        parsed = urlparse(value)
        if parsed.scheme != "https" or parsed.netloc != SITE_HOST:
            raise IndexNowError(f"Refusing to submit URL outside {SITE_HOST}: {value!r}")

    key_verified = False
    for attempt in range(1, retries + 1):
        status, body = _request(KEY_URL)
        if status == 200 and body.decode("utf-8", errors="replace").strip() == KEY:
            key_verified = True
            break
        print(f"Waiting for the public IndexNow key file (attempt {attempt}/{retries}).")
        if attempt < retries:
            time.sleep(retry_interval)
    if not key_verified:
        raise IndexNowError(f"Public IndexNow key verification failed: {KEY_URL}")

    payload = {
        "host": SITE_HOST,
        "key": KEY,
        "keyLocation": KEY_URL,
        "urlList": unique_urls,
    }
    status, body = _request(
        INDEXNOW_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
    )
    print(f"IndexNow returned HTTP {status}.")
    if body:
        print(body.decode("utf-8", errors="replace")[:1000])
    if status not in (200, 202):
        raise IndexNowError(f"IndexNow did not accept the notification (HTTP {status}).")
    print(f"IndexNow accepted {len(unique_urls)} Devdas74 URL notification(s).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--all", action="store_true", help="Submit every URL in this site's sitemap.")
    parser.add_argument("--changed-files-file", type=Path, help="File containing newline-separated changed paths.")
    args = parser.parse_args()

    changed_paths: set[str] = set()
    if args.changed_files_file:
        try:
            changed_paths = set(args.changed_files_file.read_text(encoding="utf-8").splitlines())
        except OSError as exc:
            parser.error(f"Cannot read changed-files list: {exc}")

    try:
        urls = affected_page_urls(args.root, changed_paths, all_pages=args.all)
        return submit_urls(urls)
    except IndexNowError as exc:
        parser.exit(1, f"IndexNow failed: {exc}\n")


if __name__ == "__main__":
    raise SystemExit(main())
