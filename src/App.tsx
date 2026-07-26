/*
DIRECTION CONTRACT — "Athens Wayfinding" (seed 03182913, assigned #7)

THESIS: A bank-file converter as an Athens Metro station — civic signage a
Greek reads in three seconds. Refuses the category default: dark dev-tool
SaaS with a neon accent.

OWN-WORLD: Light concourse ground; deep sign-blue panels carry identity;
safety-yellow platform-edge bands; exit-green for the one action that ends
the journey; bilingual Greek/English signage caps in Fira Sans Condensed;
Fira Mono for figures. With content removed, it still reads as transit
signage.

STORY: Visitor arrives with a bank export, sees the route (Export →
Convert → Import), trusts the official no-upload notice, drops the file,
leaves through the green ΕΞΟΔΟΣ with a Sure-ready CSV. Piraeus files are
recognized automatically; any other bank maps its columns in the
ΑΝΤΙΣΤΟΙΧΙΣΗ panel. UI prose is localised (EN default, EL); the bilingual
signage pairs stay bilingual in both locales, like real Athens signs.

FIRST VIEWPORT: Signage band with roundel + privacy notice; route diagram
with "you are here"; headline; the platform dropzone with yellow edge.

FORM: Own grounded direction #7 of 7 (Athens Metro wayfinding program); no
staging dealt for own-list builds; marker-advance is the one authored motion.
*/

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  parseStatement,
  toSureRows,
  type Cell,
  type DateFormat,
  type Statement,
} from './lib/piraeus'
import {
  SURE_FIELDS,
  bodyRows,
  cellPreview,
  columnCount,
  columnLabels,
  convertGeneric,
  guessConfig,
  type DateOrder,
  type GenericConfig,
  type SureField,
} from './lib/generic'
import { downloadCsv, fileToGrid, toCsv } from './lib/files'
import { DEMO_GRID } from './lib/demo'
import { STRINGS, initialLang, type Lang } from './i18n'

type Bank = 'piraeus' | 'other'

interface Loaded {
  grid: Cell[][]
  fileName: string
}

const DATE_FORMATS: DateFormat[] = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']

