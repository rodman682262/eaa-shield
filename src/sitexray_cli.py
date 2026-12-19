"""Offline Python 3.12 CLI for SiteXRay Pro Kit (zero external dependencies)."""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import re
from pathlib import Path

DISCLAIMER_TEXT = (
    "Diagnostic utility only — not legal advice, SEO ranking guarantee, "
    "or financial advice. Verify changes in staging before deployment."
)

AI_BOTS = (
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
)

TECH_SIGNATURES = (
    ("Shopify", re.compile(r"cdn\.shopify\.com|Shopify\.theme|myshopify\.com", re.I)),
    ("WordPress", re.compile(r"wp-content/|wp-includes/", re.I)),
    ("Webflow", re.compile(r"website-files\.com|data-wf-site", re.I)),
    ("Next.js", re.compile(r"/_next/static/|__NEXT_DATA__", re.I)),
    ("React", re.compile(r"react-dom|data-reactroot", re.I)),
    ("Vue", re.compile(r"vue\.runtime|data-v-[0-9a-f]{6}", re.I)),
    ("GA4 / GTM", re.compile(r"googletagmanager\.com|google-analytics\.com|gtag\(", re.I)),
    ("Meta Pixel", re.compile(r"connect\.facebook\.net/.*fbevents\.js|fbq\(", re.I)),
    ("TikTok Pixel", re.compile(r"analytics\.tiktok\.com|ttq\.load", re.I)),
    ("Stripe", re.compile(r"js\.stripe\.com|stripe\.com/v3", re.I)),
    ("Gumroad", re.compile(r"gumroad\.com/js/gumroad|assets\.gumroad\.com", re.I)),
    ("Plausible", re.compile(r"plausible\.io/js", re.I)),
    ("Cloudflare", re.compile(r"challenges\.cloudflare\.com|cloudflareinsights\.com", re.I)),
)


def _extract_attr(tag_html: str, attr: str) -> str:
    m = re.search(rf'{attr}\s*=\s*["\']([^"\']*)["\']', tag_html, re.I)
    return m.group(1).strip() if m else ""


def _parse_robots_ai(robots_txt: str) -> dict[str, str]:
    result = {bot: "UNKNOWN" for bot in AI_BOTS}
    if not robots_txt.strip():
        return result
    for bot in AI_BOTS:
        pat = re.compile(
            rf"User-agent:\s*{re.escape(bot)}\s*(?:\r?\n[^\r\n]*)*?\r?\nDisallow:\s*/(?:\s|$)",
            re.I,
        )
        result[bot] = "BLOCKED" if pat.search(robots_txt) else "ALLOWED"
    return result


