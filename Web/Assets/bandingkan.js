// Halaman Bandingkan: pilih dua mahasiswa, kirim ke /api/bandingkan, tampilkan hasilnya.

const $ = (id) => document.getElementById(id);
const NAMA_ALGO = { iteratif: "Iteratif", rekursif: "Rekursif dengan memo" };

document.addEventListener("DOMContentLoaded", () => {
  // Nilai awal bisa datang dari alamat, misalnya bandingkan.html?a=5&b=9&n=16
  for (const id of ["a", "b"]) if (param(id)) $(id).value = param(id);
  if (param("n")) { $("n").value = param("n"); $("m").value = param("n"); }

  for (const id of ["a", "b"]) {
    let jeda;
    $(id).addEventListener("input", () => { clearTimeout(jeda); jeda = setTimeout(() => ringkas(id), 250); });
    ringkas(id);
  }
  $("acak").addEventListener("click", () => {
    $("a").value = 1 + Math.floor(Math.random() * 1000);
    $("b").value = 1 + Math.floor(Math.random() * 1000);
    ringkas("a"); ringkas("b");
    hitung(true);
  });
  $("form").addEventListener("submit", (e) => { e.preventDefault(); hitung(true); });
  hitung(false).then(() => {
    if (param("lihat") === "tabel" && $("kartu-dp")) $("kartu-dp").scrollIntoView({ block: "start" });
  });
});

// Menampilkan ringkasan mahasiswa di bawah kotak ID.
async function ringkas(id) {
  const target = $(`ringkas-${id}`);
  const v = parseInt($(id).value, 10);
  if (!(v >= 1 && v <= 1000)) { target.textContent = "ID 1 sampai 1.000"; return; }
  try {
    const d = await apiGet(`/api/mahasiswa?id=${v}`);
    const s = d.data[0];
    target.textContent = s ? `${s.gender}, ${s.ras}, nilai ${s.math}/${s.reading}/${s.writing}` : "ID tidak ditemukan";
  } catch { target.textContent = "ID 1 sampai 1.000"; }
}

async function hitung(dariPengguna) {
  const angka = (id) => parseInt($(id).value, 10);
  const body = { a: angka("a"), b: angka("b"), n: angka("n"), m: angka("m"), algoritma: document.querySelector("input[name=algoritma]:checked").value };
  if (!(body.a >= 1 && body.a <= 1000) || !(body.b >= 1 && body.b <= 1000)) return tampilGalat($("pesan"), "ID mahasiswa harus 1 sampai 1.000.");
  if (!(body.n >= 1 && body.n <= 10000) || !(body.m >= 1 && body.m <= 10000)) return tampilGalat($("pesan"), "Panjang riwayat n dan m harus 1 sampai 10.000.");

  $("hitung").disabled = true;
  $("pesan").replaceChildren(el("div", { class: "status" }, el("span", { class: "putar", "aria-hidden": "true" }),
    body.n * body.m > 4e6 ? "Menghitung. Riwayat sepanjang ini bisa butuh beberapa detik." : "Menghitung…"));
  try {
    const h = await apiPost("/api/bandingkan", body);
    $("pesan").replaceChildren();
    tampilHasil(h);
    if (dariPengguna) $("judul-hasil").focus();
  } catch (e) {
    tampilGalat($("pesan"), e.message);
  } finally {
    $("hitung").disabled = false;
  }
}