const eur = new Intl.NumberFormat('en-IE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function defaultAccountName(iban: string | null): string {
  return iban ? `Piraeus ${iban.slice(-4)}` : 'Piraeus Bank'
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [file, setFile] = useState<Loaded | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [bank, setBank] = useState<Bank>('piraeus')
  const [stmt, setStmt] = useState<Statement | null>(null)
  const [piraeusError, setPiraeusError] = useState<string | null>(null)
  const [cfg, setCfg] = useState<GenericConfig | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [account, setAccount] = useState('')
  const [dateFormat, setDateFormat] = useState<DateFormat>('MM/DD/YYYY')
  const [includeCategory, setIncludeCategory] = useState(true)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const t = STRINGS[lang]

  useEffect(() => {
    try {
      localStorage.setItem('lang', lang)
    } catch {
      /* storage unavailable */
    }
    document.documentElement.lang = lang
  }, [lang])

  const acceptGrid = useCallback((grid: Cell[][], fileName: string) => {
    setReadError(null)
    setFile({ grid, fileName })
    setCfg(guessConfig(grid))
    try {
      const s = parseStatement(grid)
      setStmt(s)
      setPiraeusError(null)
      setBank('piraeus')
      setAccount((prev) => prev || defaultAccountName(s.iban))
    } catch (err) {
      setStmt(null)
      setPiraeusError(err instanceof Error ? err.message : String(err))
      setBank('other')
    }
  }, [])

  const handleFile = useCallback(
    async (f: File) => {
      try {
        acceptGrid(await fileToGrid(f), f.name)
      } catch (err) {
        setReadError(err instanceof Error ? err.message : String(err))
      }
    },
    [acceptGrid],
  )

  const reset = useCallback(() => {
    setFile(null)
    setStmt(null)
    setPiraeusError(null)
    setCfg(null)
    setReadError(null)
    if (inputRef.current) inputRef.current.value = ''
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const f = e.dataTransfer.files?.[0]
      if (f) void handleFile(f)
    },
    [handleFile],
  )

  const updateCfg = useCallback((patch: Partial<GenericConfig>) => {
    setCfg((prev) => (prev ? { ...prev, ...patch } : prev))
  }, [])

  const setMapping = useCallback(
    (colIndex: number, field: SureField | null) => {
      setCfg((prev) => {
        if (!prev || !file) return prev
        const n = columnCount(file.grid)
        const mapping = Array.from({ length: n }, (_, i) =>
          i === colIndex ? field : (prev.mapping[i] ?? null),
        )
        return { ...prev, mapping }
      })
    },
    [file],
  )

  const mappingValid =
    bank === 'other' &&
    !!cfg &&
    cfg.mapping.includes('date') &&
    cfg.mapping.includes('amount')

  const accountColumnMapped =
    bank === 'other' && !!cfg && cfg.mapping.includes('account')

  const result = useMemo(() => {
    if (!file) return { rows: [], skipped: 0 }
    if (bank === 'piraeus') {
      return {
        rows: stmt
          ? toSureRows(stmt, { dateFormat, account, includeCategory })
          : [],
        skipped: 0,
      }
    }
    if (!cfg) return { rows: [], skipped: 0 }
    return convertGeneric(file.grid, cfg, { dateFormat, account })
  }, [file, bank, stmt, cfg, dateFormat, account, includeCategory])

  const sureRows = result.rows

  const totals = useMemo(() => {
    let credit = 0
    let debit = 0
    for (const r of sureRows) {
      const n = Number(r.amount)
      if (n >= 0) credit += n
      else debit += n
    }
    return { credit, debit, net: credit + debit }
  }, [sureRows])

  const download = useCallback(() => {
    const tag =
      bank === 'piraeus' && stmt?.periodTo
        ? stmt.periodTo.split('/').reverse().join('')
        : 'statement'
    downloadCsv(toCsv(sureRows), `sure-import_${tag}.csv`)
  }, [bank, stmt, sureRows])

  const copy = useCallback(async () => {
    await navigator.clipboard.writeText(toCsv(sureRows))
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }, [sureRows])

  const ready = sureRows.length > 0
  const previewRows = useMemo(
    () => (file && cfg ? bodyRows(file.grid, cfg).slice(0, 6) : []),
    [file, cfg],
  )
  const rawLabels = useMemo(
    () => (file && cfg ? columnLabels(file.grid, cfg) : []),
    [file, cfg],
  )
  const labels = useMemo(
    () =>
      rawLabels.map((label, i) =>
        label === `Column ${i + 1}` ? `${t.columnFallback} ${i + 1}` : label,
      ),
    [rawLabels, t],
  )

  return (
    <>
      {/* ── signage band ─────────────────────────────────────── */}
      <header className="band">
        <div className="band-inner">
          <div className="brand">
            <span className="roundel" aria-hidden="true">
              S
            </span>
            <span className="wordmark">
              <span className="wordmark-el">ΜΟΡΦΟΠΟΙΗΤΗΣ ΣΥΝΑΛΛΑΓΩΝ</span>
              <span className="wordmark-en">{t.appName}</span>
            </span>
          </div>
          <div className="band-right">
            <div className="lang" role="group" aria-label={t.langAria}>
              <button
                className={`lang-btn${lang === 'en' ? ' on' : ''}`}
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
              >
                EN
              </button>
              <button
                className={`lang-btn${lang === 'el' ? ' on' : ''}`}
                onClick={() => setLang('el')}
                aria-pressed={lang === 'el'}
              >
                ΕΛ
              </button>
            </div>
            <div className="notice" role="note" aria-label={t.privacyAria}>
              <LockPicto />
              <span className="notice-text">
                <span className="notice-el">ΧΩΡΙΣ ΑΠΟΣΤΟΛΗ ΔΕΔΟΜΕΝΩΝ</span>
                <span className="notice-en">{t.notice}</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="page">
        {/* ── route diagram ──────────────────────────────────── */}
        <nav className="route" aria-label={t.howAria}>
          <div className="route-line" aria-hidden="true" />
          <ol className="route-stations">
            <li className="station">
              <span className="station-dot" aria-hidden="true" />
              <span className="station-el">ΕΞΑΓΩΓΗ</span>
              <span className="station-en">{t.stationExport}</span>
              <span className="station-cap">{t.stationExportCap}</span>
            </li>
            <li className={`station${ready ? '' : ' here'}`}>
              <span className="station-dot" aria-hidden="true" />
              <span className="station-el">ΜΕΤΑΤΡΟΠΗ</span>
              <span className="station-en">{t.stationConvert}</span>
              <span className="station-cap">{t.stationConvertCap}</span>
              {!ready && <HereMarker label={t.hereMarker} />}
            </li>
            <li className={`station${ready ? ' here' : ''}`}>
              <span className="station-dot" aria-hidden="true" />
              <span className="station-el">ΕΙΣΑΓΩΓΗ</span>
              <span className="station-en">{t.stationImport}</span>
              <span className="station-cap">{t.stationImportCap}</span>
              {ready && <HereMarker label={t.hereMarker} />}
            </li>
          </ol>
        </nav>

        {/* ── headline ───────────────────────────────────────── */}
        {!file && (
          <section className="lede">
            <h1>{t.heroTitle}</h1>
            <p>{t.heroBody}</p>
          </section>
        )}

        {/* ── platform / dropzone ────────────────────────────── */}
        {!file ? (
          <>
            <div
              className={`platform${dragOver ? ' over' : ''}`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  inputRef.current?.click()
                }
              }}
              aria-label={t.uploadAria}
            >
              <span className="picto-square" aria-hidden="true">
                <ArrowDownPicto />
              </span>
              <p className="platform-el">ΑΠΟΘΕΣΗ ΑΡΧΕΙΟΥ</p>
              <p className="platform-en">{t.dropMain}</p>
              <p className="platform-cap">{t.dropCap}</p>
              <span className="platform-edge" aria-hidden="true" />
            </div>
            <p className="demo-line">
              {t.demoAsk}{' '}
              <button
                className="linklike"
                onClick={() => acceptGrid(DEMO_GRID, 'sample-statement.xlsx')}
              >
                {t.demoLink}
              </button>
            </p>
          </>
        ) : (
          <div className="filebar">
            <span className="filebar-name">
              <DocPicto />
              <span className="filebar-file">{file.fileName}</span>
              {ready && (
                <span className="filebar-count">
                  {sureRows.length} {t.transactions}
                </span>
              )}
            </span>
            <div className="filebar-actions">
              <label className="bank-field">
                <span className="field-label">
                  ΤΡΑΠΕΖΑ <i>{lang === 'en' ? t.bankLabel : ''}</i>
                </span>
                <select
                  className="select"
                  value={bank}
                  onChange={(e) => setBank(e.target.value as Bank)}
                >
                  <option value="piraeus">{t.bankPiraeus}</option>
                  <option value="other">{t.bankOther}</option>
                </select>
              </label>
              <button className="btn-secondary" onClick={reset}>
                {t.replaceFile}
              </button>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.txt"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleFile(f)
          }}
        />

        {/* ── service notices ────────────────────────────────── */}
        {readError && (
          <div className="service-notice" role="alert">
            <p className="service-head">
              <span className="service-el">ΔΙΑΚΟΠΗ</span> {t.errReadHead}
            </p>
            <div className="service-body">
              <p>{readError}</p>
              <p>{t.errReadBody}</p>
            </div>
          </div>
        )}

        {file && bank === 'piraeus' && piraeusError && (
          <div className="service-notice" role="alert">
            <p className="service-head">
              <span className="service-el">ΔΙΑΚΟΠΗ</span> {t.errPiraeusHead}
            </p>
            <div className="service-body">
              <p>{piraeusError}</p>
              <p>{t.errPiraeusBody}</p>
            </div>
          </div>
        )}

        {/* ── column mapping (other banks) ───────────────────── */}
        {file && bank === 'other' && cfg && (
          <section className="mapping" aria-label={t.mappingAria}>
            <p className="panel-head">
              <span className="panel-head-el">ΑΝΤΙΣΤΟΙΧΙΣΗ</span> {t.mapHead}
            </p>

            <div className="map-controls">
              <label className="field">
                <span className="field-label">{t.skipTop}</span>
                <input
                  className="num-input"
                  type="number"
                  min={0}
                  max={999}
                  value={cfg.skipTop}
                  onChange={(e) =>
                    updateCfg({
                      skipTop: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </label>
              <label className="field">
                <span className="field-label">{t.skipBottom}</span>
                <input
                  className="num-input"
                  type="number"
                  min={0}
                  max={999}
                  value={cfg.skipBottom}
                  onChange={(e) =>
                    updateCfg({
                      skipBottom: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </label>
              <label className="field check map-check">
                <input
                  type="checkbox"
                  checked={cfg.headerRow}
                  onChange={(e) => updateCfg({ headerRow: e.target.checked })}
                />
                <span>{t.headerRow}</span>
              </label>
              <label className="field">
                <span className="field-label">{t.datesInFile}</span>
                <select
                  className="select"
                  value={cfg.dateOrder}
                  onChange={(e) =>
                    updateCfg({ dateOrder: e.target.value as DateOrder })
                  }
                >
                  <option value="DMY">{t.dayFirst}</option>
                  <option value="MDY">{t.monthFirst}</option>
                  <option value="YMD">{t.yearFirst}</option>
                </select>
              </label>
            </div>

            <div className="map-scroll">
              <table className="map-table">
                <thead>
                  <tr>
                    {labels.map((label, i) => {
                      const value = cfg.mapping[i] ?? ''
                      return (
                        <th key={i} className={value ? 'mapped' : ''}>
                          <span className="map-col-label" title={label}>
                            {label}
                          </span>
                          <select
                            className={`select map-select${value ? ' on' : ''}`}
                            value={value}
                            aria-label={`${t.sureFieldFor} ${label}`}
                            onChange={(e) =>
                              setMapping(
                                i,
                                (e.target.value || null) as SureField | null,
                              )
                            }
                          >
                            <option value="">{t.skipColumn}</option>
                            {SURE_FIELDS.map((f) => (
                              <option
                                key={f}
                                value={f}
                                disabled={
                                  cfg.mapping.includes(f) &&
                                  cfg.mapping[i] !== f
                                }
                              >
                                {f === 'date' || f === 'amount' ? `${f} *` : f}
                              </option>
                            ))}
                          </select>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, r) => (
                    <tr key={r}>
                      {labels.map((_, i) => (
                        <td
                          key={i}
                          className={cfg.mapping[i] ? 'mapped' : ''}
                          title={cellPreview(row[i])}
                        >
                          {cellPreview(row[i]) || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {previewRows.length === 0 && (
                    <tr>
                      <td colSpan={Math.max(labels.length, 1)}>
                        {t.noPreview}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {!mappingValid && (
              <p className="caution">
                <span className="caution-el">ΠΡΟΣΟΧΗ</span> {t.cautionMap}
              </p>
            )}
          </section>
        )}

        {/* ── results ────────────────────────────────────────── */}
        {file && ready && (
          <div className="results">
            <section className="summary" aria-label={t.summaryAria}>
              {bank === 'piraeus' && stmt && (
                <>
                  <div className="sum-cell">
                    <span className="sum-label">
                      ΛΟΓΑΡΙΑΣΜΟΣ <i>Account</i>
                    </span>
                    <span className="sum-value mono">
                      {stmt.iban
                        ? `${stmt.iban.slice(0, 4)} ···· ${stmt.iban.slice(-4)}`
                        : '—'}
                    </span>
                  </div>
                  <div className="sum-cell">
                    <span className="sum-label">
                      ΠΕΡΙΟΔΟΣ <i>Period</i>
                    </span>
                    <span className="sum-value mono">
                      {stmt.periodFrom && stmt.periodTo
                        ? `${stmt.periodFrom} – ${stmt.periodTo}`
                        : '—'}
                    </span>
                  </div>
                </>
              )}
              <div className="sum-cell">
                <span className="sum-label">
                  ΚΙΝΗΣΕΙΣ <i>Entries</i>
                </span>
                <span className="sum-value mono">{sureRows.length}</span>
              </div>
              {result.skipped > 0 && (
                <div className="sum-cell">
                  <span className="sum-label">
                    ΕΚΤΟΣ <i>Skipped</i>
                  </span>
                  <span className="sum-value mono">{result.skipped}</span>
                </div>
              )}
              <div className="sum-cell">
                <span className="sum-label">
                  ΠΙΣΤΩΣΕΙΣ <i>In</i>
                </span>
                <span className="sum-value mono sum-pos">
                  +{eur.format(totals.credit)}
                </span>
              </div>
              <div className="sum-cell">
                <span className="sum-label">
                  ΧΡΕΩΣΕΙΣ <i>Out</i>
                </span>
                <span className="sum-value mono sum-neg">
                  {eur.format(totals.debit)}
                </span>
              </div>
              <div className="sum-cell">
                <span className="sum-label">
                  ΥΠΟΛΟΙΠΟ <i>Net</i>
                </span>
                <span
                  className={`sum-value mono ${
                    totals.net < 0 ? 'sum-neg' : 'sum-pos'
                  }`}
                >
                  {totals.net >= 0 ? '+' : ''}
                  {eur.format(totals.net)}
                </span>
              </div>
            </section>

            <section className="controls">
              <label className="field">
                <span className="field-label">{t.accountLabel}</span>
                <input
                  className="text-input"
                  value={accountColumnMapped ? '' : account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder={
                    accountColumnMapped
                      ? t.accountFromColumn
                      : t.accountPlaceholder
                  }
                  disabled={accountColumnMapped}
                  spellCheck={false}
                />
              </label>

              <div className="field">
                <span className="field-label">{t.dateFormatLabel}</span>
                <div className="seg" role="group" aria-label={t.dateFormatLabel}>
                  {DATE_FORMATS.map((f) => (
                    <button
                      key={f}
                      className={`seg-btn mono${f === dateFormat ? ' on' : ''}`}
                      onClick={() => setDateFormat(f)}
                      aria-pressed={f === dateFormat}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {bank === 'piraeus' && (
                <label className="field check">
                  <input
                    type="checkbox"
                    checked={includeCategory}
                    onChange={(e) => setIncludeCategory(e.target.checked)}
                  />
                  <span>{t.keepCategory}</span>
                </label>
              )}

              <div className="actions">
                <button className="btn-secondary" onClick={copy}>
                  {copied ? t.copied : t.copyCsv}
                </button>
                <button className="btn-exit" onClick={download}>
                  <span>
                    <span className="btn-exit-el">ΕΞΟΔΟΣ</span>
                    <span className="btn-exit-en">
                      {t.downloadCsv} · {sureRows.length} {t.rows}
                    </span>
                  </span>
                  <ExitPicto />
                </button>
              </div>
            </section>

            <section className="timetable" aria-label={t.tableAria}>
              <table>
                <thead>
                  <tr>
                    <th>
                      ΗΜ/ΝΙΑ <i>date</i>
                    </th>
                    <th>
                      ΟΝΟΜΑ <i>name</i>
                    </th>
                    <th>
                      ΚΑΤΗΓΟΡΙΑ <i>category</i>
                    </th>
                    <th className="th-amount">
                      ΠΟΣΟ <i>amount</i>
                    </th>
                    <th>
                      ΣΗΜΕΙΩΣΕΙΣ <i>notes</i>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sureRows.map((r, i) => (
                    <tr key={i}>
                      <td className="td-date mono">{r.date}</td>
                      <td className="td-name">{r.name}</td>
                      <td className="td-cat">{r.category}</td>
                      <td
                        className={`td-amount mono ${
                          r.amount.startsWith('-') ? 'neg' : 'pos'
                        }`}
                      >
                        {r.amount.startsWith('-') ? '' : '+'}
                        {r.amount}
                      </td>
                      <td className="td-notes" title={r.notes}>
                        {r.notes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {/* ── footer ─────────────────────────────────────────── */}
        <footer className="footer">
          <span>{t.footerPrivacy}</span>
          <span>
            {t.builtBy}{' '}
            <a className="footer-link" href="https://apostpapad.com">
              apostpapad.com
            </a>
          </span>
          <span>
            {t.footerTag} · {new Date().getFullYear()}
          </span>
        </footer>
      </main>
    </>
  )
}

/* ── signage pictograms & marker ─────────────────────────────── */

function HereMarker({ label }: { label: string }) {
  return (
    <span className="here-marker">
      <span className="here-el">ΒΡΙΣΚΕΣΤΕ ΕΔΩ</span>
      <span className="here-en">{label}</span>
    </span>
  )
}

function LockPicto() {
  return (
    <svg
      className="picto"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 5a3 3 0 1 1 6 0v3H9Z" />
    </svg>
  )
}

function ArrowDownPicto() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M10.5 3h3v11l4.2-4.2 2.1 2.1L12 19.7 4.2 11.9l2.1-2.1L10.5 14V3Z" />
    </svg>
  )
}

function ExitPicto() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M3 4h9v3H6v10h6v3H3V4Zm12.5 2.5 2.1-2.1L24 10.8l-6.4 6.4-2.1-2.1 2.8-2.8H9v-3h9.3l-2.8-2.8Z" />
    </svg>
  )
}

function DocPicto() {
  return (
    <svg
      className="picto-blue"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13 2H5a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9l-7-7Zm0 7V4l5 5h-5Z" />
    </svg>
  )
}
