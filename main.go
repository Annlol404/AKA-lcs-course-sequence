// ============================================================================
// main.go — SELURUH BACKEND DALAM SATU FILE
// ============================================================================
// Saat kita mengetik "go run .", Go mencari fungsi main() di paket main
// lalu menjalankannya.
//
// Isi file ini dibagi menjadi 6 bagian (cari tulisan "BAGIAN" untuk melompat):
//
//	BAGIAN 1 -> menyalakan server: baca CSV, daftarkan alamat API, buka port
//	BAGIAN 2 -> membaca CSV & menghitung statistik mahasiswa
//	BAGIAN 3 -> katalog 49 matkul & aturan membentuk riwayat kuliah
//	BAGIAN 4 -> algoritma LCS iteratif dan rekursif (inti tugas)
//	BAGIAN 5 -> mengukur running time & menyiapkan skenario uji
//	BAGIAN 6 -> menerima permintaan dari browser & mengirim jawaban JSON
//
// Unit test ada di file terpisah, lcs_test.go, karena Go hanya menjalankan
// test dari file yang namanya berakhiran _test.go.
// ============================================================================
// haloooooo
//hii
//lagiasdasd

// tes lagi
// hhahahahahahaha
package main // nama paket wajib "main" agar Go tahu ini program yang bisa dijalankan

import (
	"encoding/csv"  // membaca file CSV (bagian 2)
	"encoding/json" // mengubah struct Go <-> teks JSON (bagian 6)
	"flag"          // membaca opsi dari terminal, contoh: go run . -port 9000
	"fmt"           // mencetak teks dan membuat pesan error
	"log"           // mencetak pesan error lalu menghentikan program
	"math/rand"     // angka acak ber-seed untuk membentuk riwayat (bagian 3)
	"net/http"      // paket bawaan Go untuk membuat server web
	"os"            // membuka file di komputer (bagian 2)
	"runtime"       // garbage collector & info komputer (bagian 5 dan 6)
	"sort"          // mengurutkan hasil pengukuran untuk mencari median (bagian 5)
	"strconv"       // mengubah teks "72" menjadi angka 72
	"time"          // mencatat lama eksekusi (bagian 5)
)

// ============================================================================
// BAGIAN 1 — TITIK AWAL PROGRAM
// ============================================================================
// Tugas bagian ini hanya tiga:
//   1. membaca file CSV mahasiswa ke memori,
//   2. mendaftarkan alamat API (/api/...) dan folder tampilan web,
//   3. menyalakan server HTTP agar website bisa dibuka di browser.
// ============================================================================

// Lokasi file yang dipakai program. Lokasinya relatif terhadap folder proyek,
// jadi "go run ." harus dijalankan dari folder proyek (folder yang berisi go.mod).
const lokasiCSV = "data/StudentsPerformance.csv" // file data dari Kaggle
const folderWeb = "web"                          // folder berisi HTML, CSS, JS, dan font

// main adalah fungsi yang pertama kali dijalankan oleh Go.
func main() {
	// Siapkan opsi -port. Nilai bawaannya "8080" jika pengguna tidak menulis apa-apa.
	// Hasilnya berupa pointer (*string) karena nilainya baru terisi setelah flag.Parse().
	port := flag.String("port", "8080", "nomor port server web")
	flag.Parse() // membaca opsi yang diketik di terminal dan mengisi variabel port

	// ---- Langkah 1: baca CSV ----
	// bacaCSV ada di bagian 2. Fungsi ini mengembalikan dua nilai:
	// daftar mahasiswa dan error (nil berarti tidak ada error).
	data, err := bacaCSV(lokasiCSV)
	if err != nil {
		// Tanpa data mahasiswa website tidak berguna, jadi program langsung berhenti.
		log.Fatal("Gagal membaca CSV: ", err)
	}
	// Simpan ke variabel global (dideklarasikan di bagian 2) supaya semua handler bisa memakainya.
	daftarMahasiswa = data

	// ---- Langkah 2: daftarkan alamat API ----
	// HandleFunc artinya: "kalau browser membuka alamat X, jalankan fungsi Y".
	// Semua fungsi handler ada di bagian 6.
	http.HandleFunc("/api/info", handlerInfo)             // ringkasan data, katalog matkul, info komputer
	http.HandleFunc("/api/mahasiswa", handlerMahasiswa)   // daftar mahasiswa (per halaman) atau satu mahasiswa
	http.HandleFunc("/api/bandingkan", handlerBandingkan) // bandingkan riwayat dua mahasiswa dengan LCS
	http.HandleFunc("/api/uji", handlerUji)               // ukur running time untuk satu ukuran input n

	// Semua alamat selain /api/... dianggap file biasa di folder "web".
	// Contoh: browser meminta /index.html -> server mengirim file web/index.html.
	http.Handle("/", http.FileServer(http.Dir(folderWeb)))

	// ---- Langkah 3: nyalakan server ----
	alamat := ":" + *port // contoh hasil ":8080"; tanda * mengambil isi dari pointer port
	fmt.Println("Data dimuat:", len(daftarMahasiswa), "mahasiswa")
	fmt.Println("Buka http://localhost" + alamat + " di browser. Tekan Ctrl+C untuk berhenti.")

	// ListenAndServe menunggu permintaan dari browser terus-menerus.
	// Fungsi ini hanya selesai jika ada error, misalnya port sudah dipakai program lain.
	err = http.ListenAndServe(alamat, nil) // nil = pakai daftar alamat yang didaftarkan di atas
	if err != nil {
		log.Fatal("Server berhenti: ", err)
	}
}

// ============================================================================
// BAGIAN 2 — MEMBACA CSV DAN MENGHITUNG STATISTIK
// ============================================================================
// Dataset "Students Performance in Exams" berisi 1.000 baris dan 8 kolom:
//   gender, race/ethnicity, parental level of education, lunch,
//   test preparation course, math score, reading score, writing score
// Di aplikasi ini, SATU BARIS = SATU MAHASISWA, dan nomor barisnya menjadi ID.
// ============================================================================

// Mahasiswa menyimpan isi satu baris CSV.
// Tulisan `json:"..."` di belakang tiap kolom adalah "tag": nama kolom ini
// ketika dikirim ke browser dalam format JSON.
type Mahasiswa struct {
	ID             int    `json:"id"`              // nomor baris di CSV (1 sampai 1000)
	Gender         string `json:"gender"`          // female / male
	Ras            string `json:"ras"`             // group A sampai group E
	PendidikanOrtu string `json:"pendidikan_ortu"` // pendidikan terakhir orang tua
	Lunch          string `json:"lunch"`           // standard / free/reduced
	TestPrep       string `json:"test_prep"`       // none / completed
	Math           int    `json:"math"`            // nilai matematika 0-100
	Reading        int    `json:"reading"`         // nilai membaca 0-100
	Writing        int    `json:"writing"`         // nilai menulis 0-100
}

