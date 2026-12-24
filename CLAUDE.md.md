# Free Tools Website — Build Blueprint

Give this file to Claude (put it in the repo root as `CLAUDE.md`). Claude builds 2 tools per day, so about 14–15 tools in one week, and keeps a list of every finished tool.

---

## 1. Goal

- One website with 14–15 free online tools.
- Everything runs in the browser: no server, no database, no hosting cost.
- Money comes from ads (Google AdSense), added after launch.
- Audience is global (US/UK/EU visitors pay the most per ad).

## 2. Tech rules (keep it simple)

- Plain HTML + CSS + vanilla JavaScript. No React, no framework.
- One shared stylesheet: `/assets/style.css`.
- One shared header/footer pattern copied on every page.
- External libraries only from cdnjs or jsDelivr, and only when needed:
  - PDF tools → `pdf-lib`
  - Image compression → `browser-image-compression`
  - QR codes → `qrcode`
- Must work on mobile (test at 375px width).
- Hosting: GitHub repo → Cloudflare Pages or Vercel (free).

## 3. Folder structure

```
/
├── CLAUDE.md              ← this file
├── tools.json             ← list of all tools (the registry)
├── build.js               ← makes index.html + sitemap.xml from tools.json
├── index.html             ← homepage (generated)
├── sitemap.xml            ← generated
├── robots.txt
├── about.html
├── contact.html
├── privacy-policy.html    ← required for AdSense
├── assets/
│   ├── style.css
│   └── common.js
└── tools/
    ├── image-compressor/index.html
    ├── pdf-merge/index.html
    └── ...
```

## 4. Tool list (build in this order)

| # | Tool | URL slug |
|---|------|----------|
| 1 | Word & Character Counter | word-counter |
| 2 | Password Generator | password-generator |
| 3 | QR Code Generator | qr-code-generator |
| 4 | Image Compressor | image-compressor |
| 5 | Image Resizer | image-resizer |
| 6 | PDF Merge | pdf-merge |
| 7 | Age Calculator | age-calculator |
| 8 | Unit Converter | unit-converter |
| 9 | Case Converter (UPPER/lower/Title) | case-converter |
| 10 | JSON Formatter & Validator | json-formatter |
| 11 | Percentage Calculator | percentage-calculator |
| 12 | Color Picker & HEX/RGB Converter | color-converter |
| 13 | Random Name / Number Picker | random-picker |
| 14 | Countdown Timer & Stopwatch | timer-stopwatch |
| 15 | Base64 Encoder / Decoder | base64-converter |

## 5. Every tool page must have

1. `<title>` and meta description with the main search phrase (e.g. "Free Image Compressor Online – Reduce JPG/PNG Size").
2. H1 with the tool name.
3. The working tool at the top of the page.
4. A "How to use" section (3–4 steps).
5. A short "Why use this tool" section, 150–300 words of original text. (AdSense rejects pages that are only a tool with no text.)
6. An FAQ with 4–5 questions, plus FAQ schema markup (JSON-LD).
7. Links to 3 related tools at the bottom.
8. Two empty ad slots: `<div class="ad-slot" data-slot="top"></div>` under the tool, and `data-slot="bottom"` before the FAQ.
9. Files never leave the user's device — say this on image and PDF pages.

## 6. The tool registry (`tools.json`)

Every finished tool gets one entry:

```json
{
  "slug": "image-compressor",
  "name": "Image Compressor",
  "description": "Reduce JPG and PNG file size in your browser.",
  "category": "Image",
  "status": "live",
  "added": "2026-12-17"
}
```

After adding an entry, run `node build.js`. It regenerates the homepage tool grid (grouped by category) and `sitemap.xml`.

## 7. Daily routine (what Claude does each day)

1. Open `tools.json` and find the next 2 tools from the list in section 4 that are not yet `live`.
2. Build each tool following section 5.
3. Test it: open the page, try normal input, empty input, and a large input. Fix any bug.
4. Add both to `tools.json`, run `node build.js`.
5. Commit and push with message: `Add <tool 1> and <tool 2>`.
6. Append to `PROGRESS.md`: date, tools added, any problems.

## 8. Week plan

| Day | Work |
|-----|------|
| 1 | Site setup (structure, style.css, build.js, about, contact, privacy policy) + tools 1–2 |
| 2 | Tools 3–4 |
| 3 | Tools 5–6 |
| 4 | Tools 7–8 |
| 5 | Tools 9–10 |
| 6 | Tools 11–12 |
| 7 | Tools 13–15 + final check of all pages on mobile |

## 9. Scheduled task prompt (paste into the daily scheduled task)

> Open the repo. Read CLAUDE.md and follow section 7 (Daily routine) exactly. Build the next 2 tools not yet live in tools.json. Test them, update tools.json, run node build.js, commit and push, and update PROGRESS.md. At the end, give me a short summary: which tools were added and their URLs.

## 10. After the week (done by you, not Claude)

1. Connect the domain (a cheap .com is better than a free subdomain for AdSense).
2. Submit `sitemap.xml` in Google Search Console.
3. Wait 2–4 weeks for pages to get indexed and some traffic to come in.
4. Apply for Google AdSense. Once approved, put the ad code into the `.ad-slot` divs.
5. Keep adding 2–3 tools a week. More useful tools = more search traffic.

## 11. Rules Claude must not break

- No copied text from other tool sites; all page text is original.
- No tool that uploads user files to a server.
- No fake reviews, fake user counts, or fake "trusted by" badges.
- Do not use any brand name or logo (e.g. "Adobe", "iLovePDF") in tool names.
