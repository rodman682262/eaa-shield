/* SiteXRay Popup Controller (Strict DOM APIs, zero innerHTML) */
(function () {
  "use strict";

  const extApi = globalThis.browser || globalThis.chrome;
  const analyzer = globalThis.SiteXRayAnalyzer;
  const STORAGE_KEY = "sitexray_license_key";

  let lastReport = null;
  let currentLicense = { valid: false, tier: "FREE", key: "" };

  function el(id) {
    return document.getElementById(id);
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function scoreClass(score) {
    if (score >= 85) return "score-value score-good";
    if (score >= 60) return "score-value score-warn";
    return "score-value score-bad";
  }

  function setStatus(id, text) {
    const target = el(id);
    if (target) target.textContent = text;
  }

  function switchTab(mode) {
    const freeActive = mode === "free";
    el("tabFreeBtn").classList.toggle("active", freeActive);
    el("tabProBtn").classList.toggle("active", !freeActive);
    el("tabFreeBtn").setAttribute("aria-selected", String(freeActive));
    el("tabProBtn").setAttribute("aria-selected", String(!freeActive));
    el("panelFree").classList.toggle("hidden", !freeActive);
    el("panelPro").classList.toggle("hidden", freeActive);
  }

  function updateLicenseUI() {
    el("tierBadge").textContent = currentLicense.valid ? currentLicense.tier : "FREE";
    el("proLockedBox").classList.toggle("hidden", currentLicense.valid);
    el("proUnlockedBox").classList.toggle("hidden", !currentLicense.valid);
    if (currentLicense.valid) {
      el("activeTierLabel").textContent = currentLicense.tier;
      refreshProPreview();
    }
  }

  function refreshProPreview() {
    if (!lastReport) {
      el("llmsPreview").textContent = "Run a scan on the Inspect tab first.";
      return;
    }
    const pack = analyzer.generateProFixPack(lastReport, {
      agencyName: el("agencyNameInput").value,
      clientName: el("clientNameInput").value,
    });
    el("llmsPreview").textContent = pack.llmsTxt;
  }

  function renderReport(report) {
    lastReport = report;
    el("emptyState").classList.add("hidden");
    el("resultsSection").classList.remove("hidden");

    const overallEl = el("overallScore");
    overallEl.textContent = report.scores.overall + "/100";
    overallEl.className = scoreClass(report.scores.overall);

    const geoEl = el("geoScore");
    geoEl.textContent = report.scores.geo + "/100";
    geoEl.className = scoreClass(report.scores.geo);

    const seoEl = el("seoScore");
    seoEl.textContent = report.scores.seo + "/100";
    seoEl.className = scoreClass(report.scores.seo);

    const botGrid = el("botGrid");
    clearNode(botGrid);
    for (const bot of analyzer.AI_BOTS) {
      const info = report.robotsAi[bot];
      const chip = document.createElement("div");
      chip.className = "bot-chip";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = bot;
      const statusSpan = document.createElement("span");
      statusSpan.textContent = info.status;
      statusSpan.className = "bot-" + info.status.toLowerCase();
      chip.appendChild(nameSpan);
      chip.appendChild(statusSpan);
      chip.title = info.rule;
      botGrid.appendChild(chip);
    }

    const techList = el("techList");
    clearNode(techList);
    el("techCount").textContent = String(report.techStack.length);
    if (report.techStack.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted-mini";
      empty.textContent = "No known frameworks or pixels detected.";
      techList.appendChild(empty);
    } else {
      for (const item of report.techStack) {
        const pill = document.createElement("span");
        pill.className = "tech-pill";
        pill.textContent = item.name;
        pill.title = item.category;
        techList.appendChild(pill);
      }
    }

    const issueList = el("issueList");
    clearNode(issueList);
    el("issueCount").textContent = String(report.issues.length);
    if (report.issues.length === 0) {
      const ok = document.createElement("div");
      ok.className = "muted-mini";
      ok.textContent = "Clean snapshot — zero critical or medium issues.";
      issueList.appendChild(ok);
    } else {
      for (const issue of report.issues.slice(0, 8)) {
        const row = document.createElement("div");
        row.className = "issue-item " + issue.severity.toLowerCase();
        const title = document.createElement("div");
        title.className = "issue-title";
        title.textContent = "[" + issue.area + "] " + issue.title;
        const detail = document.createElement("div");
        detail.className = "issue-detail";
        detail.textContent = issue.detail;
        row.appendChild(title);
        row.appendChild(detail);
        issueList.appendChild(row);
      }
    }

    refreshProPreview();
  }

  async function collectPageSnapshot() {
    async function fetchTextSafe(path) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      try {
        const res = await fetch(path, { credentials: "omit", signal: ctrl.signal });
        if (!res.ok) return "";
        const text = await res.text();
        return text.slice(0, 20000);
      } catch (_e) {
        return "";
      } finally {
        clearTimeout(timer);
      }
    }

    const meta = (sel) => {
      const node = document.querySelector(sel);
      return node ? node.getAttribute("content") || "" : "";
    };
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    const imgs = Array.from(document.querySelectorAll("img"));
    const imgMissingAlt = imgs.filter((img) => !img.hasAttribute("alt") || !img.getAttribute("alt").trim()).length;
    const h1s = Array.from(document.querySelectorAll("h1")).map((n) => (n.textContent || "").trim());
    const jsonLdRawList = Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map(
      (s) => s.textContent || ""
    );
    const scripts = Array.from(document.querySelectorAll("script[src]")).map((s) => s.getAttribute("src") || "");
    const htmlSample = (document.documentElement ? document.documentElement.outerHTML : "").slice(0, 45000);

    const [robotsTxt, llmsTxt] = await Promise.all([
      fetchTextSafe("/robots.txt"),
      fetchTextSafe("/llms.txt"),
    ]);

    return {
      url: location.href,
      title: document.title || "",
      metaDescription: meta('meta[name="description"]'),
      canonical: canonicalEl ? canonicalEl.getAttribute("href") || "" : "",
      metaRobots: meta('meta[name="robots"]'),
      metaGenerator: meta('meta[name="generator"]'),
      ogTitle: meta('meta[property="og:title"]'),
      ogImage: meta('meta[property="og:image"]'),
      h1s,
      imgTotal: imgs.length,
      imgMissingAlt,
      jsonLdRawList,
      scripts,
      htmlSample,
      robotsTxt,
      llmsTxt,
    };
  }

  async function runScan() {
    setStatus("scanStatus", "Scanning...");
    try {
      const tabs = await extApi.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs && tabs[0];
      if (!activeTab || !activeTab.id) {
        setStatus("scanStatus", "No active tab found.");
        return;
      }
      if (!/^https?:\/\//i.test(activeTab.url || "")) {
        setStatus("scanStatus", "Open an http(s) page to scan.");
        return;
      }
      const results = await extApi.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: collectPageSnapshot,
      });
      const snapshot = results && results[0] && results[0].result;
      if (!snapshot) {
        setStatus("scanStatus", "Could not read page DOM.");
        return;
      }
      const report = analyzer.analyzeDocumentSnapshot(snapshot);
      renderReport(report);
      setStatus("scanStatus", "Done • " + report.issues.length + " issue(s)");
    } catch (err) {
      setStatus("scanStatus", "Scan failed: " + (err && err.message ? err.message : "unknown"));
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("proActionMsg", label + " copied.");
    } catch (_e) {
      setStatus("proActionMsg", "Clipboard blocked — select from preview.");
    }
  }

  function ensureReportPack() {
    if (!lastReport) {
      setStatus("proActionMsg", "Scan a tab first.");
      return null;
    }
    return analyzer.generateProFixPack(lastReport, {
      agencyName: el("agencyNameInput").value,
      clientName: el("clientNameInput").value,
    });
  }

  async function runByokDeepCheck() {
    const apiKey = el("rapidApiKeyInput").value.trim();
    const out = el("byokResult");
    out.classList.remove("hidden");
    if (!apiKey) {
      out.textContent = "Paste your own RapidAPI key first (optional feature).";
      return;
    }
    if (!lastReport) {
      out.textContent = "Scan a tab first to select a domain.";
      return;
    }
    out.textContent = "Calling RapidAPI endpoint with your key...";
    try {
      const endpoint =
        "https://website-seo-geo-tech-stack-domain-b2b-data.p.rapidapi.com/v1/seo-geo-audit?url=" +
        encodeURIComponent(lastReport.origin);
      const res = await fetch(endpoint, {
        method: "GET",
        headers: {
          "x-rapidapi-key": apiKey,
          "x-rapidapi-host": "website-seo-geo-tech-stack-domain-b2b-data.p.rapidapi.com",
        },
      });
      const text = await res.text();
      out.textContent = text.slice(0, 4000);
    } catch (err) {
      out.textContent = "Request failed: " + (err && err.message ? err.message : "network error");
    }
  }

  async function loadSavedLicense() {
    try {
      const stored = await extApi.storage.local.get([STORAGE_KEY]);
      const savedKey = stored && stored[STORAGE_KEY];
      if (savedKey) {
        currentLicense = analyzer.verifyLicenseKey(savedKey);
      }
    } catch (_e) {
      currentLicense = { valid: false, tier: "FREE", key: "" };
    }
    updateLicenseUI();
  }

  function init() {
    el("tabFreeBtn").addEventListener("click", () => switchTab("free"));
    el("tabProBtn").addEventListener("click", () => switchTab("pro"));
    el("scanBtn").addEventListener("click", runScan);

    el("activateBtn").addEventListener("click", async () => {
      const check = analyzer.verifyLicenseKey(el("licenseInput").value);
      if (!check.valid) {
        setStatus("licenseMsg", "Invalid key format. Use SXPRO-... or SXAGY-...");
        return;
      }
      currentLicense = check;
      try {
        await extApi.storage.local.set({ [STORAGE_KEY]: check.key });
      } catch (_e) {
        // Storage optional in limited preview contexts
      }
      setStatus("licenseMsg", "Unlocked " + check.tier + " tier.");
      updateLicenseUI();
    });

    el("clearLicenseBtn").addEventListener("click", async () => {
      currentLicense = { valid: false, tier: "FREE", key: "" };
      try {
        await extApi.storage.local.remove([STORAGE_KEY]);
      } catch (_e) {
        // Ignore storage errors
      }
      updateLicenseUI();
    });

    el("agencyNameInput").addEventListener("input", refreshProPreview);
    el("clientNameInput").addEventListener("input", refreshProPreview);

    el("copyLlmsBtn").addEventListener("click", () => {
      const pack = ensureReportPack();
      if (pack) copyText(pack.llmsTxt, "llms.txt");
    });

    el("copyJsonLdBtn").addEventListener("click", () => {
      const pack = ensureReportPack();
      if (pack) copyText(pack.jsonLdSnippet, "JSON-LD");
    });

    el("dlReportBtn").addEventListener("click", () => {
      const pack = ensureReportPack();
      if (pack) {
        downloadFile("sitexray-client-report.html", pack.whiteLabelHtml, "text/html;charset=utf-8");
        setStatus("proActionMsg", "Report downloaded (open & Print -> Save PDF).");
      }
    });

    el("dlCsvBtn").addEventListener("click", () => {
      const pack = ensureReportPack();
      if (pack) {
        downloadFile("sitexray-issues.csv", pack.csvSummary, "text/csv;charset=utf-8");
        setStatus("proActionMsg", "CSV exported.");
      }
    });

    el("byokBtn").addEventListener("click", runByokDeepCheck);

    loadSavedLicense();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