// daftarMahasiswa adalah variabel GLOBAL: dibuat sekali saat program mulai
// (lihat bagian 1), lalu dibaca oleh semua handler. Data tidak pernah diubah
// setelah dimuat, jadi aman dipakai bersama.
var daftarMahasiswa []Mahasiswa

// bacaCSV membuka file CSV dan mengubah setiap baris menjadi Mahasiswa.
// Fungsi ini mengembalikan (daftar, nil) jika berhasil, atau (nil, error) jika gagal.
func bacaCSV(lokasi string) ([]Mahasiswa, error) {
	file, err := os.Open(lokasi) // buka file untuk dibaca
	if err != nil {
		return nil, err // misalnya file tidak ditemukan
	}
	defer file.Close() // "defer" = jalankan baris ini otomatis saat fungsi selesai, supaya file selalu ditutup

	pembaca := csv.NewReader(file)       // pembaca CSV yang memahami tanda koma dan tanda kutip
	semuaBaris, err := pembaca.ReadAll() // baca seluruh isi file sekaligus menjadi [][]string
	if err != nil {
		return nil, err // misalnya format CSV rusak
	}

	var hasil []Mahasiswa // slice kosong yang akan diisi satu per satu

	// Mulai dari i = 1 karena baris ke-0 adalah judul kolom (header), bukan data.
	for i := 1; i < len(semuaBaris); i++ {
		baris := semuaBaris[i] // satu baris = slice berisi 8 teks

		// Pastikan jumlah kolom benar sebelum diakses, agar tidak terjadi error "index out of range".
		if len(baris) != 8 {
			return nil, fmt.Errorf("baris %d punya %d kolom, seharusnya 8", i+1, len(baris))
		}

		// Kolom nilai masih berupa teks, ubah menjadi angka dengan strconv.Atoi.
		math, err1 := strconv.Atoi(baris[5])
		reading, err2 := strconv.Atoi(baris[6])
		writing, err3 := strconv.Atoi(baris[7])
		if err1 != nil || err2 != nil || err3 != nil {
			return nil, fmt.Errorf("nilai di baris %d bukan angka", i+1)
		}

		// Susun satu Mahasiswa dari kolom-kolom baris ini.
		m := Mahasiswa{
			ID:             i, // baris data pertama (i = 1) menjadi mahasiswa #1
			Gender:         baris[0],
			Ras:            baris[1],
			PendidikanOrtu: baris[2],
			Lunch:          baris[3],
			TestPrep:       baris[4],
			Math:           math,
			Reading:        reading,
			Writing:        writing,
		}
		hasil = append(hasil, m) // tambahkan ke ujung slice
	}
	return hasil, nil // nil = tidak ada error
}

// cariMahasiswa mengambil mahasiswa berdasarkan ID.
// Nilai kedua (bool) memberi tahu apakah ID itu ada.
func cariMahasiswa(id int) (Mahasiswa, bool) {
	if id < 1 || id > len(daftarMahasiswa) {
		return Mahasiswa{}, false // Mahasiswa{} = mahasiswa kosong, false = tidak ditemukan
	}
	// Slice di Go dimulai dari indeks 0, sedangkan ID dimulai dari 1, jadi dikurangi 1.
	return daftarMahasiswa[id-1], true
}

// Statistik berisi ringkasan dataset yang ditampilkan di halaman Data dan Beranda.
type Statistik struct {
	Jumlah              int     `json:"jumlah"`               // banyak mahasiswa
	RataMath            float64 `json:"rata_math"`            // rata-rata nilai math
	RataReading         float64 `json:"rata_reading"`         // rata-rata nilai reading
	RataWriting         float64 `json:"rata_writing"`         // rata-rata nilai writing
	PersenMathKurang60  float64 `json:"persen_math_kurang60"` // persentase nilai math < 60
	PersenReadKurang60  float64 `json:"persen_read_kurang60"` // persentase nilai reading < 60
	PersenWriteKurang60 float64 `json:"persen_write_kurang60"`
	PrepSelesai         int     `json:"prep_selesai"`  // test preparation = completed
	Perempuan           int     `json:"perempuan"`     // gender = female
	LakiLaki            int     `json:"laki_laki"`     // gender = male
	LunchStandar        int     `json:"lunch_standar"` // lunch = standard
	LunchGratis         int     `json:"lunch_gratis"`  // lunch = free/reduced
}

// hitungStatistik menelusuri semua mahasiswa sekali dan menjumlahkan yang dibutuhkan.
func hitungStatistik() Statistik {
	var s Statistik // semua kolom otomatis bernilai 0
	totalMath, totalRead, totalWrite := 0, 0, 0
	kurangMath, kurangRead, kurangWrite := 0, 0, 0

	for i := 0; i < len(daftarMahasiswa); i++ {
		m := daftarMahasiswa[i]

		// jumlahkan nilai untuk menghitung rata-rata
		totalMath += m.Math
		totalRead += m.Reading
		totalWrite += m.Writing

		// hitung yang nilainya di bawah 60 (batas yang juga dipakai aturan mengulang matkul)
		if m.Math < 60 {
			kurangMath++
		}
		if m.Reading < 60 {
			kurangRead++
		}
		if m.Writing < 60 {
			kurangWrite++
		}

		// hitung atribut lain
		if m.TestPrep == "completed" {
			s.PrepSelesai++
		}
		if m.Gender == "female" {
			s.Perempuan++
		} else {
			s.LakiLaki++
		}
		if m.Lunch == "standard" {
			s.LunchStandar++
		} else {
			s.LunchGratis++
		}
	}

	s.Jumlah = len(daftarMahasiswa)
	if s.Jumlah == 0 {
		return s // hindari pembagian dengan nol jika CSV kosong
	}
	n := float64(s.Jumlah) // ubah ke float64 agar hasil bagi punya angka desimal
	s.RataMath = float64(totalMath) / n
	s.RataReading = float64(totalRead) / n
	s.RataWriting = float64(totalWrite) / n
	s.PersenMathKurang60 = float64(kurangMath) / n * 100
	s.PersenReadKurang60 = float64(kurangRead) / n * 100
	s.PersenWriteKurang60 = float64(kurangWrite) / n * 100
	return s
}

// ============================================================================
// BAGIAN 3 — KATALOG MATA KULIAH DAN ATURAN MEMBENTUK RIWAYAT
// ============================================================================
// Masalah: CSV Kaggle TIDAK punya kolom riwayat mata kuliah.
// Solusi: riwayat setiap mahasiswa DIBENTUK dari nilainya dengan aturan tetap,
// sehingga hasilnya masuk akal (nilai math tinggi -> matkul matematika diambil
// lebih awal) dan selalu sama setiap kali program dijalankan.
//
// Katalog: 4 jalur x 12 matkul + 1 matkul matrikulasi = 49 matkul.
// Di dalam satu jalur, urutan matkul = urutan prasyarat (101 harus sebelum 102).
// ============================================================================

