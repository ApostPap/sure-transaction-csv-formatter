# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Greek Piraeus Bank customers who track their finances in Sure (the self-hosted
Maybe Finance fork). Technically comfortable self-hosters. Usage is a quick
ad-hoc task: a statement arrives, they convert it and are out in thirty
seconds, on whatever device is at hand. Confirmed: the tool is public — it must
explain itself to strangers, not just the maintainer.

## Product Purpose

Converts bank statement exports (.xlsx / .xls / .csv) into the exact CSV
schema Sure's transaction import expects
(`date*,amount*,name,currency,category,tags,account,notes`). Piraeus Bank
(winbank) exports are recognised and cleaned automatically; any other bank's
export converts through a manual mode: skip N rows at the top/bottom and map
each source column to a Sure field. Success: a correct, clean CSV downloaded
in under thirty seconds with zero data exposure.

## Positioning

Deep, purpose-built support for the Piraeus export format plus a universal
column mapper for any bank, running 100% client-side — bank data never leaves
the browser. That privacy mechanism is verifiable (static site, no backend,
no third-party requests), not a marketing claim.

## Operating Context

User exports movements from winbank e-banking, drops the file here, optionally
adjusts account name / date format, downloads the CSV, imports it in Sure.
Source data is Greek-language bank records (Greek merchant names, transaction
types, IBAN); UI language is English. Statements are sensitive financial data.

## Capabilities and Constraints

- Parses the winbank layout: metadata rows (IBAN, period), header row,
  transaction rows, footer; handles `_x000D_` line breaks, Greek number
  formats, Windows-1253 CSVs.
- Cleans merchant names (strips reference codes, B/O / ΥΠΕΡ prefixes),
  translates Greek transaction types to English, preserves full detail in
  notes.
- Options: date format (MM/DD/YYYY, DD/MM/YYYY, YYYY-MM-DD), Sure account
  name, keep/drop bank category. Copy or download output.
- Generic "other bank" mode: skip-top/skip-bottom row counts, first-row-is-
  headers toggle, source date order (DMY/MDY/YMD), per-column mapping to Sure
  fields with auto-guessing from recognisable header keywords (Greek and
  English); rows without a valid date+amount are dropped and counted.
- Static Vite + React + TS app deployed on Vercel; SheetJS lazy-loaded; no
  backend, ever — client-side processing is a hard constraint.
- UI must render Greek glyphs well (table content is Greek).

## Brand Commitments

- Binding: the client-side / no-upload privacy guarantee is core identity.
- Name pinned by the user (July 2026): "Sure transaction file formatter".
- The footer and README link to https://apostpapad.com (the maintainer's
  site) — keep these backlinks; they exist for SEO.
- UI is localised: English default, Greek option. Fully monolingual per
  locale (user decision, July 2026): English mode shows no Greek anywhere,
  Greek mode no English — signage caps included.

## Evidence on Hand

- Real winbank export in repo root (`Κινήσεις Λογαριασμών_20260726.xlsx`,
  gitignored — personal data, never publish or embed).
- Target-format sample: `transaction_sample.csv`.
- A fictional demo statement is embedded in the app (`src/lib/demo.ts`).
- No testimonials, user counts, or endorsements exist — never invent them.

## Product Principles

1. Trust is the product: with bank data involved, privacy must be legible and
   provable at a glance, not asserted in fine print.
2. Task speed outranks expression — drop, glance, download. Nothing may slow
   the thirty-second path.
3. The converted data is the hero; the interface frames it.
4. Works anywhere: the quick task happens on any device, any hour.
5. Never fabricate financial facts, in UI or in output.

## Accessibility & Inclusion

Keyboard-operable throughout; respects `prefers-reduced-motion`. No other
product-specific requirement established.
