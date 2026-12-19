"""Zero-dependency packager for SiteXRay MV3 Extension & Pro Kit (EXP-002)."""

from __future__ import annotations

import struct
import sys
import zipfile
import zlib
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.sitexray_cli import analyze_html, render_white_label_report

EXT_DIR = ROOT_DIR / "extension"
ICONS_DIR = EXT_DIR / "icons"
DIST_DIR = ROOT_DIR / "dist"

FIREFOX_ZIP = DIST_DIR / "sitexray-geo-firefox-mv3-v1.0.0.zip"
EDGE_ZIP = DIST_DIR / "sitexray-geo-edge-chromium-mv3-v1.0.0.zip"
PRO_ZIP = DIST_DIR / "sitexray-pro-kit-v1.0.0.zip"
SAMPLE_REPORT = DIST_DIR / "sitexray-sample-white-label-report.html"

SAMPLE_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <title>Demo Store</title>
  <script src="https://cdn.shopify.com/s/files/theme.js"></script>
  <script src="https://www.googletagmanager.com/gtag/js?id=G-123"></script>
  <script src="https://connect.facebook.net/en_US/fbevents.js"></script>
  <script type="application/ld+json">{ invalid json</script>
</head>
<body>
  <img src="banner.jpg">
</body>
</html>
"""

SAMPLE_ROBOTS = """User-agent: OAI-SearchBot
Disallow: /
User-agent: ClaudeBot
Disallow: /
User-agent: GPTBot
Disallow: /
"""

PRO_LICENSE_README = """# SiteXRay Pro & Agency White-Label Kit (v1.0.0)

Thank you for upgrading to SiteXRay!

## 1. Offline Extension License Keys (Zero Server Required)
Open the **SiteXRay** browser extension -> **Pro Fix Pack** tab -> enter the key matching your Gumroad tier:
- **Solo Pro ($9)**: `SXPRO-2026-SOLO`
- **Agency White-Label ($19)**: `SXAGY-2026-WL`

## 2. Included Files
- `sitexray-geo-edge-chromium-mv3-v1.0.0.zip` — Edge / Chrome / Brave MV3 extension bundle
- `sitexray-geo-firefox-mv3-v1.0.0.zip` — Firefox MV3 extension bundle
- `src/sitexray_cli.py` — Zero-dependency Python 3.12 offline CLI for batch HTML audits, `/llms.txt`, `JSON-LD`, and white-label HTML/PDF reports
- `sitexray-sample-white-label-report.html` — Sample client deliverable (open in browser & click Print -> Save as PDF)

## 3. Offline CLI Quickstart
```bash
python src/sitexray_cli.py page.html --url https://client.example.com/ \\
  --agency-name "Your Studio" --client-name "Client GmbH" \\
  --report-out client-audit.html --llms-out llms.txt --jsonld-out schema.html
```

## 4. Disclaimer
Diagnostic utility only — not legal advice, SEO ranking guarantee, or financial advice. Verify changes in staging before deployment.
"""


def _png_chunk(chunk_type: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + chunk_type + data + struct.pack(">I", crc)


def _render_icon_png(size: int) -> bytes:
    """Generate a crisp dark-slate badge PNG with cyan-indigo X-ray mark via stdlib."""
    raw_rows = bytearray()
    cx = (size - 1) / 2.0
    cy = (size - 1) / 2.0
    radius = size * 0.42
    ring_inner = size * 0.23
    ring_outer = size * 0.34
    corner = size * 0.2

    for y in range(size):
        raw_rows.append(0)  # filter type 0
        for x in range(size):
            # Rounded square mask
            dx = max(0.0, abs(x - cx) - (radius - corner))
            dy = max(0.0, abs(y - cy) - (radius - corner))
            if dx * dx + dy * dy > corner * corner:
                raw_rows.extend((0, 0, 0, 0))
                continue
            dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            # Cyan/indigo ring + crisp center dot
            if ring_inner <= dist <= ring_outer:
                t = y / max(1, size - 1)
                r = int(56 + (99 - 56) * t)
                g = int(189 + (102 - 189) * t)
                b = int(248 + (241 - 248) * t)
                raw_rows.extend((r, g, b, 255))
            elif dist <= size * 0.11:
                raw_rows.extend((241, 245, 249, 255))
            else:
                raw_rows.extend((15, 23, 42, 255))

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), level=9)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", ihdr)
        + _png_chunk(b"IDAT", idat)
        + _png_chunk(b"IEND", b"")
    )


def generate_icons() -> list[Path]:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    for sz in (16, 48, 128):
        out = ICONS_DIR / f"icon{sz}.png"
        out.write_bytes(_render_icon_png(sz))
        paths.append(out)
    return paths


def _build_extension_zip(manifest_src: Path, out_zip: Path) -> Path:
    shared_assets = [
        ("popup.html", EXT_DIR / "popup.html"),
        ("popup.css", EXT_DIR / "popup.css"),
        ("popup.js", EXT_DIR / "popup.js"),
        ("analyzer.js", EXT_DIR / "analyzer.js"),
        ("icons/icon16.png", ICONS_DIR / "icon16.png"),
        ("icons/icon48.png", ICONS_DIR / "icon48.png"),
        ("icons/icon128.png", ICONS_DIR / "icon128.png"),
    ]
    with zipfile.ZipFile(out_zip, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.write(manifest_src, arcname="manifest.json")
        for arcname, src_path in shared_assets:
            if not src_path.is_file():
                raise FileNotFoundError(f"Missing extension asset: {src_path}")
            zf.write(src_path, arcname=arcname.replace("\\", "/"))
    return out_zip


def build_all() -> dict[str, Path]:
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    generate_icons()

    ff_zip = _build_extension_zip(EXT_DIR / "manifest.firefox.json", FIREFOX_ZIP)
    edge_zip = _build_extension_zip(EXT_DIR / "manifest.chromium.json", EDGE_ZIP)

    report = analyze_html(
        SAMPLE_HTML,
        target_url="https://demo-store.example.com/",
        robots_txt=SAMPLE_ROBOTS,
        llms_txt="",
    )
    SAMPLE_REPORT.write_text(
        render_white_label_report(
            report,
            agency_name="SiteXRay Demo Studio",
            client_name="Demo Shopify Store",
            brand_color="#0f172a",
        ),
        encoding="utf-8",
    )

    with zipfile.ZipFile(PRO_ZIP, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("PRO_LICENSE_README.md", PRO_LICENSE_README.encode("utf-8"))
        zf.write(ff_zip, arcname=ff_zip.name)
        zf.write(edge_zip, arcname=edge_zip.name)
        zf.write(SAMPLE_REPORT, arcname=SAMPLE_REPORT.name)
        zf.write(ROOT_DIR / "src" / "sitexray_cli.py", arcname="src/sitexray_cli.py")

    return {
        "firefox_zip": ff_zip,
        "edge_zip": edge_zip,
        "sample_report": SAMPLE_REPORT,
        "pro_zip": PRO_ZIP,
    }


def main() -> int:
    outputs = build_all()
    for label, path in outputs.items():
        print(f"Built {label}: {path} ({path.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