def analyze_html(
    html_text: str,
    target_url: str = "https://example.com/",
    robots_txt: str = "",
    llms_txt: str = "",
) -> dict[str, object]:
    title_match = re.search(r"<title[^>]*>([\s\S]*?)</title>", html_text, re.I)
    title = re.sub(r"\s+", " ", title_match.group(1)).strip() if title_match else ""

    desc = ""
    for tag in re.findall(r"<meta\b[^>]*>", html_text, re.I):
        if _extract_attr(tag, "name").lower() == "description":
            desc = _extract_attr(tag, "content")
            break

    canonical = ""
    for tag in re.findall(r"<link\b[^>]*>", html_text, re.I):
        if _extract_attr(tag, "rel").lower() == "canonical":
            canonical = _extract_attr(tag, "href")
            break

    has_og_image = bool(re.search(r'property\s*=\s*["\']og:image["\']', html_text, re.I))
    h1_count = len(re.findall(r"<h1\b", html_text, re.I))
    robots_ai = _parse_robots_ai(robots_txt)
    tech_stack = [name for name, pat in TECH_SIGNATURES if pat.search(html_text)]

    ld_blocks = re.findall(
        r'<script[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>',
        html_text,
        re.I,
    )
    valid_ld = 0
    invalid_ld = 0
    for block in ld_blocks:
        try:
            json.loads(block.strip())
            valid_ld += 1
        except (json.JSONDecodeError, ValueError):
            invalid_ld += 1

    geo_score = 100
    seo_score = 100
    issues: list[dict[str, str]] = []

    blocked = [b for b, st in robots_ai.items() if st == "BLOCKED"]
    if blocked:
        geo_score -= min(36, len(blocked) * 9)
        issues.append(
            {
                "severity": "HIGH",
                "area": "GEO",
                "title": "AI crawlers blocked in robots.txt",
                "detail": "Blocked: " + ", ".join(blocked),
            }
        )
    if not llms_txt.strip():
        geo_score -= 24
        issues.append(
            {
                "severity": "HIGH",
                "area": "GEO",
                "title": "Missing /llms.txt AI discovery file",
                "detail": "Publish /llms.txt at site root.",
            }
        )
    if invalid_ld > 0:
        geo_score -= 20
        issues.append(
            {
                "severity": "HIGH",
                "area": "GEO",
                "title": "Malformed JSON-LD structured data",
                "detail": f"{invalid_ld} block(s) failed JSON validation.",
            }
        )
    elif valid_ld == 0:
        geo_score -= 20
        issues.append(
            {
                "severity": "MEDIUM",
                "area": "GEO",
                "title": "No JSON-LD structured data found",
                "detail": "Add Organization / WebSite / Product schema.",
            }
        )

    if not title:
        seo_score -= 25
        issues.append({"severity": "HIGH", "area": "SEO", "title": "Missing <title>", "detail": "Add 30-60 char title."})
    elif len(title) < 10 or len(title) > 65:
        seo_score -= 10
        issues.append({"severity": "LOW", "area": "SEO", "title": "Suboptimal title length", "detail": f"{len(title)} chars."})
    if not desc:
        seo_score -= 18
        issues.append({"severity": "MEDIUM", "area": "SEO", "title": "Missing meta description", "detail": "Add 110-155 char summary."})
    if not canonical:
        seo_score -= 12
        issues.append({"severity": "MEDIUM", "area": "SEO", "title": "Missing canonical link", "detail": "Add rel=canonical."})
    if h1_count == 0:
        seo_score -= 15
        issues.append({"severity": "MEDIUM", "area": "SEO", "title": "Missing <h1> heading", "detail": "Add one primary heading."})
    if not has_og_image:
        seo_score -= 10
        issues.append({"severity": "LOW", "area": "SEO", "title": "Missing og:image", "detail": "Add 1200x630 OpenGraph image."})

    geo_score = max(0, min(100, geo_score))
    seo_score = max(0, min(100, seo_score))
    overall = round(geo_score * 0.55 + seo_score * 0.45)

    return {
        "url": target_url,
        "title": title,
        "description": desc,
        "canonical": canonical or target_url,
        "scores": {"overall": overall, "geo": geo_score, "seo": seo_score},
        "robots_ai": robots_ai,
        "tech_stack": tech_stack,
        "issues": issues,
        "disclaimer": DISCLAIMER_TEXT,
    }


def render_llms_txt(report: dict[str, object]) -> str:
    title = str(report.get("title") or "Your Brand")
    desc = str(report.get("description") or f"Official overview and resources for {title}.")
    url = str(report.get("canonical") or report.get("url") or "https://example.com/")
    today = dt.date.today().isoformat()
    return "\n".join(
        [
            f"# {title}",
            "",
            f"> {desc}",
            "",
            "## Key Pages",
            f"- [Canonical Landing]({url}): Primary audited page.",
            f"- [Pricing]({url.rstrip('/')}/pricing): Plans and transparent tiers.",
            f"- [Documentation]({url.rstrip('/')}/docs): Quickstart and FAQ.",
            "",
            "## Crawl Guidance",
            "- AI search indexing and factual citation are welcomed.",
            f"- Generated by SiteXRay CLI on {today}.",
        ]
    )


def render_json_ld(report: dict[str, object]) -> str:
    payload = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": str(report.get("title") or "Your Brand"),
        "url": str(report.get("canonical") or report.get("url") or "https://example.com/"),
        "description": str(report.get("description") or ""),
    }
    return '<script type="application/ld+json">\n' + json.dumps(payload, indent=2) + "\n</script>"


