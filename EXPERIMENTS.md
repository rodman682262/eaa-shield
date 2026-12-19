# 實驗日誌與商業假設驗證（EXPERIMENTS.md）

## 1. 進行中實驗：EXP-002 — `SiteXRay: AI-Search (GEO), SEO & Tech Stack Inspector`

- **實驗狀態**：`ACTIVE`（本地 MVP 建置與打包中，準備 `$0.00` 官方擴充商店上架）
- **鎖定方向**：**Option 2 — Freemium MV3 瀏覽器擴充功能（免費市集自然獲客 ＋ $9 Solo Pro / $19 Agency 白牌升級）**（已排除 Option 4 純每日摘要內容；相較 Option 1 交易工具包，Option 2 可直接寄生 `$0.00` 免費用戶市集且無須 TradingView 付費腳本訂閱）。
- **核心假設（Hypothesis）**：
  獨立創辦人、SEO／行銷人員及代理商急需即時檢查網站的 **AI 搜尋可見度（GEO：`robots.txt` 對 `GPTBot`/`OAI-SearchBot`/`ClaudeBot`/`PerplexityBot` 封鎖狀態、`llms.txt`、`JSON-LD` Schema）**、核心 SEO 與技術棧／廣告像素（承接 Wappalyzer 高價付費牆流失需求）。透過 `$0.00` 內建搜尋流量的官方擴充商店免費獲客，再以低摩擦 **$9 Solo Pro** 及 **$19 Agency White-Label**（經既有已驗證 Gumroad 帳戶 `rodmankkk.gumroad.com` 離線啟用金鑰零伺服器交付）變現，可在 72 小時內跑通首筆收款。
- **定價與產品結構**：
  - **Free Extension（$0.00）**：一鍵掃描目前分頁（GEO + SEO 評分、AI 爬蟲存取狀態、25+ 技術棧／像素偵測、優先問題清單），純本地執行、免註冊、無 `<all_urls>` 權限。
  - **$9 Solo Pro Kit**：離線啟用碼（`SXPRO-2026-SOLO`）解鎖自動生成 `llms.txt`、AI 友善 `robots.txt` 規則、`JSON-LD` 修復片段、Markdown/CSV 匯出及本地 CLI（`src/sitexray_cli.py`）。
  - **$19 Agency White-Label Kit**：離線啟用碼（`SXAGY-2026-WL`）解鎖可自訂代理商名稱／客戶名稱／品牌色的獨立白牌 HTML-to-PDF 客戶審計報告與 Before/After 修復摘要。
  - **免責聲明（Non-Advice Disclaimer）**：產品內外均列明僅屬技術診斷工具，不構成法律合規保證、SEO 排名承諾或投資／財務建議。
- **$0 自然分發渠道（Marketplace Discovery First）**：
  1. **Firefox Add-ons (AMO)**：`$0.00` 上架費（免綁卡），自動靜態驗證與市集關鍵字索引（`SEO audit`、`tech stack detector`、`JSON-LD`、`llms.txt`）。
  2. **Microsoft Edge Add-ons**：`$0.00` 上架費（免綁卡），同步分發 Chromium MV3 套件。
  3. **互動式 Before/After 網頁示範**：`docs/sitexray-demo.html`（支援一鍵缺陷／修復對比與自訂 HTML 即時試玩）。
  4. **全新測試社群帳號（Burner Accounts，可選）**：已備妥零洗版、零假數據、符合平台 ToS 的 72 小時視覺對比發布草稿（`scratch/burner_launch_kit_EXP-002.md`）。
- **硬性 72 小時止損 / 轉向死線（Hard 72-Hour Kill Deadline）**：`2026-12-22T19:30:00+08:00`
  - **起算時間**：`2026-12-19T19:30:00+08:00`
  - **達標條件（Pass Criteria）**：
    1. `>= 50` 次市集瀏覽／安裝或互動 Demo 掃描
    2. `>= 1` 筆真實 Pro 升級銷售（`>= $9.00` 總營收，累計成本維持 `$0.00`）
  - **未達標處置**：於 `2026-12-22T19:30:00+08:00` 執行 72 小時 Post-Mortem——只做 **1 次** 精準數據修正，或立即 **KILL** 並轉向 **Option 1（Trading Risk / Position Sizing Utility Kit，`$19`）**。

