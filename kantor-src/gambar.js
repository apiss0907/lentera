  /* =====================================================================
     GAMBAR DUNIA — seni pixel lantai, dinding, perabot & dekor.
     Dipakai versi 2D (lapis peta) dan versi 3D (tekstur & atlas).
     ===================================================================== */
  function acakBenih(benih) { // RNG kecil dengan seed tetap (isi meja sama tiap dibuka)
    var s = 0; String(benih).split('').forEach(function (c) { s = (s * 31 + c.charCodeAt(0)) >>> 0; }); s = s || 7;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function garis(g, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (var n = 0; n < 300; n++) { P(g, x0, y0, c); if (x0 === x1 && y0 === y1) break; var e2 = 2 * err; if (e2 > -dy) { err -= dy; x0 += sx; } if (e2 < dx) { err += dx; y0 += sy; } }
  }
  var WARNA = { cob: K.cob, tom: K.tom, mus: K.mus, mat: K.mat, pur: K.pur, navy: K.navy, pink: K.pink, ora: K.ora };

  /* ---------- lantai ---------- */
  function gambarLantai(g, jenis, x, y, px, py) {
    if (px == null) { px = x * T; py = y * T; }
    var i, j;
    switch (jenis) {
      case 'kayu':
        R(g, px, py, T, T, K.wl);
        for (j = 0; j < 4; j++) { R(g, px, py + j * 4 + 3, T, 1, K.wm); P(g, px + ((x * 7 + j * 5 + y * 3) % 16), py + j * 4 + 1, K.wm); }
        P(g, px + ((x + y) % 2 ? 4 : 11), py + 3, K.wd); break;
      case 'karpet':
        R(g, px, py, T, T, K.foam);
        if ((x + y) % 2 === 0) { P(g, px + 8, py + 6, K.oat); P(g, px + 7, py + 7, K.oat); P(g, px + 9, py + 7, K.oat); P(g, px + 8, py + 8, K.oat); }
        else { P(g, px + 3, py + 12, K.oat); P(g, px + 12, py + 3, K.oat); } break;
      case 'catur':
        for (j = 0; j < 2; j++) for (i = 0; i < 2; i++) R(g, px + i * 8, py + j * 8, 8, 8, (i + j) % 2 ? K.gryL : K.milk); break;
      case 'ubin':
        R(g, px, py, T, T, K.milk); R(g, px + 15, py, 1, T, K.oat); R(g, px, py + 15, T, 1, K.oat); P(g, px + 3, py + 3, K.wht); break;
      case 'tekno':
        R(g, px, py, T, T, K.gryD); R(g, px, py, T, 1, K.navyM); R(g, px, py, 1, T, K.navyM); P(g, px + 2, py + 2, K.gry); P(g, px + 13, py + 13, K.gry); break;
      case 'hijau':
        R(g, px, py, T, T, K.mat); for (i = 0; i < 4; i++) P(g, px + ((i * 5 + y * 3) % 16), py + i * 4 + 2, K.matD); break;
      case 'parket': // tulang ikan
        R(g, px, py, T, T, K.wl); for (j = 0; j < 4; j++) for (i = 0; i < 2; i++) { var ox = i * 8 + ((j + x + y) % 2) * 4; R(g, px + ox, py + j * 4, 4, 1, K.wm); R(g, px + ox + 4, py + j * 4 + 2, 4, 1, K.oat); }
        R(g, px, py + 15, T, 1, K.wm); break;
      case 'ubinPantry':
        for (j = 0; j < 2; j++) for (i = 0; i < 2; i++) R(g, px + i * 8, py + j * 8, 8, 8, (i + j + x + y) % 2 ? K.gry : K.wht); R(g, px, py, T, 1, K.gryL); break;
      case 'karpetCeruk':
        R(g, px, py, T, T, K.oat); if ((x + y) % 2) { P(g, px + 4, py + 4, K.wl); P(g, px + 11, py + 11, K.wl); } else { P(g, px + 11, py + 4, K.wl); P(g, px + 4, py + 11, K.wl); } break;
      case 'taman':
        R(g, px, py, T, T, K.mat); for (i = 0; i < 6; i++) { var gx = (x * 7 + y * 5 + i * 11) % 15, gy = (x * 3 + y * 11 + i * 7) % 14; P(g, px + gx, py + gy, K.matD); P(g, px + gx, py + gy + 1, K.matD); }
        if ((x * 3 + y) % 4 === 0) { P(g, px + 5, py + 9, K.pink); P(g, px + 11, py + 4, K.mus); } break;
      case 'busa':
        R(g, px, py, T, T, K.navyM); for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) if ((i + j) % 2 === 0) R(g, px + i * 4 + 1, py + j * 4 + 1, 2, 2, K.navy); break;
      case 'pintu':
        R(g, px, py, T, T, K.moc); R(g, px + 2, py + 2, 12, 12, K.wm); for (i = 0; i < 3; i++) R(g, px + 3, py + 4 + i * 3, 10, 1, K.wd); break;
    }
  }
  function adalahLantai(x, y) { return x >= 0 && y >= 0 && x < MW && y < MH && lantai[y][x] !== 'W' && lantai[y][x] !== 'K'; }
  function gambarDinding(g, x, y) {
    var px = x * T, py = y * T;
    if (adalahLantai(x, y + 1)) {
      R(g, px, py, T, 4, K.wd); R(g, px, py, T, 1, K.wm); R(g, px, py + 4, T, 12, K.oat); R(g, px, py + 4, T, 1, K.wl); R(g, px, py + 14, T, 2, K.moc);
      if (x % 4 === 0) R(g, px, py + 5, 1, 9, K.wl);
    } else {
      R(g, px, py, T, T, K.wd); R(g, px, py, T, 1, K.wm);
      if (adalahLantai(x - 1, y)) R(g, px, py, 1, T, K.wm);
      if (adalahLantai(x + 1, y)) R(g, px + 15, py, 1, T, K.esp);
    }
  }
  function gambarKaca(g, px, py) {
    R(g, px, py, T, T, K.wl); R(g, px, py + 2, T, 10, K.sky); for (var j = 0; j < 10; j += 2) for (var i = (j % 4) / 2; i < T; i += 3) P(g, px + i, py + 2 + j, K.wht);
    R(g, px, py, T, 2, K.esp); R(g, px, py + 12, T, 2, K.esp); R(g, px, py, 1, 14, K.esp); R(g, px + 3, py + 4, 1, 5, K.wht); R(g, px, py + 14, T, 2, K.gryD);
  }
  function gambarPapanNama(g, teks, cx, py, kecil) {
    var w = lebarTeks(teks) + 6, x = Math.round(cx - w / 2);
    R(g, x, py, w, 9, K.esp); R(g, x + 1, py + 1, w - 2, 7, kecil ? K.navyM : K.navy); tulis(g, teks, x + 3, py + 2, kecil ? K.milk : K.mus);
    P(g, x + 2, py - 1, K.gry); P(g, x + w - 3, py - 1, K.gry);
  }

  /* ---------- meja pekerja yang dipersonalisasi ---------- */
  function gambarMejaDasar(g, px, py, w) {
    R(g, px + 1, py + 1, w - 2, 10, K.wl); R(g, px + 1, py + 1, w - 2, 1, K.oat); R(g, px + 1, py + 11, w - 2, 3, K.wm);
    R(g, px + 1, py + 14, 2, 2, K.wd); R(g, px + w - 3, py + 14, 2, 2, K.wd); R(g, px, py, w, 1, K.esp); R(g, px, py, 1, 14, K.esp); R(g, px + w - 1, py, 1, 14, K.esp);
    R(g, px, py + 14, w, 1, K.esp);
  }
  var BARANG_MEJA = {
    kertas: function (g, x, y) { R(g, x, y + 1, 6, 4, K.milk); R(g, x + 1, y, 6, 4, K.wht); R(g, x + 2, y + 1, 4, 1, K.gryL); R(g, x + 2, y + 3, 3, 1, K.gryL); },
    map: function (g, x, y, r) { var c = [K.mus, K.tom, K.cob][Math.floor(r() * 3)]; R(g, x, y + 1, 7, 4, c); R(g, x, y, 3, 1, c); R(g, x + 1, y + 2, 5, 1, gelap(c)); },
    kaktus: function (g, x, y) { R(g, x + 1, y + 3, 4, 2, K.tom); R(g, x + 2, y, 2, 3, K.mat); P(g, x + 1, y + 1, K.mat); P(g, x + 4, y + 1, K.mat); P(g, x + 2, y + 1, K.matD); },
    figur: function (g, x, y) { R(g, x + 1, y + 1, 3, 3, K.ora); P(g, x + 2, y, K.mus); P(g, x + 1, y + 2, K.esp); P(g, x + 3, y + 2, K.esp); R(g, x, y + 4, 5, 1, K.gryD); },
    foto: function (g, x, y) { R(g, x, y, 5, 5, K.wd); R(g, x + 1, y + 1, 3, 3, K.sky); P(g, x + 2, y + 2, K.mus); P(g, x + 1, y + 3, K.mat); P(g, x + 3, y + 3, K.mat); },
    kamus: function (g, x, y) { R(g, x, y, 7, 3, K.tomD); R(g, x, y + 3, 7, 1, K.milk); R(g, x + 1, y + 1, 4, 1, K.mus); },
    lup: function (g, x, y) { R(g, x, y, 3, 3, K.gry); P(g, x + 1, y + 1, K.sky); garis(g, x + 3, y + 3, x + 5, y + 5, K.wd); },
    tablet: function (g, x, y) { R(g, x, y, 8, 5, K.gryD); R(g, x + 1, y + 1, 6, 3, K.esp); garis(g, x + 8, y + 1, x + 10, y + 4, K.gry); },
    mug: function (g, x, y, r) { var c = [K.tom, K.cob, K.mus, K.milk][Math.floor(r() * 4)]; R(g, x, y + 1, 3, 4, c); P(g, x + 3, y + 2, c); R(g, x, y + 1, 3, 1, K.wd); }
  };
  var KHAS_DIVISI = { RISET: 'lup', DATA: 'map', VISUAL: 'foto', WRITER: 'kamus', STORY: 'figur', QC: 'kertas', REVISI: 'kertas', ANIMASI: 'tablet', PAKET: 'map', VIDEO: 'figur', GABUNG: 'foto', TREN: 'kertas' };
  function gambarMejaPekerja(g, p, px, py) {
    var w = p.w * T, r = acakBenih(p.milik || (p.x + ',' + p.y));
    gambarMejaDasar(g, px, py, w);
    if (p.t === 'mejaGambar') { // meja gambar miring + pen tablet
      R(g, px + 2, py + 2, 13, 8, K.milk); R(g, px + 2, py + 2, 13, 1, K.esp); R(g, px + 4, py + 4, 7, 1, K.cob); R(g, px + 5, py + 6, 5, 1, K.tom); garis(g, px + 12, py + 5, px + 14, py + 9, K.esp);
    }
    // keyboard & mouse
    R(g, px + 4, py + 8, 10, 2, K.gryL); R(g, px + 4, py + 8, 10, 1, K.wht); R(g, px + 16, py + 8, 2, 2, K.gryL);
    // barang acak (seed per divisi): khas divisi + 2 lainnya
    var pool = ['kertas', 'map', 'kaktus', 'figur', 'foto', 'mug'], slot = [[px + 18, py + 2], [px + 23, py + 6], [px + 19, py + 7]];
    var khas = KHAS_DIVISI[p.milik]; var pilihan = [khas || pick2(pool, r)];
    while (pilihan.length < 3) { var b = pick2(pool, r); if (pilihan.indexOf(b) < 0) pilihan.push(b); }
    if (pilihan.indexOf('mug') < 0) pilihan[2] = 'mug';
    pilihan.forEach(function (b, i) { if (BARANG_MEJA[b]) BARANG_MEJA[b](g, slot[i][0], slot[i][1], r); });
    // lampu meja
    R(g, px + w - 4, py + 9, 3, 1, K.gryD); R(g, px + w - 3, py + 1, 1, 8, K.gryD); R(g, px + w - 5, py + 1, 4, 2, K.gryD);
    // kabel menjuntai dari meja
    if (r() < 0.7) { var kx = px + 6 + Math.floor(r() * 10); R(g, kx, py + 14, 1, 2, K.esp); P(g, kx + 1, py + 15, K.esp); }
  }
  function pick2(a, r) { return a[Math.floor(r() * a.length)]; }

  /* ---------- gambar per jenis benda (px,py = pojok kiri-atas jejak ubin) ---------- */
  var GAMBAR_BENDA = {
    meja: gambarMejaPekerja, mejaTren: gambarMejaPekerja, mejaGambar: gambarMejaPekerja, mejaGanda: gambarMejaPekerja,
    mejaBos: function (g, p, px, py) {
      var w = p.w * T;
      R(g, px + 1, py + 1, w - 2, 10, K.wm); R(g, px + 1, py + 1, w - 2, 1, K.wl); R(g, px + 1, py + 11, w - 2, 4, K.wd);
      R(g, px, py, w, 1, K.esp); R(g, px, py, 1, 15, K.esp); R(g, px + w - 1, py, 1, 15, K.esp); R(g, px, py + 15, w, 1, K.esp);
      R(g, px + 18, py + 12, 33, 3, K.mus); tulis(g, 'DIREKTUR', px + 19, py + 12, K.esp);
      R(g, px + 6, py + 3, 10, 6, K.navy); R(g, px + 7, py + 4, 8, 4, K.sky); R(g, px + 5, py + 9, 12, 1, K.gryD);
      R(g, px + 20, py + 3, 3, 4, K.cob); P(g, px + 23, py + 4, K.cob);
      R(g, px + 27, py + 3, 8, 5, K.oat); R(g, px + 28, py + 4, 6, 1, K.wl); BARANG_MEJA.foto(g, px + 37, py + 2); BARANG_MEJA.kaktus(g, px + 44, py + 2);
    },
    karpetBos: function (g, p, px, py) {
      var w = p.w * T, h = p.h * T, i;
      R(g, px, py, w, h, K.tom); R(g, px + 2, py + 2, w - 4, h - 4, K.tomD); R(g, px + 4, py + 4, w - 8, h - 8, K.tom);
      for (i = 0; i < w; i += 4) { P(g, px + i, py, K.mus); P(g, px + i + 2, py + h - 1, K.mus); }
    },
    karpet: function (g, p, px, py) {
      var w = p.w * T, h = p.h * T, c = WARNA[p.warna] || K.cob, i;
      R(g, px + 1, py + 1, w - 2, h - 2, gelap(c)); R(g, px + 3, py + 3, w - 6, h - 6, c);
      for (i = 6; i < w - 6; i += 6) { P(g, px + i, py + h / 2, K.milk); P(g, px + i + 3, py + h / 2 - 2, gelap(c)); }
      for (i = 2; i < w - 2; i += 3) { P(g, px + i, py, K.oat); P(g, px + i, py + h - 1, K.oat); }
    },
    keset: function (g, p, px, py) { R(g, px + 2, py + 4, p.w * T - 4, 8, K.wd); for (var i = 4; i < p.w * T - 4; i += 3) R(g, px + i, py + 5, 1, 6, K.moc); },
    retak: function (g, p, px, py) { var r = acakBenih('retak' + p.var), x = px + 3 + Math.floor(r() * 8), y = py + 3 + Math.floor(r() * 6); garis(g, x, y, x + 3, y + 2, K.oat); garis(g, x + 3, y + 2, x + 5, y + 1, K.oat); garis(g, x + 3, y + 2, x + 4, y + 5, K.oat); },
    rak: function (g, p, px, py) {
      var w = p.w * T, i;
      R(g, px, py - 10, w, 26, K.wd); R(g, px + 1, py - 9, w - 2, 24, K.wm);
      for (var s = 0; s < 3; s++) {
        var sy = py - 8 + s * 8; R(g, px + 1, sy + 6, w - 2, 1, K.wd);
        for (i = 2; i < w - 2; i += 3) {
          var warnaBuku = [K.tom, K.cob, K.mus, K.mat, K.pur, K.milk, K.tomD, K.cobD][(i * 7 + s * 3 + p.x * 5) % 8], tinggi = 3 + ((i * 3 + s + p.x) % 3);
          R(g, px + i, sy + 6 - tinggi, 2, tinggi, warnaBuku); if ((i + s) % 4 === 0) P(g, px + i, sy + 6 - tinggi + 1, K.milk);
        }
      }
      R(g, px, py + 15, w, 1, K.esp);
    },
    papanTulis: function (g, p, px, py) {
      var w = p.w * T;
      R(g, px + 1, py - 10, w - 2, 20, K.gry); R(g, px + 2, py - 9, w - 4, 17, K.wht); R(g, px + 2, py + 8, w - 4, 2, K.gryL);
      R(g, px + 4, py + 10, 2, 6, K.gryD); R(g, px + w - 6, py + 10, 2, 6, K.gryD); R(g, px + 6, py + 8, 4, 1, K.tom); R(g, px + 11, py + 8, 4, 1, K.cob);
      if (p.diagram) { // diagram tetap: kotak-panah
        R(g, px + 5, py - 7, 7, 4, K.cob); R(g, px + 6, py - 6, 5, 2, K.wht); garis(g, px + 12, py - 5, px + 18, py - 5, K.esp); P(g, px + 17, py - 6, K.esp); P(g, px + 17, py - 4, K.esp);
        R(g, px + 19, py - 7, 7, 4, K.tom); R(g, px + 20, py - 6, 5, 2, K.wht); garis(g, px + 22, py - 3, px + 22, py + 1, K.esp); R(g, px + 19, py + 2, 7, 4, K.mat); R(g, px + 20, py + 3, 5, 2, K.wht);
        tulis(g, '?', px + 38, py - 6, K.tom); garis(g, px + 30, py + 4, px + 42, py - 2, K.cob);
      }
    },
    tanaman: function (g, p, px, py) {
      R(g, px + 4, py + 9, 8, 7, K.tom); R(g, px + 4, py + 9, 8, 1, K.tomD); R(g, px + 5, py + 15, 6, 1, K.tomD);
      R(g, px + 3, py + 1, 10, 9, K.mat); R(g, px + 1, py + 4, 4, 4, K.mat); R(g, px + 11, py + 3, 4, 4, K.mat); R(g, px + 6, py - 2, 4, 4, K.mat);
      P(g, px + 5, py + 3, K.matD); P(g, px + 9, py + 6, K.matD); P(g, px + 12, py + 5, K.matD); P(g, px + 7, py + 1, K.wht);
    },
    tanamanBesar: function (g, p, px, py) {
      R(g, px + 3, py + 8, 10, 8, K.moc); R(g, px + 3, py + 8, 10, 1, K.wd); R(g, px + 4, py + 15, 8, 1, K.wd); R(g, px + 5, py + 11, 6, 1, K.wl);
      R(g, px + 7, py + 1, 2, 8, K.matD);
      [[0, -10, 7, 6], [7, -12, 8, 7], [2, -4, 6, 5], [9, -6, 7, 6], [4, -15, 6, 5]].forEach(function (d) { R(g, px + d[0], py + d[1], d[2], d[3], K.mat); P(g, px + d[0] + 2, py + d[1] + 2, K.matD); P(g, px + d[0] + 1, py + d[1] + 1, K.wht); });
    },
    sofa: function (g, p, px, py) {
      var w = p.w * T, c = WARNA[p.warna] || K.cob, cd = gelap(c);
      R(g, px, py + 2, w, 12, c); R(g, px, py + 2, w, 5, cd); R(g, px, py + 2, 4, 12, cd); R(g, px + w - 4, py + 2, 4, 12, cd);
      R(g, px + 5, py + 8, w - 10, 1, K.milk); R(g, px + w / 2, py + 7, 1, 6, cd); R(g, px + 1, py + 14, 2, 2, K.wd); R(g, px + w - 3, py + 14, 2, 2, K.wd);
      R(g, px + 6, py + 4, 5, 4, K.mus); // bantal
    },
    layarBesar: function (g, p, px, py) { var w = p.w * T; R(g, px + 2, py - 11, w - 4, 22, K.esp); R(g, px + 4, py - 9, w - 8, 17, K.navy); R(g, px + w / 2 - 3, py + 11, 6, 3, K.gryD); R(g, px + 8, py + 13, w - 16, 3, K.gry); },
    konter: function (g, p, px, py) {
      var w = p.w * T, i;
      R(g, px, py - 2, w, 18, K.wd); R(g, px + 1, py - 1, w - 2, 6, K.gryL); R(g, px + 1, py + 5, w - 2, 10, K.wm);
      for (i = 0; i < p.w; i++) { R(g, px + i * T + 3, py + 7, 10, 7, K.wl); P(g, px + i * T + 11, py + 10, K.wd); }
      R(g, px + 3, py - 8, 9, 10, K.gryD); R(g, px + 4, py - 7, 7, 3, K.esp); P(g, px + 9, py - 6, K.tom); R(g, px + 6, py - 3, 3, 3, K.milk); // mesin kopi
      R(g, px + 14, py - 9, 12, 8, K.gryL); R(g, px + 15, py - 8, 7, 5, K.esp); R(g, px + 16, py - 7, 5, 3, K.navyM); P(g, px + 24, py - 7, K.mat); P(g, px + 24, py - 5, K.gry); // microwave
      if (p.w >= 3) { R(g, px + 30, py, 12, 4, K.gry); R(g, px + 32, py + 1, 8, 2, K.sky); R(g, px + 35, py - 3, 1, 3, K.gryD); } // wastafel
      R(g, px + 42, py - 1, 4, 1, K.wht); R(g, px + 42, py - 2, 4, 1, K.gryL); // piring
      R(g, px + 27, py - 5, 3, 5, K.sky); R(g, px + 27, py - 6, 3, 1, K.tom); R(g, px + 28, py - 3, 1, 2, K.mus); // toples camilan
    },
    kulkas: function (g, p, px, py) {
      R(g, px + 1, py - 12, 14, 28, K.esp); R(g, px + 2, py - 11, 12, 26, K.wht); R(g, px + 2, py - 2, 12, 1, K.gry); R(g, px + 11, py - 9, 1, 5, K.gry); R(g, px + 11, py + 1, 1, 6, K.gry);
      R(g, px + 4, py - 9, 3, 3, K.mus); R(g, px + 5, py - 5, 3, 2, K.tom); R(g, px + 2, py + 2, 11, 8, K.pale); tulis(g, 'CUCI', px + 2, py + 2, K.tom); R(g, px + 3, py + 8, 8, 1, K.gry); // catatan: jangan lupa cuci gelas
    },
    printer: function (g, p, px, py) { R(g, px + 1, py + 2, 14, 13, K.esp); R(g, px + 2, py + 3, 12, 11, K.gryL); R(g, px + 2, py + 3, 12, 3, K.gry); R(g, px + 4, py + 1, 8, 3, K.milk); P(g, px + 12, py + 9, K.mat); R(g, px + 4, py + 11, 8, 1, K.gryD); },
    dispenser: function (g, p, px, py) { R(g, px + 3, py + 4, 10, 12, K.esp); R(g, px + 4, py + 5, 8, 10, K.milk); R(g, px + 4, py - 6, 8, 10, K.sky); R(g, px + 4, py - 6, 8, 1, K.cob); R(g, px + 5, py - 4, 2, 6, K.wht); P(g, px + 6, py + 8, K.tom); P(g, px + 9, py + 8, K.cob); R(g, px + 13, py + 10, 2, 5, K.wht); },
    galon: function (g, p, px, py) { R(g, px + 3, py + 2, 10, 13, K.sky); R(g, px + 3, py + 2, 10, 1, K.cob); R(g, px + 5, py - 1, 6, 3, K.cob); R(g, px + 5, py + 4, 2, 8, K.wht); R(g, px + 3, py + 14, 10, 2, K.cobD); },
    payung: function (g, p, px, py) { R(g, px + 4, py + 6, 8, 10, K.gryD); R(g, px + 5, py + 7, 6, 8, K.gry); garis(g, px + 6, py + 6, px + 4, py - 4, K.tom); garis(g, px + 9, py + 6, px + 11, py - 3, K.cob); P(g, px + 4, py - 5, K.tomD); P(g, px + 11, py - 4, K.cobD); },
    papan: function (g, p, px, py) {
      var w = p.w * T;
      R(g, px + 2, py - 12, w - 4, 22, K.wd); R(g, px + 3, py - 11, w - 6, 20, K.musD);
      [[6, -9, K.milk], [16, -10, K.mus], [26, -8, K.sky], [36, -9, K.pink], [9, 0, K.mat], [22, -1, K.milk], [33, 0, K.mus]].forEach(function (n) { R(g, px + n[0], py + n[1], 8, 7, n[2]); P(g, px + n[0] + 3, py + n[1], K.tom); R(g, px + n[0] + 1, py + n[1] + 3, 6, 1, K.gry); });
      R(g, px + 6, py + 10, 2, 6, K.wd); R(g, px + w - 8, py + 10, 2, 6, K.wd);
      tulis(g, 'PAPAN', px + w / 2 - 9, py + 11, K.esp);
    },
    tong: function (g, p, px, py) { R(g, px + 3, py + 4, 10, 11, K.esp); R(g, px + 4, py + 5, 8, 9, K.gry); R(g, px + 4, py + 5, 8, 2, K.gryD); R(g, px + 5, py + 8, 1, 5, K.gryL); },
    tongKecil: function (g, p, px, py) { R(g, px + 5, py + 7, 7, 8, K.esp); R(g, px + 6, py + 8, 5, 6, K.gry); R(g, px + 6, py + 8, 5, 1, K.gryD); P(g, px + 7, py + 7, K.milk); },
    tongKertas: function (g, p, px, py) { R(g, px + 4, py + 5, 9, 10, K.esp); R(g, px + 5, py + 6, 7, 8, K.gry); [[5, 3], [8, 2], [10, 4], [6, 5], [9, 5]].forEach(function (b) { R(g, px + b[0], py + b[1], 3, 3, K.milk); P(g, px + b[0] + 1, py + b[1] + 1, K.gryL); }); R(g, px + 1, py + 13, 3, 3, K.milk); },
    pingpong: function (g, p, px, py) {
      var w = p.w * T, h = p.h * T;
      R(g, px + 1, py + 1, w - 2, h - 6, K.esp); R(g, px + 2, py + 2, w - 4, h - 8, K.cob); R(g, px + 2, py + h / 2 - 3, w - 4, 1, K.wht);
      R(g, px + w / 2 - 1, py, 2, h - 4, K.wht); R(g, px + w / 2 - 1, py, 2, 1, K.esp); R(g, px + 3, py + h - 5, 2, 5, K.gryD); R(g, px + w - 5, py + h - 5, 2, 5, K.gryD);
      R(g, px + 6, py + 5, 4, 3, K.tom); R(g, px + w - 10, py + h - 12, 4, 3, K.tom); // bet
    },
    kabel: function (g, p, px, py) { var w = p.w * T; for (var i = 0; i < w; i += 2) { P(g, px + i, py + 6 + ((i >> 2) % 2), K.esp); P(g, px + i + 1, py + 10 - ((i >> 2) % 2), K.navy); } R(g, px + 4, py + 5, 3, 7, K.gryD); R(g, px + 20, py + 5, 3, 7, K.gryD); },
    kabelBerantakan: function (g, p, px, py) { var w = p.w * T, r = acakBenih('kabel'); for (var k = 0; k < 3; k++) { var y = py + 4 + k * 3, x = px; while (x < px + w - 2) { var nx = x + 2 + Math.floor(r() * 4), ny = py + 2 + Math.floor(r() * 11); garis(g, x, y, nx, ny, [K.esp, K.tomD, K.cobD][k]); x = nx; y = ny; } } },
    server: function (g, p, px, py) { R(g, px + 1, py - 14, 14, 30, K.esp); R(g, px + 2, py - 13, 12, 28, K.gryD); for (var i = 0; i < 5; i++) { R(g, px + 3, py - 11 + i * 5, 10, 3, K.navy); R(g, px + 9, py - 10 + i * 5, 3, 1, K.gry); } },
    pcBesar: function (g, p, px, py) {
      var w = p.w * T;
      R(g, px + 1, py + 2, w - 2, 13, K.esp); R(g, px + 2, py + 3, w - 4, 11, K.gry);
      for (var i = 0; i < 3; i++) { R(g, px + 3 + i * 15, py - 9, 13, 11, K.esp); R(g, px + 4 + i * 15, py - 8, 11, 8, K.navy); }
      R(g, px + 6, py + 6, w - 12, 3, K.gryL); tulis(g, 'WORKER', px + 13, py + 10, K.esp);
    },
    ups: function (g, p, px, py) { R(g, px + 3, py + 2, 10, 14, K.esp); R(g, px + 4, py + 3, 8, 12, K.gryD); R(g, px + 5, py + 5, 6, 2, K.navy); P(g, px + 6, py + 5, K.mat); R(g, px + 5, py + 10, 6, 1, K.gry); R(g, px + 5, py + 12, 6, 1, K.gry); },
    kipas: function (g, p, px, py) { R(g, px + 7, py + 2, 2, 12, K.gryD); R(g, px + 4, py + 14, 8, 2, K.gryD); R(g, px + 2, py - 10, 12, 12, K.esp); R(g, px + 3, py - 9, 10, 10, K.gryL); },
    laptopWorker: function (g, p, px, py) {
      var w = p.w * T; gambarMejaDasar(g, px, py, w);
      R(g, px + 6, py - 6, 20, 13, K.esp); R(g, px + 7, py - 5, 18, 11, K.navy); R(g, px + 4, py + 7, 24, 3, K.gryL); R(g, px + 5, py + 8, 22, 1, K.gry);
      tulis(g, 'WORKER', px + 5, py + 11, K.esp); BARANG_MEJA.mug(g, px + 27, py + 3, acakBenih('lw'));
    },
    bilik: function (g, p, px, py) { var w = p.w * T, h = p.h * T, i; R(g, px + T, py, w - 2 * T, h, K.navyM); for (i = T; i < w - T; i += 4) R(g, px + i, py, 2, 4, K.navy); for (i = T + 2; i < w - T; i += 8) for (var j = 8; j < h; j += 8) P(g, px + i, py + j, K.navy); },
    panelBilik: function (g, p, px, py) {
      var w = p.w * T, h = p.h * T, i;
      R(g, px, py - 6, w, h + 6, K.esp); R(g, px + 1, py - 5, w - 2, h + 4, K.navyM);
      for (i = 0; i < h + 2; i += 4) for (var j = 0; j < w - 4; j += 4) { R(g, px + 2 + j, py - 4 + i, 2, 2, K.navy); P(g, px + 4 + j, py - 2 + i, K.navy); } // busa akustik
      if (p.headphone) { garis(g, px + 4, py + 10, px + 4, py + 14, K.esp); R(g, px + 1, py + 13, 3, 5, K.tom); R(g, px + 7, py + 13, 3, 5, K.tom); garis(g, px + 2, py + 13, px + 5, py + 10, K.esp); garis(g, px + 8, py + 13, px + 5, py + 10, K.esp); }
    },
    mic: function (g, p, px, py) { R(g, px + 7, py + 4, 2, 10, K.gryD); R(g, px + 4, py + 14, 8, 2, K.gryD); R(g, px + 5, py - 1, 6, 7, K.esp); R(g, px + 6, py, 4, 5, K.gry); P(g, px + 7, py + 1, K.wht); R(g, px + 4, py + 6, 8, 6, K.esp); R(g, px + 5, py + 7, 6, 4, K.navyM); garis(g, px + 8, py + 12, px + 8, py + 13, K.esp); },
    terminal: function (g, p, px, py) { var w = p.w * T; R(g, px + 1, py, w - 2, 16, K.esp); R(g, px + 2, py + 1, w - 4, 14, K.purD); R(g, px + 4, py + 3, w - 8, 7, K.navy); R(g, px + 4, py + 12, w - 8, 2, K.gryD); tulis(g, 'CLAUDE', px + 4, py - 8, K.pur); },
    grafik: function (g, p, px, py) {
      var w = p.w * T, i;
      R(g, px + 2, py - 10, w - 4, 20, K.esp); R(g, px + 3, py - 9, w - 6, 18, K.milk);
      if (p.var) { for (i = 0; i < 6; i++) R(g, px + 6 + i * 6, py + 6 - (i * 5 + 3) % 13, 4, (i * 5 + 3) % 13 + 2, [K.tom, K.mus, K.mat, K.cob][i % 4]); }
      else { var ys = [6, 3, 4, 0, -2, -5]; for (i = 0; i < 5; i++) { var x0 = px + 6 + i * 7, x1 = x0 + 7; garis(g, x0, py + ys[i], x1, py + ys[i + 1], K.tom); } R(g, px + 5, py + 7, w - 10, 1, K.gry); }
      R(g, px + 6, py + 10, 2, 6, K.gryD); R(g, px + w - 8, py + 10, 2, 6, K.gryD);
    },
    mejaRapat: function (g, p, px, py) {
      var w = p.w * T, h = p.h * T;
      R(g, px, py + 2, w, h - 4, K.esp); R(g, px + 1, py + 3, w - 2, h - 8, K.wm); R(g, px + 1, py + 3, w - 2, 1, K.wl); R(g, px + 1, py + h - 5, w - 2, 3, K.wd);
      R(g, px + 70, py + 12, 14, 9, K.milk); R(g, px + 72, py + 14, 10, 1, K.gry); R(g, px + 72, py + 16, 7, 1, K.gry); R(g, px + 72, py + 18, 9, 1, K.gry);
      R(g, px + 20, py + 15, 9, 6, K.mus); R(g, px + 21, py + 16, 7, 1, K.musD); BARANG_MEJA.mug(g, px + 100, py + 8, acakBenih('rapat')); BARANG_MEJA.kertas(g, px + 112, py + 16);
      R(g, px + 4, py + h - 2, 3, 2, K.wd); R(g, px + w - 7, py + h - 2, 3, 2, K.wd);
    },
    proyektor: function (g, p, px, py) { R(g, px + 3, py + 4, 10, 6, K.esp); R(g, px + 4, py + 5, 8, 4, K.gryL); R(g, px + 5, py + 6, 3, 2, K.cobD); P(g, px + 6, py + 6, K.sky); P(g, px + 11, py + 6, K.mat); },
    kursiLepas: function (g, p, px, py) {
      var v = p.var || 0;
      if (v === 1) { R(g, px + 3, py + 4, 10, 9, K.esp); R(g, px + 4, py + 5, 8, 4, K.wm); R(g, px + 4, py + 9, 8, 3, K.wl); }
      else if (v === 2) { R(g, px + 4, py + 2, 9, 11, K.esp); R(g, px + 5, py + 3, 3, 9, K.wm); R(g, px + 8, py + 6, 4, 6, K.wl); }
      else { R(g, px + 2, py + 6, 12, 8, K.esp); R(g, px + 3, py + 7, 10, 3, K.wl); R(g, px + 3, py + 10, 10, 3, K.wm); }
      R(g, px + 4, py + 13, 1, 2, K.wd); R(g, px + 11, py + 13, 1, 2, K.wd);
    },
    // ---- taman dalam ruangan
    pohon: function (g, p, px, py) {
      R(g, px + 6, py - 10, 4, 26, K.wd); R(g, px + 7, py - 10, 1, 26, K.wm); R(g, px + 3, py + 13, 10, 3, K.wd); R(g, px + 4, py - 2, 3, 2, K.wd); R(g, px + 9, py - 6, 3, 2, K.wd);
      [[-6, -22, 14, 10], [4, -24, 14, 11], [-2, -30, 14, 10], [-4, -14, 10, 8], [8, -15, 10, 8], [1, -18, 12, 9]].forEach(function (d) { R(g, px + d[0], py + d[1], d[2], d[3], K.mat); R(g, px + d[0] + 2, py + d[1] + d[3] - 2, d[2] - 3, 2, K.matD); P(g, px + d[0] + 3, py + d[1] + 2, K.wht); });
      P(g, px - 1, py - 18, K.tom); P(g, px + 12, py - 20, K.tom); P(g, px + 5, py - 26, K.tom); // buah kecil
    },
    kolam: function (g, p, px, py) {
      var w = p.w * T, h = p.h * T; R(g, px + 1, py + 2, w - 2, h - 3, K.gry); R(g, px + 3, py + 4, w - 6, h - 7, K.cob); R(g, px + 4, py + 5, w - 8, 3, K.sky);
      R(g, px + 8, py + 12, 6, 3, K.mat); P(g, px + 10, py + 11, K.pink); R(g, px + 20, py + 18, 3, 2, K.ora); P(g, px + 23, py + 18, K.ora); // teratai & ikan koi
      for (var i = 2; i < w - 2; i += 4) { P(g, px + i, py + 2, K.gryL); P(g, px + i + 2, py + h - 2, K.gryD); }
    },
    bangku: function (g, p, px, py) { var w = p.w * T; R(g, px + 1, py + 6, w - 2, 4, K.wl); R(g, px + 1, py + 6, w - 2, 1, K.oat); R(g, px + 1, py + 2, w - 2, 3, K.wm); R(g, px + 3, py + 10, 2, 5, K.gryD); R(g, px + w - 5, py + 10, 2, 5, K.gryD); R(g, px + 1, py + 10, w - 2, 1, K.wd); },
    batuSetapak: function (g, p, px, py) { for (var j = 0; j < p.h; j++) { var oy = py + j * T, ox = px + (j % 2 ? 6 : 2); R(g, ox, oy + 4, 8, 6, K.gryL); R(g, ox, oy + 9, 8, 1, K.gry); P(g, ox + 2, oy + 5, K.wht); } },
    // ---- dekor Riset
    tangga: function (g, p, px, py) { garis(g, px + 3, py + 15, px + 6, py - 12, K.wm); garis(g, px + 11, py + 15, px + 13, py - 12, K.wm); for (var i = 0; i < 6; i++) { var y = py + 12 - i * 5; garis(g, px + 3 + Math.round(i * 0.55), y, px + 11 + Math.round(i * 0.4), y, K.wl); } },
    globe: function (g, p, px, py) { R(g, px + 6, py + 11, 4, 3, K.wd); R(g, px + 3, py + 14, 10, 2, K.wd); R(g, px + 3, py, 10, 10, K.cob); R(g, px + 2, py + 2, 12, 6, K.cob); R(g, px + 5, py + 2, 3, 3, K.mat); R(g, px + 9, py + 5, 3, 3, K.mat); P(g, px + 4, py + 6, K.mat); P(g, px + 5, py + 1, K.wht); garis(g, px + 13, py + 1, px + 13, py + 9, K.mus); },
    papanGabus: function (g, p, px, py) {
      R(g, px + 1, py - 10, 14, 20, K.wd); R(g, px + 2, py - 9, 12, 18, K.musD); R(g, px + 3, py + 10, 2, 6, K.wd); R(g, px + 11, py + 10, 2, 6, K.wd);
      var foto = [[3, -8], [9, -7], [4, -1], [10, 1]]; foto.forEach(function (f) { R(g, px + f[0], py + f[1], 4, 4, K.milk); R(g, px + f[0] + 1, py + f[1] + 1, 2, 2, K.gry); });
      garis(g, px + 5, py - 6, px + 11, py - 5, K.tom); garis(g, px + 11, py - 5, px + 6, py + 1, K.tom); garis(g, px + 6, py + 1, px + 12, py + 3, K.tom);
    },
    lampuBaca: function (g, p, px, py) { R(g, px + 7, py - 6, 2, 20, K.gryD); R(g, px + 4, py + 14, 8, 2, K.gryD); R(g, px + 3, py - 10, 10, 5, K.mus); R(g, px + 4, py - 5, 8, 1, K.musD); },
    tumpukanBuku: function (g, p, px, py) { var r = acakBenih('buku' + (p.var || 0)); for (var i = 0; i < 4; i++) { var w = 10 + Math.floor(r() * 3), x = px + 2 + Math.floor(r() * 3); R(g, x, py + 12 - i * 3, w, 3, [K.tom, K.cob, K.mus, K.mat, K.pur][Math.floor(r() * 5)]); R(g, x, py + 12 - i * 3 + 2, w, 1, K.milk); } },
    // ---- dekor Writers
    rakArsip: function (g, p, px, py) { R(g, px + 2, py - 6, 12, 22, K.esp); R(g, px + 3, py - 5, 10, 20, K.gry); for (var i = 0; i < 3; i++) { R(g, px + 4, py - 3 + i * 6, 8, 4, K.gryL); R(g, px + 7, py - 2 + i * 6, 2, 1, K.gryD); R(g, px + 5, py - 4 + i * 6, 3, 1, [K.milk, K.mus, K.sky][(i + (p.var || 0)) % 3]); } },
    mesinKetik: function (g, p, px, py) { R(g, px + 2, py + 6, 12, 10, K.wd); R(g, px + 3, py + 7, 10, 8, K.wm); R(g, px + 2, py - 1, 12, 7, K.esp); R(g, px + 3, py, 10, 5, K.matD); R(g, px + 4, py - 4, 8, 3, K.milk); for (var i = 0; i < 4; i++) P(g, px + 4 + i * 2, py + 3, K.milk); },
    storyboard: function (g, p, px, py) {
      var w = p.w * T, i;
      R(g, px + 1, py - 11, w - 2, 21, K.esp); R(g, px + 2, py - 10, w - 4, 19, K.wht); R(g, px + 4, py + 10, 2, 6, K.gryD); R(g, px + w - 6, py + 10, 2, 6, K.gryD);
      for (i = 0; i < 8; i++) { var cx = px + 4 + (i % 4) * 10, cy = py - 8 + Math.floor(i / 4) * 8; R(g, cx, cy, 8, 6, K.milk); R(g, cx, cy, 8, 1, [K.tom, K.mus, K.cob, K.mat][i % 4]); R(g, cx + 2, cy + 2, 3, 2, K.gryL); }
    },
    beanbag: function (g, p, px, py) { var c = WARNA[p.warna] || K.tom; R(g, px + 2, py + 6, 12, 9, c); R(g, px + 3, py + 4, 10, 3, c); R(g, px + 4, py + 3, 8, 1, c); R(g, px + 3, py + 13, 11, 2, gelap(c)); P(g, px + 5, py + 6, K.milk); },
    // ---- dekor Animasi
    lampuSorot: function (g, p, px, py) { garis(g, px + 8, py - 2, px + 3, py + 15, K.gryD); garis(g, px + 8, py - 2, px + 13, py + 15, K.gryD); garis(g, px + 8, py - 2, px + 8, py + 15, K.gryD); R(g, px + 4, py - 9, 9, 8, K.esp); R(g, px + 5, py - 8, 7, 6, K.gryD); R(g, px + 5, py - 6, 3, 3, K.pale); },
    rollKertas: function (g, p, px, py) { R(g, px + 3, py + 2, 10, 14, K.wd); R(g, px + 4, py - 4, 4, 18, K.milk); R(g, px + 9, py - 6, 4, 20, K.wht); R(g, px + 4, py - 4, 4, 1, K.gryL); R(g, px + 9, py - 6, 4, 1, K.gryL); },
    rakKertas: function (g, p, px, py) { R(g, px + 1, py - 4, 14, 20, K.wd); for (var i = 0; i < 4; i++) { R(g, px + 2, py - 3 + i * 5, 12, 4, K.wm); R(g, px + 3, py - 3 + i * 5, 10, 2, [K.milk, K.wht, K.pale, K.sky][i]); } },
    easel: function (g, p, px, py) { garis(g, px + 3, py + 15, px + 7, py - 10, K.wm); garis(g, px + 13, py + 15, px + 9, py - 10, K.wm); R(g, px + 1, py - 9, 14, 13, K.wd); R(g, px + 2, py - 8, 12, 11, K.wht); R(g, px + 2, py - 1, 12, 4, K.mat); R(g, px + 7, py - 6, 4, 4, K.ora); R(g, px + 4, py - 3, 3, 2, K.cob); R(g, px + 1, py + 4, 14, 2, K.wm); },
    catKuas: function (g, p, px, py) { R(g, px + 1, py + 8, 6, 7, K.gry); R(g, px + 1, py + 8, 6, 2, K.tom); R(g, px + 8, py + 9, 6, 6, K.gry); R(g, px + 8, py + 9, 6, 2, K.cob); garis(g, px + 4, py + 7, px + 6, py + 1, K.wm); garis(g, px + 11, py + 8, px + 13, py + 2, K.wm); P(g, px + 6, py, K.mus); },
    rakFigur: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py - 8, w - 2, 24, K.wd); R(g, px + 2, py - 7, w - 4, 22, K.wm); R(g, px + 2, py, w - 4, 1, K.wd); R(g, px + 2, py + 8, w - 4, 1, K.wd);
      // Raka & Pijar mini + maket
      R(g, px + 5, py - 5, 3, 3, K.navy); R(g, px + 5, py - 2, 3, 2, K.ora); R(g, px + 11, py - 4, 4, 4, K.ora); P(g, px + 12, py - 5, K.mus);
      R(g, px + 18, py - 4, 6, 4, K.milk); R(g, px + 19, py - 6, 4, 2, K.tom); R(g, px + 5, py + 3, 8, 5, K.sky); R(g, px + 6, py + 4, 2, 4, K.wht); R(g, px + 17, py + 4, 9, 4, K.mat); R(g, px + 20, py + 2, 3, 2, K.matD);
    },
    // ---- dekor Lobi
    mejaPantry: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py + 2, w - 2, 9, K.wl); R(g, px + 1, py + 2, w - 2, 1, K.oat); R(g, px, py + 1, w, 1, K.esp); R(g, px + 1, py + 11, w - 2, 2, K.wm); R(g, px + 2, py + 13, 2, 3, K.wd); R(g, px + w - 4, py + 13, 2, 3, K.wd);
      R(g, px + 3, py + 3, 12, 7, K.pink); R(g, px + 3, py + 3, 12, 1, K.tomD); for (var i = 0; i < 3; i++) { R(g, px + 4 + i * 4, py + 5, 3, 3, K.mus); P(g, px + 5 + i * 4, py + 6, K.wd); } // kotak donat
      R(g, px + 18, py + 4, 11, 6, K.oat); R(g, px + 19, py + 5, 9, 4, K.mus); P(g, px + 21, py + 6, K.tom); P(g, px + 25, py + 7, K.tom); P(g, px + 23, py + 5, K.mat); // pizza
    },
    resepsionis: function (g, p, px, py) {
      var w = p.w * T; R(g, px, py - 2, w, 18, K.esp); R(g, px + 1, py - 1, w - 2, 5, K.wl); R(g, px + 1, py + 4, w - 2, 11, K.wm); R(g, px + 1, py + 8, w - 2, 1, K.wd);
      tulis(g, 'INFO', px + w / 2 - 7, py + 10, K.milk); R(g, px + 6, py - 9, 10, 8, K.esp); R(g, px + 7, py - 8, 8, 5, K.sky); R(g, px + 30, py - 3, 4, 2, K.mus); P(g, px + 31, py - 4, K.mus); BARANG_MEJA.kertas(g, px + 38, py - 4);
    },
    mejaKopi: function (g, p, px, py) { R(g, px + 1, py + 4, 14, 8, K.esp); R(g, px + 2, py + 5, 12, 5, K.wl); R(g, px + 2, py + 10, 12, 1, K.wm); R(g, px + 3, py + 12, 2, 3, K.wd); R(g, px + 11, py + 12, 2, 3, K.wd); R(g, px + 3, py + 5, 5, 4, K.tom); R(g, px + 4, py + 6, 3, 1, K.milk); R(g, px + 8, py + 6, 5, 3, K.cob); R(g, px + 9, py + 7, 3, 1, K.mus); },
    rakPiala: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py - 12, w - 2, 28, K.wd); R(g, px + 2, py - 11, w - 4, 26, K.wm); R(g, px + 2, py - 2, w - 4, 1, K.wd); R(g, px + 2, py + 7, w - 4, 1, K.wd);
      [[5, -9], [14, -8], [22, -9]].forEach(function (q, i) { var c = i === 1 ? K.gryL : K.mus; R(g, px + q[0], py + q[1], 5, 4, c); R(g, px + q[0] + 2, py + q[1] + 4, 1, 2, c); R(g, px + q[0] + 1, py + q[1] + 6, 3, 1, K.wd); });
      R(g, px + 4, py, 24, 6, K.musD); R(g, px + 5, py + 1, 22, 4, K.mus); tulis(g, '100', px + 6, py + 1, K.esp); tulis(g, 'SUB', px + 18, py + 1, K.esp); // plakat "100 Subscriber pertama"
      R(g, px + 6, py + 9, 8, 5, K.milk); R(g, px + 7, py + 10, 6, 1, K.mus); R(g, px + 18, py + 9, 8, 5, K.milk); R(g, px + 19, py + 10, 6, 1, K.cob);
    },
    rakLaporan: function (g, p, px, py) { R(g, px + 2, py - 4, 12, 20, K.esp); for (var i = 0; i < 3; i++) { R(g, px + 3, py - 3 + i * 6, 10, 5, K.gryD); R(g, px + 4, py - 3 + i * 6, 8, 2, K.milk); } tulis(g, 'IN', px + 5, py + 15 - 18, K.mus); },
    rakBoardgame: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py - 10, w - 2, 26, K.wd); R(g, px + 2, py - 9, w - 4, 24, K.wm); R(g, px + 2, py - 1, w - 4, 1, K.wd); R(g, px + 2, py + 7, w - 4, 1, K.wd);
      [[3, -8, 8, K.tom], [12, -7, 9, K.cob], [22, -8, 7, K.mus], [3, 0, 12, K.mat], [16, 1, 11, K.pur], [4, 9, 9, K.ora], [15, 9, 12, K.sky]].forEach(function (b) { R(g, px + b[0], py + b[1], b[2], 6, b[3]); R(g, px + b[0] + 1, py + b[1] + 2, b[2] - 2, 1, K.milk); });
    },
    tvKonsol: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py + 6, w - 2, 10, K.esp); R(g, px + 2, py + 7, w - 4, 8, K.wd); R(g, px + 4, py + 9, 8, 3, K.gryL); R(g, px + 5, py + 10, 2, 1, K.tom); R(g, px + 8, py + 10, 2, 1, K.cob);
      R(g, px + 3, py - 12, w - 6, 18, K.esp); R(g, px + 4, py - 11, w - 8, 15, K.navy); R(g, px + 20, py + 9, 6, 3, K.gryD); P(g, px + 21, py + 10, K.tom);
    },
    akuarium: function (g, p, px, py) { var w = p.w * T; R(g, px + 1, py + 4, w - 2, 12, K.wd); R(g, px + 2, py + 5, w - 4, 10, K.wm); R(g, px + 1, py - 10, w - 2, 15, K.esp); R(g, px + 2, py - 9, w - 4, 13, K.sky); R(g, px + 2, py + 1, w - 4, 3, K.oat); R(g, px + 2, py - 9, w - 4, 1, K.wht); },
    kasurOyen: function (g, p, px, py) { R(g, px + 1, py + 4, 14, 10, K.tomD); R(g, px + 2, py + 5, 12, 8, K.tom); R(g, px + 4, py + 7, 8, 4, K.milk); P(g, px + 5, py + 8, K.oat); },
    mangkuk: function (g, p, px, py) { R(g, px + 3, py + 8, 10, 5, K.cob); R(g, px + 4, py + 8, 8, 2, K.cobD); R(g, px + 5, py + 8, 6, 1, K.wm); P(g, px + 6, py + 8, K.wl); P(g, px + 9, py + 8, K.wl); tulis(g, 'O', px + 6, py + 10 - 1, K.milk); },
    mainanKucing: function (g, p, px, py) { R(g, px + 5, py + 9, 5, 5, K.pink); P(g, px + 6, py + 10, K.wht); garis(g, px + 10, py + 12, px + 14, py + 10, K.pink); garis(g, px + 14, py + 10, px + 15, py + 13, K.pink); },
    // ---- dekor Ruang Laptop & Strategi
    kanban: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py - 11, w - 2, 21, K.esp); R(g, px + 2, py - 10, w - 4, 19, K.wht); R(g, px + 4, py + 10, 2, 6, K.gryD); R(g, px + w - 6, py + 10, 2, 6, K.gryD);
      R(g, px + 17, py - 10, 1, 19, K.gryL); R(g, px + 31, py - 10, 1, 19, K.gryL);
      tulis(g, 'IDE', px + 4, py - 9, K.esp); tulis(g, 'PRO', px + 19, py - 9, K.esp); tulis(g, 'OK', px + 34, py - 9, K.esp);
    },
    papanRencana: function (g, p, px, py) {
      var w = p.w * T; R(g, px + 1, py - 11, w - 2, 21, K.esp); R(g, px + 2, py - 10, w - 4, 19, K.wht); R(g, px + 4, py + 10, 2, 6, K.gryD); R(g, px + w - 6, py + 10, 2, 6, K.gryD);
      tulis(g, 'MINGGU', px + 4, py - 9, K.cob);
      for (var i = 0; i < 3; i++) { R(g, px + 4, py - 2 + i * 4, 3, 3, [K.mat, K.mus, K.tom][i]); R(g, px + 9, py - 1 + i * 4, 18, 1, K.gry); }
    }
  };

  /* ---------- dekor dinding (cx = tengah, py = atas muka dinding) ---------- */
  var GAMBAR_DINDING = {
    papanNamaKecil: function (g, p, cx, py) { gambarPapanNama(g, p.teks, cx, py + 1, true); },
    posterCuci: function (g, p, cx, py) { var x = cx - 14; R(g, x, py, 28, 11, K.esp); R(g, x + 1, py + 1, 26, 9, K.pale); tulis(g, 'CUCI', x + 6, py + 1 - 0, K.tom); tulis(g, 'GELAS!', x + 2, py + 6 - 1, K.esp); },
    ac: function (g, p, cx, py) { var x = cx - 12; R(g, x, py - 2, 24, 8, K.esp); R(g, x + 1, py - 1, 22, 6, K.wht); R(g, x + 2, py + 3, 20, 1, K.gry); P(g, x + 20, py, K.mat); },
    kalender: function () {}, jamDinding: function () {}, onAir: function () {}, layarProyektor: function () {}, // dinamis
    logoLentera: function (g, p, cx, py) {
      var w = lebarTeks('LENTERA', 2), x = Math.round(cx - w / 2);
      R(g, x - 4, py, w + 8, 11, K.navy); R(g, x - 3, py + 1, w + 6, 9, K.navyM); tulis(g, 'LENTERA', x + 1, py + 1, K.esp, 2); tulis(g, 'LENTERA', x, py + 1, K.mus, 2);
      R(g, x - 10, py + 2, 4, 6, K.mus); R(g, x - 9, py + 1, 2, 1, K.wd); P(g, x - 9, py + 4, K.pale); // lentera kecil
    },
    poster: function (g, p, cx, py) {
      var baris = p.teks, w = Math.max.apply(null, baris.map(function (b) { return lebarTeks(b); })) + 6, x = Math.round(cx - w / 2), c = WARNA[p.warna] || K.mus;
      R(g, x, py, w, 11, K.esp); R(g, x + 1, py + 1, w - 2, 9, c); baris.forEach(function (b, i) { tulis(g, b, Math.round(cx - lebarTeks(b) / 2), py + 1 + i * 5, K.esp); });
    },
    tandaKeluar: function (g, p, cx, py) { var x = cx - 15; R(g, x, py, 30, 8, K.matD); R(g, x + 1, py + 1, 28, 6, K.mat); tulis(g, 'KELUAR', x + 2, py + 2, K.wht); P(g, x + 27, py + 3, K.wht); P(g, x + 26, py + 2, K.wht); P(g, x + 26, py + 4, K.wht); },
    ventilasi: function (g, p, cx, py) { var x = cx - 6; R(g, x, py, 12, 7, K.gry); for (var i = 1; i < 7; i += 2) R(g, x + 1, py + i, 10, 1, K.gryD); },
    stopkontak: function (g, p, cx, py) { var x = cx - 3; R(g, x, py + 6, 6, 5, K.wht); P(g, x + 2, py + 8, K.esp); P(g, x + 4, py + 8, K.esp); R(g, x + 2, py + 11, 1, 4, K.esp); },
    tanamanGantung: function (g, p, cx, py) { garis(g, cx, py - 4, cx, py + 1, K.wd); R(g, cx - 4, py + 1, 9, 4, K.tom); R(g, cx - 6, py + 3, 3, 6, K.mat); R(g, cx + 4, py + 3, 3, 7, K.mat); R(g, cx - 2, py, 5, 2, K.mat); P(g, cx - 5, py + 9, K.mat); P(g, cx + 5, py + 10, K.mat); },
    petaDunia: function (g, p, cx, py) { var x = cx - 7; R(g, x, py, 14, 10, K.wd); R(g, x + 1, py + 1, 12, 8, K.sky); R(g, x + 2, py + 2, 3, 3, K.mat); R(g, x + 7, py + 2, 4, 2, K.mat); R(g, x + 6, py + 5, 2, 3, K.mat); P(g, x + 10, py + 6, K.mat); P(g, x + 8, py + 3, K.tom); },
    papanHook: function (g, p, cx, py) { var x = cx - 8; R(g, x, py, 16, 11, K.esp); R(g, x + 1, py + 1, 14, 9, K.mus); tulis(g, 'HOOK', x + 1, py + 1, K.esp); R(g, x + 2, py + 7, 10, 1, K.esp); },
    paletWarna: function (g, p, cx, py) { var x = cx - 7; R(g, x, py, 14, 11, K.wd); R(g, x + 1, py + 1, 12, 9, K.wht); [K.tom, K.mus, K.mat, K.cob, K.pur, K.ora].forEach(function (c, i) { R(g, x + 2 + (i % 3) * 4, py + 2 + Math.floor(i / 3) * 4, 3, 3, c); }); }
  };
  function cxDinding(p) { return Math.round((p.x + 0.5) * T); }

  /* =====================================================================
     PETA STATIS 2D (sekali gambar, di-cache)
     ===================================================================== */
  var lapisPeta = kanvas(WW, WH);
  var papanCoret = { wbRiset: [], wbAnim: [], grafik: [] };
  function gambarBenda(g, p, px, py) { var f = GAMBAR_BENDA[p.t]; if (f) f(g, p, px, py); }
  function bangunPeta() {
    var g = lapisPeta.getContext('2d'); g.clearRect(0, 0, WW, WH);
    for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) { if (lantai[y][x] === 'W') gambarDinding(g, x, y); else if (lantai[y][x] !== 'K') gambarLantai(g, lantai[y][x], x, y); }
    for (y = 1; y < MH; y++) for (x = 0; x < MW; x++) if (lantai[y][x] !== 'W' && lantai[y][x] !== 'K' && lantai[y - 1][x] === 'W') { for (var i = 0; i < T; i += 2) P(g, x * T + i + (y % 2), y * T, K.wd); }
    // papan nama ruangan: satu per ruangan, di dinding atas bagian dalam ruangan itu
    RUANG.forEach(function (r) { gambarPapanNama(g, r.papan[0], Math.round((r.papan[1] + 0.5) * T), r.papan[2] * T + 5, r.papan[3]); });
    // dinding kaca: rangka gelap, kaca biru muda berpola titik (tetap pixel art)
    KACA.forEach(function (k) { gambarKaca(g, k[0] * T, k[1] * T); });
    SEMUA_BENDA.filter(function (p) { return p.lapis === 'dinding'; }).forEach(function (p) { var f = GAMBAR_DINDING[p.t]; if (f) f(g, p, cxDinding(p), p.y * T + 4); });
    SEMUA_BENDA.filter(function (p) { return p.lapis === 'lantai'; }).forEach(function (p) { gambarBenda(g, p, p.x * T, p.y * T); });
    SEMUA_BENDA.filter(function (p) { return p.lapis === 'benda'; }).sort(function (a, b) { return (a.y + a.h) - (b.y + b.h); }).forEach(function (p) { gambarBenda(g, p, p.x * T, p.y * T); });
    SEMUA_BENDA.filter(function (p) { return p.lapis === 'atasMeja'; }).forEach(function (p) { gambarBenda(g, p, p.x * T, p.y * T); });
  }

  /* =====================================================================
     BENDA DINAMIS — posisi bersama 2D/3D, digambar tiap frame
     Setiap entri: id, x,y,w,h (piksel peta 2D), dan cara pasang di 3D (jenis, tinggi dasar dalam ubin).
     ===================================================================== */
  var DINAMIS = [];
  (function daftarDinamis() {
    function tambah(o) { DINAMIS.push(o); return o; }
    Object.keys(MEJA).forEach(function (k) {
      var m = MEJA[k];
      if (m.meja && m.tipe !== 'mejaBos') {
        var mx = m.meja[0] * T + 3, my = m.meja[1] * T - 3, n = (m.tipe === 'mejaTren' || m.tipe === 'mejaGanda') ? 2 : 1;
        if (m.tipe === 'mejaGambar') tambah({ id: 'mon-' + k, kode: k, jenis: 'monitor', x: mx + 14, y: my - 2, w: 13, h: 14, z: m.meja[1] + 0.35, dasar: 0.45, i: 0 });
        else for (var i = 0; i < n; i++) tambah({ id: 'mon-' + k + i, kode: k, jenis: 'monitor', x: mx + i * 14, y: my, w: 12, h: 13, z: m.meja[1] + 0.35, dasar: 0.45, i: i });
      }
      if (m.laptop) tambah({ id: 'lap-' + k, kode: k, jenis: 'laptop', x: m.laptop[0] * T + 3, y: m.laptop[1] * T + (m.hadap === 'down' ? 2 : 4), w: 10, h: 7, z: m.laptop[1] + 0.5, dasar: 0.5, hadap: m.hadap });
    });
    SEMUA_BENDA.forEach(function (p) {
      var px = p.x * T, py = p.y * T;
      if (p.t === 'layarBesar') tambah({ id: 'layarBesar', jenis: 'layarBesar', x: px + 4, y: py - 9, w: p.w * T - 8, h: 17, z: p.y + 0.3, dasar: 0.5 });
      if (p.t === 'pcBesar') for (var k2 = 0; k2 < 3; k2++) tambah({ id: 'pc' + k2, jenis: 'pc', i: k2, x: px + 4 + k2 * 15, y: py - 8, w: 11, h: 8, z: p.y + 0.3, dasar: 0.75 });
      if (p.t === 'server') tambah({ id: 'srv' + p.x, jenis: 'led', p: p, x: px + 3, y: py - 11, w: 6, h: 22, z: p.y + 0.93, dasar: 0.25, depan: true });
      if (p.t === 'terminal') tambah({ id: 'claude', jenis: 'claude', p: p, x: px + 4, y: py + 3, w: p.w * T - 8, h: 7, z: p.y + 0.3, dasar: 0.35 });
      if (p.t === 'papanTulis' || (p.t === 'grafik' && !p.var)) tambah({ id: 'coret-' + (p.id || 'grafik'), jenis: 'coret', papan: p.id || 'grafik', x: px + 2, y: py - 9, w: p.w * T - 4, h: 17, z: p.y + 0.62, dasar: 0.6, depan: true });
      if (p.t === 'laptopWorker') tambah({ id: 'worker', jenis: 'log', x: px + 7, y: py - 5, w: 18, h: 11, z: p.y + 0.4, dasar: 0.5 });
      if (p.t === 'kanban') tambah({ id: 'kanban', jenis: 'kanban', x: px + 2, y: py - 4, w: p.w * T - 4, h: 12, z: p.y + 0.62, dasar: 0.6, depan: true });
      if (p.t === 'akuarium') tambah({ id: 'akuarium', jenis: 'akuarium', x: px + 2, y: py - 9, w: p.w * T - 4, h: 13, z: p.y + 0.95, dasar: 0.6, depan: true });
      if (p.t === 'tvKonsol') tambah({ id: 'tv', jenis: 'tv', x: px + 4, y: py - 11, w: p.w * T - 8, h: 15, z: p.y + 0.6, dasar: 0.65 });
      if (p.t === 'kipas') tambah({ id: 'kipas', jenis: 'kipas', x: px + 2, y: py - 10, w: 12, h: 12, z: p.y + 0.5, dasar: 0.85 });
      if (p.lapis === 'dinding' && /^(jamDinding|kalender|onAir|layarProyektor)$/.test(p.t)) {
        var cx = cxDinding(p), ukuran = { jamDinding: [14, 13], kalender: [13, 12], onAir: [27, 9], layarProyektor: [44, 12] }[p.t];
        tambah({ id: p.id || (p.t + p.x), jenis: p.t, dinding: true, x: cx - ukuran[0] / 2, y: p.y * T + 4, w: ukuran[0], h: ukuran[1], z: p.y + 1, dasar: 0.75 });
      }
    });
    JENDELA.forEach(function (j, i) { tambah({ id: 'jendela' + i, jenis: 'jendela', dinding: true, x: j[0] * T + 1, y: T + 3, w: 2 * T - 2, h: 11, z: 2, dasar: 0.55 }); });
  })();

  function jamSekarang() { return JAM_UJI != null ? JAM_UJI : new Date().getHours(); }
  function adalahMalam() { var j = jamSekarang(); return j >= 19 || j < 6; }
  function langit(jam) {
    if (jam >= 5 && jam < 7) return [K.pale, K.mus, false];
    if (jam >= 7 && jam < 15) return [K.sky, K.wht, false];
    if (jam >= 15 && jam < 18) return [K.mus, K.ora, false];
    if (jam >= 18 && jam < 19) return [K.tom, K.navyM, false];
    return [K.navy, K.navyM, true];
  }
  function gambarJendelaSatu(g, d, jam, t) {
    var l = langit(jam), px = d.x + 1, py = d.y + 1, w = d.w - 2, h = 9, malam = l[2], x, y;
    R(g, px - 1, py - 1, w + 2, h + 2, K.wd); R(g, px, py, w, h, l[0]);
    for (y = 0; y < h; y++) for (x = (y % 2); x < w; x += 2) if (y > h / 2 + 1) P(g, px + x, py + y, l[1]);
    if (malam) { P(g, px + 5, py + 1, K.pale); P(g, px + 20, py + 2, K.pale); if (Math.floor(t * 2) % 2) P(g, px + 13, py + 1, K.wht); R(g, px + 23, py + 1, 2, 2, K.pale); }
    else if (jam >= 7 && jam < 15) R(g, px + 3 + Math.floor(t * 1.5 + d.x) % 18, py + 1, 5, 2, K.wht);
    // laut di luar jendela: cakrawala, ombak, kadang camar / bulan terpantul
    R(g, px, py + 5, w, h - 5, malam ? K.navy : K.cobD); R(g, px, py + 5, w, 1, malam ? K.navyM : K.sky);
    for (x = 0; x < w; x += 3) if ((x + Math.floor(t * 2)) % 6 < 3) P(g, px + x, py + 6 + ((x >> 2) % 3), malam ? K.navyM : K.cob);
    if (malam) { R(g, px + 18, py + 1, 3, 3, K.pale); for (y = 6; y < h; y += 2) P(g, px + 19 + (y % 4 ? 0 : 1), py + y, K.pale); }
    else { var cx = px + 4 + Math.floor(t * 3 + d.x) % (w - 8); P(g, cx, py + 3, K.wht); P(g, cx - 1, py + 2, K.wht); P(g, cx + 1, py + 2, K.wht); }
    // kusen & tirai
    R(g, px + (w >> 1), py, 1, h, K.wd); R(g, px, py + 4, w, 1, K.wd); R(g, px - 1, py + h, w + 2, 1, K.milk);
    R(g, px, py, w, 2, K.oat); for (x = 0; x < w; x += 3) P(g, px + x, py + 1, K.wl); P(g, px + w - 2, py + 2, K.wd); P(g, px + w - 2, py + 3, K.wd);
  }
  var JENIS_LAYAR = {
    naskah: function (g, x, y, w, h, t, kode) { R(g, x, y, w, h, K.milk); var n = Math.floor(t * 4) % 12; for (var i = 0; i < 3; i++) R(g, x + 1, y + 1 + i * 2, Math.min(w - 2, i === 2 ? n % (w - 2) + 1 : w - 3 - (i * 2)), 1, K.gry); if (Math.floor(t * 3) % 2) P(g, x + 1 + (n % (w - 2)), y + 5, K.esp); },
    kode: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.navy); for (var i = 0; i < 3; i++) { var off = (Math.floor(t * 3) + i) % 3; R(g, x + 1 + off, y + 1 + i * 2, 2 + ((i * 5 + Math.floor(t * 3)) % (w - 4)), 1, [K.mat, K.mus, K.sky][i]); } },
    grafik: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.milk); for (var b = 0; b < Math.floor(w / 2); b++) { var tinggi = 1 + ((b * 3 + Math.floor(t * 3)) % (h - 1)); R(g, x + b * 2, y + h - tinggi, 1, tinggi, b % 2 ? K.tom : K.cob); } },
    tabel: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.wht); for (var i = 0; i < h; i += 2) R(g, x, y + i, w, 1, K.gryL); R(g, x + 3, y, 1, h, K.gryL); P(g, x + 5 + Math.floor(t * 4) % (w - 6), y + 1 + 2 * (Math.floor(t) % 3), K.tom); },
    palet: function (g, x, y, w, h, t) { [K.tom, K.mus, K.mat, K.cob, K.pur, K.ora].forEach(function (c, i) { R(g, x + (i % 3) * Math.floor(w / 3), y + Math.floor(i / 3) * Math.floor(h / 2), Math.floor(w / 3), Math.floor(h / 2), c); }); P(g, x + Math.floor(t * 5) % w, y + h - 1, K.wht); },
    gambar: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.wht); var n = Math.floor(t * 6) % 14; for (var i = 0; i < n; i++) P(g, x + 1 + (i % (w - 2)), y + 2 + Math.round(Math.sin(i * 0.9) * 2) + 1, K.ora); R(g, x + 2, y + h - 2, 3, 1, K.mat); },
    timeline: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.gryD); R(g, x + 1, y + 1, 4, 3, K.sky); R(g, x + 6, y + 1, w - 7, 3, K.esp); R(g, x, y + h - 3, w, 1, K.tom); R(g, x + 2, y + h - 2, w - 4, 1, K.mat); P(g, x + Math.floor(t * 6) % w, y + h - 3, K.wht); R(g, x + Math.floor(t * 6) % w, y + 4, 1, h - 4, K.wht); },
    gelombang: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.navy); for (var i = 0; i < w; i++) { var a = Math.round(Math.abs(Math.sin(i * 0.8 + t * 9)) * (h / 2 - 1)); R(g, x + i, y + Math.floor(h / 2) - a, 1, a * 2 + 1, K.mat); } },
    log: function (g, x, y, w, h, t) { R(g, x, y, w, h, K.esp); var geser = Math.floor(t * 6); for (var i = 0; i < Math.floor(h / 2); i++) { var n = (i + geser) * 7 % 11; R(g, x + 1, y + 1 + i * 2, 3, 1, K.mat); R(g, x + 5, y + 1 + i * 2, Math.min(w - 6, 3 + n), 1, K.gryL); } }
  };
  function screensaver(g, x, y, w, h, t, k) { R(g, x, y, w, h, K.navy); var bx = Math.floor((Math.sin(t * 0.8 + k) + 1) / 2 * (w - 3)), by = Math.floor((Math.cos(t * 0.6 + k * 2) + 1) / 2 * (h - 3)); R(g, x + bx, y + by, 3, 3, K.mus); P(g, x + bx + 1, y + by, K.pale); }
  function hitungKanban() {
    var d = st.data || {}, tugas = d.tugas || [], ide = (d.usulan || []).length + tugas.filter(function (t) { return t.status === 'Baru'; }).length;
    var prod = tugas.filter(function (t) { return t.status !== 'Selesai' && t.status !== 'Gagal' && t.status !== 'Baru'; }).length, oke = tugas.filter(function (t) { return t.status === 'Selesai'; }).length;
    return [ide, prod, oke];
  }
  function gambarDinamisSatu(g, d, t, opsi) {
    var x = d.x, y = d.y, w, kk;
    switch (d.jenis) {
      case 'monitor':
        var wk = pekerja[d.kode], nyala = wk && wk.layarNyala && wk.dudukDiKursi, jenis = (MEJA[d.kode].layar) || 'naskah';
        if (d.kode === 'TREN' && d.i === 1) jenis = 'grafik';
        if (d.kode === 'PAKET' && d.i === 1) jenis = 'gambar';
        R(g, x, y, 12, 10, K.esp); if (nyala) JENIS_LAYAR[jenis](g, x + 1, y + 1, 10, 7, t, d.kode); else screensaver(g, x + 1, y + 1, 10, 7, t, x);
        if (nyala && Math.floor(t * 10 + x) % 23 === 0) R(g, x + 1, y + 1, 10, 7, K.wht);
        R(g, x + 5, y + 10, 2, 2, K.gryD); R(g, x + 3, y + 12, 6, 1, K.gryD);
        var r = acakBenih('sticky' + d.kode + d.i), n = Math.floor(r() * 3); // sticky note warna-warni di bingkai
        for (var s = 0; s < n; s++) R(g, x + (s === 0 ? -1 : 10), y + 1 + s * 3, 3, 3, [K.mus, K.pink, K.mat][Math.floor(r() * 3)]);
        break;
      case 'laptop':
        var wl = pekerja[d.kode], on = wl && wl.layarNyala && wl.dudukDiKursi;
        R(g, x, y, 10, 7, K.gryD); if (on) JENIS_LAYAR[MEJA[d.kode].layar](g, x + 1, y + 1, 8, 4, t); else screensaver(g, x + 1, y + 1, 8, 4, t, x); break;
      case 'layarBesar':
        var aktifAnim = pekerja.ANIMASI.inginan.jenis === 'kerja' || pekerja.PAKET.inginan.jenis === 'kerja';
        R(g, x, y, d.w, d.h, aktifAnim ? K.sky : K.navy);
        if (aktifAnim) { var bx = x + 4 + Math.floor((t * 20) % (d.w - 12)); R(g, x, y + 12, d.w, 5, K.mat); g.drawImage(spritePijar(Math.floor(t * 8) % 3), bx, y + 1 + Math.round(Math.sin(t * 4))); }
        else tulis(g, 'LENTERA', x + d.w / 2 - 13, y + 6, K.navyM);
        break;
      case 'pc':
        if (st.laptopAktif) { var suara = pekerja.SUARA.inginan.jenis === 'laptop' || pekerja.SUARA.inginan.jenis === 'kerja'; if (d.i === 1 && suara) JENIS_LAYAR.gelombang(g, x, y, 11, 8, t); else { R(g, x, y, 11, 8, K.navy); for (var rr = 0; rr < 3; rr++) R(g, x + 1, y + 1 + rr * 2, 2 + ((Math.floor(t * 9) + rr + d.i * 2) % 8), 1, [K.mat, K.sky, K.mus][rr]); } }
        else screensaver(g, x, y, 11, 8, t * 0.5, d.i);
        break;
      case 'led':
        for (var i2 = 0; i2 < 5; i2++) for (var c2 = 0; c2 < 3; c2++) {
          var hidup = st.laptopAktif ? ((Math.floor(t * (5 + c2) + i2 * 3 + d.p.x * 7 + c2 * 5) * 2654435761 >>> 0) % 3 !== 0) : (i2 === 0 && c2 === 0);
          P(g, x + 1 + c2 * 2, y + 1 + i2 * 5, hidup ? [K.mat, K.mus, K.sky][c2] : K.gryD);
        }
        break;
      case 'claude':
        var adaClaude = daftarPekerja.some(function (w2) { return w2.inginan.jenis === 'claude'; });
        R(g, x, y, d.w, d.h, adaClaude ? K.pur : K.navy);
        if (adaClaude) { tulis(g, '>_', x + 2, y + 1, Math.floor(t * 2) % 2 ? K.wht : K.pale); if (!opsi.mode3d) for (var q = 0; q < 6; q++) P(g, d.p.x * T + rint(0, d.p.w * T), d.p.y * T - rint(0, 6), K.pur); }
        break;
      case 'coret':
        (papanCoret[d.papan] || []).forEach(function (c) { garis(g, c.x0, c.y0, c.x1, c.y1, c.w); });
        break;
      case 'log': JENIS_LAYAR.log(g, x, y, d.w, d.h, st.laptopAktif ? t : 0); if (!st.laptopAktif) { R(g, x, y, d.w, d.h, K.navy); tulis(g, 'ZZ', x + 5, y + 3, K.navyM); } break;
      case 'kanban':
        var hit = hitungKanban();
        hit.forEach(function (n, kol) { var tampil = Math.min(n, 6); for (var c = 0; c < tampil; c++) R(g, x + 2 + kol * 14 + (c % 2) * 6, y + 1 + Math.floor(c / 2) * 4, 5, 3, [K.mus, K.cob, K.mat][kol]); if (n > 6) tulis(g, '+', x + 10 + kol * 14, y + 8, K.esp); });
        break;
      case 'akuarium':
        R(g, x, y, d.w, d.h - 3, K.sky); R(g, x, y + d.h - 3, d.w, 3, K.oat); R(g, x + 3, y + 4, 1, 6, K.mat); R(g, x + 4, y + 6, 1, 4, K.matD); R(g, x + d.w - 5, y + 5, 1, 5, K.mat);
        for (var f = 0; f < 3; f++) { var fx = x + 2 + Math.floor((Math.sin(t * (0.5 + f * 0.3) + f * 2) + 1) / 2 * (d.w - 6)), fy = y + 2 + f * 3, arahK = Math.cos(t * (0.5 + f * 0.3) + f * 2) > 0; R(g, fx, fy, 3, 2, [K.ora, K.mus, K.pink][f]); P(g, arahK ? fx - 1 : fx + 3, fy, [K.ora, K.mus, K.pink][f]); }
        if (Math.floor(t * 2) % 3 === 0) P(g, x + 6, y + 2 + Math.floor(t * 4) % 6, K.wht);
        break;
      case 'tv':
        var main = daftarPekerja.some(function (w3) { return w3.akt === 'konsol' && w3.q[0] && w3.q[0].k === 'do'; });
        if (main) { R(g, x, y, d.w, d.h, K.cobD); R(g, x, y + d.h - 4, d.w, 4, K.mat); var gx = x + 2 + Math.floor(t * 8) % (d.w - 6); R(g, gx, y + d.h - 7 - (Math.floor(t * 6) % 2) * 2, 3, 3, K.tom); R(g, x + d.w - 5 - Math.floor(t * 5) % 8, y + d.h - 6, 2, 2, K.mus); }
        else { R(g, x, y, d.w, d.h, K.navy); P(g, x + d.w - 2, y + d.h - 2, K.tom); }
        break;
      case 'kipas':
        var a = t * 14; R(g, x + 1, y + 1, 10, 10, K.gryL);
        for (var b = 0; b < 3; b++) { var sudut = a + b * 2.094; garis(g, x + 6, y + 6, x + 6 + Math.round(Math.cos(sudut) * 4), y + 6 + Math.round(Math.sin(sudut) * 4), K.sky); }
        P(g, x + 6, y + 6, K.esp);
        break;
      case 'jamDinding':
        var sek = new Date(), jam = jamSekarang() % 12, mnt = sek.getMinutes(), cx = x + 7, cy = y + 6;
        R(g, x + 1, y, 12, 13, K.esp); R(g, x, y + 1, 14, 11, K.esp); R(g, x + 2, y + 1, 10, 11, K.wht); R(g, x + 1, y + 2, 12, 9, K.wht);
        P(g, cx, y + 1, K.esp); P(g, cx, y + 11, K.esp); P(g, x + 1, cy, K.esp); P(g, x + 12, cy, K.esp);
        var sm = mnt / 60 * Math.PI * 2, sj = (jam + mnt / 60) / 12 * Math.PI * 2;
        garis(g, cx, cy, cx + Math.round(Math.sin(sm) * 4), cy - Math.round(Math.cos(sm) * 4), K.esp);
        garis(g, cx, cy, cx + Math.round(Math.sin(sj) * 3), cy - Math.round(Math.cos(sj) * 3), K.tom);
        break;
      case 'kalender':
        var tgl = new Date(), bulan = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'][tgl.getMonth()];
        R(g, x, y, 13, 12, K.esp); R(g, x + 1, y + 1, 11, 10, K.wht); R(g, x + 1, y + 1, 11, 4, K.tom); tulis(g, bulan, x + 1, y + 0, K.wht);
        tulis(g, String(tgl.getDate()), x + (tgl.getDate() < 10 ? 5 : 3), y + 6, K.esp);
        break;
      case 'onAir':
        var siaran = ['kerja', 'laptop'].indexOf(pekerja.SUARA.inginan.jenis) >= 0;
        R(g, x, y, 27, 9, K.esp); R(g, x + 1, y + 1, 25, 7, siaran ? K.tom : K.tomD); tulis(g, 'ON AIR', x + 2, y + 2, siaran ? K.wht : K.wd);
        if (siaran && Math.floor(t * 2) % 2) { P(g, x - 1, y + 4, K.tom); P(g, x + 27, y + 4, K.tom); }
        break;
      case 'layarProyektor':
        R(g, x, y - 2, d.w, 1, K.gryD); R(g, x, y, d.w, d.h, K.wht); R(g, x, y, d.w, 1, K.gry);
        var naik = Math.min(6, Math.floor(t / 2) % 8);
        for (var bb = 0; bb < 6; bb++) { var tinggiB = 2 + bb + (bb <= naik ? 1 : 0); R(g, x + 4 + bb * 6, y + d.h - 2 - tinggiB, 4, tinggiB, [K.cob, K.mat, K.mus][bb % 3]); }
        garis(g, x + 4, y + d.h - 4, x + d.w - 6, y + 2, K.tom); P(g, x + d.w - 6, y + 1, K.tom);
        break;
      case 'jendela': gambarJendelaSatu(g, d, jamSekarang(), t); break;
    }
  }
  function gambarDinamis(g, t, opsi) {
    opsi = opsi || {};
    DINAMIS.forEach(function (d) { gambarDinamisSatu(g, d, t, opsi); });
    if (opsi.mode3d) return;
    // kulkas terbuka
    if (dunia.kulkasBuka > 0) { var kx = TITIK.kulkas[0], ky = TITIK.kulkas[1]; R(g, kx - 6, ky - 11, 8, 26, K.wht); R(g, kx - 6, ky - 11, 1, 26, K.esp); R(g, kx + 2, ky - 10, 12, 24, K.pale); R(g, kx + 4, ky - 6, 4, 3, K.tom); R(g, kx + 9, ky + 2, 3, 4, K.mat); }
    // tumpukan laporan di meja Direktur
    var n = Math.min(dunia.tumpukan, 36), dx0 = TITIK.tumpukan[0], dy0 = TITIK.tumpukan[1];
    for (var s = 0; s < n; s++) { var tum = s < 18 ? 0 : 1, tingkat = s % 18; R(g, dx0 - tum * 10 + ((s * 7) % 3) - 1, dy0 - tingkat, 9, 1, tingkat % 2 ? K.milk : K.gryL); }
    if (n) R(g, dx0 - 1, dy0 - Math.min(n, 18) - 1, 11, 1, K.esp);
    // kursi kosong (kadang ada tas di atasnya)
    daftarPekerja.forEach(function (w) {
      if (w.dudukDiKursi) return;
      var k = w.m.kursi, cx = k[0] * T + 2, cy = k[1] * T + 2;
      if (w.m.hadap === 'down') { R(g, cx, cy - 4, 12, 9, K.esp); R(g, cx + 1, cy - 3, 10, 7, K.wm); R(g, cx + 1, cy + 5, 10, 4, K.wl); R(g, cx + 1, cy + 9, 10, 1, K.esp); }
      else { R(g, cx, cy + 2, 12, 8, K.esp); R(g, cx + 1, cy + 3, 10, 3, K.wl); R(g, cx + 1, cy + 6, 10, 3, K.wm); R(g, cx + 2, cy + 10, 1, 3, K.wd); R(g, cx + 9, cy + 10, 1, 3, K.wd); }
      if (acakBenih('tas' + w.kode)() < 0.45) { R(g, cx + 3, cy + 1, 6, 5, K.esp); R(g, cx + 4, cy + 2, 4, 3, [K.cob, K.tom, K.mat][w.kode.length % 3]); R(g, cx + 5, cy, 2, 1, K.esp); }
    });
  }

  /* ---------- gelembung, label, pola, layar muat ---------- */
  function polaTitik(ctxPola, warna, rapat) {
    var c = kanvas(4, 4), g = c.getContext('2d');
    var titik = rapat === 2 ? [[0, 0], [2, 0], [1, 1], [3, 1], [0, 2], [2, 2], [1, 3], [3, 3]] : rapat === 1 ? [[0, 0], [2, 2]] : [[0, 0], [2, 0], [0, 2], [2, 2]];
    titik.forEach(function (p) { P(g, p[0], p[1], warna); });
    return ctxPola.createPattern(c, 'repeat');
  }
  function gambarGelembung(g, isi, x, y, t) {
    var lebar, gambar;
    if (isi === 'titik') { lebar = 11; gambar = function (bx, by) { var n = Math.floor(t * 3) % 4; for (var i = 0; i < 3; i++) if (i < n) R(g, bx + 2 + i * 3, by + 4, 2, 2, K.esp); }; }
    else if (IKON[isi]) { var ik = IKON[isi]; lebar = ik.width + 4; gambar = function (bx, by) { g.drawImage(ik, bx + 2, by + Math.floor((9 - ik.height) / 2) + 1); }; }
    else { lebar = lebarTeks(isi) + 6; gambar = function (bx, by) { tulis(g, isi, bx + 3, by + 3, K.esp); }; }
    var bx = Math.round(x - lebar / 2), by = Math.round(y - 12), h = 11;
    R(g, bx, by, lebar, h, K.esp); R(g, bx + 1, by + 1, lebar - 2, h - 2, K.milk); R(g, bx + 3, by + h - 1, 3, 1, K.milk); P(g, bx + 3, by + h, K.esp); P(g, bx + 4, by + h, K.milk); P(g, bx + 5, by + h, K.esp); P(g, bx + 4, by + h + 1, K.esp);
    gambar(bx, by);
  }
  function gambarLabel(g, teks, x, y, sorot) {
    var w = lebarTeks(teks) + 4, bx = Math.round(x - w / 2), by = Math.round(y);
    R(g, bx, by, w, 8, sorot ? K.mus : K.navy); tulis(g, teks, bx + 2, by + 2, sorot ? K.esp : K.milk);
  }
  function renderMuat(c, cw, ch, p) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
    c.fillStyle = PAL[K.navy]; c.fillRect(0, 0, cw, ch);
    var teks = 'LENTERA', sk = Math.max(2, Math.floor(Math.min(cw / (lebarTeks(teks) + 8), ch / 20) * 0.8));
    var w = lebarTeks(teks) * sk, x = Math.round((cw - w) / 2), y = Math.round(ch / 2 - sk * 6);
    tulis(c, teks, x + sk, y + sk, K.esp, sk); tulis(c, teks, x, y, K.mus, sk);
    var sub = MUAT_SUB, sk2 = Math.max(1, Math.floor(sk / 3));
    tulis(c, sub, Math.round((cw - lebarTeks(sub) * sk2) / 2), y + sk * 7, K.milk, sk2);
    var bw = Math.min(cw * 0.5, w), bx = Math.round((cw - bw) / 2), by = y + sk * 7 + sk2 * 9;
    c.fillStyle = PAL[K.esp]; c.fillRect(bx - sk2, by - sk2, bw + 2 * sk2, sk2 * 4 + 2 * sk2);
    c.fillStyle = PAL[K.mat]; c.fillRect(bx, by, Math.round(bw * p / sk2) * sk2, sk2 * 4);
    var pj = spritePijar(Math.floor(p * 30) % 3); c.drawImage(pj, Math.round(bx + bw * p - pj.width * sk2 / 2), by - pj.height * sk2 - sk2 * 2, pj.width * sk2, pj.height * sk2);
  }
