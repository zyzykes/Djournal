# 2026 — My Year, Day by Day

> “Little things, ordinary days, unforgettable memories.”

A private personal digital yearbook. Every day gets a short note in a Google Sheet; this site turns those notes into an interactive yearbook with a colorful editorial design — a year-at-a-glance calendar, chronological daily stories, monthly recaps, and a closing page. The first edition is 2026, and the same dashboard can open any year found in the sheet (2027, 2028, …) as its own yearbook.

The notes are shown **exactly as written**. Monthly recaps and optional creative titles are additions on top of the original text, never rewrites.

---

## Fitur

- **Multi-tahun (2027, 2028, …)** — Google Sheet boleh berisi catatan beberapa tahun sekaligus. Header menampilkan pemilih tahun; tiap tahun punya kalender, daily stories, monthly story, dan closing sendiri, serta bisa dibuka lewat URL `?year=2027` (bookmarkable).
- **Private login gate** — Supabase Auth, hanya satu akun yang diizinkan.
- **Hero** — sampul editorial dengan palet warna 12 bulan.
- **Year at a Glance** — kalender 12 bulan; tanggal yang punya catatan berwarna dan bisa diklik untuk membaca catatannya.
- **Daily Stories** — seluruh catatan berurutan dari Januari sampai Desember, dengan monthly divider, layout kartu asimetris, dan highlight card.
- **Monthly Story** — rangkuman tiap bulan (judul kreatif, narasi, memorable moments, recurring themes, highlight) yang dibuat dari catatan asli. Dibuat dengan OpenAI jika `OPENAI_API_KEY` diisi; jika tidak, disusun secara faktual langsung dari catatan.
- **Selected-date view** — modal detail tanggal + tombol “Open in timeline”.
- **Navigasi bulan** — dropdown di header, ribbon bulan di hero, dan nama bulan di kalender.
- **Loading, error, dan empty states** untuk data, cerita bulanan, bulan kosong, dan tahun yang belum terisi.
- **Responsif** untuk desktop, tablet, dan smartphone, plus dukungan `prefers-reduced-motion`.

---

## Tech stack

| Komponen | Teknologi |
|---|---|
| Frontend | HTML, CSS, Vanilla JavaScript |
| Build tool | Vite 7 |
| Hosting | Vercel |
| Data harian | Google Sheets API (service account) |
| Backend | Vercel Serverless Functions (`/api`) |
| Auth | Supabase Auth |
| AI recap (opsional) | OpenAI API |
| Cache cerita bulanan | Supabase table `monthly_stories` (opsional, service-role only) |

---

## Struktur project

```
api/
  notes.js                 GET /api/notes (butuh sesi valid)
  monthly-story.js         GET /api/monthly-story?month=1..12&year=YYYY (butuh sesi valid)
  _lib/
    auth.js                verifikasi JWT Supabase + allow-list email
    sheets.js              baca Google Sheets + parsing tanggal + cache 30 detik
    stories.js             fallback faktual + generator OpenAI + validasi hasil
    supabaseAdmin.js       service-role client untuk cache cerita
src/
  main.js                  controller: auth → load notes → render → load stories
  lib/
    data.js                palet 12 bulan, normalisasi notes, kalender, layout kartu
    auth.js                Supabase client / demo mode
    api.js                 fetch terautentikasi (refresh token sekali saat 401)
    sample.js              10 catatan Januari contoh untuk demo lokal
    motion.js              scroll reveal (IntersectionObserver)
    icons.js, dom.js
  components/
    gate.js                splash + login
    header.js              header + menu bulan
    hero.js                hero + month ribbon
    calendar.js            year at a glance
    stories.js             monthly divider, monthly story, note cards
    modal.js               selected-date modal
    closing.js             halaman penutup + 365 titik hari
    states.js              error state
  styles/                  base, gate, header-hero, calendar, stories, closing-modal
supabase/schema.sql        tabel cache monthly_stories (RLS aktif, tanpa public policy)
vercel.json                security headers + CSP
.env.example               daftar environment variables
```

---

## Menjalankan secara lokal

```bash
npm install
npm run dev
```

> Jika npm melewati `devDependencies` atau binary esbuild (misalnya karena `NODE_ENV=production` atau konfigurasi `omit=dev`), jalankan `npm install --include=dev --include=optional` lalu ulangi `npm run dev`.

Di checkout ini sudah ada `.env.local` dengan `VITE_DEMO_MODE=true`, sehingga `npm run dev` langsung menampilkan **login page** dengan tombol **“Preview with sample notes”**. Mode demo memakai 10 catatan Januari contoh yang dibundel di `src/lib/sample.js` — bukan data asli.

