# Fix: Service Worker (`/sw.js`) Tidak Mau Terdaftar setelah Redeploy Railway

## Root cause
`middleware.ts` meng-guard semua halaman dengan auth (setelah `AUTH_PASSWORD`
diisi), dan daftar `PUBLIC_PATHS` **tidak mencantumkan `/sw.js`**.

Akibatnya:
- Request ke `/sw.js` tanpa cookie login → **redirect ke `/login?next=%2Fsw.js`**
- Browser mendapat HTML, bukan file JS → `navigator.serviceWorker.register('/sw.js')`
  di `hooks/use-push.ts` **gagal secara diam-diam** (`catch { return null }`)
- DevTools → Application → Service Workers: tidak ada registration masuk

Sebelumnya panel tanpa password (auth off), middleware lewatkan semua, jadi SW jalan.
Setelah set password + redeploy, `/sw.js` ikut terkunci → SW hilang.

## Perbaikan (commit `1bfbaed`)
1. **`middleware.ts`** — tambahkan `/sw.js` dan `/service-worker.js` ke `PUBLIC_PATHS`.
   Service worker harus selalu difetch tanpa login.
2. **`next.config.mjs`** — header `Cache-Control: no-cache, no-store, must-revalidate`
   untuk `/sw.js` agar pembaruan SW selalu difetch versi terbaru.
3. **`hooks/use-push.ts`** — registrasi yang gagal tidak lagi disembunyikan:
   - bersihkan registration rusak lalu retry sekali,
   - jika tetap gagal, UI menampilkan status **GAGAL** dengan pesan error eksplisit.
4. **`public/sw.js`** — bump cache `wa-controller-v3` → `wa-controller-v4` (cache lama
   langsung dibersihkan saat update) dan pastikan `/sw.js` sendiri tidak di-cache.

## Verifikasi setelah deploy
1. Buka `https://<domain>/sw.js` **di tab baru tanpa login** → harus menampilkan
   kode JavaScript service worker (bukan halaman login).
2. Login ke panel, buka DevTools → **Application → Service Workers** → registration
   `/sw.js` harus muncul (status activated).
3. Jika masih tidak muncul: di DevTools → Application → Service Workers →
   **Unregister** semua entry lama, lalu hard reload panel (Ctrl+Shift+R).

## Deploy
- Commit sudah dibuat di clone lokal. Push ke GitHub:
  `git push origin main`
- Railway akan auto-redeploy. Setelah selesai, ikuti langkah verifikasi di atas.
