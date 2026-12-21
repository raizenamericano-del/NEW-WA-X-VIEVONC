# Panduan Anti View Once & Auto Forward

Fitur baru untuk mengikuti update WhatsApp **November 2026** dan mengamankan
media sekali-lihat (view once) yang biasanya hilang setelah dibuka.

---

## 1. Apa yang berubah di WhatsApp (Nov 2026)?

WhatsApp mengubah cara pengiriman media **view once** (foto/video/voice note
sekali lihat):

- Companion berkelas **web** (Chrome/Desktop — termasuk Baileys lama) sekarang
  hanya menerima **stub kosong** untuk view-once: `key.isViewOnce = true` tapi
  body pesan kosong. Media tidak pernah sampai.
- Companion berkelas **Android** masih menerima media view-once **utuh**.
- Solusinya: Baileys di-set sebagai perangkat Android (`Browsers.android('13')`).
  Eksperimental — akun **WhatsApp Business** bisa menolak mode ini.

Referensi: Baileys issue #2930, #2907.

## 2. Cara kerja fitur di panel ini

### Anti View Once (`auto_download_forward`)

1. Pesan view-once masuk → otomatis **di-download** ke server
   (`data/media/<sesi>/`) dan tampil permanen di panel (tidak hilang).
2. Setelah file siap, media **dikirim ulang ke nomor tujuan** TANPA view-once
   (biasanya ke nomor kamu sendiri / "Pesan untuk diri sendiri"), lengkap dengan
   keterangan pengirim & asal chat.
3. Setiap aktivitas tercatat di **Riwayat forward** (halaman Otomatis).

### Auto Forward (filter custom)

Pesan masuk otomatis diteruskan ke nomor tujuan dengan filter:

| Filter                         | Berlaku untuk                                   |
| ------------------------------ | ----------------------------------------------- |
| Semua pesan (kecuali status)   | semua chat pribadi + grup                        |
| Chat pribadi saja              | chat 1:1                                        |
| Grup saja                      | semua grup                                       |
| Status (SW) saja               | status@broadcast                                |
| Pesan sekali lihat saja        | hanya view-once                                 |
| Mengandung kata kunci          | pesan teks yang mengandung kata kunci tertentu   |

- Pesan **teks** langsung diteruskan.
- Pesan **media** diteruskan setelah file selesai di-download.
- View-once ditangani **Anti View Once** (tidak dobel-forward).

## 3. Cara mengatur lewat Web Panel (form)

### Saat menambah sesi baru

1. Buka **Dasbor → Tambah Nomor Baru**.
2. Isi **Nomor WhatsApp** (contoh: `6281234567890`).
3. Isi **Nomor tujuan Anti View Once / Auto Forward** (opsional, bisa nomor
   sendiri). Klik **Buat & lanjutkan** → ikuti kode pairing di HP.

### Kapan saja (halaman Otomatis)

1. Buka **Otomatis → kartu "Anti View Once & Auto Forward"**.
2. Isi **Nomor tujuan** (format internasional tanpa `+`, mis. `6281234567890`).
3. Centang **Anti View Once** (+ opsi kirim ulang ke nomor tujuan).
4. Centang **Auto Forward**, pilih **Filter** (mis. "Mengandung kata kunci" lalu
   isi kata kuncinya).
5. Klik **Simpan pengaturan**. Aktivitas muncul di **Riwayat forward**.

Nomor tujuan bisa diisi nomor HP kamu sendiri — hasilnya seperti arsip pribadi
di chat "Pesan untuk diri sendiri" (Saved Messages).

## 4. WA_BROWSER — mode Android companion (WAJIB untuk view-once)

Agar media view-once benar-benar sampai ke server (bukan stub kosong):

```env
# .env
WA_BROWSER=android   # default — companion kelas Android
```

Atau `WA_BROWSER=chrome` bila ingin sidik perangkat web (view-once bisa gagal).

**Penting:**

- Mengubah `WA_BROWSER` mengubah sidik perangkat → **wajib pair ulang**
  (hapus sesi lama / Disconnect lalu tautkan lagi dengan kode pairing baru).
- Akun **WhatsApp Business** berisiko **ditolak** pada mode android — gunakan
  akun biasa bila ada masalah.
- Bila view-once tetap datang sebagai stub, panel menampilkan placeholder
  "Media sekali-lihat ditahan WhatsApp" + notifikasi, jadi pesan tidak hilang
  diam-diam.

### Kode pairing & mode Android (baikan "bad request")

WhatsApp **menolak** permintaan kode pairing (`bad-request`) bila field
`companion_platform_display` tidak kanonik — dan tuple Android bawaan Baileys
menghasilkan `Android (13)` yang ditolak (Baileys issue #3210). Repo ini sudah
menyertakan patch otomatis (`scripts/patch-pairing-platform.mjs`, dijalankan
saat install/build/start):

- IQ permintaan kode pairing mengirim identitas tampilan kanonik
  `Chrome (Ubuntu)` yang diterima WhatsApp.
- **Identitas asli tetap Android** di registration node
  (`PlatformType.ANDROID_PHONE`) — jadi media view-once tetap diterima utuh.

**Bila kode pairing gagal / "Terlalu banyak upaya" di HP:**

1. WhatsApp membatasi percobaan kode — **tunggu 5–10 menit** sebelum mencoba
   lagi (setelah banyak gagal, bisa perlu ~1 jam).
2. Nomor yang diisi **harus nomor akun WhatsApp di HP** yang melakukan
   persetujuan (format `628…`).
3. Kalau sesi stuck status *Error*, klik **Minta Kode Pairing** lagi — residu
   percobaan gagal otomatis dibersihkan. Masih bandel? **Hapus sesi & buat
   baru** (auth state bersih).

## 5. API terkait

| Endpoint                                   | Method | Fungsi                                  |
| ------------------------------------------ | ------ | --------------------------------------- |
| `/api/sessions/:id/forward-settings`       | GET    | baca pengaturan                          |
| `/api/sessions/:id/forward-settings`       | PATCH  | simpan pengaturan (form Web Panel)       |
| `/api/sessions/:id/forward-logs`           | GET    | riwayat forward (`?limit=30`)            |
| `/api/sessions` (POST)                     | POST   | `forwardTargetNumber` opsional saat buat sesi |

Contoh PATCH:

```json
{
  "forwardTargetNumber": "6281234567890",
  "antiViewOnceEnabled": true,
  "antiViewOnceForward": true,
  "autoForwardEnabled": true,
  "autoForwardScope": "keyword",
  "autoForwardKeyword": "invoice"
}
```

## 6. Troubleshooting

| Gejala                                              | Solusi                                                |
| --------------------------------------------------- | ----------------------------------------------------- |
| View-once muncul "ditahan WhatsApp"                 | Set `WA_BROWSER=android`, **pair ulang**               |
| Kode pairing error **bad-request**                  | Sudah di-patch otomatis — update kode, tunggu beberapa menit bila tadi berkali-kali gagal, lalu Minta Kode lagi |
| HP menolak "Terlalu banyak upaya"                   | Rate limit WhatsApp — tunggu 5–10 menit (bisa ~1 jam) |
| Forward tidak terkirim                              | Cek nomor tujuan (format `628…`), sesi `connected`     |
| Pesan dobel terforward                              | Tidak akan terjadi — log dicek per pesan (idempotent)  |
| Mode android ditolak (Business)                     | Gunakan akun WA biasa, atau `WA_BROWSER=chrome`        |
| Media terlalu besar                                 | Naikkan `WA_MAX_MEDIA_MB` (default 64 MB)              |
