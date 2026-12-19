# Accessibility Statement — Directive (EU) 2019/882 (Annex V) & EN 301 549

**Organization:** Demo EU Checkout Store GmbH  
**Service / Target Scanned:** `https://demo-shop.example.eu/checkout`  
**Assessment Timestamp (UTC):** 2026-12-19T11:23:49+00:00  
**Feedback Contact:** accessibility@demo-shop.example.eu

---

## 1. General Description of the Service
Demo EU Checkout Store GmbH is committed to ensuring digital accessibility for persons with disabilities in accordance with the **European Accessibility Act (Directive (EU) 2019/882, Annex V)** and the harmonized European standard **EN 301 549 (WCAG 2.2 Level AA)**.

## 2. Conformance Status
Current automated pre-audit status: **High EAA Enforcement Risk** (Automated Baseline Score: **0/100**, Critical: 9, Serious: 11, Moderate: 7).

## 3. Non-Accessible Content & Remediation Backlog
The following items were identified during the automated EN 301 549 baseline check and are scheduled for remediation:

- **EN 301 549 9.3.1.1 (EAA-01, SERIOUS)**: Missing or empty <html lang> attribute — Line 2 (`<html>`)
- **EN 301 549 9.2.4.2 (EAA-02, SERIOUS)**: Missing or empty <title> element — Line 6 (`<head>`)
- **EN 301 549 9.1.4.4 (EAA-03, CRITICAL)**: Viewport disables pinch-to-zoom — Line 5 (`<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no, maximum-scale=1.0">`)
- **EN 301 549 9.1.1.1 (EAA-04, CRITICAL)**: Image missing alt attribute — Line 28 (`<img src="banner.jpg">`)
- **EN 301 549 9.1.1.1 (EAA-05, MODERATE)**: Image alt attribute contains raw filename — Line 29 (`<img src="product-hero.webp" alt="IMG_4092.jpg">`)
- **EN 301 549 9.1.3.1 / 9.3.3.2 (EAA-06, CRITICAL)**: Form <input> missing programmatic label — Line 32 (`<input type="text" id="full-name" name="full_name" placeholder="Full Name" tabindex="3">`)
- **EN 301 549 9.1.3.5 (EAA-07, MODERATE)**: Checkout/identity input missing autocomplete — Line 32 (`<input type="text" id="full-name" name="full_name" placeholder="Full Name" tabindex="3">`)
- **EN 301 549 9.1.3.1 / 9.3.3.2 (EAA-06, CRITICAL)**: Form <input> missing programmatic label — Line 33 (`<input type="email" id="customer-email" name="email" placeholder="Email Address">`)
- **EN 301 549 9.1.3.5 (EAA-07, MODERATE)**: Checkout/identity input missing autocomplete — Line 33 (`<input type="email" id="customer-email" name="email" placeholder="Email Address">`)
- **EN 301 549 9.1.3.1 / 9.3.3.2 (EAA-06, CRITICAL)**: Form <input> missing programmatic label — Line 34 (`<input type="tel" id="customer-phone" name="phone" placeholder="Phone Number">`)
- **EN 301 549 9.1.3.5 (EAA-07, MODERATE)**: Checkout/identity input missing autocomplete — Line 34 (`<input type="tel" id="customer-phone" name="phone" placeholder="Phone Number">`)
- **EN 301 549 9.1.3.1 / 9.3.3.2 (EAA-06, CRITICAL)**: Form <input> missing programmatic label — Line 35 (`<input type="text" id="postal-code" name="postal_code" placeholder="Postal Code">`)
- **EN 301 549 9.1.3.5 (EAA-07, MODERATE)**: Checkout/identity input missing autocomplete — Line 35 (`<input type="text" id="postal-code" name="postal_code" placeholder="Postal Code">`)
- **EN 301 549 9.1.3.1 / 9.3.3.2 (EAA-06, CRITICAL)**: Form <select> missing programmatic label — Line 36 (`<select name="country" id="country-select">`)
- **EN 301 549 9.4.1.2 (EAA-08, CRITICAL)**: Empty <button> without accessible name — Line 40 (`<button type="submit" style="outline: 0;">`)
- **EN 301 549 9.2.4.4 (EAA-09, SERIOUS)**: Non-descriptive link text "read more" — Line 20 (`<a href="/terms">`)
- **EN 301 549 9.1.3.1 / 9.2.4.6 (EAA-10, SERIOUS)**: Page missing primary <h1> heading — Line 25 (`<body>`)
- **EN 301 549 9.1.3.1 / 9.2.4.6 (EAA-10, SERIOUS)**: Skipped heading level (h2 -> h4) — Line 26 (`<h4>Shipping & Payment Details</h4>`)
- **EN 301 549 9.2.4.1 (EAA-11, SERIOUS)**: Missing <main> landmark (or role="main") — Line 1 (`<body>`)
- **EN 301 549 9.2.4.1 (EAA-12, MODERATE)**: Missing skip-navigation link near top of page — Line 1 (`<body>`)
- **EN 301 549 9.4.1.2 (EAA-13, SERIOUS)**: <iframe> missing non-empty title — Line 54 (`<iframe src="https://payments.example.com/card-element">`)
- **EN 301 549 9.1.3.1 (EAA-14, SERIOUS)**: Data <table> missing <th> header cells — Line 43 (`<table>`)
- **EN 301 549 9.1.4.2 (EAA-15, SERIOUS)**: <video> uses autoplay without muted — Line 56 (`<video autoplay src="product-walkthrough.mp4" width="480">`)
- **EN 301 549 9.1.2.2 (EAA-16, CRITICAL)**: <video> missing <track kind="captions"> — Line 56 (`<video autoplay src="product-walkthrough.mp4" width="480">`)
- **EN 301 549 9.2.4.3 (EAA-17, MODERATE)**: Positive tabindex="3" disrupts focus order — Line 32 (`<input type="text" id="full-name" name="full_name" placeholder="Full Name" tabindex="3">`)
- **EN 301 549 9.2.4.7 (EAA-18, SERIOUS)**: Inline style removes focus outline — Line 40 (`<button type="submit" style="outline: 0;">`)
- **EN 301 549 9.2.4.7 (EAA-18, SERIOUS)**: <style> removes focus outline without :focus-visible — Line 7 (`<style>...</style>`)

