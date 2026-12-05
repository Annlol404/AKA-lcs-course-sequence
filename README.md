# LCS Riwayat Matkul

Website untuk membandingkan kemiripan riwayat urutan mata kuliah dua mahasiswa dengan
**Longest Common Subsequence (LCS)**, versi **iteratif** dan **rekursif**, memakai skala data
*Students Performance in Exams* (Kaggle, 1.000 baris).

Tugas Besar Analisis Kompleksitas Algoritma 2026/2027

---

## Cara menjalankan

1. Pasang **Go 1.21 atau lebih baru**: https://go.dev/dl/
2. Buka terminal **di folder ini** (folder yang berisi `go.mod`), lalu jalankan:

   ```bash
   go run .
   ```

3. Buka **http://localhost:8080** di browser.

Perintah lain:

```bash
go run . -port 9000     # pakai port lain jika 8080 sudah dipakai
go test                 # menjalankan unit test di lcs_test.go
go build                # membuat file program (Windows: lcs-matkul.exe), jalankan dari folder ini juga
```

Program membaca `data/` dan `web/` langsung dari folder ini, jadi perubahan HTML/CSS/JS cukup
dimuat ulang di browser tanpa menjalankan ulang server. Semua font dan Chart.js sudah ada di
folder `web/assets`, jadi website tetap jalan **tanpa internet** saat presentasi.

**Yang perlu diisi:** nama kelompok dan anggota di baris paling atas `web/assets/app.js`.

---

## Urutan membaca kode backend

Seluruh backend ada di **satu file, `main.go`**, dibagi menjadi 6 bagian. Cari tulisan
`BAGIAN` di editor untuk melompat antar-bagian. Setiap fungsi dan hampir setiap baris diberi
komentar. Urutan yang disarankan:

| Bagian di `main.go` | Isi |
|---|---|
| 1. Titik awal program | Baca CSV, daftarkan alamat API, nyalakan server |
| 2. Membaca CSV | Struct `Mahasiswa`, membaca CSV, menghitung statistik |
| 3. Katalog & riwayat | Katalog 49 matkul dan aturan membentuk riwayat dari nilai siswa |
| 4. Algoritma LCS | **Inti tugas**: LCS iteratif, LCS rekursif + memo, mencari isi LCS |
| 5. Uji running time | Mengukur running time (median) dan skenario acak/terbaik/terburuk |
| 6. Handler API | Menerima permintaan dari browser dan mengirim jawaban JSON |

Unit test ada di file terpisah, `lcs_test.go`, karena Go hanya menjalankan test dari file yang
namanya berakhiran `_test.go`.

Sintaks yang dipakai sengaja sederhana: `for i := 0; i < n; i++`, `if/else`, struct, slice,
fungsi biasa, satu method (`pencariRekursif.L`), dan satu fungsi yang menerima fungsi lain
sebagai parameter (`ukurWaktu`). Tidak ada goroutine, generic, atau framework.

---

## Fitur (sesuai Application Requirement)

| Fitur wajib | Di mana |
|---|---|
| 1. Antarmuka utama | **Beranda** (`index.html`): contoh perbandingan #1 dan #3, ringkasan algoritma, rumus, pseudocode, alur uji |
| 2. Pilih iteratif / rekursif | **Uji running time** (centang), **Bandingkan** (pilihan) |
| 3. Tentukan input size | **Uji running time**: daftar n 1–10.000 yang bisa ditambah/dihapus, plus 4 preset |
| 4. Tabel perbandingan running time | **Uji running time**: n, sel, waktu iteratif & rekursif, rasio, panjang LCS, jumlah pemanggilan. Tombol **Unduh CSV** |
| 5. Grafik running time | **Uji running time**: skala linear atau log-log. Tombol **Simpan grafik PNG** (resolusi 2×) |

Tambahan:

- **Bandingkan**: panjang riwayat A (n) dan B (m) boleh berbeda; profil dari CSV; riwayat per
  semester dengan matkul LCS ditandai lime; urutan LCS; kemiripan; **tabel DP** (n, m ≤ 120)
  yang terisi diagonal demi diagonal. Pada mode rekursif, sel yang tidak pernah dihitung diarsir.
- **Uji running time** berjalan per ukuran n, jadi tabel dan grafik bertambah selama uji berjalan
  dan bisa dihentikan. **Catatan analisis** otomatis menulis rasio rekursif ÷ iteratif dan
  membandingkan kenaikan waktu dengan perkiraan teori.