// MataKuliah adalah satu matkul di katalog.
type MataKuliah struct {
	Kode string `json:"kode"` // contoh "MAT101"; kode inilah yang dibandingkan oleh LCS
	Nama string `json:"nama"` // contoh "Kalkulus I"
}

// Jalur adalah sekelompok matkul yang harus diambil berurutan.
type Jalur struct {
	Kode   string       `json:"kode"`   // MAT, BHS, TLS, atau UMM
	Nama   string       `json:"nama"`   // nama jalur untuk ditampilkan
	Bobot  string       `json:"bobot"`  // penjelasan bobot (dari nilai apa)
	Matkul []MataKuliah `json:"matkul"` // 12 matkul sesuai urutan prasyarat
}

// matkulMatrikulasi hanya diambil mahasiswa yang test preparation = completed.
var matkulMatrikulasi = MataKuliah{Kode: "PRP100", Nama: "Matrikulasi"}

// kodeLuarKatalog dipakai di skenario "terburuk": kode ini tidak ada di katalog,
// jadi tidak akan pernah sama dengan matkul mana pun.
const kodeLuarKatalog = "LUAR"

// semuaJalur adalah katalog lengkap. Indeks 0 = MAT, 1 = BHS, 2 = TLS, 3 = UMM.
// Urutan indeks ini penting karena dipakai lagi di buatRiwayat.
var semuaJalur = []Jalur{
	{Kode: "MAT", Nama: "Kuantitatif", Bobot: "nilai math", Matkul: []MataKuliah{
		{"MAT101", "Kalkulus I"}, {"MAT102", "Kalkulus II"}, {"MAT103", "Fisika Dasar"},
		{"MAT201", "Aljabar Linear"}, {"MAT202", "Matematika Diskrit"}, {"MAT203", "Logika Matematika"},
		{"MAT301", "Statistika"}, {"MAT302", "Probabilitas"}, {"MAT303", "Riset Operasi"},
		{"MAT401", "Metode Numerik"}, {"MAT402", "Analisis Kompleksitas Algoritma"}, {"MAT403", "Kriptografi"},
	}},
	{Kode: "BHS", Nama: "Literasi", Bobot: "nilai reading", Matkul: []MataKuliah{
		{"BHS101", "Bahasa Indonesia"}, {"BHS102", "Bahasa Inggris I"}, {"BHS103", "Bahasa Inggris II"},
		{"BHS201", "Membaca Kritis"}, {"BHS202", "Literasi Informasi"}, {"BHS203", "Literasi Data"},
		{"BHS301", "Kajian Pustaka"}, {"BHS302", "English for IT"}, {"BHS303", "Komunikasi Interpersonal"},
		{"BHS401", "Analisis Wacana"}, {"BHS402", "Studi Literatur"}, {"BHS403", "Seminar Literasi"},
	}},
	{Kode: "TLS", Nama: "Penulisan", Bobot: "nilai writing", Matkul: []MataKuliah{
		{"TLS101", "Penulisan Akademik"}, {"TLS102", "Teknik Presentasi"}, {"TLS103", "Penulisan Ilmiah"},
		{"TLS201", "Dokumentasi Teknis"}, {"TLS202", "Metodologi Penelitian"}, {"TLS203", "Penulisan Laporan"},
		{"TLS301", "Jurnalistik Sains"}, {"TLS302", "Proposal Penelitian"}, {"TLS303", "Publikasi Ilmiah"},
		{"TLS401", "Seminar Proposal"}, {"TLS402", "Proposal TA"}, {"TLS403", "Tugas Akhir"},
	}},
	{Kode: "UMM", Nama: "Umum", Bobot: "tetap 60", Matkul: []MataKuliah{
		{"UMM101", "Pancasila"}, {"UMM102", "Kewarganegaraan"}, {"UMM103", "Agama"},
		{"UMM104", "Olahraga"}, {"UMM201", "Kewirausahaan"}, {"UMM202", "Etika Profesi"},
		{"UMM203", "Manajemen Proyek"}, {"UMM301", "Kerja Praktik"}, {"UMM302", "Kepemimpinan"},
		{"UMM303", "Sosioteknologi"}, {"UMM401", "KKN"}, {"UMM402", "Pengabdian Masyarakat"},
	}},
}

// jumlahMatkul menghitung total matkul di katalog (1 matrikulasi + 4 x 12 = 49).
func jumlahMatkul() int {
	total := 1 // mulai dari 1 untuk PRP100
	for i := 0; i < len(semuaJalur); i++ {
		total += len(semuaJalur[i].Matkul)
	}
	return total
}

// buatRiwayat membentuk urutan n kode matkul untuk satu mahasiswa.
//
// Aturan (juga ditampilkan di halaman "Data"):
//  1. Seed acak = ID mahasiswa -> ID yang sama selalu menghasilkan riwayat yang sama.
//  2. Test prep "completed" -> matkul pertama PRP100.
//  3. Setiap langkah memilih satu jalur yang belum habis, peluangnya sebanding bobot:
//     MAT = nilai math, BHS = nilai reading, TLS = nilai writing, UMM = 60.
//  4. Dari jalur itu diambil matkul berikutnya sesuai urutan prasyarat.
//  5. Jika nilai jalur < 60, ada peluang (60 - nilai)% matkul itu harus diulang.
//     Nilai jalur UMM = rata-rata ketiga nilai.
//  6. Jika semua jalur habis sebelum n tercapai, kurikulum diulang dari awal
//     (hanya terjadi di uji skala besar, n sampai 10.000).
func buatRiwayat(m Mahasiswa, n int) []string {
	// Aturan 1: pembangkit acak dengan seed = ID. Seed yang sama -> deret angka acak yang sama.
	acak := rand.New(rand.NewSource(int64(m.ID)))

	// Nilai tiap jalur, urutannya sama dengan semuaJalur: MAT, BHS, TLS, UMM.
	rataRata := (m.Math + m.Reading + m.Writing) / 3
	nilai := []int{m.Math, m.Reading, m.Writing, rataRata}

	// Bobot peluang tiap jalur. Ditambah 1 supaya nilai 0 tetap punya peluang kecil.
	bobot := []int{m.Math + 1, m.Reading + 1, m.Writing + 1, 60}

	// posisi[j] = indeks matkul berikutnya yang akan diambil di jalur j (mulai dari 0).
	posisi := []int{0, 0, 0, 0}

	riwayat := []string{} // hasil akhir: daftar kode matkul

	// Aturan 2: matrikulasi lebih dulu bagi yang menyelesaikan test preparation.
	if m.TestPrep == "completed" && n > 0 {
		riwayat = append(riwayat, matkulMatrikulasi.Kode)
	}

	// Ulangi sampai panjang riwayat mencapai n.
	for len(riwayat) < n {
		// Jumlahkan bobot jalur yang MASIH punya matkul (belum habis).
		totalBobot := 0
		for j := 0; j < len(semuaJalur); j++ {
			if posisi[j] < len(semuaJalur[j].Matkul) {
				totalBobot += bobot[j]
			}
		}

		// Aturan 6: semua jalur sudah habis -> kembali ke awal kurikulum.
		if totalBobot == 0 {
			for j := 0; j < len(posisi); j++ {
				posisi[j] = 0
			}
			continue // lanjut ke putaran berikutnya tanpa menambah matkul
		}

		// Aturan 3: pilih jalur secara acak berbobot.
		// Bayangkan garis sepanjang totalBobot yang dibagi menjadi potongan sepanjang bobot tiap jalur.
		// Ambil satu titik acak di garis itu, lalu cari potongan mana yang berisi titik tersebut.
		titik := acak.Intn(totalBobot) // angka acak 0 sampai totalBobot-1
		jalurTerpilih := 0
		for j := 0; j < len(semuaJalur); j++ {
			if posisi[j] >= len(semuaJalur[j].Matkul) {
				continue // jalur yang sudah habis dilewati (tidak punya potongan)
			}
			if titik < bobot[j] {
				jalurTerpilih = j // titik jatuh di potongan jalur ini
				break
			}
			titik -= bobot[j] // geser titik ke potongan berikutnya
		}

		// Aturan 4: ambil matkul berikutnya di jalur terpilih.
		matkul := semuaJalur[jalurTerpilih].Matkul[posisi[jalurTerpilih]]
		riwayat = append(riwayat, matkul.Kode)

		// Aturan 5: peluang harus mengulang jika nilai jalur di bawah 60.
		peluangUlang := 0.0
		if nilai[jalurTerpilih] < 60 {
			peluangUlang = float64(60-nilai[jalurTerpilih]) / 100 // contoh nilai 40 -> 0.20 (20%)
		}
		// acak.Float64() menghasilkan angka 0.0 sampai 1.0.
		// Jika angkanya >= peluangUlang, mahasiswa LULUS dan maju ke matkul berikutnya.
		// Jika tidak, posisi tidak maju, jadi matkul yang sama akan muncul lagi nanti.
		if acak.Float64() >= peluangUlang {
			posisi[jalurTerpilih]++
		}
	}
	return riwayat
}