## 4. Mandatory Manual Assistive-Technology Verification Checklist
Before declaring full conformity under EU 2019/882 Annex V, the organization must complete and record the following manual checks:

- [ ] **Screen Reader Verification (NVDA / VoiceOver / JAWS)**: Complete primary user journeys (navigation, forms, checkout/auth) using audio output only.
- [ ] **Keyboard-Only Navigation**: Traverse every interactive control via `Tab`, `Shift+Tab`, `Enter`, `Space`, and `Escape` with visible focus indicators and zero keyboard traps.
- [ ] **Color Contrast & Zoom Verification**: Verify >= 4.5:1 normal text contrast, >= 3:1 large text/UI component contrast, and clean reflow at 200% / 400% zoom.
- [ ] **Multimedia & Error Recovery**: Verify human-reviewed captions/transcripts and clear inline form error suggestions.

## 5. Feedback & Enforcement Procedure
If you encounter accessibility barriers on `https://demo-shop.example.eu/checkout` or require information in an accessible format, please contact **Demo EU Checkout Store GmbH** at **accessibility@demo-shop.example.eu**.  
If you do not receive a satisfactory response within your national statutory timeframe, you may escalate to your competent **Member State Market Surveillance / Enforcement Authority** under Directive (EU) 2019/882.

## 6. Legal & Methodology Disclaimer
**Disclaimer: Automated technical pre-check only; does not constitute legal advice or guaranteed EU EAA compliance.**

This statement was drafted from an **automated baseline pre-audit** executed by EAA-Shield. Automated scanning checks deterministic HTML/DOM structure only and **does not constitute legal certification or complete EN 301 549 compliance** without the manual assistive-technology verification above.
