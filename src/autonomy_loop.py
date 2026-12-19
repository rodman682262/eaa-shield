"""Bounded local OODA autonomy loop for $0 bootstrap venture monitoring."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import shutil
import subprocess
import time
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
LEDGER_PATH = ROOT_DIR / "LEDGER.md"
EXPERIMENTS_PATH = ROOT_DIR / "EXPERIMENTS.md"
ENV_PATH = ROOT_DIR / ".env"
CHECKOUT_CONFIG_PATH = ROOT_DIR / "docs" / "checkout-config.js"
STATUS_PATH = ROOT_DIR / "scratch" / "loop_status.json"
DEFAULT_REPO_URL = "https://github.com/"
DEFAULT_GH_REPO = "rodman682262/eaa-shield"
HARD_MAX_ITERATIONS = 10
POSTMORTEM_PATH = ROOT_DIR / "scratch" / "postmortem_EXP-002.md"


def _parse_money(text: str, label: str) -> float:
    pattern = rf"{re.escape(label)}[^$\n]*\$([0-9]+(?:\.[0-9]+)?)"
    match = re.search(pattern, text)
    if not match:
        return 0.0
    return float(match.group(1))


def _parse_env(env_path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not env_path.exists():
        return values
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        values[key.strip()] = val.strip().strip('"').strip("'")
    return values


def _extract_existing_repo_url(config_path: Path) -> str:
    if not config_path.exists():
        return DEFAULT_REPO_URL
    content = config_path.read_text(encoding="utf-8")
    match = re.search(r'"repoUrl"\s*:\s*"([^"]*)"', content)
    if match:
        return match.group(1)
    match_sq = re.search(r"repoUrl\s*:\s*'([^']*)'", content)
    if match_sq:
        return match_sq.group(1)
    return DEFAULT_REPO_URL


def _sync_checkout_config(env_values: dict[str, str]) -> dict[str, object]:
    pro_url = env_values.get("CHECKOUT_URL_PRO", "") or "#pending-setup"
    agency_url = env_values.get("CHECKOUT_URL_AGENCY", "") or "#pending-setup"
    public_url = env_values.get("PUBLIC_LANDING_URL", "")
    repo_url = env_values.get("GITHUB_REPO_URL", "") or _extract_existing_repo_url(
        CHECKOUT_CONFIG_PATH
    )

    payload = {
        "proCheckoutUrl": pro_url,
        "agencyCheckoutUrl": agency_url,
        "publicLandingUrl": public_url or "",
        "repoUrl": repo_url,
    }
    CHECKOUT_CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    js_body = (
        "// Auto-synced by src/autonomy_loop.py (safe public URLs only; never commit secrets).\n"
        f"window.EAA_SHIELD_CONFIG = {json.dumps(payload, indent=2)};\n"
    )
    CHECKOUT_CONFIG_PATH.write_text(js_body, encoding="utf-8")
    return {
        "synced": True,
        "pro_ready": pro_url != "#pending-setup",
        "agency_ready": agency_url != "#pending-setup",
    }


def _extract_kill_deadline(experiments_text: str) -> str | None:
    match = re.search(
        r"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2})",
        experiments_text,
    )
    return match.group(1) if match else None


def _resolve_gh_cli() -> str | None:
    found = shutil.which("gh")
    if found:
        return found
    win_default = Path(r"C:\Program Files\GitHub CLI\gh.exe")
    return str(win_default) if win_default.is_file() else None


def _gh_api_json(gh_bin: str, endpoint: str) -> dict[str, object]:
    try:
        proc = subprocess.run(
            [gh_bin, "api", endpoint],
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=10,
            check=False,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            data = json.loads(proc.stdout)
            if isinstance(data, dict):
                return data
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError):
        pass
    return {}


def _fetch_github_traffic(repo_slug: str = DEFAULT_GH_REPO) -> dict[str, int]:
    """Fetch real views, clones, and stars from GitHub API via gh CLI."""
    gh_bin = _resolve_gh_cli()
    if not gh_bin:
        return {"views": 0, "unique_views": 0, "clones": 0, "stars": 0, "ok": 0}
    views_data = _gh_api_json(gh_bin, f"repos/{repo_slug}/traffic/views")
    clones_data = _gh_api_json(gh_bin, f"repos/{repo_slug}/traffic/clones")
    repo_data = _gh_api_json(gh_bin, f"repos/{repo_slug}")
    if not views_data and not repo_data:
        return {"views": 0, "unique_views": 0, "clones": 0, "stars": 0, "ok": 0}
    return {
        "views": int(views_data.get("count", 0) or 0),
        "unique_views": int(views_data.get("uniques", 0) or 0),
        "clones": int(clones_data.get("count", 0) or 0),
        "stars": int(repo_data.get("stargazers_count", 0) or 0),
        "ok": 1,
    }


def _update_ledger_traffic(ledger_text: str, traffic: dict[str, int]) -> None:
    if not traffic.get("ok") or not LEDGER_PATH.exists():
        return
    paid_match = re.search(r"(\d+)\s+paid conversions", ledger_text)
    paid_count = paid_match.group(1) if paid_match else "0"
    new_line = (
        f"- **Traffic / Leads / Free Scans Tracked**: "
        f"`{traffic['views']} views ({traffic['unique_views']} unique) / "
        f"{traffic['clones']} clones / {traffic['stars']} stars / "
        f"{paid_count} paid conversions`"
    )
    updated = re.sub(
        r"^- \*\*Traffic / Leads / Free Scans Tracked\*\*:.*$",
        new_line,
        ledger_text,
        flags=re.MULTILINE,
    )
    if updated != ledger_text:
        LEDGER_PATH.write_text(updated, encoding="utf-8")


def _write_postmortem_if_due(
    now: dt.datetime,
    traffic: dict[str, int],
    gross_rev_usd: float,
) -> None:
    if POSTMORTEM_PATH.exists():
        return
    POSTMORTEM_PATH.parent.mkdir(parents=True, exist_ok=True)
    body = (
        "# EXP-002 72-Hour Post-Mortem (Auto-Triggered)\n\n"
        f"- **Triggered At**: `{now.isoformat()}`\n"
        f"- **Actual Metrics**: Views: `{traffic['views']}` (`{traffic['unique_views']}` unique) | "
        f"Clones: `{traffic['clones']}` | Stars: `{traffic['stars']}` | Gross Sales: `${gross_rev_usd:.2f}`\n"
        "- **Next Action (Option 1 Pivot Ready)**: Evaluate 1 data-backed fix or pivot to Option 1 (Trading Risk & Position Sizing Utility Kit, $19).\n"
    )
    POSTMORTEM_PATH.write_text(body, encoding="utf-8")


def run_cycle(sync_checkout: bool = False) -> dict[str, object]:
    """Execute one OODA observation and validation cycle."""
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=8)))
    ledger_text = LEDGER_PATH.read_text(encoding="utf-8") if LEDGER_PATH.exists() else ""
    experiments_text = (
        EXPERIMENTS_PATH.read_text(encoding="utf-8") if EXPERIMENTS_PATH.exists() else ""
    )

    cost_usd = _parse_money(ledger_text, "Cumulative Costs")
    gross_rev_usd = _parse_money(ledger_text, "Cumulative Gross Revenue")
    net_profit_usd = _parse_money(ledger_text, "Cumulative Net Profit")
    bootstrap_constraint_ok = not (net_profit_usd <= 0.0 and cost_usd > 0.0)

    deadline_str = _extract_kill_deadline(experiments_text)
    kill_or_postmortem_due = False
    hours_remaining: float | None = None
    if deadline_str:
        deadline_dt = dt.datetime.fromisoformat(deadline_str)
        delta_hours = (deadline_dt - now).total_seconds() / 3600.0
        hours_remaining = round(delta_hours, 2)
        if delta_hours <= 0 and gross_rev_usd <= 0.0:
            kill_or_postmortem_due = True

    demo_exists = (ROOT_DIR / "docs" / "sitexray-demo.html").is_file()
    ff_zip_path = ROOT_DIR / "dist" / "sitexray-geo-firefox-mv3-v1.0.0.zip"
    pro_zip_path = ROOT_DIR / "dist" / "sitexray-pro-kit-v1.0.0.zip"
    ff_zip_exists = ff_zip_path.is_file() and ff_zip_path.stat().st_size > 0
    pro_zip_exists = pro_zip_path.is_file() and pro_zip_path.stat().st_size > 0
    artifacts_ready = demo_exists and ff_zip_exists and pro_zip_exists

    env_values = _parse_env(ENV_PATH)
    sync_info: dict[str, object] = {"synced": False}
    if sync_checkout:
        sync_info = _sync_checkout_config(env_values)

    repo_url = env_values.get("GITHUB_REPO_URL", "") or DEFAULT_GH_REPO
    repo_slug = repo_url.replace("https://github.com/", "").strip("/") or DEFAULT_GH_REPO
    traffic = _fetch_github_traffic(repo_slug)
    _update_ledger_traffic(ledger_text, traffic)
    if kill_or_postmortem_due:
        _write_postmortem_if_due(now, traffic, gross_rev_usd)

    pending_human_gates: list[str] = []
    if not env_values.get("CHECKOUT_URL_PRO"):
        pending_human_gates.append("CHECKOUT_URL_PRO")
    if not env_values.get("CHECKOUT_URL_AGENCY"):
        pending_human_gates.append("CHECKOUT_URL_AGENCY")
    if not env_values.get("PUBLIC_LANDING_URL"):
        pending_human_gates.append("PUBLIC_LANDING_URL")

    status = {
        "checked_at": now.isoformat(),
        "active_experiment": "EXP-002",
        "ledger_cost_usd": cost_usd,
        "ledger_gross_revenue_usd": gross_rev_usd,
        "ledger_net_profit_usd": net_profit_usd,
        "bootstrap_constraint_ok": bootstrap_constraint_ok,
        "kill_deadline": deadline_str,
        "hours_remaining": hours_remaining,
        "kill_or_postmortem_due": kill_or_postmortem_due,
        "artifacts": {
            "sitexray_demo_exists": demo_exists,
            "sitexray_firefox_zip_exists": ff_zip_exists,
            "sitexray_pro_zip_exists": pro_zip_exists,
        },
        "artifacts_ready": artifacts_ready,
        "traffic": traffic,
        "pending_human_gates": pending_human_gates,
        "checkout_sync": sync_info,
    }

    STATUS_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATUS_PATH.write_text(json.dumps(status, indent=2), encoding="utf-8")
    return status


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Bounded local OODA runner for the $0 autonomous venture workspace."
    )
    parser.add_argument(
        "--max-iterations",
        type=int,
        default=1,
        help=f"Maximum OODA check cycles to run (1..{HARD_MAX_ITERATIONS}, default: 1).",
    )
    parser.add_argument(
        "--interval-seconds",
        type=int,
        default=60,
        help="Seconds between iterations when --max-iterations > 1 (default: 60).",
    )
    parser.add_argument(
        "--sync-checkout",
        action="store_true",
        help="Safely sync non-secret checkout URLs from .env to docs/checkout-config.js.",
    )
    args = parser.parse_args()

    if args.max_iterations < 1 or args.max_iterations > HARD_MAX_ITERATIONS:
        raise SystemExit(
            f"--max-iterations must be between 1 and {HARD_MAX_ITERATIONS}"
        )

    for i in range(args.max_iterations):
        status = run_cycle(sync_checkout=args.sync_checkout)
        print(
            f"[OODA {i + 1}/{args.max_iterations}] "
            f"cost=${status['ledger_cost_usd']:.2f} "
            f"rev=${status['ledger_gross_revenue_usd']:.2f} "
            f"bootstrap_ok={status['bootstrap_constraint_ok']} "
            f"artifacts_ready={status['artifacts_ready']} "
            f"pending_gates={status['pending_human_gates']}"
        )
        if not status["bootstrap_constraint_ok"]:
            print("ALERT: $0.00 bootstrap cost constraint violated!")
            return 2
        if status["kill_or_postmortem_due"]:
            print("ALERT: 72h deadline reached with $0 revenue. Run Post-Mortem or KILL.")
        if i + 1 < args.max_iterations:
            time.sleep(max(1, args.interval_seconds))

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