// ============================================================================
// BAGIAN 4 — ALGORITMA LONGEST COMMON SUBSEQUENCE (INTI TUGAS)
// ============================================================================
// LCS mencari urutan matkul terpanjang yang muncul di KEDUA riwayat dengan
// urutan yang sama (tidak harus berdampingan).
//
// Contoh:  A = MAT101, BHS101, MAT102, TLS101
//          B = MAT101, MAT102, BHS101
//          LCS = MAT101, MAT102  (panjang 2)
//
// Definisi: L(i, j) = panjang LCS dari i matkul pertama A dan j matkul pertama B.
//   L(i, j) = 0                              jika i = 0 atau j = 0
//   L(i, j) = L(i-1, j-1) + 1                jika A[i] = B[j]
//   L(i, j) = max(L(i-1, j), L(i, j-1))      jika A[i] != B[j]
// Jawaban akhirnya ada di L(n, m).
//
// Dua cara menghitung rumus yang SAMA:
//   - Iteratif (bottom-up): isi tabel baris demi baris dengan dua loop.
//   - Rekursif (top-down) + memo: fungsi memanggil dirinya sendiri, hasilnya
//     disimpan di tabel memo agar tidak dihitung dua kali.
// Kompleksitas waktu keduanya O(n·m).
//
// Kenapa tabel memakai int16 (bukan int)?
//   Nilai L paling besar = 10.000 (n maksimal), masih muat di int16 (maks 32.767).
//   int16 butuh 2 byte, int butuh 8 byte. Untuk n = m = 10.000 tabelnya berisi
//   100 juta sel: int16 = 200 MB, int = 800 MB. Jadi int16 jauh lebih hemat.
// ============================================================================

// buatTabel membuat tabel 2 dimensi berukuran (n+1) x (m+1).
// Semua sel diisi dengan isiAwal. Iteratif memakai 0, rekursif memakai -1
// (-1 artinya "belum pernah dihitung").
func buatTabel(n int, m int, isiAwal int16) [][]int16 {
	tabel := make([][]int16, n+1) // buat n+1 baris (baris 0 sampai n)
	for i := 0; i <= n; i++ {
		tabel[i] = make([]int16, m+1) // tiap baris punya m+1 kolom; make otomatis mengisi 0
		if isiAwal != 0 {
			for j := 0; j <= m; j++ {
				tabel[i][j] = isiAwal // isi manual hanya jika nilai awalnya bukan 0
			}
		}
	}
	return tabel
}

// ----------------------------------------------------------------------------
// 1. LCS ITERATIF (DP bottom-up)
// ----------------------------------------------------------------------------

// lcsIteratif menghitung LCS dengan mengisi tabel L dari kiri atas ke kanan bawah.
// Mengembalikan panjang LCS dan tabelnya (tabel dipakai untuk mencari isi LCS
// dan untuk digambar di website).
// Waktu: Theta(n·m) di semua kasus, karena kedua loop SELALU berjalan penuh.
// Ruang: Theta(n·m) untuk tabel.
func lcsIteratif(a []string, b []string) (int, [][]int16) {
	n := len(a)             // panjang riwayat A
	m := len(b)             // panjang riwayat B
	L := buatTabel(n, m, 0) // baris 0 dan kolom 0 sudah bernilai 0 (kasus dasar)

	for i := 1; i <= n; i++ { // untuk setiap matkul di A ...
		for j := 1; j <= m; j++ { // ... bandingkan dengan setiap matkul di B
			// a[i-1] karena slice mulai dari indeks 0, sedangkan tabel mulai dari 1
			if a[i-1] == b[j-1] {
				// matkul sama: LCS bertambah 1 dari kondisi sebelum kedua matkul ini
				L[i][j] = L[i-1][j-1] + 1
			} else if L[i-1][j] >= L[i][j-1] {
				// matkul beda: ambil yang lebih besar antara sel atas ...
				L[i][j] = L[i-1][j]
			} else {
				// ... atau sel kiri
				L[i][j] = L[i][j-1]
			}
		}
	}
	return int(L[n][m]), L // jawaban ada di pojok kanan bawah
}

// ----------------------------------------------------------------------------
// 2. LCS REKURSIF (top-down) DENGAN MEMO
// ----------------------------------------------------------------------------

// pencariRekursif menyimpan data yang dibutuhkan fungsi rekursif,
// supaya tidak perlu dikirim ulang lewat parameter di setiap pemanggilan.
type pencariRekursif struct {
	a               []string  // riwayat A
	b               []string  // riwayat B
	memo            [][]int16 // memo[i][j] = hasil L(i, j), atau -1 jika belum dihitung
	jumlahPanggilan int       // dihitung untuk analisis: berapa kali fungsi L dipanggil
}