---

## 2. 既有 22 個 API 端點分流決策（13 Apify ＋ 9 RapidAPI）

原則：**預設全面凍結（Zero-Touch / Zero-Quota）**，僅保留嚴格 `$0.00` 固定成本、免綁卡且直接服務 `EXP-002` 的端點（上限 1–3 個）。

### 保留（KEEP：2 個）
1. **RapidAPI `website-seo-geo-tech-stack-domain-b2b-data`**（`/v1/seo-geo-audit`，Render Free `$0/mo`）
   - 用途：`EXP-002` Pro 版**選填 BYOK（用戶自備 RapidAPI Key）**深度伺服器端 DNS/SPF/DMARC/SSL 補充檢查；本機與擴充不會自動呼叫，我方配額消耗 = `$0.00`。
2. **Apify `tsfm/website-seo-geo-tech-auditor`**（`WB17dIfM6MJP2LzXJ`，被動雲端 PPE `$0/mo`）
   - 用途：Agency 批量 1,000 網域雲端掃描導流（算力全由買家 Apify 帳戶承擔，我方成本 = `$0.00`）。

### 凍結（FREEZE：20 個 — 12 Apify Actors ＋ 8 RapidAPI Listings）
- **12 個凍結 Apify Actors**：`youtube-transcript-scraper-fast`、`google-play-reviews-scraper-pro`、`google-news-scraper-fast`、`shopify-store-catalog-app-scraper`、`feed-sitemap-to-markdown`、`sec-edgar-filings-financials`、`broken-link-redirect-checker`、`domain-whois-dns-email-intel`、`uk-companies-house-scraper`、`clinical-trials-scraper-api`、`website-tech-stack-detector`、`sitemap-url-extractor-pro`。
- **8 個凍結 RapidAPI Listings**：`shopify-store-catalog-discounts-apps`、`sec-edgar-xbrl-financials-form-4-filings`、`website-tech-stack-ad-pixels-dmarc-intel`、`rss-atom-sitemap-to-clean-llm-markdown-api`、`fast-broken-link-404-redirect-chain-checker`、`uk-companies-house-register-active-officers`、`domain-whois-rdap-dns-ssl-dmarc-email-intel`、`clinicaltrials-gov-studies-pharma-biotech-api`。
- **凍結紀律**：`0` 程式改動、`0` 測試呼叫、`0` 保活 ping 投入、`0` 推廣時間。

---

## 3. 已終止實驗歸檔：EXP-001 — `EAA-Shield`（`KILLED`）

- **死線**：`2026-12-19T11:00:00+08:00`（已於 `2026-12-19T19:30:00+08:00` 正式終止）
- **實際數據**：`0 views (0 unique)` | `49 clones`（多為自動化抓取）| `0 stars` | `Gross Sales: $0.00` | `Cost: $0.00`
- **根因分類**：`[x] 流量獲取失敗 (Traffic)`、`[x] 產品價值主張／門檻過高 (Offer)`、`[x] 生態寄生不足`
- **核心教訓**：
  1. 未獲索引的獨立 GitHub Pages 加上 0 銷量 Gumroad 頁面沒有內建搜尋分發，坐等客來必然 `0 views`。
  2. 無社交證明下 `$29/$59` EAA 法律合規審計摩擦過大；切換至 `$0` 免費市集擴充功能＋`$9/$19` 即時可見的 Before/After 技術工具。
- **處置決定**：**正式 KILL / 封存**，不再投入新開發或 Awesome PR 推廣時間（原資產保留原狀不刪檔）。

---

## 4. 實戰變現與額度紀律

1. **寄生現有生態**：只做有內建搜尋／市集發現機制的 `$0` 入口（Firefox AMO / Edge Add-ons）。
2. **低摩擦驗證需求**：先跑通 `$9` 首筆成交，再決定後續加值與擴張。
3. **視覺實證優先**：必須展示具體 Before/After 對比與互動式 Demo。
4. **反過度工程與算力紀律**：步驟原子化、零外部依賴、嚴守 `$0.00` 上限；未有真實淨利潤前絕不提出任何付費訂閱或綁卡試用。
