// Halaman Uji running time.
// Setiap ukuran n dikirim satu per satu ke /api/uji, jadi tabel dan grafik
// bertambah selama uji berjalan dan uji bisa dihentikan kapan saja.

const $ = (id) => document.getElementById(id);
const PRESET = {
  standar: [1, 10, 50, 100, 500, 1000, 2000, 5000, 10000],
  kecil: [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  sedang: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
  besar: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000],
};
const WARNA = { iter: "#3461D8", rek: "#C25A14", tinta: "#1C1E21", lembut: "#5F6670" };
const NAMA_SKENARIO = {
  acak: (p) => `acak, mahasiswa #${p.a} dan #${p.b}`,
  terbaik: (p) => `kasus terbaik, riwayat #${p.a} dengan dirinya sendiri`,
  terburuk: (p) => `kasus terburuk, riwayat #${p.a} tanpa matkul yang sama`,
};

let ukuran = [...PRESET.standar];
let uji = null;        // { pengaturan, baris: [], lingkungan, detik }
let grafik = null;
let pengendali = null; // AbortController saat uji berjalan

document.addEventListener("DOMContentLoaded", () => {
  tampilUkuran();
  tampilKepala(true, true);
  tampilAngka();
  tampilTemuan();
  $("tambah").addEventListener("click", tambahUkuran);
  $("n-baru").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tambahUkuran(); } });
  $("preset").addEventListener("change", (e) => {
    if (!e.target.value) return;
    ukuran = [...PRESET[e.target.value]];
    e.target.value = "";
    tampilUkuran();
  });
  for (const id of ["pakai-iter", "pakai-rek"]) {
    $(id).addEventListener("change", (e) => {
      if (!$("pakai-iter").checked && !$("pakai-rek").checked) e.target.checked = true; // minimal satu
      if (!uji) tampilKepala($("pakai-iter").checked, $("pakai-rek").checked);
    });
  }
  document.querySelectorAll("input[name=skala]").forEach((r) => r.addEventListener("change", () => { if (uji) gambarGrafik(); }));
  $("form").addEventListener("submit", (e) => { e.preventDefault(); jalankan(); });
  $("hentikan").addEventListener("click", () => pengendali && pengendali.abort());
  $("unduh-csv").addEventListener("click", unduhCSV);
  $("unduh-png").addEventListener("click", unduhPNG);

  Chart.defaults.font.family = '"Instrument Sans", system-ui, sans-serif';
  Chart.defaults.font.size = 13;
  Chart.defaults.color = WARNA.lembut;
});

// ---------- Ukuran input ----------
function tampilUkuran() {
  ukuran.sort((x, y) => x - y);
  $("daftar-n").replaceChildren(...ukuran.map((n) => el("span", {}, fmtInt(n),
    el("button", { type: "button", "aria-label": `Hapus n = ${fmtInt(n)}`, onclick: () => { ukuran = ukuran.filter((x) => x !== n); tampilUkuran(); } }, "×"))));
  $("pesan-n").textContent = ukuran.length ? `${ukuran.length} ukuran akan diuji.` : "Tambahkan minimal satu ukuran.";
}

function tambahUkuran() {
  const n = parseInt($("n-baru").value, 10);
  if (!(n >= 1 && n <= 10000)) { $("pesan-n").textContent = "n harus 1 sampai 10.000."; return; }
  if (ukuran.includes(n)) { $("pesan-n").textContent = `n = ${fmtInt(n)} sudah ada di daftar.`; return; }
  if (ukuran.length >= 30) { $("pesan-n").textContent = "Paling banyak 30 ukuran."; return; }
  ukuran.push(n);
  $("n-baru").value = "";
  tampilUkuran();
}