// L menghitung L(i, j) secara rekursif.
// Tanda (p *pencariRekursif) artinya L adalah "method" milik pencariRekursif.
// Tanda * (pointer) dipakai agar perubahan memo dan jumlahPanggilan tersimpan
// di struct yang sama, bukan di salinannya.
func (p *pencariRekursif) L(i int, j int) int16 {
	p.jumlahPanggilan++ // catat setiap pemanggilan

	// Kasus dasar: salah satu riwayat kosong -> LCS-nya 0.
	if i == 0 || j == 0 {
		return 0
	}

	// Sudah pernah dihitung? Langsung kembalikan dari memo (inilah inti memoization).
	if p.memo[i][j] != -1 {
		return p.memo[i][j]
	}

	var hasil int16
	if p.a[i-1] == p.b[j-1] {
		// matkul sama: 1 + LCS tanpa kedua matkul ini
		hasil = p.L(i-1, j-1) + 1
	} else {
		// matkul beda: coba buang matkul terakhir A, lalu coba buang matkul terakhir B
		atas := p.L(i-1, j)
		kiri := p.L(i, j-1)
		if atas >= kiri {
			hasil = atas
		} else {
			hasil = kiri
		}
	}

	p.memo[i][j] = hasil // simpan agar pemanggilan berikutnya tidak menghitung ulang
	return hasil
}

// lcsRekursifMemo menyiapkan pencariRekursif lalu memanggil L(n, m).
// Mengembalikan panjang LCS, tabel memo, dan jumlah pemanggilan fungsi.
// Waktu: kasus terburuk O(n·m) (setiap keadaan dihitung sekali);
//
//	kasus terbaik (A = B) hanya n+1 pemanggilan, tetapi membuat memo
//	tetap butuh O(n·m) karena seluruh tabel diisi -1 di awal.
//
// Ruang: O(n·m) untuk memo + tumpukan (stack) rekursi sedalam n+m.
func lcsRekursifMemo(a []string, b []string) (int, [][]int16, int) {
	p := pencariRekursif{
		a:    a,
		b:    b,
		memo: buatTabel(len(a), len(b), -1), // -1 = belum dihitung
	}
	panjang := p.L(len(a), len(b)) // mulai dari pojok kanan bawah

	// Kasus dasar (baris 0 dan kolom 0) tidak pernah disimpan di memo.
	// Isi dengan 0 supaya tabel rapi ketika ditampilkan dan saat mencari isi LCS.
	for i := 0; i <= len(a); i++ {
		p.memo[i][0] = 0
	}
	for j := 0; j <= len(b); j++ {
		p.memo[0][j] = 0
	}
	return int(panjang), p.memo, p.jumlahPanggilan
}

// ----------------------------------------------------------------------------
// 3. MENCARI ISI LCS DARI TABEL (backtracking)
// ----------------------------------------------------------------------------

// ambilIsiLCS berjalan mundur dari pojok kanan bawah tabel untuk menemukan
// matkul mana saja yang membentuk LCS.
// Mengembalikan: daftar kode matkul LCS, posisinya di riwayat A, dan posisinya di riwayat B.
// Bisa dipakai untuk tabel iteratif maupun memo rekursif, karena jalur mundur
// hanya melewati sel yang memang sudah dihitung.
func ambilIsiLCS(L [][]int16, a []string, b []string) ([]string, []int, []int) {
	i := len(a) // mulai dari baris terakhir
	j := len(b) // dan kolom terakhir
	isi := []string{}
	posisiA := []int{}
	posisiB := []int{}

	for i > 0 && j > 0 {
		if a[i-1] == b[j-1] {
			// matkul sama: termasuk LCS, catat lalu mundur diagonal
			isi = append(isi, a[i-1])
			posisiA = append(posisiA, i-1)
			posisiB = append(posisiB, j-1)
			i--
			j--
		} else if L[i-1][j] >= L[i][j-1] {
			i-- // nilai berasal dari sel atas
		} else {
			j-- // nilai berasal dari sel kiri
		}
	}

	// Karena berjalan mundur, hasilnya terbalik (dari belakang ke depan).
	// Salin ulang dari elemen terakhir ke elemen pertama supaya urutannya benar.
	hasilIsi := []string{}
	hasilA := []int{}
	hasilB := []int{}
	for k := len(isi) - 1; k >= 0; k-- {
		hasilIsi = append(hasilIsi, isi[k])
		hasilA = append(hasilA, posisiA[k])
		hasilB = append(hasilB, posisiB[k])
	}
	return hasilIsi, hasilA, hasilB
}

// ============================================================================
// BAGIAN 5 — MENGUKUR RUNNING TIME DAN MENYIAPKAN SKENARIO UJI
// ============================================================================
// Mengukur waktu terdengar mudah (catat jam sebelum & sesudah), tetapi ada
// tiga masalah yang ditangani di sini:
//   1. Untuk n kecil, satu kali LCS selesai dalam hitungan nanodetik, lebih
//      cepat dari ketelitian jam komputer. Solusi: jalankan berkali-kali
//      dalam satu putaran, lalu bagi waktunya.
//   2. Hasil satu pengukuran bisa terganggu program lain di laptop.
//      Solusi: ukur beberapa putaran, lalu ambil nilai tengah (median).
//   3. Untuk n besar, tabel berukuran ratusan MB. Sisa tabel lama dibersihkan
//      dulu (garbage collection) supaya tidak ikut memperlambat pengukuran.
// ============================================================================

// ukurWaktu menjalankan fungsi yang diberikan beberapa kali dan mengembalikan
// median waktu SATU kali eksekusi dalam milidetik.
//
// Parameter "fungsi func()" artinya kita mengirim sebuah FUNGSI sebagai nilai.
// Contoh pemakaian:  ukurWaktu(func() { lcsIteratif(a, b) }, n*m, 5)
// Dengan cara ini satu fungsi ukurWaktu bisa dipakai untuk iteratif maupun rekursif.
//
// jumlahSel = n * m, dipakai untuk menentukan berapa kali fungsi diulang per putaran.
// ulang     = berapa putaran yang diukur (hasil akhirnya median dari putaran-putaran ini).
func ukurWaktu(fungsi func(), jumlahSel int, ulang int) float64 {
	// Masalah 1: makin kecil inputnya, makin banyak pengulangan dalam satu putaran,
	// supaya setiap putaran berlangsung cukup lama untuk diukur dengan teliti.
	kaliPerPutaran := 1
	if jumlahSel <= 100 {
		kaliPerPutaran = 20000
	} else if jumlahSel <= 10000 {
		kaliPerPutaran = 500
	} else if jumlahSel <= 1000000 {
		kaliPerPutaran = 5
	}

	inputBesar := jumlahSel > 1000000 // lebih dari 1 juta sel = tabel di atas 2 MB

	// Pemanasan: satu kali jalan tanpa diukur, agar memori dan cache CPU "siap".
	// Untuk input besar dilewati karena satu kali jalan saja sudah lama.
	if !inputBesar {
		fungsi()
	}

	hasil := []float64{} // waktu setiap putaran dalam milidetik
	for p := 0; p < ulang; p++ {
		// Masalah 3: bersihkan sisa tabel lama sebelum mulai mengukur (di luar pengukuran).
		if inputBesar {
			runtime.GC()
		}

		mulai := time.Now() // catat jam sebelum mulai
		for k := 0; k < kaliPerPutaran; k++ {
			fungsi()
		}
		lama := time.Since(mulai) // berapa lama semua pengulangan berjalan

		// Ubah ke milidetik (1 ms = 1.000.000 ns), lalu bagi dengan jumlah pengulangan
		// supaya didapat waktu untuk SATU kali eksekusi.
		ms := float64(lama.Nanoseconds()) / 1000000 / float64(kaliPerPutaran)
		hasil = append(hasil, ms)
	}

	// Masalah 2: urutkan, lalu ambil nilai di tengah (median).
	// Median tidak terpengaruh satu-dua pengukuran yang kebetulan lambat.
	sort.Float64s(hasil)
	return hasil[len(hasil)/2]
}