> Demo mode hanya untuk preview desain lokal dan hanya aktif saat dev server (`import.meta.env.DEV`). Production build selalu mengabaikan `VITE_DEMO_MODE`, jadi data contoh tidak akan pernah aktif di Vercel walaupun variable tersebut keliru diset.

Build production:

```bash
npm run build
npm run preview
```

Untuk mencoba API + auth sungguhan secara lokal, gunakan Vercel CLI (`vercel dev`) dengan environment variables di bawah, dan hapus/ubah `VITE_DEMO_MODE` menjadi `false`.

---

## Environment variables

Salin `.env.example` menjadi `.env.local` untuk lokal, atau masukkan lewat Vercel Project → Settings → Environment Variables.

### Frontend (terekspos ke browser, aman)

| Variable | Isi |
|---|---|
| `VITE_SUPABASE_URL` | URL project Supabase, mis. `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Anon/public key Supabase |
| `VITE_DEMO_MODE` | `true` hanya untuk preview lokal di dev server; production selalu mengabaikannya |

### Server (rahasia, jangan pernah diberi awalan `VITE_`)

| Variable | Isi |
|---|---|
| `SUPABASE_URL` | URL project Supabase (server) |
| `SUPABASE_ANON_KEY` | Anon key untuk memvalidasi token user (opsional jika `VITE_SUPABASE_ANON_KEY` sudah ada) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key — hanya untuk cache `monthly_stories` (opsional) |
| `ALLOWED_EMAIL` | Email pemilik yearbook. Boleh lebih dari satu, pisahkan dengan koma |
| `GOOGLE_SHEETS_ID` | ID spreadsheet (bagian di antara `/d/` dan `/edit` pada URL) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` dari JSON service account |
| `GOOGLE_PRIVATE_KEY` | `private_key` dari JSON service account; newline boleh ditulis `\n` |
| `GOOGLE_SHEETS_RANGE` | Opsional. Kosongkan (default) agar API otomatis membaca **semua tab** dan menggabungkannya per tanggal. Isi mis. `'Nama Tab'!A:C` hanya jika ingin membatasi ke satu tab/range |
| `OPENAI_API_KEY` | Opsional. Tanpa ini, monthly story memakai fallback faktual |
| `OPENAI_MODEL` | Opsional. Default `gpt-4o-mini` |

---

## Menyiapkan Google Sheets (tetap private)

1. Buat spreadsheet dengan tab (satu atau beberapa tahun) berisi kolom:

   | A: Date | B: Note | C: Title (opsional) | D: Moment (opsional) | E: Highlight (opsional) |
   |---|---|---|---|---|
   | 2026-01-01 | MilesWithMe! Run 20,26 | The First Kilometers | ✓ | ★ |
   | 2026-01-02 | Sepi kerjaan, jumatan aman ga di luar | | | |
   | 2026-01-04 | LSD 9K + soto | | ✓ | |

   - Baris pertama **boleh** header (`Date`/`Tanggal`, `Note`/`Catatan`, `Title`/`Judul`, `Moment`/`Memorable`, `Highlight`/`Sorotan`) atau langsung data; kolom D/E tetap dikenali berdasarkan posisi walau header-nya berbeda.
   - `Date` paling aman ditulis sebagai teks `YYYY-MM-DD`. Parser juga menerima format tanggal sel Google Sheets dan `DD/MM/YYYY`.
   - `Note` dipertahankan apa adanya (termasuk bahasa dan tanda baca).
   - `Title` opsional; jika diisi, judulnya tampil di modal tanggal dan menjadi kandidat highlight bulanan saat kolom Highlight (E) kosong.
   - Kolom `Moment` (D) dan `Highlight` (E) adalah kurasi manual; aturan lengkapnya ada di sub-bagian **Mengatur Memorable Moments & Highlight dari sheet** di bawah.
   - Tanggal yang tidak ada di sheet dianggap hari kosong — tidak harus setiap hari ada catatan.
   - Jika ada dua baris dengan tanggal sama, baris terakhir yang dipakai.
   - **Satu spreadsheet boleh berisi beberapa tahun.** Tahun diambil dari kolom `Date`; baris `2027-01-01`, `2027-01-02`, dst. otomatis menjadi yearbook 2027 tanpa perlu mengubah kode atau deploy ulang. Baris untuk tahun berbeda boleh dicampur dalam satu tab, atau dipisah per tahun di tab berbeda (mis. tab `2026`, tab `2027`).
   - **Tab baru otomatis terbaca.** Secara default API membaca *semua tab* dalam spreadsheet (metadata → batchGet) lalu menggabungkannya berdasarkan `Date`. Jadi menambah tab `2028` di Google Sheet langsung membuat yearbook 2028 tersedia di dashboard setelah refresh — tanpa mengubah env, kode, atau deploy. Jika `GOOGLE_SHEETS_RANGE` diisi, API hanya membaca range itu.