// ---------- Menjalankan uji ----------
async function jalankan() {
  const status = $("status");
  const pengaturan = {
    algoritma: [$("pakai-iter").checked && "iteratif", $("pakai-rek").checked && "rekursif"].filter(Boolean),
    skenario: document.querySelector("input[name=skenario]:checked").value,
    a: parseInt($("a").value, 10),
    b: parseInt($("b").value, 10),
    ulang: parseInt($("ulang").value, 10),
  };
  if (!ukuran.length) return tampilGalat(status, "Tambahkan minimal satu ukuran input.");
  if (!(pengaturan.a >= 1 && pengaturan.a <= 1000) || !(pengaturan.b >= 1 && pengaturan.b <= 1000)) {
    return tampilGalat(status, "ID mahasiswa harus 1 sampai 1.000.");
  }

  uji = { pengaturan, baris: [], lingkungan: null, detik: 0, total: ukuran.length };
  const daftar = [...ukuran];
  pengendali = new AbortController();
  $("jalankan").disabled = true;
  $("hentikan").hidden = false;
  $("unduh-csv").disabled = true;
  $("unduh-png").disabled = true;
  $("lencana-skenario").textContent = NAMA_SKENARIO[pengaturan.skenario](pengaturan);
  tampilTabel();
  gambarGrafik();
  tampilAngka();

  const mulai = performance.now();
  const teks = el("span", {});
  status.replaceChildren(el("span", { class: "putar", "aria-hidden": "true" }), teks);
  let sekarang = daftar[0], ke = 1;
  const perbarui = () => {
    uji.detik = (performance.now() - mulai) / 1000;
    teks.textContent = `Mengukur n = ${fmtInt(sekarang)} (${ke} dari ${daftar.length}), ${fmtDec(uji.detik, 0)} detik berjalan.`;
  };
  perbarui();
  const jam = setInterval(perbarui, 500);

  try {
    for (let i = 0; i < daftar.length; i++) {
      sekarang = daftar[i]; ke = i + 1; perbarui();
      const baris = await apiPost("/api/uji", { ...pengaturan, n: daftar[i] }, pengendali.signal);
      uji.baris.push(baris);
      uji.lingkungan = baris.lingkungan;
      tampilTabel();
      gambarGrafik();
      tampilAngka();
    }
    uji.detik = (performance.now() - mulai) / 1000;
    status.replaceChildren(ikon("cek"), `Selesai: ${daftar.length} ukuran dalam ${fmtDec(uji.detik, 1)} detik.`);
  } catch (e) {
    if (e.name === "AbortError") status.replaceChildren(`Uji dihentikan. ${uji.baris.length} ukuran yang sudah selesai tetap ditampilkan.`);
    else tampilGalat(status, e.message);
  } finally {
    clearInterval(jam);
    pengendali = null;
    $("jalankan").disabled = false;
    $("hentikan").hidden = true;
    $("unduh-csv").disabled = !uji.baris.length;
    $("unduh-png").disabled = !uji.baris.length;
    tampilAngka();
    tampilTemuan();
  }
}

// ---------- Kartu angka ----------
function rasioRataRata() {
  if (!uji) return null;
  const pakai = uji.baris.filter((b) => b.rasio > 0 && b.n >= 100);
  if (!pakai.length) return null;
  return pakai.reduce((s, b) => s + b.rasio, 0) / pakai.length;
}

function tampilAngka() {
  const kartu = (namaIkon, pil, nilai, satuan, ket) => el("section", { class: "kartu angka-kartu" },
    el("div", { class: "angka-atas" }, el("span", { class: "ikon-bulat" }, ikon(namaIkon)), pil),
    el("div", { class: "nilai-besar" }, nilai, el("small", {}, satuan)),
    el("p", {}, ket));
  const baris = uji ? uji.baris : [];
  const terbesar = baris.length ? baris[baris.length - 1].n : null;
  const r = rasioRataRata();
  const env = uji && uji.lingkungan;
  $("angka").replaceChildren(
    kartu("grafik", lencana(uji ? `${baris.length} dari ${uji.total}` : "belum ada", baris.length && baris.length === uji.total ? "lime" : "abu"),
      baris.length ? fmtInt(baris.length) : "–", "ukuran", terbesar ? `n terbesar ${fmtInt(terbesar)}` : "Ukuran input yang sudah diukur"),
    kartu("jam", lencana(r == null ? "rekursif ÷ iteratif" : r >= 1 ? "lebih lambat" : "lebih cepat", r == null ? "abu" : r >= 1 ? "merah" : "lime"),
      r == null ? "–" : fmtDec(r >= 1 ? r : 1 / r, 2), "×", "Rekursif dibanding iteratif, rata-rata untuk n ≥ 100"),
    kartu("cpu", lencana(env ? env.versi_go : "komputer", "abu"),
      uji ? fmtDec(uji.detik, 1) : "–", "detik", env ? `Lama seluruh uji di ${env.os}/${env.arsitektur}, ${env.jumlah_cpu} CPU` : "Lama seluruh uji"));
}

// ---------- Tabel ----------
function tampilKepala(iter, rek) {
  const th = (teks, kelas) => el("th", { scope: "col", class: kelas }, teks);
  $("kepala-tabel").replaceChildren(el("tr", {},
    th("n", "ka"), th("Sel n·m", "ka"),
    iter && th(el("span", {}, el("span", { class: "titik biru" }), "Iteratif (ms)"), "ka"),
    rek && th(el("span", {}, el("span", { class: "titik jingga" }), "Rekursif (ms)"), "ka"),
    iter && rek && th("Rekursif ÷ iteratif", "ka"),
    th("Panjang LCS", "ka"), rek && th("Pemanggilan rekursif", "ka")));
}

