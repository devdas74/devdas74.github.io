import unittest
import xml.etree.ElementTree as ET
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
EXPECTED_CHILD_SITEMAPS = {
    "https://devdas74.com/sitemap.xml",
    "https://friendcheck.devdas74.com/sitemap.xml",
    "https://livestagix.devdas74.com/sitemap.xml",
}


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


if __name__ == "__main__":
    unittest.main()
