# AI Reporting | Jacksonciek: versi demo statis

Live: https://ai-reporting-jacksonciek.netlify.app

Branch `static-demo` ini adalah **demo portfolio** AI Reporting PLNE. Aplikasi berjalan sebagai situs statis penuh: tanpa backend, tanpa database, dan tanpa API key. Pengunjung tidak mengetik bebas. Mereka memilih use case yang sudah disiapkan, lalu melihat bagaimana aplikasi menjawab.

> **Demo mode.** Semua jawaban sudah disiapkan sebelumnya dari PDF laporan yang dibundel. Versi aslinya memakai **OpenAI API (GPT-4o)** dengan backend **Flask + LangChain**, MySQL, Redis, dan Cloudinary. Versi itu ada di branch `master` dan branch pengembangan.

---

## Isi demo

| Halaman | Fungsi |
|---|---|
| `/` | Splash screen |
| `/login`, `/register`, `/admin-login` | Akun demo lokal tanpa password. Sesi disimpan di `localStorage`. |
| `/dashboard` | Jumlah percakapan dan aktivitas pertanyaan pengunjung 7 hari terakhir, dihitung dari `localStorage` |
| `/chatbot`, `/admin/chatbot` | Chatbot terarah: chip pertanyaan, indikator mengetik, jawaban yang muncul bertahap, grafik batang, lampiran Excel, tombol **Lihat sumber** (membuka PDF di halaman yang tepat), dan **Reset percakapan** |
| `/admin` | OCR Data Intake: pilih salah satu PDF contoh, lihat progress Upload → OCR → Done, tinjau baris hasil ekstraksi, lalu simpan. CRUD transaksi memakai `localStorage`, dan tombol **Reset demo** mengembalikan data contoh. |
| `/documents` | Knowledge base: daftar PDF dan viewer (`<iframe>` ke `/docs/<file>.pdf#page=N`) |

### Use case chatbot

Semuanya didefinisikan di [`client/data/demo-scenarios.json`](client/data/demo-scenarios.json). Semua jawaban bersumber dari `laporan_pembukuan_dummy_1.pdf` (hal. 1):

1. Ringkasan penjualan (total, lunas vs outstanding)
2. Top 3 kategori + grafik
3. Penjualan per kota + grafik
4. Transaksi belum lunas
5. Export Excel kategori Energi Surya (`client/public/exports/penjualan_energi_surya.xlsx`)
6. Guardrail: pertanyaan tentang internal database ditolak, dengan respons yang sama seperti sistem aslinya

---

## Menjalankan secara lokal

Prasyarat: Node.js 18+ (Netlify memakai Node 20).

```bash
cd client
npm install
npm run dev          # http://localhost:3000 (mode development)
```

Untuk menjalankan hasil build statis persis seperti yang disajikan Netlify:

```bash
cd client
npm run build        # output: client/out
python -m http.server 8765 --directory out   # atau: npx serve out
```

Buka `http://localhost:8765`. Tidak perlu file `.env`.

---

## Deploy ke Netlify

`netlify.toml` di root repo sudah dikonfigurasi:

- **Base directory:** `client`
- **Build command:** `npm run build`
- **Publish directory:** `out` (yaitu `client/out`)
- **Node:** 20

Langkah:

1. Push branch `static-demo` ke GitHub.
2. Di Netlify, pilih **Add new site → Import an existing project**, pilih repo-nya, lalu isi **Branch to deploy** = `static-demo`. Pengaturan lain dibaca dari `netlify.toml`.
3. Deploy. Tidak ada environment variable yang perlu diisi.

Alternatif tanpa Git: jalankan `npm run build` di folder `client`, lalu drag folder `client/out` ke **Netlify → Sites → Deploy manually**.

---

## Menambah atau mengubah use case

Edit `client/data/demo-scenarios.json`, lalu tambahkan objek ke `scenarios`:

```json
{
  "id": "id-unik",
  "label": "Teks tombol",
  "question": "Pertanyaan yang muncul di bubble user",
  "answer": "Jawaban bot. Pakai **tebal** untuk angka penting.\n\nBaris baru pakai \\n.",
  "sources": [{ "document": "laporan_pembukuan_dummy_1.pdf", "page": 1 }],
  "chart": {
    "title": "Judul grafik",
    "data": [{ "label": "A", "value": 100 }, { "label": "B", "value": 50 }]
  },
  "attachment": { "type": "excel", "label": "file.xlsx", "href": "/exports/file.xlsx" }
}
```

- `chart`, `attachment`, dan `sourceNote` bersifat opsional. Pakai `sourceNote` untuk jawaban yang tidak punya sumber dokumen, seperti skenario guardrail.
- `sources[].document` harus sama dengan salah satu `id` di `client/data/documents.json`.
- Untuk menambah PDF baru, taruh file di `client/public/docs/`, lalu daftarkan di `client/data/documents.json`.
- `welcomeCards` memetakan kartu "Jumpstart" di halaman Welcome ke `id` skenario.
- Tulis jawaban hanya dari fakta yang ada di dokumen. Cek ulang angkanya terhadap PDF sebelum deploy.

Data demo lainnya:

- `client/data/transactions.json`: seed transaksi untuk admin console (10 baris dari `laporan_pembukuan_dummy_1.pdf`)
- `client/data/ocr-samples.json`: hasil ekstraksi OCR yang sudah disiapkan untuk kedua PDF

---

## Perbedaan dengan versi asli

| Versi asli | Versi demo |
|---|---|
| Pertanyaan bebas → agent LangGraph (router, text-to-SQL, plotter, summarizer) dengan GPT-4o | Pertanyaan yang sudah disiapkan dengan jawaban tetap dari `demo-scenarios.json` |
| Grafik dari matplotlib, diunggah ke Cloudinary | Grafik batang SVG yang dirender di browser |
| Export Excel dibuat dengan pandas, diunggah ke Cloudinary | File `.xlsx` statis di `public/exports` |
| Upload PDF → ekstraksi PyPDF2 + GPT-4o → MySQL | Pilih PDF bawaan → hasil ekstraksi yang sudah disiapkan → `localStorage` |
| Login/register dengan password ter-hash + JWT, admin lewat `.env` | Akun demo lokal tanpa password |
| Riwayat chat di MySQL, analytics dari backend | `localStorage` di browser pengunjung |

Penyederhanaan:

- Data dan chat hanya ada di browser pengunjung. Menghapus data situs akan mereset semuanya.
- Tidak ada fitur edit/regenerate pesan, karena fitur itu butuh teks bebas.
- Layout aslinya memakai sidebar tetap dan dirancang untuk layar desktop.

---

## Keamanan

- Branch demo ini tidak berisi API key, file `.env`, atau secret apa pun. Bundle-nya tidak mengirim request ke server mana pun selain file statisnya sendiri.
- **Peringatan:** git history repo ini (commit `2903308` dan seterusnya di `master`) berisi API key OpenAI di `server/tests/PlotterTest/.env` dan `server/tests/RetrieverTest/.env`. Revoke key itu di dashboard OpenAI. Menghapus file tersebut di branch ini tidak menghapusnya dari history.