function tampilTabel() {
  const { pengaturan: p, baris } = uji;
  const iter = p.algoritma.includes("iteratif"), rek = p.algoritma.includes("rekursif");
  tampilKepala(iter, rek);
  $("caption-tabel").textContent = `Running time LCS dalam milidetik, skenario ${NAMA_SKENARIO[p.skenario](p)}. Setiap nilai adalah median dari ${p.ulang} pengukuran.`;
  const kolom = 3 + (iter ? 1 : 0) + (rek ? 2 : 0) + (iter && rek ? 1 : 0);
  if (!baris.length) {
    $("isi-tabel").replaceChildren(el("tr", { class: "kosong" }, el("td", { colspan: kolom }, "Menunggu hasil ukuran pertama…")));
    return;
  }
  $("isi-tabel").replaceChildren(...baris.map((b) => el("tr", {},
    el("td", { class: "ka", style: "font-weight: 600" }, fmtInt(b.n)),
    el("td", { class: "ka lembut" }, fmtInt(b.sel)),
    iter && el("td", { class: "ka" }, fmtMs(b.iteratif_ms)),
    rek && el("td", { class: "ka" }, fmtMs(b.rekursif_ms)),
    iter && rek && el("td", { class: "ka" }, b.rasio > 0 ? lencana(`${fmtDec(b.rasio, 2)}×`, b.rasio >= 1 ? "merah" : "lime") : "–"),
    el("td", { class: "ka" }, fmtInt(b.panjang_lcs)),
    rek && el("td", { class: "ka lembut" }, fmtInt(b.panggilan_rekursif)))));
}

// ---------- Grafik ----------
// Latar putih supaya PNG yang disimpan tidak transparan.
const latarPutih = {
  id: "latarPutih",
  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },
};
// Jarak antara legenda dan angka teratas sumbu y.
const jarakLegenda = {
  id: "jarakLegenda",
  beforeInit(chart) {
    const fitAsli = chart.legend.fit;
    chart.legend.fit = function () { fitAsli.call(this); this.height += 10; };
  },
};

function gambarGrafik() {
  const { pengaturan: p, baris } = uji;
  const log = document.querySelector("input[name=skala]:checked").value === "log";
  const iter = p.algoritma.includes("iteratif"), rek = p.algoritma.includes("rekursif");
  const titik = (kunci) => baris.filter((b) => b[kunci] > 0).map((b) => ({ x: b.n, y: b[kunci] }));
  const datasets = [];
  if (iter) datasets.push({ label: "Iteratif", data: titik("iteratif_ms"), borderColor: WARNA.iter, backgroundColor: WARNA.iter, borderWidth: 2.25, pointRadius: 3.5, pointHoverRadius: 6, pointStyle: "circle" });
  if (rek) datasets.push({ label: "Rekursif dengan memo", data: titik("rekursif_ms"), borderColor: WARNA.rek, backgroundColor: WARNA.rek, borderWidth: 2.25, borderDash: [7, 4], pointRadius: 4, pointHoverRadius: 6, pointStyle: "rect" });

  const pangkat10 = (v) => Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9;
  const labelSumbu = (v) => (log && !pangkat10(v)) ? "" : (v >= 1 || v === 0 ? fmtInt(v) : Number(v.toPrecision(2)).toLocaleString("id-ID", { maximumFractionDigits: 8 }));
  const sumbu = (judul) => ({
    type: log ? "logarithmic" : "linear",
    beginAtZero: !log,
    title: { display: true, text: judul, color: WARNA.tinta, font: { weight: 500 } },
    grid: { color: "#EEF0F2" },
    border: { display: false },
    ticks: { color: WARNA.lembut, maxRotation: 0, callback: labelSumbu },
  });
  const opsi = {
    responsive: true,
    maintainAspectRatio: false,
    devicePixelRatio: Math.max(2, window.devicePixelRatio || 1), // PNG tetap tajam untuk laporan
    animation: { duration: 250 },
    interaction: { mode: "nearest", intersect: false },
    layout: { padding: { top: 2, right: 8 } },
    scales: { x: sumbu("Ukuran input n (= m)"), y: sumbu("Running time (ms)") },
    plugins: {
      legend: { position: "top", align: "start", labels: { usePointStyle: true, boxHeight: 8, padding: 18, color: WARNA.tinta } },
      tooltip: {
        backgroundColor: WARNA.tinta, padding: 10, cornerRadius: 10, bodyFont: { family: '"Geist Mono", monospace' },
        callbacks: { title: (it) => `n = ${fmtInt(it[0].parsed.x)}`, label: (c) => ` ${c.dataset.label}: ${fmtMs(c.parsed.y)} ms` },
      },
    },
  };
  if (grafik) { grafik.data.datasets = datasets; grafik.options = opsi; grafik.update(); }
  else grafik = new Chart($("grafik"), { type: "line", data: { datasets }, options: opsi, plugins: [latarPutih, jarakLegenda] });

  $("caption-grafik").textContent = `Running time terhadap ukuran input n, skenario ${NAMA_SKENARIO[p.skenario](p)}, skala ${log ? "log-log" : "linear"}.` +
    (iter && rek ? " Garis biru utuh adalah iteratif, garis jingga putus-putus adalah rekursif dengan memo." : "");
}

