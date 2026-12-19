# EXP-002 Burner Social Launch Kit（72 小時・零洗版・合規草稿）

> **合規紅線**：禁止任何假互動、假評價、批量私訊洗版、侵權截圖或違反平台 ToS 行為。帳號建立、手機／KYC 驗證與收款設定必須由 Rodman 本人操作（單向門）。

---

## 截圖素材清單（開新 Burner 帳號前備妥）
1. `before_score_36.png`：開啟 `docs/sitexray-demo.html` 點選 **Load: Defective SaaS (Before)** 截圖（顯示 `36/100`、`OAI-SearchBot BLOCKED`、缺失 `/llms.txt`）。
2. `after_score_96.png`：點選 **Load: AI-Ready Site (After)** 截圖（顯示 `96/100`、全部 AI 爬蟲 `ALLOWED`、自動生成 `llms.txt`）。
3. `popup_live_scan.png`：於任何公開網站點擊 SiteXRay 擴充功能後的掃描畫面。

---

## Post 1（X / Twitter Thread — Day 1）
> I got tired of paying $250/mo just to check tech stacks & AI-search blockers on client sites.
>
> So I built a zero-tracking MV3 extension (**SiteXRay**) that checks:
> - `GPTBot` / `OAI-SearchBot` / `ClaudeBot` / `PerplexityBot` access in `robots.txt`
> - `/llms.txt` + `JSON-LD` validity
> - Core SEO tags & 25+ frameworks/ad pixels
>
> Before: `36/100` (AI bots blocked, broken schema)
> After: `96/100` (valid `llms.txt` + schema fix pack)
>
> Free extension (Firefox & Edge) + live interactive demo (no signup): `[DEMO_LINK]`
> *Diagnostic tool only — not legal advice or SEO ranking guarantee.*

---

## Post 2（Reddit — 僅發 1 帖至合適之反饋區如 `r/SideProject`，嚴守版規）
- **Title**：`Built a $0 zero-tracking MV3 extension to audit AI crawlers (GPTBot/ClaudeBot), llms.txt & tech stack — looking for honest feedback`
- **Body**：
  > A lot of sites accidentally block `OAI-SearchBot` or ship broken `JSON-LD` without noticing.
  > I built **SiteXRay** as a lightweight zero-dependency browser extension (no `<all_urls>` host permission, runs locally on active tab click).
  >
  > - Free tier shows Overall/GEO/SEO scores, AI bot rules, and 25+ tech/pixel badges.
  > - Optional `$9/$19` offline kit generates `/llms.txt`, `JSON-LD`, and a printable white-label client report.
  > - Live Before/After playground (runs locally in browser, no install needed): `[DEMO_LINK]`
  >
  > Happy to take brutal feedback on what check is missing. *(Diagnostic utility only — not legal or SEO ranking advice.)*

---

## Post 3（Short Video / YouTube Shorts 25 秒腳本 — Day 2）
- `0–4s`：畫面顯示 `36/100`（`OAI-SearchBot BLOCKED`）— 字幕：*“Why ChatGPT & Perplexity skip your site in 3 seconds.”*
- `4–14s`：點擊 **Load: Defective SaaS** → **Analyze Snapshot**，指出缺 `/llms.txt` 同爛咗 `JSON-LD`。
- `14–22s`：切換至 **Load: AI-Ready Site**，分數跳到 `96/100` + 顯示自動生成 `llms.txt`。
- `22–25s`：字幕：*“Free MV3 extension (link in bio) • Zero tracking.”*
