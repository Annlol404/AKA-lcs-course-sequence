// Fungsi bersama semua halaman: bilah atas, kaki, ikon, pemanggilan API,
// format angka gaya Indonesia (1.234,5), dan pembuat elemen DOM.

// ====== Isi dengan data kelompok ======
const NAMA_KELOMPOK = "[NAMA KELOMPOK]";
const ANGGOTA = "[Anggota 1], [Anggota 2], [Anggota 3]";
// ======================================

const HALAMAN = [
  { href: "index.html", teks: "Beranda" },
  { href: "bandingkan.html", teks: "Bandingkan" },
  { href: "uji.html", teks: "Uji running time" },
  { href: "data.html", teks: "Data" },
];

// Ikon garis sederhana (24 × 24, mengikuti warna teks).
const IKON = {
  data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  panah: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  buku: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  daftar: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 6l1.2 1.2L7.5 5M4 12l1.2 1.2 2.3-2.2M4 18l1.2 1.2 2.3-2.2"/>',
  persen: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  tabel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  grafik: '<path d="M4 4v16h16"/><path d="M7 15l4-4 3 3 5-6"/>',
  acak: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  unduh: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  gambar: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  cari: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  cek: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  ulang: '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/>',
  lapis: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  main: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
  salin: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  orang: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
};

// Membuat elemen <svg> ikon. Ikon selalu dekoratif (aria-hidden), teks di sebelahnya yang menjelaskan.
function ikon(nama) {
  const t = document.createElement("template");
  t.innerHTML = `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">${IKON[nama]}</svg>`;
  return t.content.firstChild;
}

// el("span", {class: "kode"}, "MAT101") — teks selalu dimasukkan sebagai teks biasa, jadi aman.
function el(tag, attrs = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) {
    if (a == null || a === false) continue;
    e.append(a instanceof Node ? a : document.createTextNode(String(a)));
  }
  return e;
}

const lencana = (teks, warna = "", namaIkon = null) =>
  el("span", { class: `lencana ${warna}` }, namaIkon ? ikon(namaIkon) : null, teks);

// ---------- API ----------
async function apiGet(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Gagal memuat ${url} (kode ${res.status}).`);
  return data;
}

async function apiPost(url, body, signal) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Permintaan ke ${url} gagal (kode ${res.status}).`);
  return data;
}

// Info dataset dipakai beberapa bagian halaman; cukup diminta sekali.
let _info = null;
function ambilInfo() {
  if (!_info) _info = apiGet("/api/info");
  return _info;
}

// ---------- Format angka ----------
const fmtInt = (v) => Number(v).toLocaleString("id-ID");
const fmtDec = (v, d) => Number(v).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
function fmtMs(v) {
  if (v == null || v < 0) return "–";
  if (v === 0) return "0";
  if (v < 0.001) return Number(v.toPrecision(3)).toLocaleString("id-ID", { maximumFractionDigits: 12 });
  if (v < 1) return fmtDec(v, 4);
  if (v < 100) return fmtDec(v, 2);
  return fmtDec(v, 1);
}

const param = (nama) => new URLSearchParams(location.search).get(nama);

function tampilGalat(wadah, pesan) {
  wadah.replaceChildren(el("div", { class: "galat", role: "alert" }, pesan));
}

function sapaan() {
  const jam = new Date().getHours();
  if (jam >= 4 && jam < 11) return "Selamat pagi";
  if (jam >= 11 && jam < 15) return "Selamat siang";
  if (jam >= 15 && jam < 18) return "Selamat sore";
  return "Selamat malam";
}

// Kartu profil mahasiswa dari CSV.
function kartuProfil(huruf, s) {
  const baris = (k, v) => [el("dt", {}, k), el("dd", {}, v)];
  const nilai = (label, v) => el("div", { class: "nilai-ujian" },
    el("span", { class: "lembut" }, label),
    el("div", { class: "bar", role: "img", "aria-label": `${label} ${v} dari 100` }, el("span", { style: `width: ${v}%` })),
    el("b", {}, v));
  return el("section", { class: "kartu profil", "aria-label": `Profil mahasiswa ${huruf}` },
    el("div", { class: "kartu-kepala" },
      el("div", { style: "display: flex; align-items: center; gap: 10px" },
        el("span", { class: `avatar ${huruf.toLowerCase()}` }, huruf),
        el("h2", {}, `Mahasiswa ${huruf}, #${s.id}`)),
      lencana(`baris ${s.id + 1} CSV`, "abu")),
    el("dl", {},
      baris("Gender", s.gender), baris("Ras/etnis", s.ras), baris("Pendidikan orang tua", s.pendidikan_ortu),
      baris("Lunch", s.lunch), baris("Test preparation", s.test_prep)),
    nilai("Math", s.math), nilai("Reading", s.reading), nilai("Writing", s.writing));
}