2. Buka Google Cloud Console → aktifkan **Google Sheets API**.
3. Buat **Service Account** → buat key JSON → salin `client_email` dan `private_key`.
4. **Share** spreadsheet ke `client_email` sebagai Viewer. Jangan publish sheet ke web dan jangan ubah sharing menjadi “Anyone with the link”.
5. Isi `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` di environment server.

Spreadsheet tetap private: browser tidak pernah menghubungi Google langsung. Semua data lewat `/api/notes` yang memverifikasi sesi login dulu.

### Mengatur Memorable Moments & Highlight dari sheet

Selain dipilih otomatis (atau oleh AI), dua bagian ini bisa kamu tentukan sendiri lewat kolom **D (`Moment`)** dan **E (`Highlight`)** di tiap tab tahun:

- **Menandai Moment:** isi sel D pada baris tanggal dengan `✓`, `1`, `Y`, `true`, atau **checkbox** Google Sheets (centang). Semua baris yang ditandai masuk ke **Memorable Moments**, diurutkan berdasarkan tanggal, dengan format `Jan 4 — <note>`.
- **Teks kustom Moment:** alih-alih sekadar centang, ketik teks pendek di sel D (mis. `LSD 9K pace 5.30`). Teks itu dipakai menggantikan note panjang; tanggal tetap ditambahkan otomatis.
- **Menandai Highlight:** isi sel E dengan penanda yang sama (atau `★`) pada **satu baris** dalam sebulan. Baris itu menjadi kutipan **Highlight** bulan tersebut. Jika lebih dari satu baris ditandai, tanggal paling awal yang dipakai.
- **Teks kustom Highlight:** ketik kutipan pendek langsung di sel E untuk menggantikan note baris tersebut; tanggal highlight tetap diambil dari kolom `Date` pada baris yang sama.
- Sel kosong, `0`, `No`, `false`, atau `-` dianggap tidak ditandai.
- Kurasi sheet **menimpa** hasil pilihan otomatis/AI hanya untuk `memorableMoments` dan `highlight`; judul, narasi, dan recurring themes tetap dibuat otomatis.
- Perubahan tanda/teks di kolom D/E mengubah hash catatan bulan itu, sehingga monthly story dibuat ulang otomatis (cache pembacaan sheet ±30 detik + cache cerita). Tidak perlu deploy.
- Kolom D/E boleh ditambahkan belakangan; jika kosong, monthly story memakai pilihan otomatis seperti sebelumnya.

---

## Menyiapkan Supabase Auth (satu akun)

1. Buat project di Supabase.
2. Salin **Project URL**, **anon key**, dan **service role key**.
3. Authentication → Users → **Add user** — buat satu akun dengan email + password pemilik.
4. Authentication → Settings / Providers → matikan **Allow new users to sign up** agar tidak ada akun lain yang bisa mendaftar.
5. Isi `ALLOWED_EMAIL` dengan email akun tersebut. Ini lapisan kedua: walaupun ada akun lain di Supabase, backend akan menolak email di luar allow-list (403).
6. (Disarankan) Jalankan isi `supabase/schema.sql` di SQL Editor untuk membuat tabel cache `monthly_stories`. Tabel ini mengaktifkan RLS tanpa public policy, sehingga hanya bisa diakses lewat service role key di server.

---

## Monthly Story & AI

Endpoint `GET /api/monthly-story?month=1..12&year=YYYY` (`year` opsional, default `2026`):

1. Mengambil **seluruh** catatan bulan tersebut pada tahun tersebut dari Google Sheets (bukan hanya yang dicentang).
2. Cache memakai kunci `YYYY-MM` (kolom `id` dan `year` di `monthly_stories`) plus hash dari catatan+marker Moment/Highlight, jadi 2027 tidak tertukar dengan 2026 dan cerita yang sama tidak di-generate ulang.
3. Jika ada catatan/marker baru atau diedit, hash berubah → cerita dibuat ulang.
4. Jika `GEMINI_API_KEY` tersedia, memanggil Gemini (`GEMINI_MODEL`, default `gemini-2.0-flash`) untuk menulis recap **berbahasa Inggris** yang merangkum seluruh catatan bulan itu. Jika Gemini kosong tapi `OPENAI_API_KEY` tersedia, dipakai OpenAI (`OPENAI_MODEL`). Prompt-nya ketat: hanya boleh memakai fakta dari catatan, dilarang mengarang kejadian/angka/orang/tempat. Hasilnya divalidasi; `highlight` wajib menunjuk tanggal & note yang benar-benar ada.
5. Jika key tidak ada atau panggilan AI gagal, dipakai **fallback faktual** yang disusun langsung dari tanggal, note, dan kata yang benar-benar berulang di catatan.
6. Marker sheet untuk Moment/Highlight (lihat bagian format sheet) tetap dipakai sebagai sumber pilihan kutipan: AI menghasilkan judul/narasi/tema, lalu pilihan Moment/Highlight dari sheet menimpa bagian itu dengan kutipan asli.

