// Halaman Data: ringkasan CSV, tabel berhalaman, katalog matkul.

const $ = (id) => document.getElementById(id);
let halaman = 1;

document.addEventListener("DOMContentLoaded", () => {
  muatInfo();
  muatHalaman(1);
  $("sebelumnya").addEventListener("click", () => muatHalaman(halaman - 1));
  $("berikutnya").addEventListener("click", () => muatHalaman(halaman + 1));
  $("cari").addEventListener("submit", (e) => {
    e.preventDefault();
    const teks = $("cari-id").value.trim();
    if (teks === "") return muatHalaman(1);
    const id = parseInt(teks, 10);
    if (id >= 1) cariID(id);
    else $("info-halaman").textContent = "Masukkan ID berupa angka, misalnya 17.";
  });
  $("cari-id").addEventListener("search", () => { if ($("cari-id").value === "") muatHalaman(1); });
});

async function muatInfo() {
  try {
    const info = await ambilInfo();
    const s = info.statistik;
    $("sumber").textContent = `Sumber: data/StudentsPerformance.csv, ${fmtInt(info.jumlah_mahasiswa)} baris. Setiap baris dianggap satu mahasiswa, dan nomor barisnya menjadi ID.`;

    const kartu = (namaIkon, pil, nilai, satuan, ket) => el("section", { class: "kartu angka-kartu" },
      el("div", { class: "angka-atas" }, el("span", { class: "ikon-bulat" }, ikon(namaIkon)), pil),
      el("div", { class: "nilai-besar" }, nilai, el("small", {}, satuan)),
      el("p", {}, ket));
    const persen = (v) => lencana(`${fmtDec(v, 1)}% di bawah 60`, "merah");
    $("angka").replaceChildren(
      kartu("orang", lencana("CSV", "abu"), fmtInt(s.jumlah), "mahasiswa", "Satu baris dianggap satu mahasiswa"),
      kartu("grafik", persen(s.persen_math_kurang60), fmtDec(s.rata_math, 1), "rata-rata", "Nilai math, bobot jalur MAT"),
      kartu("buku", persen(s.persen_read_kurang60), fmtDec(s.rata_reading, 1), "rata-rata", "Nilai reading, bobot jalur BHS"),
      kartu("daftar", persen(s.persen_write_kurang60), fmtDec(s.rata_writing, 1), "rata-rata", "Nilai writing, bobot jalur TLS"));

    const baris = (label, jumlah) => el("li", {}, el("span", {}, label), el("b", {}, fmtInt(jumlah)),
      el("span", { class: "lembut" }, `${fmtDec(jumlah / s.jumlah * 100, 1)}%`));
    $("atribut").replaceChildren(
      baris("Test preparation completed", s.prep_selesai),
      baris("Perempuan (female)", s.perempuan),
      baris("Laki-laki (male)", s.laki_laki),
      baris("Lunch standard", s.lunch_standar),
      baris("Lunch free/reduced", s.lunch_gratis));

    $("katalog").replaceChildren(...info.jalur.map((j) => el("div", {},
      el("div", { style: "display: flex; align-items: center; gap: 10px" },
        el("span", { class: "ubin abu", style: "font: 600 11px var(--sans)" }, j.kode),
        el("div", {}, el("h3", {}, j.nama), el("p", { class: "petunjuk" }, `bobot: ${j.bobot}`))),
      el("ol", {}, j.matkul.map((m) => el("li", {}, el("code", {}, m.kode), el("span", {}, m.nama)))))));
  } catch (e) {
    tampilGalat($("angka"), e.message);
  }
}

function tampilBaris(data) {
  if (!data.length) {
    $("isi-csv").replaceChildren(el("tr", { class: "kosong" }, el("td", { colspan: 10 }, "Tidak ada mahasiswa dengan ID itu. ID yang tersedia 1 sampai 1.000.")));
    return;
  }
  $("isi-csv").replaceChildren(...data.map((s) => el("tr", {},
    el("td", { class: "ka", style: "font-weight: 600" }, `#${s.id}`),
    el("td", {}, s.gender), el("td", {}, s.ras), el("td", {}, s.pendidikan_ortu),
    el("td", {}, s.lunch), el("td", {}, s.test_prep === "completed" ? lencana("completed", "lime") : lencana("none", "abu")),
    el("td", { class: "ka" }, s.math), el("td", { class: "ka" }, s.reading), el("td", { class: "ka" }, s.writing),
    el("td", { class: "ka" }, el("a", { class: "tombol putih kecil", href: `bandingkan.html?a=${s.id}`, "aria-label": `Bandingkan mahasiswa #${s.id}` }, "Bandingkan")))));
}

async function muatHalaman(p) {
  try {
    const d = await apiGet(`/api/mahasiswa?halaman=${p}&jumlah=10`);
    halaman = d.halaman;
    tampilBaris(d.data);
    const dari = (d.halaman - 1) * 10 + 1;
    $("info-halaman").textContent = `Baris ${fmtInt(dari)} sampai ${fmtInt(dari + d.data.length - 1)} dari ${fmtInt(d.total)}, halaman ${d.halaman} dari ${d.jumlah_halaman}`;
    $("sebelumnya").disabled = halaman <= 1;
    $("berikutnya").disabled = halaman >= d.jumlah_halaman;
  } catch (e) {
    $("isi-csv").replaceChildren(el("tr", { class: "kosong" }, el("td", { colspan: 10 }, e.message)));
  }
}

async function cariID(id) {
  try {
    const d = await apiGet(`/api/mahasiswa?id=${id}`);
    tampilBaris(d.data);
    $("info-halaman").textContent = d.data.length ? `Hasil pencarian ID ${id}. Kosongkan kotak cari untuk kembali ke daftar.` : "";
    $("sebelumnya").disabled = true;
    $("berikutnya").disabled = true;
  } catch (e) {
    $("isi-csv").replaceChildren(el("tr", { class: "kosong" }, el("td", { colspan: 10 }, e.message)));
  }
}