// siapkanSkenario membuat dua riwayat sepanjang n sesuai skenario uji:
//   - "acak"     : riwayat mahasiswa A dibandingkan dengan riwayat mahasiswa B (kasus umum)
//   - "terbaik"  : riwayat A dibandingkan dengan dirinya sendiri (semua matkul cocok)
//   - "terburuk" : riwayat A dibandingkan dengan riwayat yang isinya kode di luar katalog,
//     jadi tidak ada satu pun matkul yang sama
func siapkanSkenario(skenario string, a Mahasiswa, b Mahasiswa, n int) ([]string, []string, error) {
	riwayatA := buatRiwayat(a, n)

	if skenario == "acak" {
		riwayatB := buatRiwayat(b, n)
		return riwayatA, riwayatB, nil
	}

	if skenario == "terbaik" {
		// Untuk rekursif + memo, ini kasus terbaik: setiap langkah langsung cocok
		// dan turun diagonal, jadi hanya n+1 pemanggilan.
		return riwayatA, riwayatA, nil
	}

	if skenario == "terburuk" {
		// Tidak ada yang cocok, jadi rekursif harus mengunjungi semua n x m keadaan.
		riwayatB := make([]string, n)
		for i := 0; i < n; i++ {
			riwayatB[i] = kodeLuarKatalog
		}
		return riwayatA, riwayatB, nil
	}

	// Nama skenario salah (bukan acak/terbaik/terburuk).
	return nil, nil, fmt.Errorf("skenario %q tidak dikenal, pilih acak, terbaik, atau terburuk", skenario)
}

// ============================================================================
// BAGIAN 6 — MENERIMA PERMINTAAN DARI BROWSER DAN MENGIRIM JAWABAN JSON
// ============================================================================
// Website (JavaScript di folder web/assets) tidak menghitung LCS sendiri.
// Ia mengirim permintaan ke server, misalnya:
//   POST /api/bandingkan  {"a":1, "b":3, "n":48, "m":48, "algoritma":"iteratif"}
// lalu server menjawab dengan JSON berisi hasil LCS dan running time.
//
// Setiap handler punya bentuk yang sama:
//   func namaHandler(w http.ResponseWriter, r *http.Request)
//   - r berisi permintaan dari browser (alamat, method, isi/body)
//   - w dipakai untuk menulis jawaban kembali ke browser
// ============================================================================

// Batas-batas input agar server tidak kehabisan memori.
const maksN = 10000   // panjang riwayat maksimal (tabel 10.000 x 10.000 = 200 MB)
const maksTabel = 120 // tabel DP hanya dikirim ke browser untuk digambar bila n dan m <= 120
const ulangBawaan = 5 // jumlah putaran pengukuran jika tidak ditentukan

// ----------------------------------------------------------------------------
// Fungsi bantu untuk mengirim jawaban
// ----------------------------------------------------------------------------

// kirimJSON mengubah "isi" menjadi JSON lalu mengirimnya ke browser.
// Tipe interface{} artinya parameter ini boleh berisi tipe apa saja (struct, map, slice).
func kirimJSON(w http.ResponseWriter, kodeStatus int, isi interface{}) {
	w.Header().Set("Content-Type", "application/json") // beri tahu browser bahwa isinya JSON
	w.WriteHeader(kodeStatus)                          // contoh 200 = berhasil, 400 = input salah
	json.NewEncoder(w).Encode(isi)                     // tulis JSON langsung ke jawaban
}

// kirimError mengirim pesan error dalam bentuk {"error": "pesan"}.
// JavaScript di browser membaca kolom "error" ini lalu menampilkannya ke pengguna.
func kirimError(w http.ResponseWriter, kodeStatus int, pesan string) {
	isi := map[string]string{"error": pesan}
	kirimJSON(w, kodeStatus, isi)
}

// cekPanjang memastikan panjang riwayat berada di rentang 1 sampai maksN.
func cekPanjang(nama string, nilai int) error {
	if nilai < 1 || nilai > maksN {
		return fmt.Errorf("%s harus 1 sampai %d", nama, maksN)
	}
	return nil
}

// ----------------------------------------------------------------------------
// GET /api/info — ringkasan untuk halaman Beranda dan Data
// ----------------------------------------------------------------------------

// Lingkungan mencatat spesifikasi komputer yang menjalankan uji (perlu ditulis di laporan).
type Lingkungan struct {
	VersiGo    string `json:"versi_go"`   // contoh go1.22.1
	OS         string `json:"os"`         // windows, linux, darwin (macOS)
	Arsitektur string `json:"arsitektur"` // amd64, arm64
	JumlahCPU  int    `json:"jumlah_cpu"` // jumlah inti CPU logis
}

// JawabanInfo adalah bentuk JSON dari /api/info.
type JawabanInfo struct {
	JumlahMahasiswa int        `json:"jumlah_mahasiswa"`
	JumlahMatkul    int        `json:"jumlah_matkul"`
	MaksN           int        `json:"maks_n"`
	Statistik       Statistik  `json:"statistik"`
	Matrikulasi     MataKuliah `json:"matrikulasi"`
	Jalur           []Jalur    `json:"jalur"`
	Lingkungan      Lingkungan `json:"lingkungan"`
}

// ambilLingkungan membaca info komputer dari paket runtime.
func ambilLingkungan() Lingkungan {
	return Lingkungan{
		VersiGo:    runtime.Version(),
		OS:         runtime.GOOS,
		Arsitektur: runtime.GOARCH,
		JumlahCPU:  runtime.NumCPU(),
	}
}

func handlerInfo(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet { // alamat ini hanya untuk membaca data
		kirimError(w, http.StatusMethodNotAllowed, "gunakan method GET")
		return
	}
	jawaban := JawabanInfo{
		JumlahMahasiswa: len(daftarMahasiswa),
		JumlahMatkul:    jumlahMatkul(),
		MaksN:           maksN,
		Statistik:       hitungStatistik(),
		Matrikulasi:     matkulMatrikulasi,
		Jalur:           semuaJalur,
		Lingkungan:      ambilLingkungan(),
	}
	kirimJSON(w, http.StatusOK, jawaban)
}