Catatan asli tidak pernah diubah oleh proses ini — AI hanya membuat elemen recap tambahan.

---

## Deploy ke Vercel

1. Push project ini ke GitHub.
2. Import repo di Vercel — framework terdeteksi sebagai **Vite**, build command `npm run build`, output `dist`.
3. Tambahkan environment variables production (lihat tabel di atas). Jangan set `VITE_DEMO_MODE`.
4. Deploy. Folder `api/` otomatis menjadi Vercel Serverless Functions.
5. `vercel.json` menambahkan header keamanan (nosniff, frame deny, referrer policy, permissions policy, CSP) dan `Cache-Control: private, no-store` untuk `/api/*`.
6. Verifikasi:
   - Buka URL di jendela incognito → hanya muncul login page.
   - `/api/notes` tanpa token → `401`.
   - Login dengan akun yang benar → kalender + stories termuat.
   - Login dengan akun lain → `403` dan kembali ke login dengan pesan.

---

## Catatan keamanan

- Proteksi bukan sekadar menyembunyikan halaman di JavaScript. Setiap request ke `/api/notes` dan `/api/monthly-story` memvalidasi access token Supabase (`auth.getUser`) dan mencocokkan email dengan `ALLOWED_EMAIL` sebelum menyentuh Google Sheets.
- Google service account key, Google Sheet ID, Supabase service role key, dan OpenAI key hanya ada di server (tanpa awalan `VITE_`).
- Sheet Google tetap private; hanya service account yang di-share.
- `monthly_stories` memakai RLS tanpa public policy; hanya service role yang melewati RLS.
- Frontend hanya menyimpan Supabase anon key (memang publik) dan session token di storage Supabase.
- Semua konten dinamis (note, title, cerita) di-escape sebelum dirender untuk mencegah XSS.
- Situs di-host lewat HTTPS Vercel; cookie/session ditangani oleh `@supabase/supabase-js`.

---

## Multi-tahun di dashboard

- Halaman login sengaja netral tahun (tanpa angka tahun) karena satu akun bisa memiliki banyak yearbook; tahun dipilih setelah masuk.
- API Google Sheets membaca semua tab spreadsheet secara otomatis (satu tab untuk semua tahun, atau satu tab per tahun), lalu menggabungkannya berdasarkan tanggal. Datalah yang menentukan daftar tahun — bukan source code.
- `/api/notes` mengembalikan semua catatan dari semua tahun (plus `meta.years`); frontend mengelompokkannya per tahun.
- Pemilih tahun ada di header. Daftar tahun = tahun yang punya catatan + tahun berjalan + tahun dari URL.
- Pemilihan tahun awal: `?year=YYYY` di URL → tahun berjalan jika punya catatan → tahun terbaru yang punya catatan → tahun berjalan (tampilan kosong).
- Tahun yang dipilih otomatis ditulis ke URL (`?year=2027`) sehingga bisa di-bookmark dan tetap sama saat refresh.
- Kalender, jumlah hari di hero, dan 365/366 titik penutup dihitung sesuai tahunnya (termasuk tahun kabisat seperti 2028).
- Tahun tanpa catatan tetap bisa dibuka dan menampilkan empty state yang rapi.
- Jumlah catatan/cerita kecil per tahun tidak memengaruhi performa tahun lain; cerita bulanan di-cache per `tahun-bulan`.

---

## Menambah catatan harian

Cukup edit Google Sheet. Tidak perlu mengubah source code atau deploy ulang — refresh halaman, data baru akan muncul (cache internal API 30 detik untuk satu instance function). Catatan untuk tahun baru (mis. 2027) — baik ditambah sebagai baris di tab yang ada maupun sebagai tab baru — langsung muncul di pemilih tahun. Cerita bulanan akan otomatis dibuat ulang untuk bulan yang catatannya berubah.

---

## Scripts

| Command | Fungsi |
|---|---|
| `npm run dev` | Vite dev server (demo mode jika `.env.local` berisi `VITE_DEMO_MODE=true`) |
| `npm run build` | Build production ke `dist/` |
| `npm run preview` | Preview hasil build |