// ---------- Catatan analisis ----------
function tampilTemuan() {
  const item = (warna, namaIkon, teks) => el("li", {}, el("span", { class: `ubin ${warna}` }, ikon(namaIkon)), el("span", {}, teks));
  const isi = [];
  if (uji && uji.baris.length) {
    const { baris, pengaturan: p, lingkungan } = uji;
    const r = rasioRataRata();
    if (r != null) isi.push(item(r >= 1 ? "jingga" : "lime", "ulang", r >= 1
      ? `Untuk n ≥ 100, rekursif rata-rata ${fmtDec(r, 2)}× lebih lambat daripada iteratif. Penyebabnya biaya memanggil fungsi berulang kali.`
      : `Untuk n ≥ 100, rekursif rata-rata ${fmtDec(1 / r, 2)}× lebih cepat daripada iteratif, karena jumlah pemanggilannya jauh lebih sedikit dari n·m.`));
    if (baris.length >= 2) {
      const b1 = baris[baris.length - 2], b2 = baris[baris.length - 1];
      if (b1.n >= 100) {
        const k = b2.n / b1.n;
        const naik = (kunci) => b1[kunci] > 0 && b2[kunci] > 0 ? fmtDec(b2[kunci] / b1[kunci], 1) + "×" : null;
        const bagian = [naik("iteratif_ms") && `iteratif naik ${naik("iteratif_ms")}`, naik("rekursif_ms") && `rekursif naik ${naik("rekursif_ms")}`].filter(Boolean);
        isi.push(item("biru", "grafik", `Saat n naik dari ${fmtInt(b1.n)} ke ${fmtInt(b2.n)} (${fmtDec(k, 1)}×), waktu ${bagian.join(" dan ")}. Untuk Θ(n·m) dengan m = n, teori memperkirakan ${fmtDec(k * k, 1)}×.`));
      }
    }
    if (p.skenario === "terbaik" && p.algoritma.includes("rekursif")) {
      const b = baris[baris.length - 1];
      isi.push(item("lime", "cek", `Pada kasus terbaik, n = ${fmtInt(b.n)} hanya butuh ${fmtInt(b.panggilan_rekursif)} pemanggilan rekursif, bukan ${fmtInt(b.sel)}.`));
    }
    if (lingkungan) {
      $("lencana-lingkungan").textContent = `${lingkungan.os}/${lingkungan.arsitektur}`;
      isi.push(item("abu", "cpu", `Diukur dengan ${lingkungan.versi_go} di ${lingkungan.os}/${lingkungan.arsitektur} dengan ${lingkungan.jumlah_cpu} CPU. Cantumkan juga CPU dan RAM laptop di laporan.`));
    }
  }
  isi.push(
    item("biru", "lapis", "Iteratif: dua loop bersarang selalu mengisi seluruh tabel, jadi waktunya Θ(n·m) di skenario apa pun."),
    item("jingga", "ulang", "Rekursif dengan memo: terburuk Θ(n·m) karena setiap keadaan dihitung sekali. Terbaik (A = B) hanya n + 1 pemanggilan, tetapi menyiapkan memo tetap O(n·m)."));
  $("temuan").replaceChildren(...isi);
}

// ---------- Ekspor ----------
function unduh(namaFile, url) {
  const a = el("a", { href: url, download: namaFile });
  document.body.append(a);
  a.click();
  a.remove();
}

function unduhCSV() {
  const v = (x) => (x == null || x < 0 ? "" : String(x));
  const isi = ["n,m,sel,iteratif_ms,rekursif_ms,rasio_rekursif_per_iteratif,panjang_lcs,pemanggilan_rekursif"];
  for (const b of uji.baris) isi.push([b.n, b.n, b.sel, v(b.iteratif_ms), v(b.rekursif_ms), b.rasio > 0 ? b.rasio : "", b.panjang_lcs, v(b.panggilan_rekursif)].join(","));
  const url = URL.createObjectURL(new Blob([isi.join("\n") + "\n"], { type: "text/csv" }));
  unduh(`uji-lcs-${uji.pengaturan.skenario}.csv`, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function unduhPNG() {
  const skala = document.querySelector("input[name=skala]:checked").value;
  grafik.update("none"); // selesaikan animasi dulu supaya PNG berisi posisi titik yang final
  unduh(`grafik-lcs-${uji.pengaturan.skenario}-${skala}.png`, grafik.toBase64Image("image/png", 1));
}
