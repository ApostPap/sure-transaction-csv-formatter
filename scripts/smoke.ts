/* Sanity-check the parser against a real winbank export.
   Usage: npm run smoke -- "path/to/Κινήσεις Λογαριασμών.xlsx" */
import { readFileSync } from 'node:fs'
import * as XLSX from 'xlsx'
import { parseStatement, toSureRows, type Cell } from '../src/lib/piraeus'
import { toCsv } from '../src/lib/files'

const path = process.argv[2]
if (!path) {
  console.error('usage: npm run smoke -- <file.xlsx>')
  process.exit(1)
}

const wb = XLSX.read(readFileSync(path), { type: 'buffer' })
const ws = wb.Sheets[wb.SheetNames[0]]
const grid = XLSX.utils.sheet_to_json<Cell[]>(ws, { header: 1, raw: true, defval: null })

const stmt = parseStatement(grid)
console.log('iban    :', stmt.iban)
console.log('period  :', stmt.periodFrom, '→', stmt.periodTo)
console.log('rows    :', stmt.rows.length)

const sure = toSureRows(stmt, {
  dateFormat: 'MM/DD/YYYY',
  account: 'Piraeus Test',
  includeCategory: true,
})

const csv = toCsv(sure)
console.log('csv len :', csv.length, 'lines:', csv.trim().split('\n').length)
console.log('--- first 8 rows (date | amount | name) ---')
for (const r of sure.slice(0, 8)) {
  console.log(`${r.date} | ${r.amount.padStart(9)} | ${r.name}`)
}
console.log('--- name histogram (top 12) ---')
const freq = new Map<string, number>()
for (const r of sure) freq.set(r.name, (freq.get(r.name) ?? 0) + 1)
for (const [name, n] of [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) {
  console.log(String(n).padStart(4), name)
}
