// Menggambar tabel DP LCS di <canvas>.
//
// gambarTabelDP(wadah, { tabel, kodeA, kodeB, animasi })
//   tabel  : array (n+1) × (m+1) berisi L(i, j); -1 = keadaan yang tidak pernah
//            dihitung (hanya terjadi pada versi rekursif + memo)
//   kodeA  : riwayat A (baris), kodeB: riwayat B (kolom)
//   animasi: true = tabel terisi per anti-diagonal (urutan dependensi DP),
//            lalu jalur penelusuran balik ditampilkan dari (n, m)
// Mengembalikan { putarUlang() }.

const WARNA_DP = {
  tinta: "#1C1E21",
  lembut: "#5F6670",
  lime: "#D4F24E",
  jalur: "#C7D8F8",
  dasar: "#F7F8F9",
  arsir: "#DADDE2",
};

function gambarTabelDP(wadah, { tabel, kodeA, kodeB, animasi = false }) {
  const n = tabel.length - 1;
  const m = tabel[0].length - 1;
  const canvas = el("canvas", { role: "img", "aria-label": `Tabel DP LCS ${n + 1} × ${m + 1}, panjang LCS ${tabel[n][m]}` });
  const tip = el("div", { class: "tip", hidden: true });
  wadah.replaceChildren(canvas, tip);
  const ctx = canvas.getContext("2d");
  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let maks = 1;
  for (const baris of tabel) for (const v of baris) if (v > maks) maks = v;

  // Jalur penelusuran balik dari (n, m): "lcs" = matkul LCS (langkah diagonal), "lewat" = naik/kiri.
  const jalur = new Map();
  const urutanJalur = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    const k = i * (m + 1) + j;
    urutanJalur.push(k);
    if (kodeA[i - 1] === kodeB[j - 1]) { jalur.set(k, "lcs"); i--; j--; }
    else if (tabel[i - 1][j] >= tabel[i][j - 1]) { jalur.set(k, "lewat"); i--; }
    else { jalur.set(k, "lewat"); j--; }
  }

  let g = null;
  function tata() {
    const label = n <= 40 && m <= 40;
    const kiri = label ? 62 : 34, atas = label ? 62 : 24, kanan = label ? 30 : 6;
    const sel = Math.max(3, Math.min(30, Math.floor((wadah.clientWidth - kiri - kanan) / (m + 1))));
    const w = kiri + sel * (m + 1) + kanan, h = atas + sel * (n + 1);
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g = { kiri, atas, sel, label, w, h, dpr };
  }

  const warnaNilai = (v) => {
    const t = v / maks; // abu sangat muda → biru muda
    const c = (a, b) => Math.round(a + (b - a) * t);
    return `rgb(${c(243, 214)}, ${c(244, 226)}, ${c(246, 248)})`;
  };

  function kotak(x, y, s, warna) {
    ctx.fillStyle = warna;
    const celah = s >= 10 ? 1.5 : 0.5;
    if (ctx.roundRect && s >= 12) { ctx.beginPath(); ctx.roundRect(x + celah / 2, y + celah / 2, s - celah, s - celah, 3); ctx.fill(); }
    else ctx.fillRect(x + celah / 2, y + celah / 2, s - celah, s - celah);
  }

  function gambar(gelombang, telusur) {
    const { kiri, atas, sel, label, w, h, dpr } = g;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const batas = gelombang * (n + m);
    const tampak = new Set(urutanJalur.slice(0, Math.ceil(telusur * urutanJalur.length)));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 ${sel >= 24 ? 11.5 : 10}px "Geist Mono", monospace`;

    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= m; j++) {
        if (i + j > batas) continue;
        const x = kiri + j * sel, y = atas + i * sel;
        const v = tabel[i][j];
        const k = i * (m + 1) + j;
        const jenis = tampak.has(k) ? jalur.get(k) : null;
        if (v < 0) { // tidak pernah dihitung oleh rekursif
          ctx.strokeStyle = WARNA_DP.arsir;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x + 3, y + sel - 3); ctx.lineTo(x + sel - 3, y + 3); ctx.stroke();
          continue;
        }
        kotak(x, y, sel, jenis === "lcs" ? WARNA_DP.lime : jenis === "lewat" ? WARNA_DP.jalur
          : (i === 0 || j === 0) ? WARNA_DP.dasar : warnaNilai(v));
        if (!jenis && i > 0 && j > 0 && kodeA[i - 1] === kodeB[j - 1]) {
          ctx.fillStyle = "#7E9A0E"; // matkul sama tetapi tidak dipilih untuk LCS
          ctx.beginPath(); ctx.arc(x + sel * 0.22, y + sel * 0.22, Math.max(1.3, sel * 0.08), 0, Math.PI * 2); ctx.fill();
        }
        if (sel >= 18) {
          ctx.fillStyle = jenis ? WARNA_DP.tinta : WARNA_DP.lembut;
          ctx.fillText(String(v), x + sel / 2, y + sel / 2 + 0.5);
        }
      }
    }

    ctx.fillStyle = WARNA_DP.lembut;
    if (label) {
      ctx.font = `500 10.5px "Geist Mono", monospace`;
      ctx.textAlign = "right";
      for (let i = 1; i <= n; i++) ctx.fillText(kodeA[i - 1], kiri - 6, atas + i * sel + sel / 2);
      ctx.textAlign = "left";
      for (let j = 1; j <= m; j++) {
        ctx.save();
        ctx.translate(kiri + j * sel + sel / 2 + 3, atas - 6);
        ctx.rotate(-Math.PI / 3);
        ctx.fillText(kodeB[j - 1], 0, 0);
        ctx.restore();
      }
      ctx.font = `600 11px "Instrument Sans", sans-serif`;
      ctx.fillStyle = WARNA_DP.tinta;
      ctx.fillText("A ↓", 2, atas + sel / 2);
      ctx.fillText("B →", 2, atas - 12);
    } else {
      const langkah = Math.max(n, m) > 80 ? 20 : 10;
      ctx.font = `500 10px "Geist Mono", monospace`;
      ctx.textAlign = "right";
      for (let i = langkah; i <= n; i += langkah) ctx.fillText(String(i), kiri - 5, atas + i * sel + sel / 2);
      ctx.textAlign = "center";
      for (let j = langkah; j <= m; j += langkah) ctx.fillText(String(j), kiri + j * sel + sel / 2, atas - 9);
    }
  }

  let idAnimasi = 0;
  function mulai(pakaiAnimasi) {
    cancelAnimationFrame(idAnimasi);
    if (!pakaiAnimasi || kurangiGerak) { gambar(1, 1); return; }
    const t0 = performance.now();
    const isi = 1100, telusur = 700;
    const langkah = (t) => {
      const dt = t - t0;
      const a = Math.min(1, dt / isi);
      const b = Math.max(0, Math.min(1, (dt - isi - 150) / telusur));
      gambar(a, b);
      if (b < 1) idAnimasi = requestAnimationFrame(langkah);
    };
    idAnimasi = requestAnimationFrame(langkah);
  }

  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const j = Math.floor((x - g.kiri) / g.sel), i = Math.floor((y - g.atas) / g.sel);
    if (i < 0 || j < 0 || i > n || j > m) { tip.hidden = true; return; }
    const v = tabel[i][j];
    tip.replaceChildren(
      el("div", {}, v < 0 ? `L(${i}, ${j}) tidak pernah dihitung` : `L(${i}, ${j}) = ${v}`),
      el("div", { style: "opacity: 0.75" }, i > 0 && j > 0 ? `A ke-${i}: ${kodeA[i - 1]}   B ke-${j}: ${kodeB[j - 1]}` : "baris atau kolom dasar"));
    tip.hidden = false;
    const wr = wadah.getBoundingClientRect();
    let kiriTip = e.clientX - wr.left + 14;
    if (kiriTip + tip.offsetWidth > wr.width) kiriTip = e.clientX - wr.left - tip.offsetWidth - 14;
    tip.style.left = `${kiriTip}px`;
    tip.style.top = `${e.clientY - wr.top + 14}px`;
  });
  canvas.addEventListener("mouseleave", () => { tip.hidden = true; });

  let lebarTerakhir = wadah.clientWidth;
  new ResizeObserver(() => {
    if (wadah.clientWidth === lebarTerakhir) return;
    lebarTerakhir = wadah.clientWidth;
    tata();
    gambar(1, 1);
  }).observe(wadah);

  tata();
  const animasiAktif = animasi && !kurangiGerak;
  gambar(animasiAktif ? 0 : 1, animasiAktif ? 0 : 1);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => mulai(animasi));
  return { putarUlang: () => mulai(true) };
}