def render_white_label_report(
    report: dict[str, object],
    agency_name: str = "SiteXRay Studio",
    client_name: str = "Client Website",
    brand_color: str = "#0f172a",
) -> str:
    scores = report["scores"]
    assert isinstance(scores, dict)
    issues = report["issues"]
    assert isinstance(issues, list)
    tech = report["tech_stack"]
    assert isinstance(tech, list)
    color = brand_color if re.match(r"^#[0-9a-fA-F]{6}$", brand_color) else "#0f172a"
    llms_txt = render_llms_txt(report)
    json_ld = render_json_ld(report)

    issue_rows = "".join(
        f"<tr><td><strong>{html.escape(i['severity'])}</strong></td>"
        f"<td>{html.escape(i['area'])}</td>"
        f"<td>{html.escape(i['title'])} — {html.escape(i['detail'])}</td></tr>"
        for i in issues
    ) or '<tr><td colspan="3">No critical or medium issues detected.</td></tr>'

    tech_pills = " ".join(
        f'<span style="background:#e2e8f0;padding:3px 10px;border-radius:999px;font-size:12px;">{html.escape(str(t))}</span>'
        for t in tech
    ) or "None detected"

    return (
        "<!DOCTYPE html>\n<html lang=\"en\"><head><meta charset=\"utf-8\">"
        f"<title>{html.escape(client_name)} — SiteXRay GEO &amp; SEO Audit</title>"
        "<style>body{font-family:system-ui,sans-serif;margin:0;background:#f8fafc;color:#0f172a}"
        f".hdr{{background:{color};color:#fff;padding:24px 32px}}"
        ".wrap{max-width:920px;margin:20px auto;padding:0 20px}"
        ".card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-bottom:16px}"
        ".grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;text-align:center}"
        ".kpi{font-size:32px;font-weight:800}"
        "table{width:100%;border-collapse:collapse;font-size:13px}"
        "th,td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left}"
        "pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;overflow:auto;font-size:12px}"
        "@media print{body{background:#fff}.card{break-inside:avoid}}"
        "</style></head><body>"
        f"<div class=\"hdr\"><div style=\"font-size:12px;opacity:.85\">{html.escape(agency_name)} • White-Label Diagnostic</div>"
        f"<h1 style=\"margin:4px 0\">{html.escape(client_name)}</h1>"
        f"<div style=\"font-size:13px;opacity:.9\">{html.escape(str(report['url']))}</div></div>"
        "<div class=\"wrap\">"
        f"<div class=\"card\"><div class=\"grid\"><div><div>Overall</div><div class=\"kpi\">{scores['overall']}/100</div></div>"
        f"<div><div>GEO / AI</div><div class=\"kpi\">{scores['geo']}/100</div></div>"
        f"<div><div>SEO Core</div><div class=\"kpi\">{scores['seo']}/100</div></div></div></div>"
        f"<div class=\"card\"><h2>Tech Stack &amp; Pixels</h2>{tech_pills}</div>"
        f"<div class=\"card\"><h2>Prioritized Findings ({len(issues)})</h2><table><thead><tr><th>Severity</th><th>Area</th><th>Finding</th></tr></thead><tbody>{issue_rows}</tbody></table></div>"
        f"<div class=\"card\"><h2>Generated /llms.txt</h2><pre>{html.escape(llms_txt)}</pre>"
        f"<h2>Recommended JSON-LD</h2><pre>{html.escape(json_ld)}</pre></div>"
        f"<p style=\"font-size:12px;color:#475569;border-top:1px solid #e2e8f0;padding-top:12px\">{html.escape(DISCLAIMER_TEXT)}</p>"
        "</div></body></html>"
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="SiteXRay offline HTML GEO/SEO audit CLI.")
    parser.add_argument("html_file", help="Path to local HTML file to analyze.")
    parser.add_argument("--url", default="https://example.com/", help="Canonical page URL.")
    parser.add_argument("--robots", default="", help="Optional path to local robots.txt.")
    parser.add_argument("--llms", default="", help="Optional path to local llms.txt.")
    parser.add_argument("--agency-name", default="SiteXRay Studio")
    parser.add_argument("--client-name", default="Client Website")
    parser.add_argument("--brand-color", default="#0f172a")
    parser.add_argument("--report-out", default="sitexray-report.html")
    parser.add_argument("--llms-out", default="")
    parser.add_argument("--jsonld-out", default="")
    args = parser.parse_args(argv)

    html_text = Path(args.html_file).read_text(encoding="utf-8")
    robots_txt = Path(args.robots).read_text(encoding="utf-8") if args.robots else ""
    llms_txt = Path(args.llms).read_text(encoding="utf-8") if args.llms else ""

    report = analyze_html(html_text, target_url=args.url, robots_txt=robots_txt, llms_txt=llms_txt)
    Path(args.report_out).write_text(
        render_white_label_report(
            report,
            agency_name=args.agency_name,
            client_name=args.client_name,
            brand_color=args.brand_color,
        ),
        encoding="utf-8",
    )
    if args.llms_out:
        Path(args.llms_out).write_text(render_llms_txt(report), encoding="utf-8")
    if args.jsonld_out:
        Path(args.jsonld_out).write_text(render_json_ld(report), encoding="utf-8")

    scores = report["scores"]
    assert isinstance(scores, dict)
    print(f"SiteXRay Audit Complete: overall={scores['overall']}/100 geo={scores['geo']}/100 seo={scores['seo']}/100 -> {args.report_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