// Baris-baris semester bergaya daftar jadwal; matkul LCS berwarna lime.
function daftarSemester(kode, posisiLcs, maks = 120) {
  const lcs = new Set(posisiLcs);
  const tampil = kode.slice(0, maks);
  const daftar = el("div", { class: "daftar-smt" });
  for (let s = 0; s * 6 < tampil.length; s++) {
    const isi = tampil.slice(s * 6, s * 6 + 6);
    let cocok = 0;
    const kotak = isi.map((k, x) => {
      const ada = lcs.has(s * 6 + x);
      if (ada) cocok++;
      return el("span", { class: ada ? "kode cocok" : "kode", title: `matkul ke-${s * 6 + x + 1}` }, k);
    });
    daftar.append(el("div", { class: "baris-smt" },
      el("div", {}, el("b", {}, `Smt ${s + 1}`), el("small", {}, `${isi.length} matkul`)),
      el("span", { class: cocok ? "bilah ada" : "bilah", "aria-hidden": "true" }),
      el("div", { class: "kode-6" }, kotak),
      lencana(`${cocok} cocok`, cocok ? "lime" : "abu")));
  }
  if (kode.length > tampil.length) daftar.append(el("p", { class: "petunjuk" }, `Menampilkan ${maks} dari ${fmtInt(kode.length)} matkul.`));
  return daftar;
}

// ---------- Bilah atas & kaki ----------
function pasangKerangka() {
  const sekarang = location.pathname.split("/").pop() || "index.html";
  const atas = document.getElementById("atas");
  const logo = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <rect x="0" y="0" width="5" height="5" rx="1.2" fill="#D4F24E"/><rect x="6.5" y="0" width="5" height="5" rx="1.2" fill="#4A4E55"/><rect x="13" y="0" width="5" height="5" rx="1.2" fill="#4A4E55"/>
    <rect x="0" y="6.5" width="5" height="5" rx="1.2" fill="#4A4E55"/><rect x="6.5" y="6.5" width="5" height="5" rx="1.2" fill="#D4F24E"/><rect x="13" y="6.5" width="5" height="5" rx="1.2" fill="#4A4E55"/>
    <rect x="0" y="13" width="5" height="5" rx="1.2" fill="#4A4E55"/><rect x="6.5" y="13" width="5" height="5" rx="1.2" fill="#4A4E55"/><rect x="13" y="13" width="5" height="5" rx="1.2" fill="#D4F24E"/></svg>`;
  atas.className = "bilah-atas";
  atas.innerHTML = `<a class="merek" href="index.html"><span class="logo">${logo}</span>LCS Matkul</a>
    <nav class="navigasi" aria-label="Navigasi utama">${HALAMAN.map((h) =>
      `<a href="${h.href}"${h.href === sekarang ? ' aria-current="page"' : ""}>${h.teks}</a>`).join("")}</nav>
    <div class="status-data" id="status-data"></div>`;
  const status = document.getElementById("status-data");
  ambilInfo()
    .then((info) => status.replaceChildren(lencana(`${fmtInt(info.jumlah_mahasiswa)} mahasiswa dimuat`, "", "data")))
    .catch(() => status.replaceChildren(lencana("Server Go belum berjalan", "merah")));

  // Ikon di HTML statis ditulis sebagai <span data-ikon="nama"></span>, lalu diganti dengan SVG.
  document.querySelectorAll("[data-ikon]").forEach((x) => x.replaceWith(ikon(x.dataset.ikon)));

  const kaki = document.getElementById("kaki");
  kaki.className = "kaki";
  kaki.replaceChildren(
    el("span", {}, `Tugas Besar Analisis Kompleksitas Algoritma 2026/2027. Kelompok ${NAMA_KELOMPOK}: ${ANGGOTA}`),
    el("span", {}, "Data: Students Performance in Exams (Kaggle)"));
}

document.addEventListener("DOMContentLoaded", pasangKerangka);
