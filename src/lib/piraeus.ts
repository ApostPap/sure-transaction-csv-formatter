/**
 * Parsing of Piraeus Bank (winbank) "Κινήσεις Λογαριασμών" exports and
 * conversion into the Sure / Maybe Finance transaction-import CSV shape:
 *   date*,amount*,name,currency,category,tags,account,notes
 *
 * Everything here is pure and DOM-free so it can run in the browser
 * and in node smoke tests alike.
 */

export type Cell = string | number | boolean | Date | null | undefined

export interface StatementRow {
  category: string
  description: string
  date: { y: number; m: number; d: number }
  commentLines: string[]
  amount: number
  currency: string
  balance: number | null
}

export interface Statement {
  iban: string | null
  periodFrom: string | null
  periodTo: string | null
  rows: StatementRow[]
}

export type DateFormat = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD'

export interface ConvertOptions {
  dateFormat: DateFormat
  account: string
  includeCategory: boolean
}

export interface SureRow {
  date: string
  amount: string
  name: string
  currency: string
  category: string
  tags: string
  account: string
  notes: string
}

/* ------------------------------------------------------------------ */
/* small text helpers                                                  */
/* ------------------------------------------------------------------ */

/** Uppercase, strip Greek accents/diacritics, collapse whitespace. */
function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
}

function cellText(v: Cell): string {
  if (v == null) return ''
  if (v instanceof Date) return v.toISOString()
  // Excel escapes carriage returns as the literal text "_x000D_"
  return String(v).replace(/_x000D_/gi, '\n')
}

function splitLines(s: string): string[] {
  return s
    .split(/\r\n|[\r\n]/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

const DATE_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/

function parseDateCell(v: Cell): { y: number; m: number; d: number } | null {
  if (v instanceof Date) {
    return { y: v.getFullYear(), m: v.getMonth() + 1, d: v.getDate() }
  }
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    // Excel serial date (days since 1899-12-30)
    const ms = Math.round((v - 25569) * 86400 * 1000)
    const dt = new Date(ms)
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() }
  }
  const m = DATE_RE.exec(cellText(v).trim())
  if (!m) return null
  const day = Number(m[1])
  const month = Number(m[2])
  const year = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { y: year, m: month, d: day }
}

