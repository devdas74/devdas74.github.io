"""Verify the public umbrella sitemap index and all referenced project sitemaps."""

from __future__ import annotations

import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

SITE_ORIGIN = "https://devdas74.com"
KEY = "8a4818f4-e1f3-4db1-b4c1-8bde3c51e3cf"
EXPECTED_SITEMAPS = {
    "https://devdas74.com/sitemap.xml": "https://devdas74.com",
    "https://friendcheck.devdas74.com/sitemap.xml": "https://friendcheck.devdas74.com",
    "https://livestagix.devdas74.com/sitemap.xml": "https://livestagix.devdas74.com",
}
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class PublicSitemapError(RuntimeError):
    """Raised when a public sitemap endpoint is missing or invalid."""


def parse_sitemap_index(content: bytes) -> set[str]:
    try:
        root = ET.fromstring(content)
    except ET.ParseError as exc:
        raise PublicSitemapError(f"Invalid sitemap index XML: {exc}") from exc
    if root.tag != "{http://www.sitemaps.org/schemas/sitemap/0.9}sitemapindex":
        raise PublicSitemapError("Central endpoint is not a sitemap index.")
    locations = {node.text.strip() for node in root.findall("sm:sitemap/sm:loc", NS) if node.text}
    if locations != set(EXPECTED_SITEMAPS):
        raise PublicSitemapError(f"Central sitemap references do not match expected sites: {sorted(locations)}")
    return locations


def validate_urlset(content: bytes, expected_origin: str) -> int:
    try:
        root = ET.fromstring(content)
    except ET.ParseError as exc:
        raise PublicSitemapError(f"Invalid child sitemap XML: {exc}") from exc
    if root.tag != "{http://www.sitemaps.org/schemas/sitemap/0.9}urlset":
        raise PublicSitemapError("Child sitemap endpoint is not a urlset.")
    locations = [node.text.strip() for node in root.findall("sm:url/sm:loc", NS) if node.text]
    if not locations:
        raise PublicSitemapError(f"Child sitemap is empty: {expected_origin}")
    for value in locations:
        parsed = urlparse(value)
        if parsed.scheme != "https" or parsed.netloc != urlparse(expected_origin).netloc:
            raise PublicSitemapError(f"Child sitemap contains a URL outside {expected_origin}: {value}")
    return len(locations)


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Devdas74-Sitemap-Verification/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            if response.status != 200:
                raise PublicSitemapError(f"{url} returned HTTP {response.status}")
            return response.read()
    except urllib.error.HTTPError as exc:
        raise PublicSitemapError(f"{url} returned HTTP {exc.code}") from exc
    except (urllib.error.URLError, TimeoutError) as exc:
        raise PublicSitemapError(f"Could not fetch {url}: {exc}") from exc


def verify_public_endpoints(retries: int = 6, retry_interval: int = 10) -> None:
    """Verify key, robots, central index and each child sitemap."""
    last_error: Exception | None = None
    for attempt in range(1, retries + 1):
        try:
            key_body = fetch(f"{SITE_ORIGIN}/{KEY}.txt").decode("utf-8").strip()
            if key_body != KEY:
                raise PublicSitemapError("Public IndexNow key file content does not match.")
            robots = fetch(f"{SITE_ORIGIN}/robots.txt").decode("utf-8")
            if f"Sitemap: {SITE_ORIGIN}/sitemap_index.xml" not in robots:
                raise PublicSitemapError("robots.txt does not reference the central sitemap index.")
            index = fetch(f"{SITE_ORIGIN}/sitemap_index.xml")
            locations = parse_sitemap_index(index)
            for sitemap_url in sorted(locations):
                count = validate_urlset(fetch(sitemap_url), EXPECTED_SITEMAPS[sitemap_url])
                print(f"PASS {sitemap_url}: HTTP 200, valid XML, {count} URL(s)")
            print(f"PASS {SITE_ORIGIN}/{KEY}.txt: public IndexNow key verified")
            print(f"PASS {SITE_ORIGIN}/robots.txt: central sitemap reference verified")
            print(f"PASS {SITE_ORIGIN}/sitemap_index.xml: all {len(locations)} child sitemaps verified")
            return
        except (PublicSitemapError, UnicodeDecodeError) as exc:
            last_error = exc
            print(f"Public sitemap verification attempt {attempt}/{retries} failed: {exc}")
            if attempt < retries:
                time.sleep(retry_interval)
    raise PublicSitemapError(f"Public sitemap verification failed after {retries} attempts: {last_error}")


if __name__ == "__main__":
    verify_public_endpoints()
