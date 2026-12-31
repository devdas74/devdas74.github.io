import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from scripts.verify_public_sitemaps import (
    EXPECTED_SITEMAPS,
    PublicSitemapError,
    parse_sitemap_index,
    validate_urlset,
)


ROOT = Path(__file__).resolve().parents[1]
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
EXPECTED_CHILD_SITEMAPS = set(EXPECTED_SITEMAPS)


class SitemapIndexTests(unittest.TestCase):
    def test_sitemap_index_is_valid_and_lists_all_sites(self):
        root = ET.parse(ROOT / "sitemap_index.xml").getroot()
        self.assertEqual(root.tag, "{http://www.sitemaps.org/schemas/sitemap/0.9}sitemapindex")
        locations = {node.text.strip() for node in root.findall("sm:sitemap/sm:loc", NS)}
        self.assertEqual(locations, EXPECTED_CHILD_SITEMAPS)

    def test_umbrella_sitemap_contains_only_umbrella_urls(self):
        root = ET.parse(ROOT / "sitemap.xml").getroot()
        self.assertEqual(root.tag, "{http://www.sitemaps.org/schemas/sitemap/0.9}urlset")
        locations = [node.text.strip() for node in root.findall("sm:url/sm:loc", NS)]
        self.assertTrue(locations)
        self.assertTrue(all(url.startswith("https://devdas74.com/") for url in locations))

    def test_robots_points_to_central_index(self):
        robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
        self.assertIn("Sitemap: https://devdas74.com/sitemap_index.xml", robots)

    def test_public_index_parser_requires_all_three_sites(self):
        content = (ROOT / "sitemap_index.xml").read_bytes()
        self.assertEqual(parse_sitemap_index(content), EXPECTED_CHILD_SITEMAPS)

    def test_public_index_parser_rejects_missing_project(self):
        content = (ROOT / "sitemap_index.xml").read_text(encoding="utf-8")
        content = content.replace(
            "  <sitemap>\n    <loc>https://livestagix.devdas74.com/sitemap.xml</loc>\n  </sitemap>\n",
            "",
        ).encode("utf-8")
        with self.assertRaises(PublicSitemapError):
            parse_sitemap_index(content)

    def test_child_sitemap_rejects_foreign_host_urls(self):
        content = b"""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>https://friendcheck.devdas74.com/</loc></url>
        </urlset>"""
        with self.assertRaises(PublicSitemapError):
            validate_urlset(content, "https://devdas74.com")

    def test_child_sitemap_requires_at_least_one_url(self):
        content = b'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>'
        with self.assertRaises(PublicSitemapError):
            validate_urlset(content, "https://devdas74.com")


if __name__ == "__main__":
    unittest.main()