// ----------------------------------------------------------------------------
// GET /api/mahasiswa?halaman=1&jumlah=10   -> satu halaman daftar mahasiswa
// GET /api/mahasiswa?id=17                 -> satu mahasiswa saja
// ----------------------------------------------------------------------------

// JawabanMahasiswa adalah bentuk JSON dari /api/mahasiswa.
type JawabanMahasiswa struct {
	Total         int         `json:"total"`          // jumlah seluruh mahasiswa di CSV
	Halaman       int         `json:"halaman"`        // halaman yang sedang ditampilkan
	JumlahHalaman int         `json:"jumlah_halaman"` // banyak halaman seluruhnya
	Data          []Mahasiswa `json:"data"`           // mahasiswa di halaman ini
}

func handlerMahasiswa(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		kirimError(w, http.StatusMethodNotAllowed, "gunakan method GET")
		return
	}
	query := r.URL.Query() // bagian setelah tanda ? di alamat, contoh id=17

	// --- Mode 1: cari satu mahasiswa berdasarkan ID ---
	teksID := query.Get("id") // "" jika tidak ada ?id= di alamat
	if teksID != "" {
		id, err := strconv.Atoi(teksID)
		if err != nil {
			kirimError(w, http.StatusBadRequest, "ID harus berupa angka")
			return
		}
		jawaban := JawabanMahasiswa{Total: len(daftarMahasiswa), Halaman: 1, JumlahHalaman: 1, Data: []Mahasiswa{}}
		m, ada := cariMahasiswa(id)
		if ada {
			jawaban.Data = append(jawaban.Data, m)
		}
		// Jika tidak ada, Data dibiarkan kosong; browser akan menampilkan "tidak ditemukan".
		kirimJSON(w, http.StatusOK, jawaban)
		return
	}

	// --- Mode 2: satu halaman daftar ---
	halaman, err := strconv.Atoi(query.Get("halaman"))
	if err != nil || halaman < 1 {
		halaman = 1 // nilai bawaan jika kosong atau salah
	}
	jumlah, err := strconv.Atoi(query.Get("jumlah"))
	if err != nil || jumlah < 1 || jumlah > 100 {
		jumlah = 10 // 10 baris per halaman
	}

	total := len(daftarMahasiswa)
	jumlahHalaman := (total + jumlah - 1) / jumlah // pembagian dibulatkan ke atas
	if halaman > jumlahHalaman {
		halaman = jumlahHalaman // jangan melebihi halaman terakhir
	}

	awal := (halaman - 1) * jumlah // indeks pertama di halaman ini
	akhir := awal + jumlah         // indeks setelah yang terakhir
	if akhir > total {
		akhir = total // halaman terakhir mungkin tidak penuh
	}

	jawaban := JawabanMahasiswa{
		Total:         total,
		Halaman:       halaman,
		JumlahHalaman: jumlahHalaman,
		Data:          daftarMahasiswa[awal:akhir], // potongan slice dari awal sampai sebelum akhir
	}
	kirimJSON(w, http.StatusOK, jawaban)
}

// ----------------------------------------------------------------------------
// POST /api/bandingkan — bandingkan riwayat dua mahasiswa
// ----------------------------------------------------------------------------

// PermintaanBandingkan adalah isi JSON yang dikirim browser.
type PermintaanBandingkan struct {
	A         int    `json:"a"`         // ID mahasiswa A
	B         int    `json:"b"`         // ID mahasiswa B
	N         int    `json:"n"`         // panjang riwayat A
	M         int    `json:"m"`         // panjang riwayat B (0 = sama dengan n)
	Algoritma string `json:"algoritma"` // "iteratif" atau "rekursif"
}

// JawabanBandingkan adalah isi JSON yang dikirim kembali ke browser.
type JawabanBandingkan struct {
	A               Mahasiswa `json:"a"`
	B               Mahasiswa `json:"b"`
	N               int       `json:"n"`
	M               int       `json:"m"`
	Algoritma       string    `json:"algoritma"`
	RiwayatA        []string  `json:"riwayat_a"` // n kode matkul mahasiswa A
	RiwayatB        []string  `json:"riwayat_b"` // m kode matkul mahasiswa B
	IsiLCS          []string  `json:"isi_lcs"`   // urutan matkul bersama terpanjang
	PosisiA         []int     `json:"posisi_a"`  // indeks matkul LCS di riwayat A
	PosisiB         []int     `json:"posisi_b"`  // indeks matkul LCS di riwayat B
	PanjangLCS      int       `json:"panjang_lcs"`
	KemiripanPersen float64   `json:"kemiripan_persen"` // 2 x LCS / (n + m) x 100
	WaktuMs         float64   `json:"waktu_ms"`         // median running time
	Ulang           int       `json:"ulang"`            // jumlah putaran pengukuran
	JumlahOperasi   int       `json:"jumlah_operasi"`   // sel diisi (iteratif) / pemanggilan (rekursif)
	JenisOperasi    string    `json:"jenis_operasi"`    // penjelasan arti JumlahOperasi
	Tabel           [][]int16 `json:"tabel"`            // tabel DP untuk digambar; null jika terlalu besar
	MaksTabel       int       `json:"maks_tabel"`
}

