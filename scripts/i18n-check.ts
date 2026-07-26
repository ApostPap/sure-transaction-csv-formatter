/* Assert locale purity: no Greek in the English strings, no hardcoded
   Greek left in the App markup. Usage: npx tsx scripts/i18n-check.ts */
import { readFileSync } from 'node:fs'
import { STRINGS } from '../src/i18n'

const GREEK = /[Ͱ-Ͽἀ-῿]/

let failed = false
for (const [key, value] of Object.entries(STRINGS.en)) {
  if (GREEK.test(value)) {
    console.error(`EN string contains Greek: ${key} = ${value}`)
    failed = true
  }
}

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const jsx = app.slice(app.indexOf('return (')) // skip the header comment
for (const line of jsx.split('\n')) {
  // "ΕΛ" is the language-switcher label: a switcher always shows each
  // language in its own script, so this literal is correct in both locales.
  if (GREEK.test(line) && line.trim() !== 'ΕΛ') {
    console.error(`Hardcoded Greek in App.tsx JSX: ${line.trim()}`)
    failed = true
  }
}

if (failed) process.exit(1)
console.log('i18n check passed: EN locale is Greek-free, no hardcoded Greek in markup.')
