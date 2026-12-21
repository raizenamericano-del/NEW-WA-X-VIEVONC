// WhatsApp validates companion_platform_display STRICTLY in the pairing-code
// (link_code_companion_reg / companion_hello) IQ: non-canonical displays are
// refused with <error code='400' text='bad-request'/> (Baileys issues #3210,
// #2559, #2409). Browsers.android('13') produces
// { id: '9', display: 'Android (13)' } which is rejected at stage 1 — pairing
// code never works with the raw Android tuple.
//
// The hello platform fields are METADATA ONLY (they label the linking request).
// The actual device CLASS — Android phone companion that receives view-once
// media — comes from the registration node (DeviceProps.PlatformType.ANDROID_
// PHONE via getPlatformType(config.browser[1])) and from the user-agent
// platform (ClientPayload.UserAgent.Platform.ANDROID). Neither is touched by
// this patch. QR pairing never sends a display at all and pairs the Android
// identity fine — proof the class does not come from the hello metadata.
//
// This script patches getPairingCodePlatform() ONLY (used exclusively by
// requestPairingCode) so the hello IQ carries the canonical pair WhatsApp
// accepts: { id: '1', display: 'Chrome (Ubuntu)' } — the exact combo verified
// against live WhatsApp servers (Browsers.ubuntu('Chrome')).
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const main = require.resolve('@whiskeysockets/baileys')
const file = new URL('./Utils/companion-reg-client-utils.js', `file://${main}`)
const source = fs.readFileSync(file, 'utf8')

const before = 'return { id: getCompanionPlatformId(browser), display: `${browserName} (${os})` };'
const after =
  "return { id: '1', display: 'Chrome (Ubuntu)' }; // patched: canonical display for link_code IQ (bad-request fix, lihat PANDUAN-ANTI-VIEW-ONCE.md)"

if (source.includes(after)) {
  console.log('Baileys pairing platform patch verified')
} else if (source.includes(before)) {
  if (source.split(before).length - 1 !== 1) {
    throw new Error('Baileys pairing platform source changed (ambiguous match): review patch-pairing-platform.mjs')
  }
  fs.writeFileSync(file, source.replace(before, after))
  console.log('Baileys pairing platform patch applied')
} else if (source.includes("browserName.toLowerCase().includes('android')")) {
  throw new Error('Baileys pairing platform source changed: review patch-pairing-platform.mjs')
} else {
  // Baileys version without the android branch — nothing to patch.
  console.log('Baileys pairing platform: no android branch (nothing to patch)')
}
