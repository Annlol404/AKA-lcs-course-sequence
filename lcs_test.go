// ============================================================================
// lcs_test.go — UNIT TEST
// ============================================================================
// Jalankan dengan:  go test
// Go otomatis menjalankan setiap fungsi yang namanya diawali "Test".
// Jika sebuah pengecekan gagal, t.Errorf mencetak pesan dan test dinyatakan gagal.
// ============================================================================

package main

import "testing" // paket bawaan Go untuk menulis test

// Contoh klasik dari buku algoritma: LCS("ABCBDAB", "BDCABA") = 4 (misalnya "BCBA").
func TestContohBuku(t *testing.T) {
	a := []string{"A", "B", "C", "B", "D", "A", "B"}
	b := []string{"B", "D", "C", "A", "B", "A"}

	panjangIteratif, _ := lcsIteratif(a, b)
	if panjangIteratif != 4 {
		t.Errorf("iteratif: dapat %d, seharusnya 4", panjangIteratif)
	}

	panjangRekursif, _, _ := lcsRekursifMemo(a, b)
	if panjangRekursif != 4 {
		t.Errorf("rekursif: dapat %d, seharusnya 4", panjangRekursif)
	}
}

// Jika salah satu riwayat kosong, LCS harus 0 dan program tidak boleh error.
func TestRiwayatKosong(t *testing.T) {
	kosong := []string{}
	isi := []string{"MAT101", "BHS101"}
	p1, _ := lcsIteratif(kosong, isi)
	p2, _, _ := lcsRekursifMemo(isi, kosong)
	if p1 != 0 || p2 != 0 {
		t.Errorf("LCS dengan riwayat kosong harus 0, dapat %d dan %d", p1, p2)
	}
}

// Iteratif dan rekursif menghitung rumus yang sama, jadi hasilnya harus selalu sama.
// Juga dicek: isi LCS benar-benar muncul berurutan di kedua riwayat.
func TestIteratifSamaDenganRekursif(t *testing.T) {
	a := Mahasiswa{ID: 1, TestPrep: "none", Math: 72, Reading: 72, Writing: 74}
	b := Mahasiswa{ID: 4, TestPrep: "none", Math: 47, Reading: 57, Writing: 44}

	for n := 1; n <= 60; n++ {
		ra := buatRiwayat(a, n)
		rb := buatRiwayat(b, n+5) // panjang berbeda, supaya n != m juga teruji

		p1, tabel := lcsIteratif(ra, rb)
		p2, _, _ := lcsRekursifMemo(ra, rb)
		if p1 != p2 {
			t.Fatalf("n=%d: iteratif %d, rekursif %d", n, p1, p2)
		}

		isi, posA, posB := ambilIsiLCS(tabel, ra, rb)
		if len(isi) != p1 {
			t.Fatalf("n=%d: isi LCS %d matkul, panjang LCS %d", n, len(isi), p1)
		}
		for k := 0; k < len(isi); k++ {
			if ra[posA[k]] != isi[k] || rb[posB[k]] != isi[k] {
				t.Fatalf("n=%d: posisi matkul ke-%d tidak cocok", n, k)
			}
			if k > 0 && (posA[k] <= posA[k-1] || posB[k] <= posB[k-1]) {
				t.Fatalf("n=%d: urutan LCS tidak naik", n)
			}
		}
	}
}

// Kasus terbaik dan terburuk untuk versi rekursif:
//
//	terbaik  (A = B)           -> tepat n+1 pemanggilan
//	terburuk (tidak ada sama)  -> tepat 2·n·n + 1 pemanggilan
func TestJumlahPanggilanRekursif(t *testing.T) {
	a := Mahasiswa{ID: 1, TestPrep: "none", Math: 72, Reading: 72, Writing: 74}
	n := 50

	ra, rb, _ := siapkanSkenario("terbaik", a, a, n)
	panjang, _, panggilan := lcsRekursifMemo(ra, rb)
	if panjang != n || panggilan != n+1 {
		t.Errorf("terbaik: LCS %d dan %d panggilan, seharusnya %d dan %d", panjang, panggilan, n, n+1)
	}

	ra, rb, _ = siapkanSkenario("terburuk", a, a, n)
	panjang, _, panggilan = lcsRekursifMemo(ra, rb)
	if panjang != 0 || panggilan != 2*n*n+1 {
		t.Errorf("terburuk: LCS %d dan %d panggilan, seharusnya 0 dan %d", panjang, panggilan, 2*n*n+1)
	}
}

// Riwayat harus selalu sama untuk ID yang sama, panjangnya tepat n,
// dan diawali PRP100 jika test prep = completed.
func TestAturanRiwayat(t *testing.T) {
	m := Mahasiswa{ID: 2, TestPrep: "completed", Math: 69, Reading: 90, Writing: 88}
	r1 := buatRiwayat(m, 48)
	r2 := buatRiwayat(m, 48)
	if len(r1) != 48 {
		t.Fatalf("panjang riwayat %d, seharusnya 48", len(r1))
	}
	if r1[0] != "PRP100" {
		t.Errorf("matkul pertama %s, seharusnya PRP100", r1[0])
	}
	for i := 0; i < len(r1); i++ {
		if r1[i] != r2[i] {
			t.Fatalf("riwayat berbeda di posisi %d", i)
		}
	}
	// Uji skala besar: n = 1000 harus tetap bisa dibentuk (aturan 6, kurikulum diulang).
	if len(buatRiwayat(m, 1000)) != 1000 {
		t.Errorf("riwayat n = 1000 tidak lengkap")
	}
}

// Skenario yang namanya salah harus menghasilkan error.
func TestSkenarioTidakDikenal(t *testing.T) {
	a := Mahasiswa{ID: 1}
	_, _, err := siapkanSkenario("asal", a, a, 5)
	if err == nil {
		t.Errorf("skenario 'asal' seharusnya error")
	}
}
