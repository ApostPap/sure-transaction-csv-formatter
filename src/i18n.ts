/**
 * UI translations. English is the default; Greek is the second locale.
 *
 * Note on the signage system: the bilingual Greek-caps + English pairs
 * (ΕΞΟΔΟΣ / Exit, ΛΟΓΑΡΙΑΣΜΟΣ / Account…) are part of the visual identity
 * and stay bilingual in BOTH locales, exactly like real Athens Metro signs.
 * What translates here is the prose and control copy around them.
 */

export type Lang = 'en' | 'el'

const en = {
  appName: 'Sure transaction file formatter',
  notice: 'Your file never leaves this device',
  stationExport: 'Export',
  stationConvert: 'Convert',
  stationImport: 'Import',
  stationExportCap: 'A statement export from your e-banking, as XLSX or CSV',
  stationConvertCap: 'Drop the file below — parsed on this device',
  stationImportCap: 'Download the CSV, import it in Sure',
  hereMarker: 'you are here',
  heroTitle: 'From your bank to Sure, one stop.',
  heroBody:
    "Drop a bank statement export and leave with a CSV in Sure's exact import format. Piraeus Bank (winbank) is recognised automatically — for any other bank, skip the junk rows and match your columns once.",
  dropMain: 'Drop your statement here',
  dropCap: 'or click to browse — .xlsx · .xls · .csv',
  demoAsk: 'No file handy?',
  demoLink: 'Try a sample statement →',
  transactions: 'transactions',
  replaceFile: 'Replace file',
  bankLabel: 'Bank',
  bankPiraeus: 'Piraeus Bank (winbank)',
  bankOther: 'Other bank — match columns',
  errReadHead: 'Cannot read this file',
  errReadBody:
    'Check that it is a spreadsheet or CSV export (.xlsx, .xls or .csv) and try again.',
  errPiraeusHead: 'Not recognised as a Piraeus export',
  errPiraeusBody:
    'Switch the bank selector above to «Other bank» to match the columns yourself.',
  mapHead: "Match your columns to Sure's fields",
  skipTop: 'Skip rows at top',
  skipBottom: 'Skip rows at bottom',
  headerRow: 'First row is column names',
  datesInFile: 'Dates in the file',
  dayFirst: 'Day first — 31/12/2026',
  monthFirst: 'Month first — 12/31/2026',
  yearFirst: 'Year first — 2026-12-31',
  skipColumn: '— skip —',
  columnFallback: 'Column',
  noPreview: 'No rows left to preview — lower the skip counts.',
  cautionMap: 'Map both date* and amount* columns to continue.',
  sureFieldFor: 'Sure field for',
  accountLabel: 'Account name in Sure',
  accountPlaceholder: 'e.g. Piraeus Checking',
  accountFromColumn: 'Using your account column',
  dateFormatLabel: 'Date format in the CSV',
  keepCategory: 'Keep bank category',
  copyCsv: 'Copy CSV',
  copied: 'Copied ✓',
  downloadCsv: 'Download CSV',
  rows: 'rows',
  footerPrivacy:
    'Parsing runs entirely in your browser — this site has no backend.',
  footerTag: 'Bank exports → Sure',
  builtBy: 'Built by',
  uploadAria: 'Upload a bank statement',
  summaryAria: 'Statement summary',
  tableAria: 'Converted transactions',
  mappingAria: 'Column mapping',
  privacyAria: 'Privacy notice',
  howAria: 'How it works',
  langAria: 'Language',
}

