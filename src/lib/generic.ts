/**
 * Generic "any bank" conversion: the user skips junk rows at the top/bottom
 * of the export and maps each source column onto a Sure import field.
 * Pure and DOM-free, like the Piraeus parser.
 */

import {
  parseAmount,
  formatDate,
  type Cell,
  type DateFormat,
  type SureRow,
} from './piraeus'

export const SURE_FIELDS = [
  'date',
  'amount',
  'name',
  'currency',
  'category',
  'tags',
  'account',
  'notes',
] as const
export type SureField = (typeof SURE_FIELDS)[number]

/** How day/month/year are ordered in the source file's date column. */
export type DateOrder = 'DMY' | 'MDY' | 'YMD'

export interface GenericConfig {
  skipTop: number
  skipBottom: number
  /** First non-skipped row holds column names, not data. */
  headerRow: boolean
  /** Sure field per source column index; null = skip the column. */
  mapping: (SureField | null)[]
  dateOrder: DateOrder
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const clean = (v: Cell): string =>
  v == null ? '' : String(v).replace(/_x000D_/gi, '\n')

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim()

/** One-line display text for a cell in the mapping preview. */
export function cellPreview(v: Cell): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return collapse(clean(v))
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export function columnCount(grid: Cell[][]): number {
  let n = 0
  for (const row of grid) n = Math.max(n, row?.length ?? 0)
  return n
}

/** Rows that remain after top/bottom skipping and the header row. */
export function bodyRows(grid: Cell[][], cfg: GenericConfig): Cell[][] {
  const end = Math.max(cfg.skipTop, grid.length - cfg.skipBottom)
  let rows = grid.slice(cfg.skipTop, end)
  if (cfg.headerRow) rows = rows.slice(1)
  return rows
}

export function columnLabels(grid: Cell[][], cfg: GenericConfig): string[] {
  const n = columnCount(grid)
  const header = cfg.headerRow ? (grid[cfg.skipTop] ?? []) : []
  return Array.from({ length: n }, (_, i) => {
    const h = cellPreview(header[i])
    return h || `Column ${i + 1}`
  })
}

/* ------------------------------------------------------------------ */
/* date parsing                                                        */
/* ------------------------------------------------------------------ */

function checkDate(y: number, m: number, d: number) {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2200) return null
  return { y, m, d }
}

export function parseGenericDate(
  v: Cell,
  order: DateOrder,
): { y: number; m: number; d: number } | null {
  if (v instanceof Date) {
    return { y: v.getFullYear(), m: v.getMonth() + 1, d: v.getDate() }
  }
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const dt = new Date(Math.round((v - 25569) * 86400 * 1000))
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() }
  }
  const s = collapse(clean(v))
  if (!s) return null
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s)
  if (m) return checkDate(+m[1], +m[2], +m[3])
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(s)
  if (!m) return null
  let year = +m[3]
  if (year < 100) year += 2000
  const [day, month] = order === 'MDY' ? [+m[2], +m[1]] : [+m[1], +m[2]]
  return checkDate(year, month, day)
}

/* ------------------------------------------------------------------ */
/* conversion                                                          */
/* ------------------------------------------------------------------ */

export interface GenericResult {
  rows: SureRow[]
  /** Non-empty rows dropped for lacking a valid date or amount. */
  skipped: number
}

export function convertGeneric(
  grid: Cell[][],
  cfg: GenericConfig,
  opts: { dateFormat: DateFormat; account: string },
): GenericResult {
  const col = (f: SureField) => cfg.mapping.findIndex((x) => x === f)
  const cDate = col('date')
  const cAmount = col('amount')
  const cName = col('name')
  const cCurrency = col('currency')
  const cCategory = col('category')
  const cTags = col('tags')
  const cAccount = col('account')
  const cNotes = col('notes')

  const at = (row: Cell[], i: number): Cell => (i >= 0 ? row[i] : null)
  const text = (row: Cell[], i: number): string =>
    i >= 0 ? collapse(clean(row[i] as Cell)) : ''

  const rows: SureRow[] = []
  let skipped = 0
  if (cDate < 0 || cAmount < 0) return { rows, skipped }

  for (const row of bodyRows(grid, cfg)) {
    const date = parseGenericDate(at(row, cDate), cfg.dateOrder)
    const amount = parseAmount(at(row, cAmount))
    if (!date || amount == null) {
      if (row?.some((c) => cellPreview(c) !== '')) skipped++
      continue
    }
    const notes =
      cNotes >= 0
        ? clean(row[cNotes] as Cell)
            .split(/\r\n|[\r\n]/)
            .map(collapse)
            .filter(Boolean)
            .join(' · ')
        : ''
    rows.push({
      date: formatDate(date, opts.dateFormat),
      amount: amount.toFixed(2),
      name: text(row, cName),
      currency: text(row, cCurrency),
      category: text(row, cCategory),
      tags: text(row, cTags),
      account: cAccount >= 0 ? text(row, cAccount) : opts.account.trim(),
      notes,
    })
  }
  return { rows, skipped }
}

/* ------------------------------------------------------------------ */
/* auto-guess                                                          */
/* ------------------------------------------------------------------ */

const BALANCE_RE = /υπολοιπο|προοδευτικ|balance|saldo|solde/
const HEADER_RES: [SureField, RegExp][] = [
  ['date', /ημ\/?νια|ημερομην|date|datum|fecha|data\b/],
  ['amount', /ποσο|amount|betrag|montant|importe/],
  ['name', /περιγραφ|αιτιολογ|ονομα|name|description|payee|merchant|beneficiar|detail|verwendung/],
  ['currency', /νομισμα|currency|ccy/],
  ['category', /κατηγορ|category/],
  ['notes', /σχολι|αναφορ|note|memo|comment|reference/],
]

/** Best-effort starting config: find a header row or the first data row. */
export function guessConfig(grid: Cell[][]): GenericConfig {
  const n = columnCount(grid)
  const empty: GenericConfig = {
    skipTop: 0,
    skipBottom: 0,
    headerRow: false,
    mapping: Array.from({ length: n }, () => null),
    dateOrder: 'DMY',
  }
  const limit = Math.min(grid.length, 30)

  // Pass 1: a row of recognizable column headers.
  for (let r = 0; r < limit; r++) {
    const cells = (grid[r] ?? []).map((c) => norm(cellPreview(c)))
    const mapping: (SureField | null)[] = Array.from({ length: n }, () => null)
    const used = new Set<SureField>()
    let hits = 0
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]
      if (!cell || BALANCE_RE.test(cell)) continue
      for (const [field, re] of HEADER_RES) {
        if (used.has(field) || !re.test(cell)) continue
        mapping[i] = field
        used.add(field)
        hits++
        break
      }
    }
    if (hits >= 2 && used.has('date')) {
      return { ...empty, skipTop: r, headerRow: true, mapping }
    }
  }

  // Pass 2: the first row that already looks like data.
  for (let r = 0; r < limit; r++) {
    const row = grid[r] ?? []
    const dateCol = row.findIndex((c) => parseGenericDate(c, 'DMY') !== null)
    if (dateCol === -1) continue
    const amountCol = row.findIndex(
      (c, i) =>
        i !== dateCol &&
        parseGenericDate(c, 'DMY') === null &&
        parseAmount(c) !== null,
    )
    if (amountCol === -1) continue
    const mapping: (SureField | null)[] = Array.from({ length: n }, () => null)
    mapping[dateCol] = 'date'
    mapping[amountCol] = 'amount'
    return { ...empty, skipTop: r, mapping }
  }

  return empty
}