/** Parse "1.234,56", "1,234.56", "-666.98", "−1 234,56 €" … */
export function parseAmount(v: Cell): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (v == null) return null
  let s = String(v)
    .replace(/−/g, '-') // real minus sign
    .replace(/[€ \s]/g, '')
    .trim()
  if (!s || !/\d/.test(s)) return null
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.')
    else s = s.replace(/,/g, '')
  } else if (lastComma > -1) {
    s = s.replace(/\./g, '').replace(',', '.')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/* ------------------------------------------------------------------ */
/* statement parsing                                                   */
/* ------------------------------------------------------------------ */

interface ColumnMap {
  category: number
  description: number
  date: number
  comments: number
  amount: number
  currency: number
  balance: number
}

function findHeader(grid: Cell[][]): { rowIndex: number; cols: ColumnMap } | null {
  for (let r = 0; r < Math.min(grid.length, 30); r++) {
    const row = grid[r] ?? []
    const cells = row.map((c) => norm(cellText(c)))
    const dateIdx = cells.findIndex((c) => /ΗΜ\/?ΝΙΑ|ΗΜΕΡΟΜΗΝΙΑ ΣΥΝΑΛΛΑΓΗΣ/.test(c))
    const amountIdx = cells.findIndex((c) => c === 'ΠΟΣΟ' || c.startsWith('ΠΟΣΟ '))
    if (dateIdx === -1 || amountIdx === -1) continue
    const find = (re: RegExp, from = 0) =>
      cells.findIndex((c, i) => i >= from && re.test(c))
    return {
      rowIndex: r,
      cols: {
        category: find(/ΚΑΤΗΓΟΡ/),
        description: find(/ΠΕΡΙΓΡΑΦ/),
        date: dateIdx,
        comments: find(/ΣΧΟΛΙΑ|ΑΝΑΦΟΡ/),
        amount: amountIdx,
        currency: find(/ΝΟΜΙΣΜΑ/, amountIdx + 1),
        balance: find(/ΥΠΟΛΟΙΠΟ|ΠΡΟΟΔΕΥΤΙΚ/),
      },
    }
  }
  return null
}

const IBAN_RE = /GR\d{2}(?:\s?\d){23}/

export function parseStatement(grid: Cell[][]): Statement {
  const header = findHeader(grid)
  if (!header) {
    throw new Error(
      'Could not find the transactions table. Expected a Piraeus Bank "Κινήσεις Λογαριασμών" export with columns like «Ημ/νία Συναλλαγής» and «Ποσό».',
    )
  }
  const { rowIndex, cols } = header

  let iban: string | null = null
  let periodFrom: string | null = null
  let periodTo: string | null = null
  for (let r = 0; r < rowIndex; r++) {
    for (const c of grid[r] ?? []) {
      const t = cellText(c)
      if (!t) continue
      if (!iban) {
        const m = IBAN_RE.exec(t.replace(/\s+/g, ' '))
        if (m) iban = m[0].replace(/\s/g, '')
      }
      const p = /(\d{2}\/\d{2}\/\d{4})\s*-\s*(\d{2}\/\d{2}\/\d{4})/.exec(t)
      if (p) {
        periodFrom = p[1]
        periodTo = p[2]
      }
    }
  }

  const at = (row: Cell[], i: number): Cell => (i >= 0 ? row[i] : null)
  const rows: StatementRow[] = []
  for (let r = rowIndex + 1; r < grid.length; r++) {
    const row = grid[r] ?? []
    const date = parseDateCell(at(row, cols.date))
    const amount = parseAmount(at(row, cols.amount))
    if (!date || amount == null) continue // metadata, blanks, footer
    rows.push({
      category: cellText(at(row, cols.category)).trim(),
      description: cellText(at(row, cols.description)).replace(/\s+/g, ' ').trim(),
      date,
      commentLines: splitLines(cellText(at(row, cols.comments))),
      amount,
      currency: cellText(at(row, cols.currency)).trim() || 'EUR',
      balance: parseAmount(at(row, cols.balance)),
    })
  }

  if (rows.length === 0) {
    throw new Error('Found the transactions table, but no transaction rows in it.')
  }
  return { iban, periodFrom, periodTo, rows }
}

/* ------------------------------------------------------------------ */
/* name derivation                                                     */
/* ------------------------------------------------------------------ */

const DESC_EN: Record<string, string> = {
  'ΑΓΟΡΑ ΜΕ ΚΑΡΤΑ': 'Card purchase',
  'ΕΞΟΦΛΗΣΗ ΛΟΓΑΡΙΑΣΜΟΥ': 'Bill payment',
  'ΜΕΤΑΦΟΡΑ ΣΕ ΛΟΓΑΡΙΑΣΜΟ': 'Transfer to account',
  'ΜΕΤΑΦΟΡΑ ΑΠΟ ΛΟΓΑΡΙΑΣΜΟ': 'Transfer from account',
  'ΕΙΣΕΡΧΟΜΕΝΟ ΕΜΒΑΣΜΑ': 'Incoming transfer',
  'ΕΞΕΡΧΟΜΕΝΟ ΕΜΒΑΣΜΑ': 'Outgoing transfer',
  'ΠΡΟΜΗΘΕΙΑ ΕΜΒΑΣΜΑΤΟΣ': 'Transfer fee',
  ΠΡΟΜΗΘΕΙΑ: 'Bank fee',
  'ΠΡΟΜΗΘ.ΜΕΤΑΤΡ.ΣΥΝ/ΤΟΣ': 'FX conversion fee',
  'ΑΝΤΙΛΟΓΙΣΜΟΣ ΧΡΕΩΣΗΣ': 'Charge reversal',
  ΑΝΑΛΗΨΗ: 'Cash withdrawal',
  'ΑΝΑΛΗΨΗ ΑΤΜ': 'ATM withdrawal',
  'ΑΝΑΛΗΨΗ ΜΕΤΡΗΤΩΝ': 'Cash withdrawal',
  ΚΑΤΑΘΕΣΗ: 'Deposit',
  'ΚΑΤΑΘΕΣΗ ΜΕΤΡΗΤΩΝ': 'Cash deposit',
  ΤΟΚΟΙ: 'Interest',
  'ΠΙΣΤΩΣΗ ΤΟΚΩΝ': 'Interest credit',
  'ΠΑΓΙΑ ΕΝΤΟΛΗ': 'Standing order',
  'ΠΛΗΡΩΜΗ ΚΑΡΤΑΣ': 'Card payment',
}

function translateDescription(desc: string): string {
  const key = norm(desc)
  if (DESC_EN[key]) return DESC_EN[key]
  // Fallback: title-case the Greek description so it doesn't shout.
  return desc
    .toLocaleLowerCase('el')
    .replace(/(^|\s)\p{L}/gu, (ch) => ch.toLocaleUpperCase('el'))
    .trim()
}

/** Token that looks like a bank reference code rather than a word. */
function isRefToken(t: string): boolean {
  if (/^[\d.,]+$/.test(t)) return true
  if (/^[/\-·|:]+$/.test(t)) return true // stray separators
  const digits = (t.match(/\d/g) ?? []).length
  return digits >= 1 && t.length >= 5 && /^[A-Z0-9/\-.]+$/i.test(t)
}

/** True when a string carries no real words (only codes / punctuation). */
function isRefLike(s: string): boolean {
  const letters = s.replace(/[^A-Za-zͰ-Ͽἀ-῿]/g, '')
  if (letters.length < 3) return true
  const alnum = s.replace(/[^0-9A-Za-zͰ-Ͽἀ-῿]/g, '')
  const digits = (alnum.match(/\d/g) ?? []).length
  return digits / alnum.length > 0.5
}

/** "RYANAIR" → "Ryanair" for Latin all-caps words; Greek left untouched. */
function smartCase(s: string): string {
  return s
    .split(' ')
    .map((w) => {
      const core = w.replace(/[^A-Za-z]/g, '')
      if (core.length > 3 && core === core.toUpperCase()) {
        return w.charAt(0) + w.slice(1).toLowerCase()
      }
      return w
    })
    .join(' ')
}

export function deriveName(row: StatementRow): string {
  const first = row.commentLines[0] ?? ''
  let candidate = first
    .replace(/^B\/?O\b[\s:.]*/i, '') // "B/O <sender>" on incoming transfers
    .replace(/^ΥΠΕΡ[\s:]+/iu, '') // "ΥΠΕΡ <beneficiary>" on outgoing
    .replace(/^\/\s*/, '')
    .trim()
  const tokens = candidate.split(/\s+/).filter(Boolean)
  while (tokens.length > 1 && isRefToken(tokens[tokens.length - 1])) tokens.pop()
  if (tokens.length === 1 && isRefToken(tokens[0])) tokens.length = 0
  candidate = tokens.join(' ')
  if (candidate && !isRefLike(candidate)) return smartCase(candidate)
  return translateDescription(row.description)
}

/* ------------------------------------------------------------------ */
/* conversion to Sure rows                                             */
/* ------------------------------------------------------------------ */

const pad2 = (n: number) => String(n).padStart(2, '0')

export function formatDate(d: { y: number; m: number; d: number }, fmt: DateFormat): string {
  switch (fmt) {
    case 'MM/DD/YYYY':
      return `${pad2(d.m)}/${pad2(d.d)}/${d.y}`
    case 'DD/MM/YYYY':
      return `${pad2(d.d)}/${pad2(d.m)}/${d.y}`
    case 'YYYY-MM-DD':
      return `${d.y}-${pad2(d.m)}-${pad2(d.d)}`
  }
}

export function toSureRows(stmt: Statement, opts: ConvertOptions): SureRow[] {
  return stmt.rows.map((row) => {
    const notes = [row.description, ...row.commentLines]
      .filter(Boolean)
      .join(' · ')
    return {
      date: formatDate(row.date, opts.dateFormat),
      amount: row.amount.toFixed(2),
      name: deriveName(row),
      currency: row.currency,
      category: opts.includeCategory ? row.category : '',
      tags: '',
      account: opts.account.trim(),
      notes,
    }
  })
}
