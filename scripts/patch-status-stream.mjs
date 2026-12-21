// Baileys 7.x: media stream already uses pipeline() which forwards source
// errors to the decrypted output (the 6.7.24 pipe() bug is fixed upstream).
// This script now only *verifies* that behaviour so a future Baileys upgrade
// that regresses it fails loudly at install time instead of crashing at runtime.
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const main = require.resolve('@whiskeysockets/baileys')
const file = new URL('./Utils/messages-media.js', `file://${main}`)
const source = fs.readFileSync(file, 'utf8')

const usesPipeline = source.includes('pipeline(fetched, output')
const usesLegacyPipe = source.includes('return fetched.pipe(output')

if (usesPipeline && !usesLegacyPipe) {
  console.log('Baileys media stream lifecycle verified (v7 pipeline)')
} else if (usesLegacyPipe) {
  // Legacy 6.7.x fallback: apply the original error-propagation patch.
  const before = 'return fetched.pipe(output, { end: true });'
  const after = `fetched.on('error', error => output.destroy(error));
    output.on('close', () => fetched.destroy());
    return fetched.pipe(output, { end: true });`
  if (!source.includes(after)) {
    if (!source.includes(before)) throw new Error('Baileys media source changed: review stream patch')
    fs.writeFileSync(file, source.replace(before, after))
  }
  console.log('Baileys media stream lifecycle patch applied (legacy)')
} else {
  throw new Error('Baileys media source changed: review stream patch')
}
