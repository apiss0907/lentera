  /* =====================================================================
     KAMERA & INPUT
     ===================================================================== */
  var layar = $('layar'), ctx = layar.getContext('2d'), buf = kanvas(4, 4), bctx = buf.getContext('2d');
  var dpr = 1, devW = 0, devH = 0, minZ = 1, maksZ = 8;
  var kam = { x: WW / 2, y: WH / 2, z: 1, tx: WW / 2, ty: WH / 2, tz: 1, jangkar: null, ikut: null };
  function ukurUlang() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    devW = Math.round(innerWidth * dpr); devH = Math.round(innerHeight * dpr);
    layar.width = devW; layar.height = devH;
    minZ = zoomPas(WW, WH, true);
    maksZ = Math.max(Math.ceil(minZ) + 3, Math.round(7 * dpr));
    var bw = Math.ceil(devW / Math.min(minZ, 1)) + 4, bh = Math.ceil(devH / Math.min(minZ, 1)) + 4;
    if (buf.width < bw || buf.height < bh) { buf.width = Math.max(buf.width, bw); buf.height = Math.max(buf.height, bh); }
    ctx.imageSmoothingEnabled = false; bctx.imageSmoothingEnabled = false;
    kam.tz = clamp(kam.tz, minZ, maksZ); kam.z = clamp(kam.z, minZ, maksZ);
    pola = null;
  }
  function areaPandang() {
    var lebarPanel = (panelAktif && innerWidth >= 760) ? 420 : 0, tinggiBawah = (panelAktif && innerWidth < 760) ? Math.min(innerHeight * 0.64, $('panel').offsetHeight || 0) : 0;
    return { w: (innerWidth - lebarPanel) * dpr, h: (innerHeight - 110 - tinggiBawah) * dpr, ox: -lebarPanel / 2 * dpr, oy: (-tinggiBawah / 2 + 6) * dpr };
  }
  /* skala terbaik untuk memuat area w x h (piksel dunia):
     - skala bulat kalau sudah memakai >= 80% layar,
     - skala bulat berikutnya kalau pangkasannya kecil (<= 8% tiap sisi, dipusatkan),
     - selain itu skala pecahan kelipatan 0,25 (nearest neighbour: tetap tajam, tanpa blur). */
  function zoomPas(w, h, layarPenuh) {
    var a = layarPenuh ? { w: devW, h: devH } : areaPandang(), z = Math.min(a.w / w, a.h / h);
    if (z < 1) return z >= 0.94 ? 1 : Math.max(0.25, Math.floor(z * 4) / 4);
    var bawah = Math.floor(z), atas = bawah + 1;
    var potong = Math.max((w * atas - a.w) / (w * atas), (h * atas - a.h) / (h * atas));
    if (potong <= 0.08) return atas;
    if (bawah / z >= 0.8) return bawah;
    return Math.floor(z * 4) / 4;
  }
  function langkahZoom() { var l = []; if (minZ % 1) l.push(minZ); for (var z = Math.max(1, Math.ceil(minZ)); z <= maksZ; z++) l.push(z); return l; }
  function zoomBerikut(arah) {
    var l = langkahZoom(), i = 0, d = Infinity;
    l.forEach(function (z, k) { var dd = Math.abs(z - kam.tz); if (dd < d) { d = dd; i = k; } });
    return l[clamp(i + arah, 0, l.length - 1)];
  }
  function batasiKamera(k) {
    // kamera boleh menjelajah seluruh kapal & laut di sekitarnya
    var vw = devW / k.z, vh = devH / k.z, bx0 = BATAS_DUNIA.x0 * T, bx1 = BATAS_DUNIA.x1 * T, by0 = BATAS_DUNIA.y0 * T, by1 = BATAS_DUNIA.y1 * T;
    if (vw >= bx1 - bx0) k.x = WW / 2; else k.x = clamp(k.x, bx0 + vw / 2, bx1 - vw / 2);
    if (vh >= by1 - by0) k.y = WH / 2; else k.y = clamp(k.y, by0 + vh / 2, by1 - vh / 2);
  }
  function kiriAtas() { return { L: kam.x - devW / (2 * kam.z), Tt: kam.y - devH / (2 * kam.z) }; }
  function layarKeDunia(cx, cy) { var a = kiriAtas(); return { x: a.L + cx * dpr / kam.z, y: a.Tt + cy * dpr / kam.z }; }
  function terbangKe(x, y, z) {
    var a = areaPandang(); kam.jangkar = null; kam.tz = clamp(z, minZ, maksZ);
    kam.tx = x - a.ox / kam.tz; kam.ty = y - a.oy / kam.tz;
    var k = { x: kam.tx, y: kam.ty, z: kam.tz }; batasiKamera(k); kam.tx = k.x; kam.ty = k.y;
    if (hematGerak) { kam.x = kam.tx; kam.y = kam.ty; kam.z = kam.tz; }
  }
  function lihatSemua() {
    kam.ikut = null; minZ = zoomPas(WW, WH, true); kam.jangkar = null;
    kam.tz = minZ; kam.tx = WW / 2; kam.ty = WH / 2; if (hematGerak) { kam.x = kam.tx; kam.y = kam.ty; kam.z = kam.tz; }
  }
  function terbangKeRuang(id) {
    var r = RUANG.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    kam.ikut = null;
    var w = (r.x1 - r.x0 + 3) * T, h = (r.y1 - r.y0 + 4) * T;
    terbangKe((r.x0 + r.x1 + 1) / 2 * T, (r.y0 + r.y1 + 1) / 2 * T - 4, Math.max(minZ, zoomPas(w, h)));
  }
  function terbangKePekerja(kode, zoomMin) {
    var w = pekerja[kode]; if (!w) return;
    var zDekat = Math.max(kam.tz, Math.min(maksZ, Math.max(Math.ceil(minZ) + 1, zoomMin || Math.round(3 * dpr))));
    terbangKe(w.x, w.y - 12, zDekat); kam.ikut = kode;
  }
  function ikutiPekerja() {
    if (!kam.ikut || !panelAktif || kam.jangkar) return;
    var w = pekerja[kam.ikut], a = areaPandang(); if (!w) return;
    var k = { x: w.x - a.ox / kam.tz, y: w.y - 12 - a.oy / kam.tz, z: kam.tz }; batasiKamera(k); kam.tx = k.x; kam.ty = k.y;
  }
  function zoomDi(cx, cy, z) {
    var dunia0 = layarKeDunia(cx, cy); kam.ikut = null;
    kam.tz = clamp(z, minZ, maksZ);
    // zoom seketika (tanpa animasi antara) supaya piksel tidak 'bergeser-geser' selama transisi; titik di bawah kursor tetap
    kam.jangkar = { wx: dunia0.x, wy: dunia0.y, sx: cx * dpr, sy: cy * dpr };
    kam.z = kam.tz; terapkanJangkar(); kam.jangkar = null;
  }
  function terapkanJangkar() {
    var j = kam.jangkar; if (!j) return;
    kam.x = j.wx - (j.sx - devW / 2) / kam.z; kam.y = j.wy - (j.sy - devH / 2) / kam.z;
    batasiKamera(kam); kam.tx = kam.x; kam.ty = kam.y;
  }
  function perbaruiKamera(dt) {
    var e = 1 - Math.pow(0.0005, dt);
    ikutiPekerja();
    kam.z = kam.tz; // skala selalu langsung ke tingkatnya; hanya geser yang dianimasikan
    if (kam.jangkar) { terapkanJangkar(); if (kam.z === kam.tz) kam.jangkar = null; return; }
    kam.x += (kam.tx - kam.x) * e; kam.y += (kam.ty - kam.y) * e;
    if (Math.abs(kam.x - kam.tx) < 0.05) kam.x = kam.tx; if (Math.abs(kam.y - kam.ty) < 0.05) kam.y = kam.ty;
    batasiKamera(kam);
  }

  var penunjuk = {}, seret = null, cubit = null, hoverPekerja = null;
  layar.addEventListener('pointerdown', function (e) {
    try { layar.setPointerCapture(e.pointerId); } catch (err) { /* pointer sintetis / sudah lepas */ }
    siapkanAudio();
    penunjuk[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(penunjuk);
    if (ids.length === 1) seret = { x0: e.clientX, y0: e.clientY, kx: kam.x, ky: kam.y, gerak: 0 };
    if (ids.length === 2) {
      var a = penunjuk[ids[0]], b = penunjuk[ids[1]];
      cubit = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: kam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      var dn = layarKeDunia(cubit.mx, cubit.my); cubit.wx = dn.x; cubit.wy = dn.y; seret = null;
    }
  });
  layar.addEventListener('pointermove', function (e) {
    if (!penunjuk[e.pointerId]) { cekHover(e.clientX, e.clientY); return; }
    penunjuk[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(penunjuk);
    if (cubit && ids.length >= 2) {
      var a = penunjuk[ids[0]], b = penunjuk[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      kam.z = kam.tz = clamp(cubit.z0 * d / cubit.d0, minZ, maksZ); kam.jangkar = null; kam.ikut = null;
      kam.x = cubit.wx - (mx * dpr - devW / 2) / kam.z; kam.y = cubit.wy - (my * dpr - devH / 2) / kam.z;
      batasiKamera(kam); kam.tx = kam.x; kam.ty = kam.y; return;
    }
    if (seret) {
      var dx = e.clientX - seret.x0, dy = e.clientY - seret.y0; seret.gerak = Math.max(seret.gerak, Math.hypot(dx, dy));
      if (seret.gerak > 6) {
        layar.classList.add('geser'); kam.jangkar = null; kam.ikut = null;
        kam.x = seret.kx - dx * dpr / kam.z; kam.y = seret.ky - dy * dpr / kam.z; batasiKamera(kam); kam.tx = kam.x; kam.ty = kam.y;
      }
    }
  });
  function lepasPenunjuk(e) {
    var adaCubit = !!cubit;
    delete penunjuk[e.pointerId];
    if (adaCubit && Object.keys(penunjuk).length < 2) {
      var l = langkahZoom(), dekat = l.reduce(function (p, z) { return Math.abs(z - kam.z) < Math.abs(p - kam.z) ? z : p; }, l[0]);
      zoomDi(cubit.mx, cubit.my, dekat); cubit = null; seret = null; return;
    }
    if (seret && e.type === 'pointerup' && seret.gerak <= 6) klik(e.clientX, e.clientY);
    if (!Object.keys(penunjuk).length) { seret = null; layar.classList.remove('geser'); }
  }
  layar.addEventListener('pointerup', lepasPenunjuk);
  layar.addEventListener('pointercancel', lepasPenunjuk);
  var akumRoda = 0; // roda mouse & touchpad: gerakan dijumlahkan, tiap ~60 satuan = satu tingkat (scroll cepat = lompat beberapa tingkat)
  layar.addEventListener('wheel', function (e) {
    e.preventDefault();
    var dRoda = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; if (dRoda * akumRoda < 0) akumRoda = 0; akumRoda += dRoda;
    while (Math.abs(akumRoda) >= 60) {
      var arah = akumRoda < 0 ? 1 : -1; akumRoda += arah * 60;
      var z = zoomBerikut(arah); if (z !== kam.tz) zoomDi(e.clientX, e.clientY, z);
    }
  }, { passive: false });

  /* ukuran minimum karakter di layar: saat kantor dilihat utuh, karakter tetap terlihat jelas tanpa harus zoom jauh */
  var TINGGI_KARAKTER_MIN = 40; // piksel CSS (kira-kira)
  function skalaKarakter() { return Math.max(kam.z, Math.max(1, Math.round(TINGGI_KARAKTER_MIN * dpr / SPR_H))); }
  function pekerjaDi(wx, wy) {
    var lebih = layarSentuh ? 6 : 3, kena = null, jarak = Infinity, k = skalaKarakter() / kam.z;
    daftarPekerja.forEach(function (w) {
      if (wx >= w.x - (7 + lebih) * k && wx <= w.x + (7 + lebih) * k && wy >= w.y - (21 + lebih) * k && wy <= w.y + (1 + lebih) * k) {
        var d = Math.hypot(wx - w.x, wy - (w.y - 10)); if (d < jarak) { jarak = d; kena = w; }
      }
    });
    return kena;
  }
  function diKotak(d, k, lebih) { return d.x >= k.x0 * T - lebih && d.x < k.x1 * T + lebih && d.y >= k.y0 * T && d.y < k.y1 * T; }
  function cekHover(cx, cy) {
    var d = layarKeDunia(cx, cy), w = pekerjaDi(d.x, d.y);
    var papan = diKotak(d, TITIK.papan, 12), meja = diKotak(d, TITIK.mejaBos, 0);
    hoverPekerja = w; layar.classList.toggle('tunjuk', !!(w || papan || meja));
  }
  function klik(cx, cy) {
    var d = layarKeDunia(cx, cy), w = pekerjaDi(d.x, d.y);
    suara('blip');
    if (w) { if (w.kode === 'DIREKTUR') bukaPanel({ jenis: 'direktur' }); else bukaPanel({ jenis: 'pekerja', kode: w.kode }); terbangKePekerja(w.kode); return; }
    var dp = Math.hypot(d.x - pijar.x, d.y - (pijar.y - 6 * (skalaKarakter() / kam.z - 1)));
    if (diKotak(d, TITIK.papan, 0) || dp < 14 * skalaKarakter() / kam.z) { bukaPanel({ jenis: 'papan' }); kam.ikut = null; terbangKe((TITIK.papan.x0 + TITIK.papan.x1) / 2 * T + 8, (TITIK.papan.y1 + 0.4) * T, Math.max(kam.tz, Math.min(maksZ, Math.ceil(minZ) + 1))); return; }
    if (diKotak(d, TITIK.mejaBos, 0)) { bukaPanel({ jenis: 'direktur' }); terbangKePekerja('DIREKTUR'); return; }
    var r = ruangDi(Math.floor(d.x / T), Math.floor(d.y / T)); if (r) terbangKeRuang(r.id);
  }


  var pola = null;
  var waktuMulai = performance.now(), waktuLalu = performance.now();
  function render(t) {
    var z = kam.z, vw = Math.ceil(devW / z) + 2, vh = Math.ceil(devH / z) + 2;
    var a = kiriAtas(), L = Math.floor(a.L), Tt = Math.floor(a.Tt), offX = Math.round((a.L - L) * z), offY = Math.round((a.Tt - Tt) * z);
    if (buf.width < vw || buf.height < vh) { buf.width = Math.max(buf.width, vw); buf.height = Math.max(buf.height, vh); bctx.imageSmoothingEnabled = false; }
    var g = bctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL[K.navy]; g.fillRect(0, 0, vw, vh);
    g.setTransform(1, 0, 0, 1, -L, -Tt);
    var malamLaut = adalahMalam();
    gambarLaut(g, L, Tt, vw, vh, t, malamLaut);
    g.drawImage(lapisKapal, KAPAL.ox, KAPAL.oy);
    g.drawImage(lapisPeta, 0, 0);
    gambarDinamis(g, t);
    // bola di lantai & titik cahaya
    if (dunia.bolaLantai) R(g, dunia.bolaLantai[0] - 1, dunia.bolaLantai[1] - 1, 3, 3, K.milk);
    if (titikCahaya.aktif) { R(g, Math.round(titikCahaya.x) - 1, Math.round(titikCahaya.y), 3, 1, K.pale); P(g, Math.round(titikCahaya.x), Math.round(titikCahaya.y) - 1, K.wht); }
    // Oyen makan: mangkuk terisi
    if (dunia.mangkukPenuh > 0) { R(g, TEMPAT.mangkuk[0] * T + 5, TEMPAT.mangkuk[1] * T + 8, 6, 1, K.wm); P(g, TEMPAT.mangkuk[0] * T + 7, TEMPAT.mangkuk[1] * T + 7, K.wl); }
    var pjY = pijar.y + Math.round(Math.sin(t * 2.2) * 3);
    // bola ping-pong
    var pA = daftarPekerja.filter(function (w) { return w.akt === 'pingpong' && w.q[0] && w.q[0].k === 'do'; });
    if (pA.length >= 2) { var pp = TITIK.pingpong, u = (Math.sin(t * 4) + 1) / 2, bx = pp.x * T + 4 + u * (pp.w * T - 8), by = pp.y * T + 6 - Math.abs(Math.sin(t * 8)) * 6; R(g, Math.round(bx), Math.round(by), 2, 2, K.wht); }
    // proyektil kertas
    proyektil.forEach(function (p) { var k = Math.min(1, p.t / p.dur), x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * 18; R(g, Math.round(x) - 1, Math.round(y) - 1, 3, 3, K.milk); P(g, Math.round(x), Math.round(y), K.gryL); });
    // ruang laptop redup kalau worker laptop tidak aktif
    if (!st.laptopAktif) { if (!pola) pola = { redup: polaTitik(bctx, K.navy, 2), malam: polaTitik(bctx, K.navy, 1) }; g.fillStyle = pola.redup; TITIK.laptopKotak.forEach(function (k) { g.fillRect(k[0] * T, k[1] * T - 4, (k[2] - k[0] + 1) * T, (k[3] - k[1] + 1) * T + 4); }); }
    var jam = jamSekarang();
    if (jam >= 19 || jam < 6) {
      if (!pola) pola = { redup: polaTitik(bctx, K.navy, 2), malam: polaTitik(bctx, K.navy, 1) }; g.fillStyle = pola.malam; g.fillRect(KAPAL.ox, KAPAL.oy, KAPAL.lebar, KAPAL.tinggi);
      LAMPU_DEK.forEach(function (l) { var lx = l[0] * T, ly = l[1] * T - 12; R(g, lx, ly, 2, 1, K.pale); for (var a3 = -6; a3 <= 6; a3 += 2) for (var b3 = 2; b3 < 12; b3 += 2) if (Math.abs(a3) + b3 < 13) P(g, lx + a3 + (b3 % 4 ? 1 : 0), ly + b3, K.pale); });
      // lampu meja menyala saat malam
      daftarPekerja.forEach(function (w) {
        var m = w.m; if (!m.meja || m.tipe === 'mejaBos') return;
        var lx = m.meja[0] * T + 29, ly = m.meja[1] * T + 1; R(g, lx - 2, ly, 5, 2, K.pale);
        for (var a2 = -6; a2 <= 6; a2 += 2) for (var bb = 2; bb < 10; bb += 2) if (Math.abs(a2) + bb < 12) P(g, lx + a2 + (bb % 4 ? 1 : 0), ly + bb, K.pale);
      });
    }
    // partikel
    partikelList.forEach(function (p) { R(g, Math.round(p.x), Math.round(p.y), 1, 1, p.w); });
    melayang.forEach(function (m) {
      var naik = m.jatuh ? m.t * m.jatuh : -m.t * 10, x = Math.round(m.x + (m.ikon ? 0 : Math.sin(m.t * 4) * 2)), y = Math.round(m.y + naik);
      if (m.t > m.maks * 0.75 && Math.floor(m.t * 10) % 2) return;
      if (m.ikon) g.drawImage(IKON[m.ikon], x - (IKON[m.ikon].width >> 1), y); else tulis(g, m.teks, x, y, m.w);
    });
    // salin ke layar dengan skala bilangan bulat (nearest neighbour)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PAL[K.navy]; ctx.fillRect(0, 0, devW, devH);
    ctx.drawImage(buf, 0, 0, vw, vh, -offX, -offY, vw * z, vh * z);
    // karakter, Oyen, Pijar & atas-kepala: digambar ke layar dengan skala minimum (tetap kelipatan bulat bila diperbesar)
    var s = skalaKarakter(), keX = function (wx) { return Math.round((wx - a.L) * z); }, keY = function (wy) { return Math.round((wy - a.Tt) * z); };
    var daftar = [];
    daftarPekerja.forEach(function (w) { daftar.push({ y: w.y, gambar: function () {
      var sp = spriteUntuk(w), gx = (w.getar && !hematGerak) ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
      ctx.drawImage(sp, keX(w.x) - (10 - gx) * s, keY(w.y) - (23 + (w.loncat || 0)) * s, SPR_W * s, SPR_H * s);
    } }); });
    daftar.push({ y: oyen.naik ? oyen.y + 8 : oyen.y, gambar: function () { var sp = spriteOyen(oyen.pose, oyen.f, oyen.kanan); ctx.drawImage(sp, keX(oyen.x) - 9 * s, keY(oyen.y) - 11 * s, sp.width * s, sp.height * s); } });
    daftar.push({ y: pijar.y + 10, gambar: function () { var sp = spritePijar(Math.floor(t * 12) % 3); ctx.drawImage(sp, keX(pijar.x) - 7 * s, keY(pjY) - 14 * s, sp.width * s, sp.height * s); } });
    daftar.sort(function (p, q) { return p.y - q.y; }).forEach(function (d) { d.gambar(); });
    var labelDekat = z / dpr >= 2.4; // label nama hanya saat benar-benar zoom dekat (atau dipilih/hover)
    daftarPekerja.forEach(function (w) {
      if (!w.atas2d) w.atas2d = kanvas(56, 44);
      var c = w.atas2d, ga = c.getContext('2d'); ga.clearRect(0, 0, 56, 44);
      var by = 43, dipilih = hoverPekerja === w || (panelAktif && (panelAktif.kode === w.kode || (panelAktif.jenis === 'direktur' && w.kode === 'DIREKTUR')));
      if (labelDekat || dipilih) { gambarLabel(ga, w.label, 28, by - 8, dipilih); by -= 10; }
      if (w.gelembung) { gambarGelembung(ga, w.gelembung, 34, by, t); by -= 13; }
      if (w.ikon && IKON[w.ikon]) { var ik = IKON[w.ikon]; ga.drawImage(ik, 28 - (ik.width >> 1), by - ik.height - 1 + Math.round(Math.sin(t * 5) * 1.5)); }
      var atasKepala = (w.pose === 'tidur' ? 16 : w.pose === 'pushup' ? 12 : 22) + (w.loncat || 0);
      ctx.drawImage(c, keX(w.x) - 28 * s, keY(w.y) - (atasKepala + 44) * s, 56 * s, 44 * s);
    });
    if (labelDekat || (panelAktif && panelAktif.jenis === 'papan')) {
      var cl = kanvas(40, 9); gambarLabel(cl.getContext('2d'), 'PIJAR', 20, 0, panelAktif && panelAktif.jenis === 'papan');
      ctx.drawImage(cl, keX(pijar.x) - 20 * s, keY(pjY) - 24 * s, 40 * s, 9 * s);
    }
  }

  /* hook untuk modul bersama */
  function pusatPandang() { return { x: kam.x, y: kam.y }; }
  function saatPanelTutup() { kam.ikut = null; }

  $('bPlus').addEventListener('click', function () { suara('blip'); zoomDi(innerWidth / 2, innerHeight / 2, zoomBerikut(1)); });
  $('bMin').addEventListener('click', function () { suara('blip'); zoomDi(innerWidth / 2, innerHeight / 2, zoomBerikut(-1)); });
  $('bSemua').addEventListener('click', function () { suara('blip'); lihatSemua(); });
  (function () { var v = $('bVersi'); if (v) v.href = v.getAttribute('href') + location.search; })();

  /* =====================================================================
     LOOP & MULAI (2D)
     ===================================================================== */
  var MUAT_SUB = 'KANTOR PIXEL';
  var msKerja = 0, siap = false, durasiMuat = hematGerak ? 300 : 1300;
  function loop(now) {
    var dt = Math.min(0.1, (now - waktuLalu) / 1000); waktuLalu = now;
    var t = (now - waktuMulai) / 1000;
    if (!siap) {
      var p = Math.min(1, (now - waktuMulai) / durasiMuat); renderMuat(ctx, devW, devH, p);
      if (p >= 1) { siap = true; lihatSemua(); kam.x = kam.tx; kam.y = kam.ty; kam.z = kam.tz; mulaiData(); }
    } else { var m0 = performance.now(); perbaruiDunia(dt); perbaruiKamera(dt); render(t); msKerja += (performance.now() - m0 - msKerja) * 0.05; }
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', function () { var semua = Math.abs(kam.tz - minZ) < 0.01; ukurUlang(); if (semua) { lihatSemua(); kam.x = kam.tx; kam.y = kam.ty; kam.z = kam.tz; } });
  setInterval(perbaruiHUD, 15000);

  var lapisKapal = bangunKapal();
  bangunPeta(); bangunTombolRuang(); ukurUlang(); tampilSuara(); perbaruiHUD(); setKoneksi(false);
  requestAnimationFrame(function (n) { waktuMulai = waktuLalu = n; loop(n); });

  // pegangan kecil untuk uji (tanpa data rahasia)
  window.__kantor = { st: st, kam: kam, pekerja: pekerja, oyen: oyen, dunia: dunia, demoDetak: function () { demoDetak(); return muatData(); },
    setJam: function (j) { JAM_UJI = j; }, skalaKarakter: function () { return skalaKarakter(); }, masalahPeta: MASALAH_PETA, msPerFrame: function () { return Math.round(msKerja * 100) / 100; }, zoomPas: function () { return minZ; } };
