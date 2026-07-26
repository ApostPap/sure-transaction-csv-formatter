# Sure transaction file formatter

Convert bank statement exports into the CSV format that **Sure** (Maybe
Finance) expects for transaction imports:

```
date*,amount*,name,currency,category,tags,account,notes
```

Everything runs **client-side** — the statement never leaves the browser
(fonts are self-hosted too; the site makes zero third-party requests).

## Features

- Accepts `.xlsx`, `.xls` and `.csv` exports (Greek Windows-1253 CSVs are
  auto-detected and decoded).
- **Piraeus Bank (winbank)** exports are recognised automatically: finds the
  transaction table wherever it sits, reads the IBAN and period, derives
  clean merchant names (strips reference codes and `B/O` / `ΥΠΕΡ` prefixes,
  translates transaction types — ΑΓΟΡΑ ΜΕ ΚΑΡΤΑ → Card purchase, …) and
  keeps the full original description in `notes`.
- **Any other bank** via the column-mapping mode: skip N rows at the top and
  bottom, mark the header row, pick the source date order (day/month/year
  first), and match each column to a Sure field. Header names are
  auto-guessed (Greek + English keywords); rows without a valid date and
  amount are dropped and counted.
- Options: output date format (`MM/DD/YYYY`, `DD/MM/YYYY`, `YYYY-MM-DD`),
  Sure account name, keep/drop the bank category (Piraeus).
- Preview table, running totals, download or copy the CSV.

## Development

```bash
npm install
npm run dev        # local dev server
npm run build      # production build → dist/
npm run smoke -- "path/to/Κινήσεις Λογαριασμών.xlsx"   # test the parser on a real export
```

## Deploying to Vercel

```bash
npm i -g vercel
vercel             # first run: accept defaults (framework: Vite, output: dist)
vercel --prod
```

Or push the repo to GitHub and import it in the Vercel dashboard — the Vite
preset is detected automatically, no configuration needed.

## Credits

Built by [Apostolos — apostpapad.com](https://apostpapad.com).