func handlerBandingkan(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost { // perhitungan dikirim lewat POST
		kirimError(w, http.StatusMethodNotAllowed, "gunakan method POST")
		return
	}

	// 1. Baca JSON dari browser ke dalam struct.
	var p PermintaanBandingkan
	err := json.NewDecoder(r.Body).Decode(&p) // &p = alamat p, agar Decode bisa mengisinya
	if err != nil {
		kirimError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	// 2. Periksa input satu per satu, kirim pesan yang jelas jika ada yang salah.
	if p.M == 0 {
		p.M = p.N // jika m tidak diisi, panjang riwayat B = panjang riwayat A
	}
	mahasiswaA, adaA := cariMahasiswa(p.A)
	if !adaA {
		kirimError(w, http.StatusBadRequest, fmt.Sprintf("mahasiswa A dengan ID %d tidak ada (ID 1 sampai %d)", p.A, len(daftarMahasiswa)))
		return
	}
	mahasiswaB, adaB := cariMahasiswa(p.B)
	if !adaB {
		kirimError(w, http.StatusBadRequest, fmt.Sprintf("mahasiswa B dengan ID %d tidak ada (ID 1 sampai %d)", p.B, len(daftarMahasiswa)))
		return
	}
	if err := cekPanjang("panjang riwayat A (n)", p.N); err != nil {
		kirimError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := cekPanjang("panjang riwayat B (m)", p.M); err != nil {
		kirimError(w, http.StatusBadRequest, err.Error())
		return
	}
	if p.Algoritma != "iteratif" && p.Algoritma != "rekursif" {
		kirimError(w, http.StatusBadRequest, "algoritma harus iteratif atau rekursif")
		return
	}

	// 3. Bentuk riwayat kedua mahasiswa (bagian 3).
	riwayatA := buatRiwayat(mahasiswaA, p.N)
	riwayatB := buatRiwayat(mahasiswaB, p.M)

	// 4. Hitung LCS sekali untuk mendapatkan hasil, lalu ukur waktunya.
	jumlahSel := p.N * p.M
	ulang := ulangBawaan
	if jumlahSel > 4000000 {
		ulang = 3 // input besar: kurangi putaran agar pengguna tidak menunggu terlalu lama
	}

	var panjang int
	var tabel [][]int16
	var waktu float64
	var operasi int
	var jenisOperasi string

	if p.Algoritma == "iteratif" {
		panjang, tabel = lcsIteratif(riwayatA, riwayatB)
		waktu = ukurWaktu(func() { lcsIteratif(riwayatA, riwayatB) }, jumlahSel, ulang)
		operasi = jumlahSel
		jenisOperasi = "sel tabel DP diisi"
	} else {
		panjang, tabel, operasi = lcsRekursifMemo(riwayatA, riwayatB)
		waktu = ukurWaktu(func() { lcsRekursifMemo(riwayatA, riwayatB) }, jumlahSel, ulang)
		jenisOperasi = "pemanggilan fungsi rekursif"
	}

	// 5. Cari isi LCS (matkul apa saja) dari tabel.
	isi, posisiA, posisiB := ambilIsiLCS(tabel, riwayatA, riwayatB)

	// 6. Susun jawaban.
	jawaban := JawabanBandingkan{
		A:               mahasiswaA,
		B:               mahasiswaB,
		N:               p.N,
		M:               p.M,
		Algoritma:       p.Algoritma,
		RiwayatA:        riwayatA,
		RiwayatB:        riwayatB,
		IsiLCS:          isi,
		PosisiA:         posisiA,
		PosisiB:         posisiB,
		PanjangLCS:      panjang,
		KemiripanPersen: 2 * float64(panjang) / float64(p.N+p.M) * 100,
		WaktuMs:         waktu,
		Ulang:           ulang,
		JumlahOperasi:   operasi,
		JenisOperasi:    jenisOperasi,
		MaksTabel:       maksTabel,
	}
	// Tabel hanya dikirim jika kecil; tabel 10.000 x 10.000 terlalu besar untuk browser.
	if p.N <= maksTabel && p.M <= maksTabel {
		jawaban.Tabel = tabel
	}
	kirimJSON(w, http.StatusOK, jawaban)
}

// ----------------------------------------------------------------------------
// POST /api/uji — ukur running time untuk SATU ukuran input n
// ----------------------------------------------------------------------------
// Browser memanggil alamat ini berkali-kali (sekali untuk tiap n), sehingga
// tabel dan grafik di website bisa bertambah sedikit demi sedikit.

// PermintaanUji adalah isi JSON dari browser.
type PermintaanUji struct {
	Algoritma []string `json:"algoritma"` // ["iteratif"], ["rekursif"], atau keduanya
	N         int      `json:"n"`         // ukuran input (n = m)
	Skenario  string   `json:"skenario"`  // acak, terbaik, terburuk
	A         int      `json:"a"`         // ID mahasiswa A
	B         int      `json:"b"`         // ID mahasiswa B (hanya untuk skenario acak)
	Ulang     int      `json:"ulang"`     // jumlah putaran pengukuran
}

// JawabanUji berisi satu baris tabel hasil.
// Nilai -1 berarti "tidak diukur" (algoritmanya tidak dipilih).
type JawabanUji struct {
	N                 int        `json:"n"`
	Sel               int        `json:"sel"`         // n x n
	IteratifMs        float64    `json:"iteratif_ms"` // -1 jika tidak diukur
	RekursifMs        float64    `json:"rekursif_ms"` // -1 jika tidak diukur
	Rasio             float64    `json:"rasio"`       // rekursif / iteratif, 0 jika salah satu tidak diukur
	PanjangLCS        int        `json:"panjang_lcs"`
	PanggilanRekursif int        `json:"panggilan_rekursif"` // -1 jika tidak diukur
	Lingkungan        Lingkungan `json:"lingkungan"`
}

func handlerUji(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		kirimError(w, http.StatusMethodNotAllowed, "gunakan method POST")
		return
	}

	// 1. Baca permintaan.
	var p PermintaanUji
	err := json.NewDecoder(r.Body).Decode(&p)
	if err != nil {
		kirimError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	// 2. Periksa input.
	if err := cekPanjang("ukuran input n", p.N); err != nil {
		kirimError(w, http.StatusBadRequest, err.Error())
		return
	}
	pakaiIteratif := false
	pakaiRekursif := false
	for i := 0; i < len(p.Algoritma); i++ {
		if p.Algoritma[i] == "iteratif" {
			pakaiIteratif = true
		} else if p.Algoritma[i] == "rekursif" {
			pakaiRekursif = true
		}
	}
	if !pakaiIteratif && !pakaiRekursif {
		kirimError(w, http.StatusBadRequest, "pilih minimal satu algoritma")
		return
	}
	if p.Ulang < 1 || p.Ulang > 15 {
		p.Ulang = ulangBawaan
	}
	mahasiswaA, adaA := cariMahasiswa(p.A)
	mahasiswaB, adaB := cariMahasiswa(p.B)
	if !adaA || !adaB {
		kirimError(w, http.StatusBadRequest, fmt.Sprintf("ID mahasiswa harus 1 sampai %d", len(daftarMahasiswa)))
		return
	}

	// 3. Siapkan dua riwayat sesuai skenario (bagian 5).
	riwayatA, riwayatB, err := siapkanSkenario(p.Skenario, mahasiswaA, mahasiswaB, p.N)
	if err != nil {
		kirimError(w, http.StatusBadRequest, err.Error())
		return
	}

	// 4. Ukur setiap algoritma yang dipilih.
	hasil := JawabanUji{
		N:                 p.N,
		Sel:               p.N * p.N,
		IteratifMs:        -1,
		RekursifMs:        -1,
		PanggilanRekursif: -1,
		Lingkungan:        ambilLingkungan(),
	}
	if pakaiIteratif {
		hasil.PanjangLCS, _ = lcsIteratif(riwayatA, riwayatB) // tanda _ = abaikan tabelnya
		hasil.IteratifMs = ukurWaktu(func() { lcsIteratif(riwayatA, riwayatB) }, hasil.Sel, p.Ulang)
	}
	if pakaiRekursif {
		hasil.PanjangLCS, _, hasil.PanggilanRekursif = lcsRekursifMemo(riwayatA, riwayatB)
		hasil.RekursifMs = ukurWaktu(func() { lcsRekursifMemo(riwayatA, riwayatB) }, hasil.Sel, p.Ulang)
	}
	if pakaiIteratif && pakaiRekursif && hasil.IteratifMs > 0 {
		hasil.Rasio = hasil.RekursifMs / hasil.IteratifMs // > 1 berarti rekursif lebih lambat
	}

	kirimJSON(w, http.StatusOK, hasil)
}