const el: typeof en = {
  appName: 'Sure transaction file formatter',
  notice: 'Το αρχείο σας δεν φεύγει από τη συσκευή',
  stationExport: 'Εξαγωγή',
  stationConvert: 'Μετατροπή',
  stationImport: 'Εισαγωγή',
  stationExportCap: 'Εξαγωγή κινήσεων από το e-banking, σε XLSX ή CSV',
  stationConvertCap:
    'Αποθέστε το αρχείο εδώ — η επεξεργασία γίνεται στη συσκευή σας',
  stationImportCap: 'Κατεβάστε το CSV και εισαγάγετέ το στο Sure',
  hereMarker: 'βρίσκεστε εδώ',
  heroTitle: 'Από την τράπεζά σας στο Sure, χωρίς στάσεις.',
  heroBody:
    'Αποθέστε ένα αρχείο κινήσεων και φύγετε με CSV στην ακριβή μορφή εισαγωγής του Sure. Η Τράπεζα Πειραιώς (winbank) αναγνωρίζεται αυτόματα — για κάθε άλλη τράπεζα, παραλείψτε τις περιττές γραμμές και αντιστοιχίστε τις στήλες μία φορά.',
  dropMain: 'Αποθέστε το αρχείο σας εδώ',
  dropCap: 'ή πατήστε για αναζήτηση — .xlsx · .xls · .csv',
  demoAsk: 'Δεν έχετε αρχείο;',
  demoLink: 'Δοκιμάστε ένα δείγμα →',
  transactions: 'κινήσεις',
  replaceFile: 'Αλλαγή αρχείου',
  bankLabel: 'Τράπεζα',
  bankPiraeus: 'Τράπεζα Πειραιώς (winbank)',
  bankOther: 'Άλλη τράπεζα — αντιστοίχιση στηλών',
  errReadHead: 'Το αρχείο δεν μπορεί να διαβαστεί',
  errReadBody:
    'Ελέγξτε ότι είναι υπολογιστικό φύλλο ή CSV (.xlsx, .xls ή .csv) και δοκιμάστε ξανά.',
  errPiraeusHead: 'Δεν αναγνωρίστηκε ως αρχείο Πειραιώς',
  errPiraeusBody:
    'Αλλάξτε τον επιλογέα τράπεζας σε «Άλλη τράπεζα» για να αντιστοιχίσετε τις στήλες χειροκίνητα.',
  mapHead: 'Αντιστοιχίστε τις στήλες σας στα πεδία του Sure',
  skipTop: 'Παράλειψη γραμμών στην αρχή',
  skipBottom: 'Παράλειψη γραμμών στο τέλος',
  headerRow: 'Η πρώτη γραμμή έχει ονόματα στηλών',
  datesInFile: 'Ημερομηνίες στο αρχείο',
  dayFirst: 'Πρώτα η ημέρα — 31/12/2026',
  monthFirst: 'Πρώτα ο μήνας — 12/31/2026',
  yearFirst: 'Πρώτα το έτος — 2026-12-31',
  skipColumn: '— παράλειψη —',
  columnFallback: 'Στήλη',
  noPreview:
    'Δεν έμειναν γραμμές για προεπισκόπηση — μειώστε τις παραλείψεις.',
  cautionMap:
    'Αντιστοιχίστε τις στήλες date* και amount* για να συνεχίσετε.',
  sureFieldFor: 'Πεδίο Sure για',
  accountLabel: 'Όνομα λογαριασμού στο Sure',
  accountPlaceholder: 'π.χ. Πειραιώς Ταμιευτηρίου',
  accountFromColumn: 'Από τη στήλη λογαριασμού του αρχείου',
  dateFormatLabel: 'Μορφή ημερομηνίας στο CSV',
  keepCategory: 'Διατήρηση κατηγορίας τράπεζας',
  copyCsv: 'Αντιγραφή CSV',
  copied: 'Αντιγράφηκε ✓',
  downloadCsv: 'Λήψη CSV',
  rows: 'γραμμές',
  footerPrivacy:
    'Η επεξεργασία γίνεται εξ ολοκλήρου στον φυλλομετρητή σας — ο ιστότοπος δεν έχει backend.',
  footerTag: 'Τραπεζικές κινήσεις → Sure',
  builtBy: 'Κατασκευή από',
  uploadAria: 'Μεταφόρτωση αρχείου κινήσεων',
  summaryAria: 'Σύνοψη κινήσεων',
  tableAria: 'Μετατραπείσες κινήσεις',
  mappingAria: 'Αντιστοίχιση στηλών',
  privacyAria: 'Σημείωση απορρήτου',
  howAria: 'Πώς λειτουργεί',
  langAria: 'Γλώσσα',
}

export const STRINGS: Record<Lang, typeof en> = { en, el }

export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('lang')
    if (saved === 'en' || saved === 'el') return saved
  } catch {
    /* storage unavailable */
  }
  return 'en'
}