- **Data**: ringkasan CSV, tabel berhalaman dengan pencarian ID, aturan pembentukan riwayat, katalog.

---

## Algoritma

L(i, j) = panjang LCS dari i matkul pertama riwayat A dan j matkul pertama riwayat B:

```
L(i, j) = 0                            jika i = 0 atau j = 0
L(i, j) = L(i-1, j-1) + 1              jika A[i] = B[j]
L(i, j) = max(L(i-1, j), L(i, j-1))    jika berbeda
```

| | Iteratif (DP bottom-up) | Rekursif (top-down + memo) |
|---|---|---|
| Fungsi di `main.go` (bagian 4) | `lcsIteratif` | `lcsRekursifMemo` + method `L` |
| Waktu terbaik | Θ(n·m) | n + 1 pemanggilan (A = B), tetapi menyiapkan memo tetap O(n·m) |
| Waktu terburuk | Θ(n·m) | 2·n·m + 1 pemanggilan, jadi Θ(n·m) |
| Ruang | Θ(n·m) | Θ(n·m) + stack sedalam n + m |

Tabel memakai `int16` (2 byte per sel), jadi n = m = 10.000 butuh sekitar 200 MB per tabel.

---

## Aturan membentuk riwayat dari CSV (`main.go`, bagian 3)

1. ID mahasiswa = nomor baris CSV, sekaligus seed acak, jadi riwayatnya selalu sama.
2. Test preparation completed: matkul pertama PRP100 Matrikulasi.
3. Tiap langkah memilih jalur yang belum habis dengan peluang sebanding bobot:
   MAT = nilai math, BHS = nilai reading, TLS = nilai writing, UMM = 60.
4. Dari jalur itu diambil matkul berikutnya sesuai urutan prasyarat (101 sampai 403).
5. Nilai jalur < 60: peluang (60 − nilai)% matkul itu diulang. Nilai UMM = rata-rata ketiga nilai.
6. Semua jalur habis sebelum n tercapai: kurikulum diulang (hanya pada uji n besar).

---

## Cara waktu diukur (`main.go`, bagian 5)

- Yang diukur hanya fungsi LCS (termasuk membuat tabel), bukan pembentukan riwayat.
- Untuk n kecil, LCS dijalankan ratusan sampai ribuan kali dalam satu putaran lalu dibagi,
  karena satu kali jalan terlalu cepat untuk jam komputer.
- Hasil akhir = **median** dari beberapa putaran (bawaan 5).
- Untuk tabel besar, `runtime.GC()` dipanggil sebelum tiap putaran (di luar pengukuran).

Tips untuk laporan: jalankan uji di laptop sendiri dengan aplikasi lain ditutup dan laptop
dicolok ke listrik, dan jangan membuka dua tab uji sekaligus. Tulis CPU, RAM, dan versi Go.

---

## API

| Method | Alamat | Isi |
|---|---|---|
| GET | `/api/info` | jumlah mahasiswa & matkul, katalog, statistik CSV, info komputer |
| GET | `/api/mahasiswa?halaman=1&jumlah=10` atau `?id=17` | daftar mahasiswa |
| POST | `/api/bandingkan` | `{"a":1,"b":3,"n":48,"m":48,"algoritma":"iteratif"}` |
| POST | `/api/uji` | `{"algoritma":["iteratif","rekursif"],"n":1000,"skenario":"acak","a":1,"b":3,"ulang":5}` |

Contoh dari terminal:

```bash
curl -X POST localhost:8080/api/bandingkan -d '{"a":1,"b":3,"n":48,"algoritma":"rekursif"}'
```

---

## Struktur folder

```
lcs-matkul/
├── main.go        seluruh backend (6 bagian)
├── lcs_test.go    unit test
├── go.mod
├── data/StudentsPerformance.csv
└── web/
    ├── index.html  bandingkan.html  uji.html  data.html  favicon.svg
    └── assets/
        ├── style.css          tampilan
        ├── app.js             bilah atas, ikon, API, format angka (isi nama kelompok di sini)
        ├── tabel-dp.js        menggambar tabel DP di <canvas>
        ├── beranda.js  bandingkan.js  uji.js  data.js
        ├── chart.umd.min.js   Chart.js
        └── fonts/
```

---

## Pihak ketiga

- [Chart.js](https://www.chartjs.org) v4: lisensi MIT
- Font Instrument Sans dan Geist Mono: SIL Open Font License 1.1 (`web/assets/fonts/`)
- Dataset: Students Performance in Exams, Kaggle (kaggle.com/datasets/spscientist/students-performance-in-exams)
