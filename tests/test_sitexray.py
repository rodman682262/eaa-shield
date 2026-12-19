"""Unit tests for SiteXRay MV3 Extension & Pro Kit (EXP-002)."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src import build_sitexray, sitexray_cli

PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


class TestSiteXRay(unittest.TestCase):
    def test_build_all_creates_valid_zips_and_png_icons(self) -> None:
        outputs = build_sitexray.build_all()
        for key in ("firefox_zip", "edge_zip", "pro_zip", "sample_report"):
            path = outputs[key]
            self.assertTrue(path.is_file(), f"Missing artifact: {path}")
            self.assertGreater(path.stat().st_size, 0, f"Empty artifact: {path}")

        for sz in (16, 48, 128):
            icon_path = ROOT_DIR / "extension" / "icons" / f"icon{sz}.png"
            self.assertTrue(icon_path.is_file())
            self.assertTrue(icon_path.read_bytes().startswith(PNG_MAGIC))

    def test_extension_zips_comply_with_mv3_and_store_rules(self) -> None:
        build_sitexray.build_all()
        for zip_path, expect_gecko in (
            (build_sitexray.FIREFOX_ZIP, True),
            (build_sitexray.EDGE_ZIP, False),
        ):
            with zipfile.ZipFile(zip_path, "r") as zf:
                names = zf.namelist()
                self.assertIn("manifest.json", names)
                for n in names:
                    self.assertNotIn("\\", n, f"Backslash in zip entry: {n}")

                manifest = json.loads(zf.read("manifest.json").decode("utf-8"))
                self.assertEqual(manifest.get("manifest_version"), 3)
                self.assertLessEqual(len(manifest.get("description", "")), 132)
                self.assertNotIn("<all_urls>", manifest.get("host_permissions", []))
                self.assertEqual(
                    set(manifest.get("permissions", [])),
                    {"activeTab", "scripting", "storage"},
                )
                if expect_gecko:
                    gecko_id = (
                        manifest.get("browser_specific_settings", {})
                        .get("gecko", {})
                        .get("id", "")
                    )
                    self.assertTrue(gecko_id)

                for required in ("popup.html", "popup.css", "popup.js", "analyzer.js"):
                    self.assertIn(required, names)

    def test_extension_js_has_zero_innerhtml(self) -> None:
        for js_name in ("analyzer.js", "popup.js"):
            src = (ROOT_DIR / "extension" / js_name).read_text(encoding="utf-8")
            self.assertNotIn(".innerHTML", src, f"Forbidden .innerHTML in {js_name}")

    def test_cli_generates_report_llms_jsonld_with_disclaimer(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            html_file = tmp_dir / "page.html"
            robots_file = tmp_dir / "robots.txt"
            report_file = tmp_dir / "report.html"
            llms_file = tmp_dir / "llms.txt"
            ld_file = tmp_dir / "schema.html"

            html_file.write_text(build_sitexray.SAMPLE_HTML, encoding="utf-8")
            robots_file.write_text(build_sitexray.SAMPLE_ROBOTS, encoding="utf-8")

            code = sitexray_cli.main(
                [
                    str(html_file),
                    "--url",
                    "https://shop.example.com/",
                    "--robots",
                    str(robots_file),
                    "--agency-name",
                    "Demo Agency",
                    "--client-name",
                    "Shop Example",
                    "--report-out",
                    str(report_file),
                    "--llms-out",
                    str(llms_file),
                    "--jsonld-out",
                    str(ld_file),
                ]
            )
            self.assertEqual(code, 0)
            report_html = report_file.read_text(encoding="utf-8")
            self.assertIn("Demo Agency", report_html)
            self.assertIn("Shop Example", report_html)
            self.assertIn("Diagnostic utility only", report_html)
            self.assertIn("# Demo Store", llms_file.read_text(encoding="utf-8"))
            self.assertIn("application/ld+json", ld_file.read_text(encoding="utf-8"))

    def test_interactive_demo_page_has_before_after_and_disclaimer(self) -> None:
        demo_path = ROOT_DIR / "docs" / "sitexray-demo.html"
        self.assertTrue(demo_path.is_file())
        content = demo_path.read_text(encoding="utf-8")
        self.assertIn("36 / 100", content)
        self.assertIn("96 / 100", content)
        self.assertIn("Diagnostic utility only", content)
        self.assertIn("checkout-config.js", content)


if __name__ == "__main__":
    unittest.main()