function tampilHasil(h) {
  const rek = h.algoritma === "rekursif";
  const kartuAngka = (namaIkon, pil, nilai, satuan, ket) => el("section", { class: "kartu angka-kartu" },
    el("div", { class: "angka-atas" }, el("span", { class: "ikon-bulat" }, ikon(namaIkon)), pil),
    el("div", { class: "nilai-besar" }, nilai, el("small", {}, satuan)),
    el("p", {}, ket));

  const isiTampil = h.isi_lcs.slice(0, 200);
  const hero = el("section", { class: "hero", "aria-labelledby": "judul-hasil" },
    el("div", { style: "display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap" },
      lencana("Hasil LCS", "", "cek"), lencana(NAMA_ALGO[h.algoritma], rek ? "jingga" : "biru")),
    el("div", { style: "display: grid; gap: 8px" },
      el("h2", { id: "judul-hasil", tabindex: "-1" },
        h.panjang_lcs ? `${fmtInt(h.panjang_lcs)} matkul muncul berurutan di kedua riwayat` : "Tidak ada matkul yang sama"),
      el("div", { class: "meta" },
        el("span", {}, ikon("orang"), `Mahasiswa #${h.a.id} dan #${h.b.id}`),
        el("span", {}, ikon("buku"), `A ${fmtInt(h.n)} matkul, B ${fmtInt(h.m)} matkul`))),
    h.isi_lcs.length ? el("ol", { class: "urutan-lcs", "aria-label": "Urutan matkul LCS" }, isiTampil.map((k) => el("li", {}, el("span", { class: "kode cocok" }, k)))) : null,
    el("div", { class: "hero-bawah" },
      el("div", { style: "display: flex; align-items: center; gap: 10px" },
        el("span", { class: "avatar-tumpuk" }, el("span", { class: "avatar a" }, "A"), el("span", { class: "avatar b" }, "B")),
        el("span", { class: "kecil lembut" }, h.isi_lcs.length > isiTampil.length ? `Menampilkan ${isiTampil.length} dari ${fmtInt(h.isi_lcs.length)} matkul` : "Urutan sesuai kemunculan di riwayat")),
      h.isi_lcs.length ? el("button", { type: "button", class: "tombol putih", onclick: (e) => salin(e.currentTarget, h.isi_lcs) }, ikon("salin"), "Salin urutan") : null));

  const angka = el("div", { class: "grid-3" },
    kartuAngka("persen", lencana("2L / (n + m)", "abu"), fmtDec(h.kemiripan_persen, 1), "%", "Kemiripan kedua riwayat"),
    kartuAngka("jam", lencana(rek ? "rekursif" : "iteratif", rek ? "jingga" : "biru"), fmtMs(h.waktu_ms), "ms", `Running time, median dari ${h.ulang} pengukuran`),
    kartuAngka("daftar", lencana(rek ? "pemanggilan" : "sel", "abu"), fmtInt(h.jumlah_operasi), "", rek ? "Pemanggilan fungsi rekursif" : "Sel tabel DP yang diisi"));

  const dasbor = el("div", { class: "dasbor", style: "margin-top: 16px" },
    el("div", { class: "kolom" }, hero, angka),
    el("aside", { class: "kolom" }, kartuProfil("A", h.a), kartuProfil("B", h.b)));

  const kartuRiwayat = (huruf, s, kode, posisi) => el("section", { class: "kartu", "aria-label": `Riwayat mahasiswa ${huruf}` },
    el("div", { class: "kartu-kepala" },
      el("div", { style: "display: flex; align-items: center; gap: 10px" }, el("span", { class: `avatar ${huruf.toLowerCase()}` }, huruf), el("h2", {}, `Riwayat #${s.id} per semester`)),
      lencana(`${fmtInt(kode.length)} matkul`, "", "kalender")),
    daftarSemester(kode, posisi));
  const riwayat = el("div", { class: "grid-2 dua-riwayat", style: "margin-top: 16px" },
    kartuRiwayat("A", h.a, h.riwayat_a, h.posisi_a), kartuRiwayat("B", h.b, h.riwayat_b, h.posisi_b));

  const kartuDP = el("section", { class: "kartu", id: "kartu-dp", style: "margin-top: 16px", "aria-labelledby": "judul-dp" });
  $("hasil").replaceChildren(dasbor, riwayat, kartuDP);

  if (!h.tabel) {
    kartuDP.append(el("div", { class: "kartu-kepala" }, el("h2", { id: "judul-dp" }, "Tabel DP")),
      el("p", { class: "lembut" }, `Tabel DP digambar bila n dan m paling banyak ${h.maks_tabel}. Perkecil panjang riwayat untuk melihatnya.`));
    return;
  }
  const wadah = el("div", { class: "wadah-dp" });
  const putar = el("button", { type: "button", class: "tombol putih kecil" }, ikon("ulang"), "Putar ulang pengisian");
  kartuDP.append(
    el("div", { class: "kartu-kepala" },
      el("div", {}, el("h2", { id: "judul-dp" }, "Tabel DP"), el("p", {}, "Baris = riwayat A, kolom = riwayat B. Arahkan kursor ke sel untuk melihat nilainya.")),
      putar),
    el("div", { class: "legenda", style: "margin-bottom: 14px" },
      el("span", {}, el("i", { style: "background: #D4F24E" }), "matkul LCS"),
      el("span", {}, el("i", { style: "background: #C7D8F8" }), "jalur penelusuran balik"),
      el("span", {}, el("i", { style: "background: rgb(214, 226, 248)" }), "nilai L(i, j) besar"),
      rek ? el("span", {}, el("i", { style: "background: linear-gradient(to top right, #fff 44%, #DADDE2 50%, #fff 56%); border: 1px solid #E7E9EC" }), "tidak pernah dihitung") : null),
    el("figure", { style: "margin: 0" }, wadah, el("figcaption", {}, keteranganDP(h))));
  const viz = gambarTabelDP(wadah, { tabel: h.tabel, kodeA: h.riwayat_a, kodeB: h.riwayat_b, animasi: true });
  putar.addEventListener("click", () => viz.putarUlang());
}

function keteranganDP(h) {
  const dasar = `L(${h.n}, ${h.m}) = ${h.panjang_lcs} di pojok kanan bawah adalah panjang LCS.`;
  if (h.algoritma !== "rekursif") return `${dasar} Versi iteratif selalu mengisi seluruh ${fmtInt(h.n * h.m)} sel.`;
  let dihitung = 0;
  for (let i = 1; i <= h.n; i++) for (let j = 1; j <= h.m; j++) if (h.tabel[i][j] >= 0) dihitung++;
  return `${dasar} Versi rekursif hanya menghitung ${fmtInt(dihitung)} dari ${fmtInt(h.n * h.m)} keadaan (${fmtDec(dihitung / (h.n * h.m) * 100, 1)}%). Sel berarsir tidak pernah dikunjungi.`;
}

async function salin(tombol, isi) {
  const label = tombol.lastChild;
  try { await navigator.clipboard.writeText(isi.join(", ")); label.textContent = "Urutan disalin"; }
  catch { label.textContent = "Gagal menyalin"; }
  setTimeout(() => { label.textContent = "Salin urutan"; }, 2000);
}
