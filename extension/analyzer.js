/* SiteXRay Analyzer - Zero-dependency GEO, SEO & Tech Stack Engine */
(function (root) {
  "use strict";

  const AI_BOTS = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
  ];

  const TECH_SIGNATURES = [
    { name: "Shopify", category: "Commerce", pattern: /cdn\.shopify\.com|Shopify\.theme|myshopify\.com|shopify-section/i },
    { name: "WordPress", category: "CMS", pattern: /wp-content\/|wp-includes\/|name=["']generator["'][^>]*WordPress/i },
    { name: "Webflow", category: "CMS", pattern: /website-files\.com|data-wf-site|Webflow/i },
    { name: "Next.js", category: "Framework", pattern: /\/_next\/static\/|__NEXT_DATA__/i },
    { name: "Nuxt", category: "Framework", pattern: /\/_nuxt\/|__NUXT__/i },
    { name: "React", category: "Framework", pattern: /react-dom|data-reactroot|__reactContainer/i },
    { name: "Vue", category: "Framework", pattern: /vue\.runtime|vue\.global|data-v-[0-9a-f]{6}/i },
    { name: "Astro", category: "Framework", pattern: /astro-island|name=["']generator["'][^>]*Astro/i },
    { name: "Tailwind CSS", category: "UI", pattern: /tailwindcss|cdn\.tailwindcss\.com/i },
    { name: "Bootstrap", category: "UI", pattern: /bootstrap(\.min)?\.(css|js)/i },
    { name: "Cloudflare", category: "Infra", pattern: /challenges\.cloudflare\.com|cloudflareinsights\.com|cf-ray|__cf_bm/i },
    { name: "Vercel", category: "Infra", pattern: /_vercel\/insights|vercel-scripts/i },
    { name: "GA4 / GTM", category: "Analytics", pattern: /googletagmanager\.com|google-analytics\.com|gtag\(/i },
    { name: "Plausible", category: "Analytics", pattern: /plausible\.io\/js/i },
    { name: "PostHog", category: "Analytics", pattern: /posthog\.com|i\.posthog\.com|posthog\.init/i },
    { name: "Hotjar", category: "Analytics", pattern: /static\.hotjar\.com|hj\(/i },
    { name: "Meta Pixel", category: "Ad Pixel", pattern: /connect\.facebook\.net\/.*fbevents\.js|fbq\(/i },
    { name: "TikTok Pixel", category: "Ad Pixel", pattern: /analytics\.tiktok\.com|ttq\.load/i },
    { name: "LinkedIn Insight", category: "Ad Pixel", pattern: /snap\.licdn\.com\/li\.lms-analytics|_linkedin_partner_id/i },
    { name: "X / Twitter Pixel", category: "Ad Pixel", pattern: /static\.ads-twitter\.com\/uwt\.js|twq\(/i },
    { name: "Stripe", category: "Payments", pattern: /js\.stripe\.com|stripe\.com\/v3/i },
    { name: "Gumroad", category: "Payments", pattern: /gumroad\.com\/js\/gumroad|assets\.gumroad\.com/i },
    { name: "Lemon Squeezy", category: "Payments", pattern: /assets\.lemonsqueezy\.com/i },
    { name: "Intercom", category: "Support", pattern: /widget\.intercom\.io|Intercom\(/i },
    { name: "Crisp", category: "Support", pattern: /client\.crisp\.chat|\$crisp/i },
    { name: "HubSpot", category: "CRM", pattern: /js\.hs-scripts\.com|js\.hsforms\.net/i },
    { name: "Sentry", category: "Monitoring", pattern: /browser\.sentry-cdn\.com|sentry\.io/i },
  ];

  const DISCLAIMER_TEXT =
    "Diagnostic utility only — not legal advice, SEO ranking guarantee, or financial advice. Verify changes in staging before deployment.";

  function safeTrim(val) {
    return typeof val === "string" ? val.trim() : "";
  }

  function safeOrigin(url) {
    try {
      const u = new URL(url);
      return u.origin;
    } catch (_e) {
      return "https://example.com";
    }
  }

  function parseRobotsAiAccess(robotsTxt) {
    const raw = safeTrim(robotsTxt);
    const result = {};
    if (!raw) {
      for (const bot of AI_BOTS) {
        result[bot] = { status: "UNKNOWN", rule: "robots.txt missing" };
      }
      return result;
    }

    const groups = [];
    let current = null;
    for (const origLine of raw.split(/\r?\n/)) {
      const line = origLine.replace(/#.*$/, "").trim();
      if (!line) continue;
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim();
      if (key === "user-agent") {
        if (current && current.rules.length > 0) {
          groups.push(current);
          current = { agents: [val.toLowerCase()], rules: [] };
        } else if (current) {
          current.agents.push(val.toLowerCase());
        } else {
          current = { agents: [val.toLowerCase()], rules: [] };
        }
      } else if (current && (key === "disallow" || key === "allow")) {
        current.rules.push({ type: key, path: val });
      }
    }
    if (current) groups.push(current);

    function evaluateRules(rules) {
      let bestAllowLen = -1;
      let bestDisallowLen = -1;
      let matchedRule = "no rule (allowed)";
      for (const r of rules) {
        if (r.path === "") continue;
        if (r.path === "/" || "/".startsWith(r.path)) {
          if (r.type === "allow" && r.path.length >= bestAllowLen) {
            bestAllowLen = r.path.length;
          } else if (r.type === "disallow" && r.path.length >= bestDisallowLen) {
            bestDisallowLen = r.path.length;
            matchedRule = "Disallow: " + r.path;
          }
        }
      }
      if (bestDisallowLen > bestAllowLen && bestDisallowLen > 0) {
        return { status: "BLOCKED", rule: matchedRule };
      }
      if (bestAllowLen > 0) {
        return { status: "ALLOWED", rule: "Allow: /" };
      }
      return { status: "ALLOWED", rule: "default allow" };
    }

    for (const bot of AI_BOTS) {
      const botLower = bot.toLowerCase();
      const specific = groups.filter((g) => g.agents.includes(botLower));
      if (specific.length > 0) {
        const merged = specific.reduce((acc, g) => acc.concat(g.rules), []);
        result[bot] = evaluateRules(merged);
        continue;
      }
      const wildcard = groups.filter((g) => g.agents.includes("*"));
      if (wildcard.length > 0) {
        const merged = wildcard.reduce((acc, g) => acc.concat(g.rules), []);
        const evalRes = evaluateRules(merged);
        result[bot] = {
          status: evalRes.status,
          rule: evalRes.status === "BLOCKED" ? "wildcard " + evalRes.rule : "wildcard allow",
        };
      } else {
        result[bot] = { status: "ALLOWED", rule: "not blocked" };
      }
    }
    return result;
  }

  function inspectLlmsTxt(llmsTxt) {
    const raw = safeTrim(llmsTxt);
    if (!raw) {
      return { present: false, hasHeading: false, linkCount: 0, charCount: 0 };
    }
    const hasHeading = /^#\s+.+/m.test(raw);
    const linkMatches = raw.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) || [];
    return {
      present: true,
      hasHeading: hasHeading,
      linkCount: linkMatches.length,
      charCount: raw.length,
    };
  }

  function inspectJsonLd(rawList) {
    const list = Array.isArray(rawList) ? rawList : [];
    const types = [];
    let validCount = 0;
    let invalidCount = 0;

    function collectTypes(node) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach(collectTypes);
        return;
      }
      if (node["@type"]) {
        const t = node["@type"];
        if (Array.isArray(t)) {
          t.forEach((x) => {
            if (typeof x === "string" && !types.includes(x)) types.push(x);
          });
        } else if (typeof t === "string" && !types.includes(t)) {
          types.push(t);
        }
      }
      if (node["@graph"]) collectTypes(node["@graph"]);
    }

    for (const block of list) {
      const txt = safeTrim(block);
      if (!txt) continue;
      try {
        const parsed = JSON.parse(txt);
        validCount += 1;
        collectTypes(parsed);
      } catch (_e) {
        invalidCount += 1;
      }
    }
    return { total: validCount + invalidCount, validCount, invalidCount, types };
  }

  function detectTechStack(snapshot) {
    const haystack = [
      (snapshot.scripts || []).join("\n"),
      snapshot.htmlSample || "",
      snapshot.metaGenerator || "",
    ].join("\n");
    const found = [];
    for (const sig of TECH_SIGNATURES) {
      if (sig.pattern.test(haystack)) {
        found.push({ name: sig.name, category: sig.category });
      }
    }
    return found;
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, Math.round(num)));
  }

  function analyzeDocumentSnapshot(input) {
    const snapshot = input || {};
    const url = safeTrim(snapshot.url) || "https://example.com/";
    const title = safeTrim(snapshot.title);
    const metaDescription = safeTrim(snapshot.metaDescription);
    const canonical = safeTrim(snapshot.canonical);
    const metaRobots = safeTrim(snapshot.metaRobots).toLowerCase();
    const ogTitle = safeTrim(snapshot.ogTitle);
    const ogImage = safeTrim(snapshot.ogImage);
    const h1s = Array.isArray(snapshot.h1s)
      ? snapshot.h1s.map(safeTrim).filter(Boolean)
      : [];
    const imgTotal = Number(snapshot.imgTotal || 0);
    const imgMissingAlt = Number(snapshot.imgMissingAlt || 0);

    const robotsAi = parseRobotsAiAccess(snapshot.robotsTxt || "");
    const llms = inspectLlmsTxt(snapshot.llmsTxt || "");
    const schema = inspectJsonLd(snapshot.jsonLdRawList || []);
    const techStack = detectTechStack(snapshot);

    const issues = [];
    let geoScore = 100;
    let seoScore = 100;

    // GEO Checks
    const blockedBots = AI_BOTS.filter((b) => robotsAi[b].status === "BLOCKED");
    if (blockedBots.length > 0) {
      const penalty = Math.min(36, blockedBots.length * 9);
      geoScore -= penalty;
      issues.push({
        severity: "HIGH",
        area: "GEO",
        code: "GEO_AI_BOTS_BLOCKED",
        title: "AI crawlers blocked in robots.txt",
        detail: "Blocked: " + blockedBots.join(", "),
        fix: "Add explicit Allow: / rules for OAI-SearchBot, GPTBot, ClaudeBot, and PerplexityBot.",
      });
    } else if (!safeTrim(snapshot.robotsTxt)) {
      geoScore -= 10;
      issues.push({
        severity: "LOW",
        area: "GEO",
        code: "GEO_ROBOTS_MISSING",
        title: "robots.txt not found or unreachable",
        detail: "Search and AI agents cannot read explicit crawl permissions.",
        fix: "Serve /robots.txt with explicit AI-search Allow rules and a sitemap pointer.",
      });
    }

    if (!llms.present) {
      geoScore -= 24;
      issues.push({
        severity: "HIGH",
        area: "GEO",
        code: "GEO_LLMS_MISSING",
        title: "Missing /llms.txt AI discovery file",
        detail: "LLMs lack a clean Markdown index of your key pages and offers.",
        fix: "Publish /llms.txt summarizing your product, docs, pricing, and canonical links.",
      });
    } else if (!llms.hasHeading || llms.linkCount === 0) {
      geoScore -= 10;
      issues.push({
        severity: "MEDIUM",
        area: "GEO",
        code: "GEO_LLMS_INCOMPLETE",
        title: "/llms.txt is missing H1 title or Markdown links",
        detail: "Found " + llms.charCount + " chars, " + llms.linkCount + " structured link(s).",
        fix: "Start with `# Brand Name` followed by `> Summary` and `[Page](https://...)` links.",
      });
    }

    if (schema.invalidCount > 0) {
      geoScore -= 20;
      issues.push({
        severity: "HIGH",
        area: "GEO",
        code: "GEO_SCHEMA_INVALID",
        title: "Malformed JSON-LD structured data",
        detail: schema.invalidCount + " JSON-LD script block(s) failed JSON.parse().",
        fix: "Replace broken JSON-LD with valid schema.org markup tested before deploy.",
      });
    } else if (schema.validCount === 0) {
      geoScore -= 20;
      issues.push({
        severity: "MEDIUM",
        area: "GEO",
        code: "GEO_SCHEMA_MISSING",
        title: "No JSON-LD structured data found",
        detail: "AI answers and rich snippets rely on explicit @type entities.",
        fix: "Add Organization / WebSite / SoftwareApplication or Product JSON-LD.",
      });
    }

    // SEO Checks
    if (!title) {
      seoScore -= 25;
      issues.push({
        severity: "HIGH",
        area: "SEO",
        code: "SEO_TITLE_MISSING",
        title: "Missing <title> tag",
        detail: "Pages without a title lose search CTR and AI citation clarity.",
        fix: "Add a unique 30-60 character <title> targeting the core user query.",
      });
    } else if (title.length < 10 || title.length > 65) {
      seoScore -= 10;
      issues.push({
        severity: "LOW",
        area: "SEO",
        code: "SEO_TITLE_LENGTH",
        title: "Suboptimal <title> length (" + title.length + " chars)",
        detail: "Recommended range is 10-65 characters to avoid truncation.",
        fix: "Tighten or expand <title> to sit cleanly inside 30-60 characters.",
      });
    }

    if (!metaDescription) {
      seoScore -= 18;
      issues.push({
        severity: "MEDIUM",
        area: "SEO",
        code: "SEO_DESC_MISSING",
        title: "Missing meta description",
        detail: "Snippets fall back to unpredictable body text.",
        fix: "Add a 110-155 character meta description explaining value + CTA.",
      });
    } else if (metaDescription.length < 50 || metaDescription.length > 160) {
      seoScore -= 8;
      issues.push({
        severity: "LOW",
        area: "SEO",
        code: "SEO_DESC_LENGTH",
        title: "Suboptimal meta description length (" + metaDescription.length + " chars)",
        detail: "Recommended range is 50-160 characters.",
        fix: "Edit meta description to remain crisp within 110-155 characters.",
      });
    }

    if (!canonical) {
      seoScore -= 12;
      issues.push({
        severity: "MEDIUM",
        area: "SEO",
        code: "SEO_CANONICAL_MISSING",
        title: "Missing rel=\"canonical\" link",
        detail: "Duplicate URL variants can dilute ranking signals.",
        fix: "Add `<link rel=\"canonical\" href=\"" + url + "\">` in <head>.",
      });
    }

    if (metaRobots.includes("noindex")) {
      seoScore -= 30;
      issues.push({
        severity: "HIGH",
        area: "SEO",
        code: "SEO_NOINDEX",
        title: "Page contains noindex directive",
        detail: "meta[name=\"robots\"] = \"" + metaRobots + "\" prevents indexing.",
        fix: "Remove `noindex` on public marketing, product, or landing pages.",
      });
    }

    if (!ogTitle || !ogImage) {
      seoScore -= 10;
      issues.push({
        severity: "LOW",
        area: "SEO",
        code: "SEO_OG_INCOMPLETE",
        title: "Incomplete OpenGraph metadata",
        detail: "Missing: " + [!ogTitle ? "og:title" : "", !ogImage ? "og:image" : ""].filter(Boolean).join(", "),
        fix: "Provide og:title, og:description, and a 1200x630 og:image for social cards.",
      });
    }

    if (h1s.length === 0) {
      seoScore -= 15;
      issues.push({
        severity: "MEDIUM",
        area: "SEO",
        code: "SEO_H1_MISSING",
        title: "No <h1> heading found",
        detail: "Crawlers rely on a clear primary heading to classify topic.",
        fix: "Add exactly one descriptive <h1> matching the page's core promise.",
      });
    } else if (h1s.length > 1) {
      seoScore -= 6;
      issues.push({
        severity: "LOW",
        area: "SEO",
        code: "SEO_H1_MULTIPLE",
        title: "Multiple <h1> headings (" + h1s.length + ")",
        detail: "Prefer one primary <h1> with sequential <h2>/<h3> sections.",
        fix: "Demote secondary <h1> elements to <h2>.",
      });
    }

    if (imgMissingAlt > 0) {
      const altPenalty = Math.min(12, imgMissingAlt * 4);
      seoScore -= altPenalty;
      issues.push({
        severity: "LOW",
        area: "SEO",
        code: "SEO_IMG_ALT_MISSING",
        title: imgMissingAlt + " image(s) missing alt text",
        detail: "Of " + imgTotal + " images, " + imgMissingAlt + " lack descriptive alt attributes.",
        fix: "Add concise alt descriptions for content images or alt=\"\" for decorative ones.",
      });
    }

    const severityRank = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    issues.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

    geoScore = clamp(geoScore, 0, 100);
    seoScore = clamp(seoScore, 0, 100);
    const overallScore = clamp(geoScore * 0.55 + seoScore * 0.45, 0, 100);

    return {
      url,
      origin: safeOrigin(url),
      scannedAt: new Date().toISOString(),
      title,
      metaDescription,
      canonical,
      metaRobots,
      ogTitle,
      ogImage,
      h1Count: h1s.length,
      imgTotal,
      imgMissingAlt,
      scores: {
        overall: overallScore,
        geo: geoScore,
        seo: seoScore,
      },
      robotsAi,
      llms,
      schema,
      techStack,
      issues,
      disclaimer: DISCLAIMER_TEXT,
    };
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeHexColor(hex) {
    const val = safeTrim(hex);
    return /^#[0-9a-fA-F]{6}$/.test(val) ? val : "#0f172a";
  }

  function generateProFixPack(report, options) {
    const opts = options || {};
    const r = report || analyzeDocumentSnapshot({});
    const brandName = safeTrim(opts.clientName) || r.title || r.origin.replace(/^https?:\/\//, "");
    const agencyName = safeTrim(opts.agencyName) || "SiteXRay Studio";
    const brandColor = sanitizeHexColor(opts.brandColor);
    const targetUrl = r.canonical || r.url || r.origin + "/";
    const summaryLine = r.metaDescription || "Official website, documentation, and product information for " + brandName + ".";

    const llmsTxt = [
      "# " + brandName,
      "",
      "> " + summaryLine,
      "",
      "## Key Pages",
      "- [Homepage](" + r.origin + "/): Overview and core value proposition.",
      "- [Canonical Landing](" + targetUrl + "): Primary audited page.",
      "- [Pricing / Plans](" + r.origin + "/pricing): Transparent tiers and upgrade options.",
      "- [Documentation](" + r.origin + "/docs): Quickstart, FAQ, and technical reference.",
      "",
      "## Crawl Guidance",
      "- AI search indexing and factual citation are welcomed.",
      "- Last generated by SiteXRay Pro: " + r.scannedAt.slice(0, 10),
    ].join("\n");

    const robotsRules = [
      "# AI-Search Friendly robots.txt Rules (SiteXRay Pro)",
      "User-agent: OAI-SearchBot",
      "Allow: /",
      "",
      "User-agent: GPTBot",
      "Allow: /",
      "",
      "User-agent: ChatGPT-User",
      "Allow: /",
      "",
      "User-agent: ClaudeBot",
      "Allow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      "User-agent: *",
      "Allow: /",
      "",
      "Sitemap: " + r.origin + "/sitemap.xml",
    ].join("\n");

    const jsonLdObj = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: brandName,
      url: r.origin + "/",
      description: summaryLine,
      publisher: {
        "@type": "Organization",
        name: brandName,
        url: r.origin + "/",
      },
    };
    const jsonLdSnippet =
      '<script type="application/ld+json">\n' +
      JSON.stringify(jsonLdObj, null, 2) +
      "\n</script>";

    const mdLines = [
      "# SiteXRay Audit Report: " + brandName,
      "",
      "- **URL**: " + r.url,
      "- **Prepared By**: " + agencyName,
      "- **Date**: " + r.scannedAt.slice(0, 10),
      "- **Scores**: Overall `" + r.scores.overall + "/100` | GEO `" + r.scores.geo + "/100` | SEO `" + r.scores.seo + "/100`",
      "- **Detected Tech Stack**: " + (r.techStack.map((t) => t.name).join(", ") || "None detected"),
      "",
      "## Prioritized Issues (" + r.issues.length + ")",
      "",
    ];
    for (const issue of r.issues) {
      mdLines.push("- **[" + issue.severity + " / " + issue.area + "] " + issue.title + "** — " + issue.detail + " Fix: " + issue.fix);
    }
    mdLines.push("", "---", "_" + DISCLAIMER_TEXT + "_");
    const markdownSummary = mdLines.join("\n");

    const csvEscape = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const csvRows = [
      ["severity", "area", "code", "title", "detail", "recommended_fix"].join(","),
      ...r.issues.map((i) =>
        [i.severity, i.area, i.code, i.title, i.detail, i.fix].map(csvEscape).join(",")
      ),
    ];
    const csvSummary = csvRows.join("\n");

    const projectedScore = Math.min(100, Math.max(r.scores.overall, 96));
    const techPillsHtml = r.techStack.length
      ? r.techStack
          .map(
            (t) =>
              '<span class="pill">' +
              escapeHtml(t.name) +
              " <small>(" +
              escapeHtml(t.category) +
              ")</small></span>"
          )
          .join(" ")
      : '<span class="muted">No known frameworks or pixels detected.</span>';

    const issueRowsHtml = r.issues.length
      ? r.issues
          .map(
            (i) =>
              '<tr><td><span class="sev sev-' +
              escapeHtml(i.severity.toLowerCase()) +
              '">' +
              escapeHtml(i.severity) +
              "</span></td><td>" +
              escapeHtml(i.area) +
              "</td><td><strong>" +
              escapeHtml(i.title) +
              '</strong><div class="sub">' +
              escapeHtml(i.detail) +
              "</div></td><td>" +
              escapeHtml(i.fix) +
              "</td></tr>"
          )
          .join("")
      : '<tr><td colspan="4" class="muted">No critical defects detected in this snapshot.</td></tr>';

    const botRowsHtml = AI_BOTS.map((bot) => {
      const info = r.robotsAi[bot];
      return (
        "<tr><td><code>" +
        escapeHtml(bot) +
        '</code></td><td><span class="bot-' +
        escapeHtml(info.status.toLowerCase()) +
        '">' +
        escapeHtml(info.status) +
        "</span></td><td>" +
        escapeHtml(info.rule) +
        "</td></tr>"
      );
    }).join("");

    const whiteLabelHtml =
      '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      "<title>" +
      escapeHtml(brandName) +
      " — GEO & SEO Audit Report</title>\n" +
      "<style>\n" +
      "body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;background:#f8fafc;color:#0f172a;line-height:1.5}\n" +
      ".header{background:" +
      brandColor +
      ";color:#fff;padding:28px 36px;display:flex;justify-content:space-between;align-items:center}\n" +
      ".container{max-width:960px;margin:24px auto;padding:0 24px}\n" +
      ".card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:18px}\n" +
      ".grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}\n" +
      ".kpi{font-size:32px;font-weight:800;margin:4px 0}\n" +
      ".before-after{display:grid;grid-template-columns:1fr 1fr;gap:14px}\n" +
      ".ba-box{padding:14px;border-radius:10px;border:1px solid #e2e8f0}\n" +
      ".ba-before{background:#fef2f2;border-color:#fecaca}\n" +
      ".ba-after{background:#f0fdf4;border-color:#bbf7d0}\n" +
      "table{width:100%;border-collapse:collapse;font-size:13px}\n" +
      "th,td{text-align:left;padding:10px;border-bottom:1px solid #e2e8f0;vertical-align:top}\n" +
      ".pill{display:inline-block;background:#e2e8f0;border-radius:999px;padding:3px 10px;font-size:12px;margin:2px}\n" +
      ".sev{padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700}\n" +
      ".sev-high{background:#fee2e2;color:#991b1b}\n" +
      ".sev-medium{background:#fef3c7;color:#92400e}\n" +
      ".sev-low{background:#e0f2fe;color:#075985}\n" +
      ".bot-blocked{color:#b91c1c;font-weight:700}\n" +
      ".bot-allowed{color:#15803d;font-weight:700}\n" +
      ".bot-unknown{color:#64748b;font-weight:600}\n" +
      "pre{background:#0f172a;color:#e2e8f0;padding:14px;border-radius:8px;overflow:auto;font-size:12px}\n" +
      ".sub,.muted{color:#475569;font-size:12px}\n" +
      ".disclaimer{font-size:12px;color:#475569;border-top:1px solid #e2e8f0;padding-top:14px;margin-top:20px}\n" +
      ".print-btn{background:#fff;color:" +
      brandColor +
      ";border:0;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer}\n" +
      "@media print{.print-btn{display:none}body{background:#fff}.card{break-inside:avoid}}\n" +
      "</style>\n</head>\n<body>\n" +
      '<div class="header"><div><div style="font-size:12px;opacity:.85">' +
      escapeHtml(agencyName) +
      " • White-Label Diagnostic</div><h1 style=\"margin:4px 0\">" +
      escapeHtml(brandName) +
      '</h1><div style="font-size:13px;opacity:.9">' +
      escapeHtml(r.url) +
      " • " +
      escapeHtml(r.scannedAt.slice(0, 10)) +
      '</div></div><button class="print-btn" onclick="window.print()">Print / Save PDF</button></div>\n' +
      '<div class="container">\n' +
      '<div class="card"><div class="grid">' +
      '<div><div class="muted">Overall Score</div><div class="kpi">' +
      r.scores.overall +
      '/100</div></div>' +
      '<div><div class="muted">GEO / AI-Search</div><div class="kpi">' +
      r.scores.geo +
      '/100</div></div>' +
      '<div><div class="muted">SEO Core</div><div class="kpi">' +
      r.scores.seo +
      '/100</div></div>' +
      "</div></div>\n" +
      '<div class="card"><h2>Before vs After Remediation Target</h2><div class="before-after">' +
      '<div class="ba-box ba-before"><strong>Before (Current Snapshot: ' +
      r.scores.overall +
      "/100)</strong><div>" +
      r.issues.length +
      " issue(s) • llms.txt: " +
      (r.llms.present ? "Present" : "Missing") +
      " • Valid JSON-LD: " +
      r.schema.validCount +
      "</div></div>" +
      '<div class="ba-box ba-after"><strong>After (Applying Fix Pack: ' +
      projectedScore +
      "/100 target)</strong><div>AI Bots Allowed • /llms.txt Published • Valid JSON-LD Deployed</div></div>" +
      "</div></div>\n" +
      '<div class="card"><h2>AI Crawler Access (robots.txt)</h2><table><thead><tr><th>Bot</th><th>Status</th><th>Rule</th></tr></thead><tbody>' +
      botRowsHtml +
      "</tbody></table></div>\n" +
      '<div class="card"><h2>Detected Tech Stack &amp; Pixels (' +
      r.techStack.length +
      ")</h2>" +
      techPillsHtml +
      "</div>\n" +
      '<div class="card"><h2>Prioritized Issues (' +
      r.issues.length +
      ")</h2><table><thead><tr><th>Severity</th><th>Area</th><th>Finding</th><th>Fix</th></tr></thead><tbody>" +
      issueRowsHtml +
      "</tbody></table></div>\n" +
      '<div class="card"><h2>Generated /llms.txt Fix Pack</h2><pre>' +
      escapeHtml(llmsTxt) +
      '</pre><h2>Recommended JSON-LD Snippet</h2><pre>' +
      escapeHtml(jsonLdSnippet) +
      "</pre></div>\n" +
      '<p class="disclaimer">' +
      escapeHtml(DISCLAIMER_TEXT) +
      "</p>\n</div>\n</body>\n</html>";

    return {
      llmsTxt,
      robotsRules,
      jsonLdSnippet,
      markdownSummary,
      csvSummary,
      whiteLabelHtml,
    };
  }

  function verifyLicenseKey(rawKey) {
    const k = safeTrim(rawKey).toUpperCase();
    if (k.startsWith("SXAGY-") && k.length >= 10) {
      return { valid: true, tier: "AGENCY", key: k };
    }
    if (k.startsWith("SXPRO-") && k.length >= 10) {
      return { valid: true, tier: "SOLO", key: k };
    }
    return { valid: false, tier: "FREE", key: "" };
  }

  const api = {
    AI_BOTS,
    DISCLAIMER_TEXT,
    parseRobotsAiAccess,
    inspectLlmsTxt,
    inspectJsonLd,
    detectTechStack,
    analyzeDocumentSnapshot,
    generateProFixPack,
    verifyLicenseKey,
  };

  root.SiteXRayAnalyzer = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
