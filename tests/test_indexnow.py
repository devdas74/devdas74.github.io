import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import indexnow


SITEMAP = """<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://devdas74.com/</loc></url>
</urlset>
"""


class IndexNowTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / "sitemap.xml").write_text(SITEMAP, encoding="utf-8")

    def tearDown(self):
        self.temp.cleanup()

    def test_discovers_only_umbrella_homepage(self):
        self.assertEqual(indexnow.discover_sitemap_urls(self.root), ["https://devdas74.com/"])

    def test_page_dependencies_notify_homepage(self):
        self.assertEqual(
            indexnow.affected_page_urls(self.root, {"styles.css"}),
            ["https://devdas74.com/"],
        )

    def test_non_page_changes_are_skipped(self):
        self.assertEqual(indexnow.affected_page_urls(self.root, {"README.md"}), [])

    def test_manual_submission_includes_all_sitemap_urls(self):
        self.assertEqual(
            indexnow.affected_page_urls(self.root, set(), all_pages=True),
            ["https://devdas74.com/"],
        )

    def test_rejects_foreign_domain_in_sitemap(self):
        (self.root / "sitemap.xml").write_text(
            SITEMAP.replace("https://devdas74.com/", "https://friendcheck.devdas74.com/"),
            encoding="utf-8",
        )
        with self.assertRaises(indexnow.IndexNowError):
            indexnow.discover_sitemap_urls(self.root)

    def test_rejects_non_https_sitemap_url(self):
        (self.root / "sitemap.xml").write_text(
            SITEMAP.replace("https://devdas74.com/", "http://devdas74.com/"),
            encoding="utf-8",
        )
        with self.assertRaises(indexnow.IndexNowError):
            indexnow.discover_sitemap_urls(self.root)

    def test_empty_url_list_skips_network(self):
        with patch.object(indexnow, "_request") as request:
            self.assertEqual(indexnow.submit_urls([]), 0)
            request.assert_not_called()


if __name__ == "__main__":
    unittest.main()
