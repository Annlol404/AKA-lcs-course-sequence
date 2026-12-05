// Beranda: contoh perbandingan mahasiswa #1 dan #3 (48 matkul) langsung dari server.

document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("sapaan").textContent = sapaan();
  pasangBandingkanCepat();

  ambilInfo().then((info) => {
    document.getElementById("ringkas").textContent =
      `${fmtInt(info.jumlah_mahasiswa)} mahasiswa dari CSV siap dibandingkan, dengan katalog ${info.jumlah_matkul} mata kuliah. Contoh di bawah memakai mahasiswa #1 dan #3.`;
  }).catch(() => {});

  const hero = document.getElementById("hero");
  try {
    // Versi iteratif untuk isi halaman, versi rekursif untuk jumlah pemanggilannya.
    const it = await apiPost("/api/bandingkan", { a: 1, b: 3, n: 48, m: 48, algoritma: "iteratif" });
    const rek = await apiPost("/api/bandingkan", { a: 1, b: 3, n: 48, m: 48, algoritma: "rekursif" });
    isiHero(hero, it);
    isiAngka(it, rek);
    document.getElementById("daftar-smt").replaceChildren(daftarSemester(it.riwayat_a, it.posisi_a));
  } catch (e) {
    tampilGalat(hero, `${e.message} Jalankan "go run ." di folder proyek, lalu muat ulang halaman ini.`);
    document.getElementById("daftar-smt").replaceChildren();
  }
});

function isiHero(hero, h) {
  const deret = (huruf, kode, posisi) => {
    const lcs = new Set(posisi);
    return el("div", { class: "deret-kode", "aria-label": `12 matkul pertama riwayat ${huruf}` },
      el("span", { class: "label" }, huruf),
      kode.slice(0, 12).map((k, x) => el("span", { class: `${lcs.has(x) ? "kode cocok" : "kode"}${x >= 6 ? " ekor" : ""}` }, k)));
  };
  hero.replaceChildren(
    el("div", { style: "display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap" },
      lencana("Contoh dari CSV", "", "data"), lencana("Iteratif", "biru")),
    el("div", { style: "display: grid; gap: 8px" },
      el("h2", { id: "judul-hero" }, `Mahasiswa #${h.a.id} dan #${h.b.id}`),
      el("div", { class: "meta" },
        el("span", {}, ikon("buku"), `${h.n} matkul per riwayat`),
        el("span", {}, ikon("kalender"), "8 semester"),
        el("span", {}, ikon("cek"), `${h.panjang_lcs} matkul sama urutannya`))),
    el("div", { style: "display: grid; gap: 6px" }, deret("A", h.riwayat_a, h.posisi_a), deret("B", h.riwayat_b, h.posisi_b)),
    el("div", { class: "hero-bawah" },
      el("div", { style: "display: flex; align-items: center; gap: 10px" },
        el("span", { class: "avatar-tumpuk" }, el("span", { class: "avatar a" }, "A"), el("span", { class: "avatar b" }, "B")),
        el("span", { class: "kecil lembut" }, "Kotak lime adalah matkul yang masuk LCS")),
      el("div", { class: "aksi" },
        el("a", { class: "tombol putih", href: `bandingkan.html?a=${h.a.id}&b=${h.b.id}&n=16&lihat=tabel` }, ikon("tabel"), "Lihat tabel DP"),
        el("a", { class: "tombol lime", href: `bandingkan.html?a=${h.a.id}&b=${h.b.id}` }, ikon("main"), "Buka perbandingan"))));
}

function isiAngka(it, rek) {
  const kartu = (namaIkon, pil, nilai, satuan, keterangan) => el("section", { class: "kartu angka-kartu" },
    el("div", { class: "angka-atas" }, el("span", { class: "ikon-bulat" }, ikon(namaIkon)), pil),
    el("div", { class: "nilai-besar" }, nilai, el("small", {}, satuan)),
    el("p", {}, keterangan));
  document.getElementById("angka").replaceChildren(
    kartu("daftar", lencana(`n = m = ${it.n}`, "lime"), fmtInt(it.panjang_lcs), "matkul", "Panjang LCS mahasiswa #1 dan #3"),
    kartu("persen", lencana("2L / (n + m)", "abu"), fmtDec(it.kemiripan_persen, 1), "%", "Kemiripan kedua riwayat"),
    // Jumlah operasi selalu sama untuk input yang sama (tidak seperti waktu yang naik-turun),
    // jadi cocok untuk menunjukkan kenapa rekursif butuh kerja lebih banyak.
    kartu("ulang", lencana("rekursif", "jingga"), fmtInt(rek.jumlah_operasi), "panggilan",
      `Rekursif memanggil fungsi ${fmtInt(rek.jumlah_operasi)} kali, iteratif mengisi ${fmtInt(it.jumlah_operasi)} sel`));
}

function pasangBandingkanCepat() {
  const a = document.getElementById("cepat-a"), b = document.getElementById("cepat-b");
  document.querySelectorAll(".saran button").forEach((t) => t.addEventListener("click", () => {
    if (t.dataset.acak !== undefined) {
      a.value = 1 + Math.floor(Math.random() * 1000);
      b.value = 1 + Math.floor(Math.random() * 1000);
    } else {
      a.value = t.dataset.a;
      b.value = t.dataset.b;
    }
    a.focus();
  }));
}
