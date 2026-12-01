# toolbelt

[![Live](https://img.shields.io/badge/live-tools.codercops.com-00E5C7?labelColor=0A0B0F&style=flat)](https://tools.codercops.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-00E5C7.svg?labelColor=0A0B0F)](./LICENSE)
[![CI](https://github.com/codercops/toolbelt/actions/workflows/ci.yml/badge.svg)](https://github.com/codercops/toolbelt/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/codercops/toolbelt?labelColor=0A0B0F&color=9E7BFF&logo=github)](https://github.com/codercops/toolbelt/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/codercops/toolbelt?labelColor=0A0B0F&color=8A93A8)](https://github.com/codercops/toolbelt/commits)
[![Discord](https://img.shields.io/badge/chat-Discord-5865F2.svg?labelColor=0A0B0F&logo=discord&logoColor=white)](https://discord.gg/mpGdJyjaRQ)
[![Made by CODERCOPS](https://img.shields.io/badge/by-CODERCOPS-9E7BFF.svg?labelColor=0A0B0F)](https://www.codercops.com)

A developer's toolbelt: fast, privacy-first browser tools. Everything runs client-side, so there is no login, no upload, and no data leaves your tab. Live at **[tools.codercops.com](https://tools.codercops.com)**.

<p align="center">
  <a href="https://tools.codercops.com">
    <img src="./.github/assets/og-home.png" alt="CODERCOPS Tools, sharp and focused developer tools that run entirely in your browser" width="820">
  </a>
</p>

<p align="center">
  <a href="https://tools.codercops.com"><b>Open the tools</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/codercops/toolbelt/stargazers"><b>Star the repo</b></a>
  &nbsp;·&nbsp;
  <a href="./CONTRIBUTING.md"><b>Contribute</b></a>
</p>

## Contents

- [Tools](#tools)
- [Why it exists](#why-it-exists)
- [Stack](#stack)
- [Run locally](#run-locally)
- [Deploy your own](#deploy-your-own)
- [Add a tool](#add-a-tool)
- [Project layout](#project-layout)
- [Branching and releases](#branching-and-releases)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## Tools

<table>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/json-formatter"><img src="./.github/assets/og-json-formatter.png" alt="JSON Formatter and Validator"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/jwt-decoder"><img src="./.github/assets/og-jwt-decoder.png" alt="JWT Decoder and Inspector"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/base64"><img src="./.github/assets/og-base64.png" alt="Base64 Encoder and Decoder"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/invoice-generator"><img src="./.github/assets/og-invoice-generator.png" alt="Invoice Generator"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/url-encoder"><img src="./.github/assets/og-url-encoder.png" alt="URL Encoder and Decoder"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/timestamp-converter"><img src="./.github/assets/og-timestamp-converter.png" alt="Unix Timestamp Converter"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/color-converter"><img src="./.github/assets/og-color-converter.png" alt="Color Converter and Contrast Checker"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/case-converter"><img src="./.github/assets/og-case-converter.png" alt="Text Case Converter"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/number-base-converter"><img src="./.github/assets/og-number-base-converter.png" alt="Number Base Converter"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/uuid-generator"><img src="./.github/assets/og-uuid-generator.png" alt="UUID Generator and Inspector"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/cron-explainer"><img src="./.github/assets/og-cron-explainer.png" alt="Cron Expression Explainer"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/csv-formatter"><img src="./.github/assets/og-csv-formatter.png" alt="CSV/TSV Formatter and Validator"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/regex-tester"><img src="./.github/assets/og-regex-tester.png" alt="Regex Tester"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/markdown-preview"><img src="./.github/assets/og-markdown-preview.png" alt="Markdown Live Preview"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/unicode-inspector"><img src="./.github/assets/og-unicode-inspector.png" alt="Unicode &amp; Invisible Character Inspector"></a>
    </td>
    <td width="50%">
      <a href="https://tools.codercops.com/gst-invoice-generator"><img src="./.github/assets/og-gst-invoice-generator.png" alt="GST Invoice Generator"></a>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://tools.codercops.com/text-diff"><img src="./.github/assets/og-text-diff.png" alt="Text Diff Checker"></a>
    </td>
  </tr>
</table>

- **[JSON formatter and validator](https://tools.codercops.com/json-formatter).** Format, minify, validate, collapsible tree view, and JSON to CSV / TypeScript / YAML / XML / query string. Large numbers are preserved losslessly.
- **[JWT decoder and inspector](https://tools.codercops.com/jwt-decoder).** Decode header, payload, and claims; verify HS/RS/PS/ES signatures via WebCrypto; security audit; HS256/384/512 encoder.
- **[Base64 encoder and decoder](https://tools.codercops.com/base64).** Text, images, and files; URL-safe variant; data URIs; magic-byte detection; Base32/58/85 and hashes.
- **[Invoice generator](https://tools.codercops.com/invoice-generator).** Live preview, vector PDF export with Unicode currency support, a reusable sender profile, all saved locally.
- **[URL encoder and decoder](https://tools.codercops.com/url-encoder).** Percent-encode or decode a URL, a query value, or form data, as a component or a full URL, with plus as space, and every query param broken out with duplicates kept in order.
- **[Unix timestamp converter](https://tools.codercops.com/timestamp-converter).** Convert Unix timestamps and dates with automatic unit detection, UTC, local time, ISO 8601, and relative time.
- **[Color converter & contrast checker](https://tools.codercops.com/color-converter).** Convert between HEX, RGB, and HSL with alpha channel support, live swatch, and WCAG AA/AAA contrast ratios for normal and large text.
- **[Text case converter](https://tools.codercops.com/case-converter).** Convert text between camelCase, snake_case, kebab-case, and 7 more naming conventions. Handles acronyms, digits, and multi-line input.
- **[Number base converter](https://tools.codercops.com/number-base-converter).** Convert integers between binary, octal, decimal, hex and any base from 2 to 36, with two's complement for 8, 16, 32 and 64 bits.
- **[UUID Generator & Inspector](https://tools.codercops.com/uuid-generator).** Generate UUID v4 and v7 identifiers locally, create batches, customize formatting, and inspect version, variant, and v7 timestamps.
- **[Cron expression explainer](https://tools.codercops.com/cron-explainer).** Paste a crontab line and get a plain-English description, a field-by-field breakdown and the next run times in UTC or your local time.
- **[CSV/TSV formatter & validator](https://tools.codercops.com/csv-formatter).** Parse, validate, and pretty-print CSV/TSV. Auto-detect delimiters, convert to JSON, TypeScript, YAML, SQL, and fix common formatting issues.
- **[Regex tester](https://tools.codercops.com/regex-tester).** Test a JavaScript regular expression against sample text with highlighted matches, capture groups, named groups and a replace preview.
- **[Markdown live preview](https://tools.codercops.com/markdown-preview).** Write GitHub-flavored Markdown with a sanitized live HTML preview, syntax-highlighted code, stats, and export tools.
- **[Unicode & invisible character inspector](https://tools.codercops.com/unicode-inspector).** Inspect text code points, expose invisible and control characters, view UTF-8 and UTF-16 encodings, and preview NFC/NFD normalization.
- **[GST invoice generator](https://tools.codercops.com/gst-invoice-generator).** GST tax invoices for India: GSTIN check digits, HSN/SAC codes, place of supply, the CGST + SGST, UTGST or IGST split, exports under LUT, reverse charge and the amount in words, as an A4 PDF saved locally.
- **[Text diff checker](https://tools.codercops.com/text-diff).** Compare two texts line by line with word-level changes, ignore whitespace or case, and a unified diff you can copy as a patch.

## Why it exists

CODERCOPS builds production backends and full-stack apps. These are the small utilities we reach for daily, rebuilt so they are genuinely private (nothing is sent anywhere) and pleasant to use. It is open source so you can read exactly what runs, self-host it, or borrow pieces.

## Stack

- Next.js 16 (App Router) and TypeScript
- React 19
- Tailwind CSS with a small CSS-variable design system (light and dark themes)
- WebCrypto for JWT signing and verification
- jsPDF (dynamically imported) for invoice PDFs
- `lossless-json` so JSON number precision is never dropped
- Per-page Open Graph images and schema.org structured data, generated from the tool registry
- Installable PWA via a web manifest, with a nonce-based Content-Security-Policy

## Run locally

```bash
nvm use            # Node 22 (see .nvmrc)
npm install
npm run dev        # http://localhost:3000
```

Scripts:

```bash
npm run build           # production build
npm run start           # serve the production build
npm run lint            # eslint
npm run test            # run the vitest unit tests once, then exit
npm run test:watch      # run tests, then re-run automatically when files change
npm run preview         # build the app and serve the Cloudflare Worker locally
```

Note: Type-checking a fresh clone will fail if `generated/og-fonts.ts` doesn't exist. It gets generated with `npm run dev` and `npm run build` (via the `predev` / `prebuild` scripts), so run either one first.

## Deploy your own

tools.codercops.com runs on Cloudflare Workers through the OpenNext adapter (`wrangler.jsonc`, `open-next.config.ts`), deployed by Workers Builds: build with `npx opennextjs-cloudflare build`, deploy with `npx opennextjs-cloudflare deploy` (`--env dev` for the `toolbelt-dev` develop Worker). The only build variable is `NEXT_PUBLIC_DEPLOY_ENV` (`production`, or `develop`, which makes the site noindex). The GitHub star count is cached in the `toolbelt-cache` R2 bucket. `npm run preview` builds and serves the Worker locally. If you fork it, update the domain in `lib/tools.ts` (`SITE_URL`), `lib/og.tsx:198,212`, `lib/invoice-pdf.ts:315`, `lib/gst-invoice-pdf.ts:360` and `routes` in `wrangler.jsonc` so the sitemap and canonical URLs point at your host, and update `GITHUB_REPO` in `lib/tools.ts` so the star-count link points at your fork.

Verifying site ownership in Google Search Console and Bing Webmaster Tools is optional. Configure `GOOGLE_SITE_VERIFICATION` and/or `BING_SITE_VERIFICATION` as secrets on your Worker rather than plain-text environment variables (plain-text variables are removed on subsequent deploys because `keep_vars` is not enabled in `wrangler.jsonc`, whereas secrets persist across deploys, are available at runtime, and require no rebuild). Run `npx wrangler secret put GOOGLE_SITE_VERIFICATION` and `npx wrangler secret put BING_SITE_VERIFICATION` (pass `--env dev` for the development Worker). Alternatively, add both with type `Secret` under Cloudflare dashboard → Workers & Pages → your Worker → Settings → Variables and Secrets. Each token renders its ownership meta tag (`google-site-verification`, and Bing's `msvalidate.01`) only when its secret is configured, so previews and forks that leave them unset render no verification tags at all.

## Add a tool

The tool set is a single typed registry in [`lib/tools.ts`](lib/tools.ts). The home grid, per-tool metadata, JSON-LD (SoftwareApplication, breadcrumb, FAQ), social share images, hero, FAQ, CTA, sitemap, web manifest, and command palette all derive from it. To add a tool:

1. Add an entry to the `TOOLS` array in `lib/tools.ts`.
2. Create `app/(tools)/<slug>/page.tsx` (metadata plus your client component), its `<Name>Client.tsx`, and an `opengraph-image.tsx` (a few lines that pass the registry entry to the shared renderer).
3. Put pure logic in `lib/` and cover it with a test in `lib/__tests__/`.

## Add a guide

The guides collection is a single typed registry in [`lib/guides.ts`](lib/guides.ts). The guides index, per-guide metadata, JSON-LD (Article, HowTo, BreadcrumbList), social share images, and sitemap all derive from it. To add a guide:

1. Add an entry to the `GUIDES` array in `lib/guides.ts`.
2. Create `app/guides/<slug>/page.tsx` (metadata plus your guide content) and an `opengraph-image.tsx` (a few lines that pass the registry entry to the shared `renderGuideOgImage`).
3. Add a test in `lib/__tests__/guides.test.ts` to ensure metadata, routes, and structured-data invariants hold.

## Project layout

```
app/                 shell (layout, error/not-found boundaries, metadata routes)
app/(tools)/         one route per tool, sharing a layout and ToolPageLayout
app/guides/          guides index and walkthroughs
components/shared/   header, theme, toasts, command palette, reusable UI
lib/                 pure per-tool logic (parsing, crypto, PDF, conversions), unit-tested
lib/guides.ts        the guides registry (single source of truth for guides)
lib/tools.ts         the tool registry (single source of truth)
lib/jsonLd.ts        schema.org builders derived from the registry
lib/og.tsx           the shared Open Graph card renderer
public/fonts/        subset Noto Sans used by the invoice PDF and OG cards (OFL, see OFL.txt)
middleware.ts        per-request CSP nonce
```

## Branching and releases

- `develop` is the default and integration branch; `production` deploys to tools.codercops.com. The `develop` branch deploys to the develop domain (dev.tools.codercops.com, behind Cloudflare Access).
- Work on `feat/*` / `fix/*` / `chore/*` / `docs/*` off `develop`, PR into `develop` and squash-merge.
- Release by merging a `develop` → `production` PR as a merge commit. That tags `vX.Y.Z`, publishes a GitHub Release, smoke-tests production, and fast-forwards `develop`.

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full flow.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) and the [Code of Conduct](./CODE_OF_CONDUCT.md). Questions? Come chat on our [Discord](https://discord.gg/mpGdJyjaRQ). In short: keep logic in `lib/`, add a test, and make sure `npm run lint && npm run test && npm run build` passes. If a tool proves useful, a star helps other developers find it.

## Security

Found a vulnerability? Please report it privately per [SECURITY.md](./SECURITY.md) rather than opening a public issue.

## Maintainers and funding

toolbelt is maintained by CODERCOPS together with contributors who have Triage access. [GOVERNANCE.md](https://github.com/codercops/.github/blob/main/GOVERNANCE.md) lists who they are and how to become one. The project is free and MIT licensed, and CODERCOPS doesn't sell it or a hosted version of it. If it's useful to you, you can [sponsor the maintainers](https://github.com/sponsors/anurag629). The money pays for review time and hosting.

## License

MIT, see [LICENSE](./LICENSE). The bundled Noto Sans font subsets are under the SIL Open Font License 1.1 ([public/fonts/OFL.txt](public/fonts/OFL.txt)).

The tool social cards in [`.github/assets/`](.github/assets) are generated from [`lib/og.tsx`](lib/og.tsx); regenerate them if a tool's name or copy changes.
