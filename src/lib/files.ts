import type { Cell } from './piraeus'

/** Serialize Sure rows to the import CSV. */
import type { SureRow } from './piraeus'

export const SURE_HEADER = 'date*,amount*,name,currency,category,tags,account,notes'

export function toCsv(rows: SureRow[]): string {
  const esc = (s: string) =>
    /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  const lines = rows.map((r) =>
    [r.date, r.amount, r.name, r.currency, r.category, r.tags, r.account, r.notes]
      .map(esc)
      .join(','),
  )
  return [SURE_HEADER, ...lines].join('\n') + '\n'
}

/* ------------------------------------------------------------------ */
/* reading uploaded files into a raw grid of cells                     */
/* ------------------------------------------------------------------ */

/** Quote-aware CSV/TSV parser with delimiter sniffing (`,` `;` `\t`). */
export function parseDelimited(text: string): string[][] {
  const body = text.replace(/^﻿/, '')
  const delim = sniffDelimiter(body)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (inQuotes) {
      if (ch === '"') {
        if (body[i + 1] === '"') {
          field += '"'
          i++
        } else inQuotes = false
      } else field += ch
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === delim) {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && body[i + 1] === '\n') i++
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function sniffDelimiter(text: string): string {
  const sample = text.slice(0, 4000)
  let best = ','
  let bestCount = -1
  for (const d of [';', ',', '\t']) {
    let count = 0
    let inQuotes = false
    for (const ch of sample) {
      if (ch === '"') inQuotes = !inQuotes
      else if (!inQuotes && ch === d) count++
    }
    if (count > bestCount) {
      bestCount = count
      best = d
    }
  }
  return best
}

/** Decode CSV bytes: UTF-8 first, Windows-1253 (Greek) fallback. */
export function decodeCsvBytes(buf: ArrayBuffer): string {
  const utf8 = new TextDecoder('utf-8').decode(buf)
  const bad = (utf8.match(/�/g) ?? []).length
  if (bad === 0) return utf8
  try {
    return new TextDecoder('windows-1253').decode(buf)
  } catch {
    return utf8
  }
}

/** Read an uploaded File (.xlsx / .xls / .csv / .txt) into a cell grid. */
export async function fileToGrid(file: File): Promise<Cell[][]> {
  const buf = await file.arrayBuffer()
  if (/\.(csv|txt)$/i.test(file.name)) {
    return parseDelimited(decodeCsvBytes(buf))
  }
  const XLSX = await import('xlsx')
  const wb = XLSX.read(buf, { type: 'array' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) throw new Error('The workbook has no sheets.')
  const ws = wb.Sheets[sheetName]
  return XLSX.utils.sheet_to_json<Cell[]>(ws, {
    header: 1,
    raw: true,
    defval: null,
  })
}

export function downloadCsv(csv: string, fileName: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
