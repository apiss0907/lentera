  /* =====================================================================
     LINGKUNGAN: kantor berlayar di atas kapal "LENTERA" di tengah laut.
     Dek & lambung kapal mengelilingi denah kantor; laut beranimasi, buih, camar,
     pulau mercusuar, perahu layar. Dipakai versi 2D (gambar langsung) & 3D (tekstur + mesh).
     Satuan: ubin (1 ubin = 16 px). Denah kantor = 0..48 x 0..32.
     ===================================================================== */
  var KAPAL = {
    // garis tepi dek (searah jarum jam): buritan di barat, haluan runcing di timur
    tepi: [[-1.5, -2.5], [48, -2.5], [55, 6.5], [59.5, 16], [55, 25.5], [48, 34.5], [-1.5, 34.5], [-3.5, 32.5], [-3.5, -0.5]],
    tinggiLambung: 30, // piksel lambung yang terlihat di bawah tepi selatan (2D)
    ox: -8 * T, oy: -6 * T, lebar: 72 * T, tinggi: 46 * T // kanvas statis kapal (2D) mencakup kapal + bayangan
  };
  var BATAS_DUNIA = { x0: -22, y0: -18, x1: 76, y1: 46 }; // area yang boleh dilihat kamera (ubin)
  var DEK_DEKOR = [ // dekor di dek (di luar denah kantor)
    { t: 'sekoci', x: 5, y: -2.4, w: 4 }, { t: 'sekoci', x: 33, y: -2.4, w: 4 }, { t: 'peti', x: 42, y: -2.2, w: 2 }, { t: 'peti', x: 19, y: -2.2, w: 1 },
    { t: 'kursiDek', x: 11, y: 32.4 }, { t: 'kursiDek', x: 13, y: 32.4 }, { t: 'peti', x: 30, y: 32.3, w: 2 }, { t: 'tali', x: 44, y: 32.5 },
    { t: 'tali', x: 50, y: 11 }, { t: 'tali', x: 50, y: 20 }, { t: 'derek', x: 51, y: 15 }, { t: 'helipad', x: 52, y: 13.5 },
    { t: 'bangkuDek', x: -3, y: 6, w: 1, h: 3 }, { t: 'bangkuDek', x: -3, y: 22, w: 1, h: 3 }
  ];
  var TIANG = [ // benda tinggi di dek: tiang bendera & tiang utama (digambar terakhir di 2D, mesh di 3D)
    { t: 'tiangUtama', x: 56, y: 16 }, { t: 'tiangBendera', x: -2.6, y: 16 }
  ];
  var LAMPU_DEK = [[-1, -2], [47, -2], [-1, 34], [47, 34], [57, 16]];
  var PELAMPUNG = [8, 22, 38]; // x (ubin) di pagar tepi selatan
  var LAUT_DEKOR = { mercusuar: [-15, -11], pulau2: [70, 41], pelampung: [[64, -3], [-10, 30]] };

  /* ---------- poligon ---------- */
  function jalurTepi(g, ox, oy, s) { s = s || T; g.beginPath(); KAPAL.tepi.forEach(function (p, i) { var x = p[0] * s - ox, y = p[1] * s - oy; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); }
  function sisiSelatan() { // tepi yang menghadap ke selatan (lambungnya terlihat dari kamera 2D)
    var hasil = [], n = KAPAL.tepi.length;
    for (var i = 0; i < n; i++) { var a = KAPAL.tepi[i], b = KAPAL.tepi[(i + 1) % n]; if (b[0] < a[0] - 0.01) hasil.push([a, b]); }
    return hasil.filter(function (e) { return (e[0][1] + e[1][1]) / 2 > 16; });
  }

  /* ---------- laut: pola gelombang 64x32 yang bisa diulang ---------- */
  function buatPolaLaut(malam) {
    var c = kanvas(64, 32), g = c.getContext('2d'), dasar = malam ? K.navy : K.cobD, garisW = malam ? K.navyM : K.cob, buih = malam ? K.navyM : K.sky;
    R(g, 0, 0, 64, 32, dasar);
    var gel = [[2, 4, 10], [20, 9, 8], [40, 3, 12], [8, 17, 9], [30, 21, 11], [50, 15, 8], [14, 27, 7], [44, 28, 10]];
    gel.forEach(function (w) { for (var i = 0; i < w[2]; i++) P(g, (w[0] + i) % 64, w[1] + (i % 4 === 1 || i % 4 === 2 ? -1 : 0), garisW); P(g, (w[0] + 2) % 64, w[1] - 1, buih); });
    if (!malam) [[6, 12], [36, 8], [56, 24], [22, 30]].forEach(function (b) { P(g, b[0], b[1], K.wht); });
    return c;
  }

  /* ---------- kanvas statis kapal: dek, pagar, lambung, dekor dek ---------- */
  function bangunKapal(opsi) {
    opsi = opsi || {};
    var c = kanvas(KAPAL.lebar, KAPAL.tinggi), g = c.getContext('2d'), ox = KAPAL.ox, oy = KAPAL.oy, x, y, i;
    // lambung (sisi selatan): pita merah-putih di bawah tepi dek
    if (!opsi.tanpaLambung) sisiSelatan().forEach(function (e) {
      var ax = e[0][0] * T - ox, ay = e[0][1] * T - oy, bx = e[1][0] * T - ox, by = e[1][1] * T - oy, H = KAPAL.tinggiLambung;
      [[0, H, K.tomD], [0, H - 4, K.tom], [6, 3, K.milk], [H - 7, 3, K.esp]].forEach(function (lapis) {
        g.fillStyle = PAL[lapis[2]]; g.beginPath(); g.moveTo(ax, ay + lapis[0]); g.lineTo(bx, by + lapis[0]); g.lineTo(bx, by + lapis[0] + lapis[1]); g.lineTo(ax, ay + lapis[0] + lapis[1]); g.closePath(); g.fill();
      });
    });
    if (!opsi.tanpaLambung) { // nama kapal & jangkar di lambung
      tulis(g, 'LENTERA', 40 * T - ox, 34.5 * T - oy + 12, K.milk, 2);
      var jx = 51 * T - ox, jy = 31.5 * T - oy + 6; R(g, jx, jy, 2, 9, K.esp); R(g, jx - 4, jy + 8, 10, 2, K.esp); R(g, jx - 4, jy + 6, 2, 2, K.esp); R(g, jx + 4, jy + 6, 2, 2, K.esp); R(g, jx - 2, jy + 1, 6, 2, K.esp);
      for (i = 0; i < 6; i++) R(g, (2 + i * 8) * T - ox, 34.5 * T - oy + 20, 3, 3, K.esp); // lubang tambat
    }
    // dek kayu (dipotong ke bentuk kapal)
    g.save(); jalurTepi(g, ox, oy); g.clip();
    R(g, 0, 0, KAPAL.lebar, KAPAL.tinggi, K.wl);
    for (y = 0; y < KAPAL.tinggi; y += 4) { R(g, 0, y + 3, KAPAL.lebar, 1, K.wm); for (x = (y * 7) % 37; x < KAPAL.lebar; x += 37) P(g, x, y + 1, K.wd); }
    g.restore();
    g.strokeStyle = PAL[K.wd]; g.lineWidth = 2; jalurTepi(g, ox, oy); g.stroke();
    // dekor dek
    DEK_DEKOR.forEach(function (d) { var f = GAMBAR_DEK[d.t]; if (f) f(g, d, d.x * T - ox, d.y * T - oy); });
    // pagar dek di sepanjang tepi
    var n = KAPAL.tepi.length;
    for (i = 0; i < n; i++) {
      var a = KAPAL.tepi[i], b = KAPAL.tepi[(i + 1) % n], panjang = Math.hypot(b[0] - a[0], b[1] - a[1]) * T, langkah = Math.max(1, Math.round(panjang / 6));
      for (var k = 0; k <= langkah; k++) { var px = Math.round((a[0] + (b[0] - a[0]) * k / langkah) * T - ox), py = Math.round((a[1] + (b[1] - a[1]) * k / langkah) * T - oy); R(g, px, py - 6, 1, 6, K.gryD); }
      garis(g, a[0] * T - ox, a[1] * T - oy - 6, b[0] * T - ox, b[1] * T - oy - 6, K.gryL);
    }
    PELAMPUNG.forEach(function (px) { var x0 = px * T - ox, y0 = 34.5 * T - oy - 9; R(g, x0, y0, 8, 8, K.tom); g.clearRect(x0 + 3, y0 + 3, 2, 2); R(g, x0, y0 + 3, 2, 2, K.milk); R(g, x0 + 6, y0 + 3, 2, 2, K.milk); });
    LAMPU_DEK.forEach(function (l) { var x0 = l[0] * T - ox, y0 = l[1] * T - oy; R(g, x0, y0 - 10, 2, 10, K.gryD); R(g, x0 - 1, y0 - 13, 4, 3, K.esp); R(g, x0, y0 - 12, 2, 1, K.pale); });
    if (!opsi.tanpaTiang) TIANG.forEach(function (d) { GAMBAR_DEK[d.t](g, d, d.x * T - ox, d.y * T - oy); });
    return c;
  }

  var GAMBAR_DEK = {
    sekoci: function (g, d, px, py) {
      var w = d.w * T; R(g, px + 2, py + 2, w - 4, 10, K.esp); R(g, px + 3, py + 3, w - 6, 8, K.ora); R(g, px + 1, py + 4, 2, 6, K.ora); R(g, px + w - 3, py + 4, 2, 6, K.ora);
      R(g, px + 6, py + 4, w - 12, 5, K.milk); for (var i = px + 8; i < px + w - 8; i += 6) R(g, i, py + 4, 1, 5, K.oat);
      R(g, px + 2, py - 6, 2, 9, K.gry); R(g, px + w - 4, py - 6, 2, 9, K.gry); R(g, px + 2, py - 6, 5, 2, K.gry); R(g, px + w - 7, py - 6, 5, 2, K.gry);
    },
    peti: function (g, d, px, py) { for (var i = 0; i < d.w; i++) { var x = px + i * T; R(g, x + 2, py, 12, 12, K.wd); R(g, x + 3, py + 1, 10, 10, K.wm); garis(g, x + 3, py + 1, x + 12, py + 10, K.wd); R(g, x + 3, py + 5, 10, 1, K.wd); } },
    kursiDek: function (g, d, px, py) { R(g, px + 2, py + 4, 12, 4, K.mus); R(g, px + 2, py + 1, 4, 4, K.mus); R(g, px + 2, py + 8, 1, 3, K.gryD); R(g, px + 12, py + 8, 1, 3, K.gryD); R(g, px + 3, py + 5, 10, 1, K.musD); },
    tali: function (g, d, px, py) { for (var r = 6; r > 1; r -= 2) { g.strokeStyle = PAL[r % 4 ? K.oat : K.wl]; g.lineWidth = 1; g.beginPath(); g.arc(px + 8, py + 8, r, 0, Math.PI * 2); g.stroke(); } },
    derek: function (g, d, px, py) { R(g, px + 2, py + 3, 12, 10, K.gryD); R(g, px + 4, py + 5, 8, 6, K.gry); R(g, px + 1, py + 6, 14, 3, K.esp); R(g, px + 6, py + 1, 4, 3, K.tomD); },
    helipad: function (g, d, px, py) { g.strokeStyle = PAL[K.mus]; g.lineWidth = 2; g.beginPath(); g.arc(px + 24, py + 40, 20, 0, Math.PI * 2); g.stroke(); tulis(g, 'H', px + 21, py + 35, K.mus, 2); },
    bangkuDek: function (g, d, px, py) { R(g, px + 3, py, 8, d.h * T, K.wm); R(g, px + 3, py, 2, d.h * T, K.wd); for (var y = py + 3; y < py + d.h * T; y += 5) R(g, px + 5, y, 6, 1, K.wd); },
    tiangUtama: function (g, d, px, py) { // tiang dengan bendera Lentera & lampu teratas
      R(g, px - 2, py - 70, 4, 72, K.gryD); R(g, px - 1, py - 70, 1, 72, K.gry); R(g, px - 6, py - 46, 12, 3, K.wd); R(g, px - 5, py - 49, 10, 3, K.wm);
      R(g, px + 2, py - 68, 18, 12, K.mus); R(g, px + 2, py - 68, 18, 1, K.musD); R(g, px + 8, py - 65, 5, 6, K.ora); P(g, px + 10, py - 63, K.pale); R(g, px - 2, py - 73, 4, 3, K.tom);
    },
    tiangBendera: function (g, d, px, py) { R(g, px - 1, py - 50, 2, 52, K.gryD); R(g, px + 1, py - 49, 14, 9, K.mus); R(g, px + 6, py - 47, 4, 5, K.ora); R(g, px - 2, py - 52, 4, 2, K.mus); }
  };

  /* ---------- laut beranimasi + buih + dekor laut (per frame, hanya di area terlihat) ---------- */
  var cachePolaLaut = {};
  function polaLaut(ctxPola, malam) { var k = malam ? 'm' : 's'; if (!cachePolaLaut[k]) cachePolaLaut[k] = buatPolaLaut(malam); return ctxPola.createPattern(cachePolaLaut[k], 'repeat'); }
  function gambarLaut(g, x0, y0, w, h, t, malam) {
    g.save(); g.fillStyle = polaLaut(g, malam); var geser = Math.floor(t * 6) % 64, naik = Math.floor(Math.sin(t * 0.8) * 2);
    g.translate(-geser, naik); g.fillRect(x0 + geser - 64, y0 - naik - 32, w + 128, h + 64); g.restore();
    // jejak ombak di buritan (kapal melaju ke timur) & buih di haluan
    var ft = t * 18;
    for (var i = 0; i < 46; i++) {
      var jarak = (i * 9 + ft) % 260, sebar = jarak * 0.32, xx = -3.5 * T - jarak;
      P(g, Math.round(xx), Math.round(4 * T - sebar + Math.sin(i * 1.7) * 3), malam ? K.navyM : K.wht);
      P(g, Math.round(xx), Math.round(28 * T + sebar + Math.cos(i * 1.3) * 3), malam ? K.navyM : K.wht);
      if (i % 3 === 0) P(g, Math.round(xx - 2), Math.round(16 * T + Math.sin(i + t) * (6 + sebar * 0.3)), malam ? K.cobD : K.sky);
    }
    for (var b = 0; b < 14; b++) { var a = (b / 14) * Math.PI - Math.PI / 2, rr = 10 + ((t * 20 + b * 7) % 14); P(g, Math.round(59.5 * T + Math.cos(a) * rr), Math.round(16 * T + Math.sin(a) * rr * 1.8), malam ? K.navyM : K.wht); }
    // garis air di sepanjang lambung selatan
    sisiSelatan().forEach(function (e) { var ax = e[0][0] * T, ay = e[0][1] * T + KAPAL.tinggiLambung, bx = e[1][0] * T, by = e[1][1] * T + KAPAL.tinggiLambung, n = Math.round(Math.hypot(bx - ax, by - ay) / 3); for (var k = 0; k < n; k += 1) if ((k + Math.floor(t * 8)) % 4 < 2) P(g, Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n) + 1, malam ? K.navyM : K.wht); });
    gambarDekorLaut(g, t, malam);
  }
  function gambarDekorLaut(g, t, malam) {
    var m = LAUT_DEKOR.mercusuar, mx = m[0] * T, my = m[1] * T;
    // pulau mercusuar
    R(g, mx - 30, my + 4, 64, 18, K.oat); R(g, mx - 34, my + 10, 72, 10, K.wl); R(g, mx - 24, my + 2, 50, 4, K.oat); R(g, mx - 36, my + 18, 76, 3, K.sky);
    R(g, mx + 14, my - 6, 10, 10, K.mat); R(g, mx + 18, my + 2, 2, 6, K.wd); R(g, mx - 22, my - 2, 8, 8, K.mat);
    R(g, mx - 6, my - 38, 12, 44, K.wht); for (var s = 0; s < 4; s++) R(g, mx - 6, my - 34 + s * 11, 12, 5, K.tom); R(g, mx - 8, my - 44, 16, 6, K.esp); R(g, mx - 5, my - 43, 10, 4, malam ? K.pale : K.gryL); R(g, mx - 3, my - 48, 6, 4, K.esp);
    if (malam) { var sud = t * 1.4, panjang = 90; for (var r = 10; r < panjang; r += 3) { var lebar = r * 0.18; for (var q = -lebar; q <= lebar; q += 2) P(g, Math.round(mx + Math.cos(sud) * r - Math.sin(sud) * q), Math.round(my - 41 + Math.sin(sud) * r * 0.5 + Math.cos(sud) * q * 0.5), K.pale); } }
    // pulau kecil dengan pohon kelapa
    var p2 = LAUT_DEKOR.pulau2, px = p2[0] * T, py = p2[1] * T;
    R(g, px - 20, py, 40, 10, K.oat); R(g, px - 24, py + 6, 48, 4, K.sky); garis(g, px, py, px + 4, py - 22, K.wd); garis(g, px + 1, py, px + 5, py - 22, K.wm);
    [[-10, -26], [6, -28], [12, -20], [-6, -18]].forEach(function (d) { garis(g, px + 4, py - 22, px + 4 + d[0], py + d[1] + 4, K.matD); R(g, px + 4 + d[0] - 1, py + d[1] + 3, 3, 2, K.mat); });
    // pelampung navigasi berkedip
    LAUT_DEKOR.pelampung.forEach(function (b, i) { var bx = b[0] * T, by = b[1] * T + Math.round(Math.sin(t * 2 + i) * 2); R(g, bx - 4, by, 8, 6, K.tom); R(g, bx - 1, by - 8, 2, 8, K.gryD); if (Math.floor(t * 1.5 + i) % 2) R(g, bx - 1, by - 10, 2, 2, malam ? K.pale : K.mus); R(g, bx - 6, by + 5, 12, 1, malam ? K.navyM : K.sky); });
    // perahu layar di kejauhan (melintas pelan)
    var sx = ((t * 6) % (90 * T)) - 20 * T, sy = -3.6 * T * 4 + 8;
    R(g, sx, sy + 12, 26, 5, K.wd); R(g, sx + 2, sy + 16, 22, 2, K.wm); R(g, sx + 12, sy - 14, 2, 26, K.gryD); R(g, sx + 14, sy - 12, 10, 20, K.wht); R(g, sx + 4, sy - 6, 8, 14, K.milk); R(g, sx - 2, sy + 18, 30, 1, malam ? K.navyM : K.sky);
    // ikan melompat sesekali
    var fase = (t % 9) / 1.2; if (fase < 1) { var fx = 20 * T + Math.floor(t / 9) % 5 * 90, fy = 38 * T; var ix = fx + fase * 30, iy = fy - Math.sin(fase * Math.PI) * 18; R(g, Math.round(ix), Math.round(iy), 5, 3, K.gryL); P(g, Math.round(ix) - 1, Math.round(iy) + 1, K.gryL); for (var c = 0; c < 4; c++) P(g, Math.round(fx + c * 3), Math.round(fy + 2), K.wht); }
    // camar terbang
    for (var cm = 0; cm < 5; cm++) {
      var lin = t * (18 + cm * 4) + cm * 170, cx = (lin % (82 * T)) - 12 * T, cy = (-4 + cm * 9) * T + Math.sin(t * 1.3 + cm) * 12, kepak = Math.floor(t * 6 + cm) % 2;
      if (malam && cm > 1) continue;
      P(g, Math.round(cx), Math.round(cy), K.wht); P(g, Math.round(cx) - 1, Math.round(cy) - 1 - kepak, K.wht); P(g, Math.round(cx) - 2, Math.round(cy) - kepak, K.wht); P(g, Math.round(cx) + 1, Math.round(cy) - 1 - kepak, K.wht); P(g, Math.round(cx) + 2, Math.round(cy) - kepak, K.wht);
    }
  }
