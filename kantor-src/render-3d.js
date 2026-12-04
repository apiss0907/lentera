  /* =====================================================================
     KANTOR 3D ("HD-2D"): ruangan & perabot 3D bertekstur pixel, karakter sprite 2D billboard.
     Seni dunia memakai gambar yang sama dengan versi 2D (gambar.js): sisi atas gambar 2D jadi
     permukaan atas kotak, sisi bawahnya jadi muka depan; benda kecil jadi billboard; lantai &
     dekor dinding dipanggang ke tekstur. Semua tekstur NearestFilter tanpa mipmap.
     ===================================================================== */
  var MUAT_SUB = 'KANTOR 3D';
  var layar = $('layar'), TH = window.THREE;
  var renderer = null;
  try {
    var uji = document.createElement('canvas'), glUji = uji.getContext('webgl2') || uji.getContext('webgl');
    if (!glUji || !TH || /[?&]tanpawebgl=1/.test(location.search)) throw new Error('WebGL tidak tersedia');
    renderer = new TH.WebGLRenderer({ canvas: layar, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { renderer = null; }
  if (!renderer) { $('pesan3d').classList.add('buka'); return; }

  var hemat = (function () { var v = ambilLS('kantor3d.hemat'); return v === '' ? layarSentuh : v === '1'; })();
  // sudut isometrik: kamera dari diagonal (45 derajat) dan menunduk ~35 derajat, kantor tampil melebar ke samping
  var JARAK_MIN = 5, TINGGI_DINDING = 1.5, PITCH = Math.atan(1 / Math.SQRT2), FOV = 30, SUDUT_DASAR = Math.PI / 4;
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = TH.SRGBColorSpace;
  renderer.shadowMap.type = TH.PCFShadowMap;

  function teksturDari(c, ulang) {
    var t = new TH.CanvasTexture(c); t.magFilter = TH.NearestFilter; t.minFilter = TH.NearestFilter; t.generateMipmaps = false;
    t.colorSpace = TH.SRGBColorSpace; if (!ulang) { t.wrapS = t.wrapT = TH.ClampToEdgeWrapping; } return t;
  }

  /* ---------- penyusun geometri gabungan (kotak & bidang ber-UV atlas) ---------- */
  function Penyusun(lebarAtlas, tinggiAtlas) { this.p = []; this.n = []; this.u = []; this.i = []; this.AW = lebarAtlas; this.AH = tinggiAtlas; }
  Penyusun.prototype.quad = function (a, b, c, d, nor, r) { // r = [x,y,w,h] piksel atlas; a kiri-atas, b kanan-atas, c kanan-bawah, d kiri-bawah
    var k = this.p.length / 3, u0 = r[0] / this.AW, u1 = (r[0] + r[2]) / this.AW, v0 = 1 - r[1] / this.AH, v1 = 1 - (r[1] + r[3]) / this.AH;
    [a, b, c, d].forEach(function (v) { this.p.push(v[0], v[1], v[2]); this.n.push(nor[0], nor[1], nor[2]); }, this);
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.i.push(k, k + 3, k + 2, k, k + 2, k + 1);
  };
  Penyusun.prototype.kotak = function (x0, z0, x1, z1, y0, y1, uvAtas, uvDepan, uvSisi, lewati) {
    lewati = lewati || {};
    if (uvAtas && !lewati.atas) this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], uvAtas);
    if (!lewati.depan) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1], [0, 0, 1], uvDepan);
    if (!lewati.belakang) this.quad([x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0], [0, 0, -1], lewati.uvBelakang || uvSisi);
    if (!lewati.kanan) this.quad([x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [1, 0, 0], uvSisi);
    if (!lewati.kiri) this.quad([x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0], [-1, 0, 0], uvSisi);
  };
  Penyusun.prototype.geometri = function () {
    var g = new TH.BufferGeometry();
    g.setAttribute('position', new TH.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new TH.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new TH.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };

  /* ---------- atlas sederhana (rak/shelf packing) ---------- */
  function Atlas(lebar) { this.c = kanvas(lebar, 2048); this.g = this.c.getContext('2d'); this.x = 0; this.y = 0; this.baris = 0; this.L = lebar; }
  Atlas.prototype.tempat = function (w, h) {
    if (this.x + w + 1 > this.L) { this.x = 0; this.y += this.baris + 1; this.baris = 0; }
    var r = [this.x, this.y, w, h]; this.x += w + 1; this.baris = Math.max(this.baris, h); return r;
  };
  Atlas.prototype.selesai = function () { // potong tinggi ke pangkat dua
    var h = 1; while (h < this.y + this.baris + 2) h *= 2;
    var c = kanvas(this.L, h); c.getContext('2d').drawImage(this.c, 0, 0); this.c = c; this.g = c.getContext('2d'); this.AH = h; return c;
  };
  function potong(gambarFn, w, h, ox, oy) { // gambar ke kanvas sementara, cari batas piksel isi
    var c = kanvas(w, h), g = c.getContext('2d'); gambarFn(g, ox, oy);
    var d = g.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    return { c: c, x0: x0, y0: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, ox: ox, oy: oy, warna: warnaDominan(d, w, x0, y0, x1, y1) };
  }
  function warnaDominan(d, w, x0, y0, x1, y1) {
    var hit = {}, terbaik = '#4A3426', n = 0;
    for (var y = y0; y <= y1; y += 2) for (var x = x0; x <= x1; x += 2) { var i = (y * w + x) * 4; if (d[i + 3] < 200) continue; var k = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; hit[k] = (hit[k] || 0) + 1; if (hit[k] > n && k !== '43,30,22') { n = hit[k]; terbaik = 'rgb(' + k + ')'; } }
    return terbaik;
  }

  /* ---------- jenis bentuk 3D tiap benda ---------- */
  var KOTAK = { // [tinggi (ubin), baris atas gambar yang jadi permukaan atas]
    meja: [0.45, 11], mejaTren: [0.45, 11], mejaGambar: [0.45, 11], mejaGanda: [0.45, 11], mejaBos: [0.5, 11], mejaRapat: [0.45, 25],
    mejaPantry: [0.45, 12], resepsionis: [0.62, 13], mejaKopi: [0.3, 7], laptopWorker: [0.45, 17], konter: [0.58, 14], kulkas: [1.45, 2],
    server: [1.5, 2], pcBesar: [0.55, 12], rak: [1.45, 2], rakArsip: [1.1, 2], rakKertas: [1.0, 2], rakFigur: [1.2, 2], rakPiala: [1.45, 2],
    rakBoardgame: [1.4, 2], rakLaporan: [0.9, 2], printer: [0.5, 5], sofa: [0.5, 5], pingpong: [0.45, 24], ups: [0.8, 3], panelBilik: [1.3, 2],
    kolam: [0.12, 26], bangku: [0.38, 6]
  };
  var TEGAK = { kipas: 1, papanTulis: 1, papan: 1, grafik: 1, kanban: 1, papanRencana: 1, storyboard: 1, papanGabus: 1, easel: 1, layarBesar: 1, tvKonsol: 1, akuarium: 1, terminal: 1, tangga: 1 };

  /* =====================================================================
     SUSUN ADEGAN
     ===================================================================== */
  var adegan = new TH.Scene(), bahanDunia = [];
  adegan.background = new TH.Color(PAL[K.navy]);

  // --- laut (tekstur berulang yang bergeser), dek & lambung kapal
  var teksLautSiang = teksturDari(buatPolaLaut(false), true), teksLautMalam = teksturDari(buatPolaLaut(true), true);
  [teksLautSiang, teksLautMalam].forEach(function (tx) { tx.wrapS = tx.wrapT = 1000; tx.repeat.set(320 * T / 64 / 3, 320 * T / 32 / 3); }); // 1000 = RepeatWrapping; pola diperbesar 3x supaya ombak terbaca dari jauh
  var bahanLaut = new TH.MeshLambertMaterial({ map: teksLautSiang });
  var laut = new TH.Mesh(new TH.PlaneGeometry(320, 320), bahanLaut); laut.rotation.x = -Math.PI / 2; laut.position.set(MW / 2, -1.25, MH / 2); laut.receiveShadow = true; adegan.add(laut);
  var kanvasDek = bangunKapal({ tanpaLambung: true, tanpaTiang: true }), teksDek = teksturDari(kanvasDek);
  var dek = new TH.Mesh(new TH.PlaneGeometry(KAPAL.lebar / T, KAPAL.tinggi / T), new TH.MeshLambertMaterial({ map: teksDek, alphaTest: 0.5 }));
  dek.rotation.x = -Math.PI / 2; dek.position.set(KAPAL.ox / T + KAPAL.lebar / T / 2, -0.015, KAPAL.oy / T + KAPAL.tinggi / T / 2); dek.receiveShadow = true; adegan.add(dek);
  (function lambung() { // sisi kapal: pita merah-putih dari dek sampai ke air, mengikuti tepi kapal
    var kl = kanvas(16, 24), gl = kl.getContext('2d'); R(gl, 0, 0, 16, 24, K.tom); R(gl, 0, 0, 16, 2, K.wd); R(gl, 0, 5, 16, 3, K.milk); R(gl, 0, 19, 16, 5, K.esp); R(gl, 0, 18, 16, 1, K.tomD);
    var tl = teksturDari(kl, true); tl.wrapS = 1000;
    var pos = [], nor = [], uv = [], idx = [], n = KAPAL.tepi.length, i;
    for (i = 0; i < n; i++) {
      var a = KAPAL.tepi[i], b = KAPAL.tepi[(i + 1) % n], panjang = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / panjang, nz = -(b[0] - a[0]) / panjang, k = pos.length / 3;
      [[a[0], 0, a[1], 0, 1], [b[0], 0, b[1], panjang, 1], [b[0], -1.5, b[1], panjang, 0], [a[0], -1.5, a[1], 0, 0]].forEach(function (v) { pos.push(v[0], v[1], v[2]); nor.push(nx, 0, nz); uv.push(v[3], v[4]); });
      idx.push(k, k + 3, k + 2, k, k + 2, k + 1);
    }
    var geo = new TH.BufferGeometry(); geo.setAttribute('position', new TH.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new TH.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new TH.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    var m = new TH.Mesh(geo, new TH.MeshLambertMaterial({ map: tl, side: TH.DoubleSide })); m.castShadow = !hemat; adegan.add(m);
    // pagar dek
    var bahanPagar = new TH.MeshLambertMaterial({ color: PAL[K.gryL] }), pagar = new TH.Group();
    for (i = 0; i < n; i++) {
      var p0 = KAPAL.tepi[i], p1 = KAPAL.tepi[(i + 1) % n], pj = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), sudut = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      var rel = new TH.Mesh(new TH.BoxGeometry(pj, 0.06, 0.06), bahanPagar); rel.position.set((p0[0] + p1[0]) / 2, 0.42, (p0[1] + p1[1]) / 2); rel.rotation.y = -sudut; pagar.add(rel);
      for (var s2 = 0; s2 <= pj; s2 += 1.5) { var tiang = new TH.Mesh(new TH.BoxGeometry(0.06, 0.42, 0.06), bahanPagar); tiang.position.set(p0[0] + (p1[0] - p0[0]) * s2 / pj, 0.21, p0[1] + (p1[1] - p0[1]) * s2 / pj); pagar.add(tiang); }
    }
    adegan.add(pagar);
    // tiang & bendera: billboard dari gambar 2D yang sama
    TIANG.forEach(function (d) {
      var hasil = potong(function (g, x, y) { GAMBAR_DEK[d.t](g, d, x, y); }, 48, 96, 20, 80); if (!hasil) return;
      var c2 = kanvas(hasil.w, hasil.h); c2.getContext('2d').drawImage(hasil.c, hasil.x0, hasil.y0, hasil.w, hasil.h, 0, 0, hasil.w, hasil.h);
      var sp = new TH.Sprite(new TH.SpriteMaterial({ map: teksturDari(c2), alphaTest: 0.5 })); sp.center.set((hasil.ox - hasil.x0) / hasil.w, 1 - (hasil.oy - hasil.y0 + 2) / hasil.h); sp.scale.set(hasil.w / T, hasil.h / T, 1);
      sp.position.set(d.x, 0, d.y); adegan.add(sp);
    });
  })();
  // pulau mercusuar & dekor laut
  var sorotMercusuar = null, lampuMercusuar = null;
  (function dekorLaut() {
    var m = LAUT_DEKOR.mercusuar, bahanPasir = new TH.MeshLambertMaterial({ color: PAL[K.oat] }), bahanPutih = new TH.MeshLambertMaterial({ color: PAL[K.wht] }), bahanMerah = new TH.MeshLambertMaterial({ color: PAL[K.tom] });
    var pulau = new TH.Mesh(new TH.CylinderGeometry(3.4, 4, 1, 10), bahanPasir); pulau.position.set(m[0], -1.0, m[1]); adegan.add(pulau);
    var semak = new TH.Mesh(new TH.CylinderGeometry(0.7, 0.9, 0.8, 7), new TH.MeshLambertMaterial({ color: PAL[K.mat] })); semak.position.set(m[0] + 1.8, -0.2, m[1] + 0.6); adegan.add(semak);
    var menara = new TH.Mesh(new TH.CylinderGeometry(0.45, 0.65, 3.6, 10), bahanPutih); menara.position.set(m[0], 1.3, m[1]); menara.castShadow = !hemat; adegan.add(menara);
    [0.4, 1.4, 2.4].forEach(function (yy) { var c = new TH.Mesh(new TH.CylinderGeometry(0.6 - yy * 0.05, 0.62 - yy * 0.05, 0.4, 10), bahanMerah); c.position.set(m[0], yy - 0.3 + 0.2, m[1]); adegan.add(c); });
    lampuMercusuar = new TH.Mesh(new TH.BoxGeometry(0.6, 0.5, 0.6), new TH.MeshBasicMaterial({ color: PAL[K.gryL] })); lampuMercusuar.position.set(m[0], 3.35, m[1]); adegan.add(lampuMercusuar);
    var atap = new TH.Mesh(new TH.CylinderGeometry(0.1, 0.55, 0.5, 8), new TH.MeshLambertMaterial({ color: PAL[K.esp] })); atap.position.set(m[0], 3.85, m[1]); adegan.add(atap);
    sorotMercusuar = new TH.Mesh(new TH.BoxGeometry(16, 0.25, 1.4), new TH.MeshBasicMaterial({ color: PAL[K.pale], transparent: true, opacity: 0.35, depthWrite: false }));
    sorotMercusuar.geometry.translate(8, 0, 0); sorotMercusuar.position.set(m[0], 3.35, m[1]); sorotMercusuar.visible = false; adegan.add(sorotMercusuar);
    var p2 = LAUT_DEKOR.pulau2, pulau2 = new TH.Mesh(new TH.CylinderGeometry(1.6, 2, 0.8, 9), bahanPasir); pulau2.position.set(p2[0], -1.0, p2[1]); adegan.add(pulau2);
  })();

  // --- lantai: semua ubin + dekor lantai dipanggang ke satu tekstur
  var kanvasLantai = kanvas(WW, WH), gl0 = kanvasLantai.getContext('2d');
  gl0.fillStyle = PAL[K.wd]; gl0.fillRect(0, 0, WW, WH);
  for (var yy3 = 0; yy3 < MH; yy3++) for (var xx3 = 0; xx3 < MW; xx3++) if (lantai[yy3][xx3] !== 'W') gambarLantai(gl0, lantai[yy3][xx3], xx3, yy3);
  SEMUA_BENDA.filter(function (p) { return p.lapis === 'lantai'; }).forEach(function (p) { gambarBenda(gl0, p, p.x * T, p.y * T); });
  var teksLantai = teksturDari(kanvasLantai);
  var bahanLantai = new TH.MeshLambertMaterial({ map: teksLantai }); bahanDunia.push(bahanLantai);
  var lantaiMesh = new TH.Mesh(new TH.PlaneGeometry(MW, MH), bahanLantai);
  lantaiMesh.rotation.x = -Math.PI / 2; lantaiMesh.position.set(MW / 2, 0, MH / 2); lantaiMesh.receiveShadow = true; adegan.add(lantaiMesh);

  // --- dinding: muka selatan bergambar (papan nama, poster, jam...), dipotong per segmen untuk cutaway
  var BARIS_MUKA = []; for (var by = 0; by < MH; by++) for (var bx = 0; bx < MW; bx++) if (lantai[by][bx] === 'W' && adalahLantai(bx, by + 1)) { if (BARIS_MUKA.indexOf(by) < 0) BARIS_MUKA.push(by); }
  var NB = BARIS_MUKA.length, kanvasDinding = kanvas(WW, NB * 24 + 24 + 16 + 24), gd = kanvasDinding.getContext('2d');
  BARIS_MUKA.forEach(function (r, k) {
    var oy = k * 24;
    for (var x = 0; x < MW; x++) {
      if (!(lantai[r][x] === 'W' && adalahLantai(x, r + 1))) continue;
      var px = x * T; R(gd, px, oy, T, 24, K.oat); R(gd, px, oy, T, 2, K.wl); R(gd, px, oy + 22, T, 2, K.moc); if (x % 4 === 0) R(gd, px, oy + 3, 1, 18, K.wl);
    }
    RUANG.forEach(function (ru) { if (ru.papan[2] === r) gambarPapanNama(gd, ru.papan[0], Math.round((ru.papan[1] + 0.5) * T), oy + 7, ru.papan[3]); });
    SEMUA_BENDA.filter(function (p) { return p.lapis === 'dinding' && p.y === r; }).forEach(function (p) { var f = GAMBAR_DINDING[p.t]; if (f) f(gd, p, cxDinding(p), oy + 6); });
  });
  var yp = NB * 24; R(gd, 0, yp, T, 24, K.oat); R(gd, 0, yp, T, 2, K.wl); R(gd, 0, yp + 22, T, 2, K.moc); R(gd, 0, yp + 24, T, T, K.wd); R(gd, 0, yp + 24, T, 1, K.wm);
  // kaca: tekstur 16x24 (rangka + kaca berpola) untuk dinding kaca
  var yk = yp + 40; R(gd, 0, yk, T, 24, K.sky); for (var kj = 0; kj < 20; kj += 2) for (var ki = (kj % 4) / 2; ki < T; ki += 3) P(gd, ki, yk + 2 + kj, K.wht); R(gd, 0, yk, T, 2, K.esp); R(gd, 0, yk + 21, T, 3, K.esp); R(gd, 0, yk, 1, 24, K.esp); R(gd, 3, yk + 5, 1, 8, K.wht);
  var teksDinding = teksturDari(kanvasDinding), bahanDinding = new TH.MeshLambertMaterial({ map: teksDinding }); bahanDunia.push(bahanDinding);
  var UV_POLOS = [0, yp, T, 24], UV_TUTUP = [0, yp + 24, T, T], UV_KACA = [0, yk, T, 24];
  var segmen = [];
  (function bangunDinding() {
    var kunciSeg = {};
    for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
      if (lantai[y][x] !== 'W') continue;
      var horizontal = adalahLantai(x, y + 1) || adalahLantai(x, y - 1) || y <= 1 || y === MH - 1;
      var key = horizontal ? 'h' + (y <= 1 ? 1 : y) + ':' + Math.floor(x / 6) : 'v' + x + ':' + Math.floor(y / 6);
      if (!kunciSeg[key]) { kunciSeg[key] = { ubin: [], kunci: key }; segmen.push(kunciSeg[key]); }
      kunciSeg[key].ubin.push([x, y]);
    }
    segmen.forEach(function (s) {
      var py = new Penyusun(kanvasDinding.width, kanvasDinding.height), cx = 0, cz = 0;
      s.ubin.forEach(function (u) {
        var x = u[0], y = u[1], baris = BARIS_MUKA.indexOf(y), muka = baris >= 0 && adalahLantai(x, y + 1);
        var depan = muka ? [x * T, baris * 24, T, 24] : UV_POLOS;
        py.kotak(x, y, x + 1, y + 1, 0, TINGGI_DINDING, UV_TUTUP, depan, UV_POLOS, {
          depan: !!(lantai[y + 1] && lantai[y + 1][x] === 'W'), belakang: y > 0 && lantai[y - 1][x] === 'W',
          kiri: x > 0 && lantai[y][x - 1] === 'W', kanan: x < MW - 1 && lantai[y][x + 1] === 'W'
        });
        cx += x + 0.5; cz += y + 0.5;
      });
      var m = new TH.Mesh(py.geometri(), bahanDinding); m.castShadow = !hemat; m.receiveShadow = true;
      adegan.add(m); s.mesh = m; s.cx = cx / s.ubin.length; s.cz = cz / s.ubin.length; s.tinggi = 1; s.target = 1;
    });
  })();

  // --- dinding kaca (lebih rendah, tembus pandang)
  (function () {
    if (!KACA.length) return;
    var py = new Penyusun(kanvasDinding.width, kanvasDinding.height);
    KACA.forEach(function (k) { py.kotak(k[0], k[1] + 0.35, k[0] + 1, k[1] + 0.65, 0, 1.15, UV_TUTUP, UV_KACA, UV_KACA, { kiri: lantai[k[1]][k[0] - 1] === 'K', kanan: lantai[k[1]][k[0] + 1] === 'K', uvBelakang: UV_KACA }); });
    var m = new TH.Mesh(py.geometri(), new TH.MeshLambertMaterial({ map: teksDinding, transparent: true, opacity: 0.6, side: TH.DoubleSide, depthWrite: false }));
    m.renderOrder = 4; adegan.add(m);
  })();

  // --- perabot & dekor: kotak gabungan + bidang tegak + billboard, satu atlas
  var atlas = new Atlas(1024), dataBenda = [];
  SEMUA_BENDA.forEach(function (p) {
    if (p.lapis === 'dinding' || p.lapis === 'lantai' || p.lapis === 'atas') return;
    var W2 = p.w * T + 32, H2 = p.h * T + 56, ox = 16, oy = 40;
    var hasil = potong(function (g, x, y) { gambarBenda(g, p, x, y); }, W2, H2, ox, oy);
    if (!hasil) return;
    var jenis = KOTAK[p.t] ? 'kotak' : TEGAK[p.t] ? 'tegak' : 'papan';
    var sisi = jenis === 'kotak' ? 4 : 0, reg = atlas.tempat(hasil.w + sisi, hasil.h);
    if (jenis === 'kotak') { atlas.g.fillStyle = hasil.warna; atlas.g.fillRect(reg[0], reg[1], hasil.w + sisi, hasil.h); atlas.g.globalAlpha = 0.35; atlas.g.fillStyle = '#000'; atlas.g.fillRect(reg[0] + hasil.w, reg[1], sisi, hasil.h); atlas.g.globalAlpha = 1; }
    atlas.g.drawImage(hasil.c, hasil.x0, hasil.y0, hasil.w, hasil.h, reg[0], reg[1], hasil.w, hasil.h);
    dataBenda.push({ p: p, jenis: jenis, h: hasil, reg: reg });
  });
  var kanvasAtlas = atlas.selesai(), teksAtlas = teksturDari(kanvasAtlas);
  var bahanKotak = new TH.MeshLambertMaterial({ map: teksAtlas }), bahanTegak = new TH.MeshLambertMaterial({ map: teksAtlas, alphaTest: 0.5, side: TH.DoubleSide });
  bahanDunia.push(bahanKotak, bahanTegak);
  var susunKotak = new Penyusun(kanvasAtlas.width, kanvasAtlas.height), susunTegak = new Penyusun(kanvasAtlas.width, kanvasAtlas.height), billboard = [];
  dataBenda.forEach(function (d) {
    var p = d.p, h = d.h, r = d.reg, x0 = p.x + (h.x0 - h.ox) / T, x1 = x0 + h.w / T, atasPeta = (h.y0 - h.oy); // atasPeta: piksel relatif tepi atas jejak
    if (d.jenis === 'kotak') {
      var k = KOTAK[d.p.t], tinggi = k[0], baris = Math.min(k[1], h.h - 2);
      var uvAtas = [r[0], r[1], h.w, baris], uvDepan = [r[0], r[1] + baris, h.w, h.h - baris], uvSisi = [r[0] + h.w, r[1], 4, h.h];
      var z0 = p.y + 0.02, z1 = p.y + p.h - 0.04;
      susunKotak.kotak(x0, z0, x1, z1, 0, tinggi, uvAtas, uvDepan, uvSisi);
    } else if (d.jenis === 'tegak') {
      var zt = p.y + p.h * 0.55, tg = h.h / T;
      susunTegak.quad([x0, tg, zt], [x1, tg, zt], [x1, 0, zt], [x0, 0, zt], [0, 0, 1], r);
      d.zt = zt;
    } else {
      var tx = teksAtlas.clone(); tx.needsUpdate = true;
      tx.offset.set(r[0] / kanvasAtlas.width, 1 - (r[1] + r[3]) / kanvasAtlas.height); tx.repeat.set(r[2] / kanvasAtlas.width, r[3] / kanvasAtlas.height);
      var bm = new TH.SpriteMaterial({ map: tx, alphaTest: 0.5 }), sp = new TH.Sprite(bm);
      sp.center.set(0.5, 0); sp.scale.set(h.w / T, h.h / T, 1);
      var dasar = p.lapis === 'atasMeja' ? 0.46 : 0;
      sp.position.set((x0 + x1) / 2, dasar, p.y + p.h * 0.6); adegan.add(sp);
      billboard.push({ sp: sp, kecil: h.w * h.h < 260 });
      bahanDunia.push(bm);
    }
  });
  var meshKotak = new TH.Mesh(susunKotak.geometri(), bahanKotak); meshKotak.castShadow = !hemat; meshKotak.receiveShadow = true; adegan.add(meshKotak);
  var meshTegak = new TH.Mesh(susunTegak.geometri(), bahanTegak); meshTegak.castShadow = !hemat; meshTegak.receiveShadow = true; adegan.add(meshTegak);

  /* letak bidang dinamis: menempel ke gambar induknya (bidang tegak / muka depan kotak) atau berdiri di atas meja */
  function letakDinamis(d) {
    var cx = (d.x + d.w / 2) / T, cy = (d.y + d.h / 2) / T, induk = null;
    dataBenda.forEach(function (b) { var p = b.p; if (!induk && b.jenis !== 'papan' && cx >= p.x && cx <= p.x + p.w && cy >= p.y - 1.2 && cy <= p.y + p.h) induk = b; });
    if (induk) {
      var p = induk.p, h = induk.h, atasGambar = p.y * T + (h.y0 - h.oy), bawahGambar = atasGambar + h.h;
      if (induk.jenis === 'tegak') return { z: induk.zt + 0.02, atas: (bawahGambar - d.y) / T, bawah: (bawahGambar - d.y - d.h) / T };
      var k = KOTAK[p.t], baris = Math.min(k[1], h.h - 2), atasDepan = atasGambar + baris, tinggiDepan = h.h - baris;
      if (d.y >= atasDepan - 1) return { z: p.y + p.h - 0.02, atas: k[0] * (1 - (d.y - atasDepan) / tinggiDepan), bawah: k[0] * (1 - (d.y + d.h - atasDepan) / tinggiDepan) };
      return { z: Math.min(p.y + p.h - 0.15, (d.y + d.h) / T), atas: k[0] + d.h / T, bawah: k[0] };
    }
    return { z: d.z, atas: d.dasar + d.h / T, bawah: d.dasar };
  }

  // --- benda dinamis: satu kanvas (digambar fungsi 2D yang sama), bidang-bidang ber-UV ke kanvas itu
  var kanvasDinamis = kanvas(WW, WH), gdin = kanvasDinamis.getContext('2d'), teksDinamis = teksturDari(kanvasDinamis);
  var bahanDinamis = new TH.MeshBasicMaterial({ map: teksDinamis, alphaTest: 0.5, side: TH.DoubleSide });
  var susunDin = new Penyusun(WW, WH), dinDinding = [];
  DINAMIS.forEach(function (d) {
    var x0 = d.x / T, x1 = (d.x + d.w) / T, r = [d.x, d.y, d.w, d.h];
    if (d.dinding) {
      var baris = Math.round(d.z - 1), off = d.y - (baris * T + 4), atas = TINGGI_DINDING - (6 + off) / T, z = d.z + 0.015;
      var s1 = new Penyusun(WW, WH); s1.quad([x0, atas, z], [x1, atas, z], [x1, atas - d.h / T, z], [x0, atas - d.h / T, z], [0, 0, 1], r);
      var m = new TH.Mesh(s1.geometri(), bahanDinamis); adegan.add(m);
      var seg = null, jarak = 1e9; segmen.forEach(function (s) { var dd = Math.abs(s.cz - (d.z - 0.5)) * 10 + Math.abs(s.cx - (x0 + x1) / 2); if (dd < jarak) { jarak = dd; seg = s; } });
      dinDinding.push({ mesh: m, seg: seg }); return;
    }
    var pos = letakDinamis(d), z2 = pos.z, y0 = pos.bawah, y1 = pos.atas;
    susunDin.quad([x0, y1, z2], [x1, y1, z2], [x1, y0, z2], [x0, y0, z2], [0, 0, 1], r);
  });
  adegan.add(new TH.Mesh(susunDin.geometri(), bahanDinamis));

  // --- kursi kosong (terlihat saat pekerja tidak duduk), tumpukan laporan, lampu gantung
  var bahanKayu = new TH.MeshLambertMaterial({ color: PAL[K.wm] }), bahanKayuMuda = new TH.MeshLambertMaterial({ color: PAL[K.wl] });
  daftarPekerja.forEach(function (w) {
    var k = w.m.kursi, g = new TH.Group(), duduk = new TH.Mesh(new TH.BoxGeometry(0.62, 0.08, 0.55), bahanKayuMuda), sandaran = new TH.Mesh(new TH.BoxGeometry(0.62, 0.5, 0.08), bahanKayu);
    duduk.position.set(0, 0.32, 0); sandaran.position.set(0, 0.6, w.m.hadap === 'down' ? -0.26 : 0.26);
    var kaki = new TH.Mesh(new TH.BoxGeometry(0.08, 0.3, 0.08), bahanKayu); kaki.position.set(0, 0.15, 0);
    g.add(duduk, sandaran, kaki); g.position.set(k[0] + 0.5, 0, k[1] + 0.45); g.children.forEach(function (c) { c.castShadow = !hemat; }); adegan.add(g); w.kursi3d = g;
  });
  var bahanKertas = new TH.MeshLambertMaterial({ color: PAL[K.milk] });
  var tumpukan3d = new TH.Mesh(new TH.BoxGeometry(0.5, 1, 0.38), bahanKertas); tumpukan3d.position.set((TITIK.tumpukan[0] + 4.5) / T, 0.5, MEJA.DIREKTUR.meja[1] + 0.45); adegan.add(tumpukan3d);
  var bahanTudung = new TH.MeshLambertMaterial({ color: PAL[K.mus] }), bahanKabel = new TH.MeshBasicMaterial({ color: PAL[K.esp] }), lampuGantung = [];
  SEMUA_BENDA.filter(function (p) { return p.t === 'lampuGantung'; }).forEach(function (p) {
    var g = new TH.Group(), tudung = new TH.Mesh(new TH.CylinderGeometry(0.12, 0.32, 0.22, 8), bahanTudung), kabel = new TH.Mesh(new TH.BoxGeometry(0.03, 0.8, 0.03), bahanKabel);
    tudung.position.y = 1.55; kabel.position.y = 2.06; g.add(tudung, kabel); g.position.set(p.x + 0.5, 0, p.y + 0.5); adegan.add(g); lampuGantung.push(g);
  });
  // ruang laptop redup saat worker laptop tidak aktif
  var redupLaptop = new TH.Group(), bahanRedup = new TH.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
  TITIK.laptopKotak.forEach(function (k) { var w = k[2] - k[0] + 1, d = k[3] - k[1] + 1, m = new TH.Mesh(new TH.BoxGeometry(w, 2.2, d), bahanRedup); m.position.set(k[0] + w / 2, 1.1, k[1] + d / 2); m.renderOrder = 5; redupLaptop.add(m); });
  adegan.add(redupLaptop);

  /* ---------- karakter: sprite billboard dari sprite sheet 2D ---------- */
  var cacheTeks = new Map();
  function teksSprite(c) { var t = cacheTeks.get(c); if (!t) { t = teksturDari(c); cacheTeks.set(c, t); } return t; }
  var bahanBayang = new TH.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
  var geoBayang = new TH.CircleGeometry(0.32, 10);
  function buatBayang() { var m = new TH.Mesh(geoBayang, bahanBayang); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; adegan.add(m); return m; }
  function buatSprite(lebar, tinggi) { var m = new TH.SpriteMaterial({ alphaTest: 0.5 }), s = new TH.Sprite(m); s.center.set(0.5, 1 / tinggi); s.scale.set(lebar / T, tinggi / T, 1); adegan.add(s); return s; }
  daftarPekerja.forEach(function (w) {
    w.sp3 = buatSprite(SPR_W, SPR_H); w.bayang3 = buatBayang();
    w.atasKanvas = kanvas(56, 44); w.atasTeks = teksturDari(w.atasKanvas);
    var m = new TH.SpriteMaterial({ map: w.atasTeks, alphaTest: 0.5, depthTest: false }); w.atas3 = new TH.Sprite(m); w.atas3.center.set(0.5, 0); w.atas3.scale.set(56 / T, 44 / T, 1); w.atas3.renderOrder = 10; adegan.add(w.atas3);
  });
  var oyen3 = buatSprite(18, 12), oyenBayang = buatBayang(), pijar3 = buatSprite(14, 16);
  oyen3.center.set(0.5, 1 / 12);

  // partikel, ikon melayang, bola-bola kecil: Points + kumpulan sprite
  var MAKS_TITIK = 320, geoTitik = new TH.BufferGeometry(), posTitik = new Float32Array(MAKS_TITIK * 3), warnaTitik = new Float32Array(MAKS_TITIK * 3);
  geoTitik.setAttribute('position', new TH.BufferAttribute(posTitik, 3)); geoTitik.setAttribute('color', new TH.BufferAttribute(warnaTitik, 3));
  var titik3 = new TH.Points(geoTitik, new TH.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true })); titik3.frustumCulled = false; adegan.add(titik3);
  var warnaRGB = PAL.map(function (h) { if (!h) return [1, 1, 1]; var c = new TH.Color(h); return [c.r, c.g, c.b]; });
  var kolamIkon = [];
  for (var ki = 0; ki < 40; ki++) { var spi = buatSprite(8, 8); spi.material.depthTest = false; spi.renderOrder = 11; spi.visible = false; kolamIkon.push(spi); }
  var cacheTeksKecil = {};
  function teksIkon(m) {
    var kunci = m.ikon ? 'i:' + m.ikon : 't:' + m.teks + m.w;
    if (!cacheTeksKecil[kunci]) { var c; if (m.ikon) c = IKON[m.ikon]; else { c = kanvas(lebarTeks(m.teks) + 2, 7); tulis(c.getContext('2d'), m.teks, 1, 1, m.w); } cacheTeksKecil[kunci] = { t: teksturDari(c), w: c.width, h: c.height }; }
    return cacheTeksKecil[kunci];
  }

  /* ---------- cahaya ---------- */
  var cahayaAmbien = new TH.AmbientLight(0xffffff, 1.2), cahayaLangit = new TH.HemisphereLight(0xfff4e0, 0x6b5444, 0.6), matahari = new TH.DirectionalLight(0xffffff, 2.2);
  matahari.position.set(MW / 2 - 14, 30, MH / 2 + 18); matahari.target.position.set(MW / 2, 0, MH / 2); adegan.add(cahayaAmbien, cahayaLangit, matahari, matahari.target);
  matahari.castShadow = !hemat; matahari.shadow.mapSize.set(1024, 1024); var sc = matahari.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 80; matahari.shadow.bias = -0.0008;
  var JUMLAH_LAMPU = hemat ? 3 : 8, lampuTitik = [];
  for (var li = 0; li < JUMLAH_LAMPU; li++) { var pl = new TH.PointLight(0xffe08a, 0, 4.5, 1.6); adegan.add(pl); lampuTitik.push(pl); }
  var SUMBER_LAMPU = []; // [x, y, z, warna, jenis]
  Object.keys(MEJA).forEach(function (k) { var m = MEJA[k]; if (m.meja && m.tipe !== 'mejaBos') SUMBER_LAMPU.push({ x: m.meja[0] + m.meja[2] - 0.2, y: 0.9, z: m.meja[1] + 0.4, warna: 0xffd27a, jenis: 'meja', kode: k }); });
  lampuGantung.forEach(function (g) { SUMBER_LAMPU.push({ x: g.position.x, y: 1.35, z: g.position.z, warna: 0xffe08a, jenis: 'gantung' }); });
  LAMPU_DEK.forEach(function (l) { SUMBER_LAMPU.push({ x: l[0], y: 1.0, z: l[1], warna: 0xffe08a, jenis: 'gantung' }); });
  SUMBER_LAMPU.push({ x: TITIK.server[0], y: 1.0, z: TITIK.server[1], warna: 0x8cc26b, jenis: 'server' }, { x: TITIK.claude[0], y: 0.8, z: TITIK.claude[1], warna: 0x9b6bff, jenis: 'claude' }, { x: TITIK.layarBesar[0], y: 1.1, z: TITIK.layarBesar[1], warna: 0x8fb0ff, jenis: 'layar' });
  function aturCahaya(jam) {
    var malam = jam >= 19 || jam < 6, senja = (jam >= 5 && jam < 7) || (jam >= 15 && jam < 19);
    if (malam) { cahayaAmbien.color.set(0x3e4c78); cahayaAmbien.intensity = 0.9; cahayaLangit.intensity = 0.25; matahari.color.set(0x8fb0ff); matahari.intensity = 0.45; adegan.background.set(PAL[K.navy]); }
    else if (senja) { cahayaAmbien.color.set(0xffe0b8); cahayaAmbien.intensity = 1.05; cahayaLangit.intensity = 0.5; matahari.color.set(jam >= 18 ? 0xff9a5a : 0xffc27a); matahari.intensity = 1.9; adegan.background.set(PAL[K.navy]); }
    else { cahayaAmbien.color.set(0xfff4e0); cahayaAmbien.intensity = 1.2; cahayaLangit.intensity = 0.6; matahari.color.set(0xfffaf0); matahari.intensity = 2.2; adegan.background.set(PAL[K.navy]); }
    var sudut = malam ? 0.6 : ((jam - 6) / 13) * Math.PI;
    matahari.position.set(MW / 2 - Math.cos(sudut) * 22, 30, MH / 2 + 16 - Math.sin(sudut) * 6);
    return malam;
  }
  function aturLampuTitik(malam, t) {
    var calon = [];
    SUMBER_LAMPU.forEach(function (s) {
      var nyala = 0;
      if (s.jenis === 'meja') { var w = pekerja[s.kode]; nyala = malam ? 1.3 : 0; if (w && w.layarNyala && w.dudukDiKursi) nyala += 0.6; }
      else if (s.jenis === 'gantung') nyala = malam ? 1.6 : 0;
      else if (s.jenis === 'server') nyala = st.laptopAktif ? 1.2 + Math.sin(t * 7) * 0.3 : 0;
      else if (s.jenis === 'claude') nyala = daftarPekerja.some(function (w2) { return w2.inginan.jenis === 'claude'; }) ? 2 : 0;
      else if (s.jenis === 'layar') nyala = (pekerja.ANIMASI.inginan.jenis === 'kerja') ? 1 : 0;
      if (nyala > 0) calon.push({ s: s, n: nyala, d: Math.hypot(s.x - kam.fx, s.z - kam.fz) });
    });
    calon.sort(function (a, b) { return a.d - b.d; });
    lampuTitik.forEach(function (pl, i) { var c = calon[i]; if (c) { pl.position.set(c.s.x, c.s.y, c.s.z); pl.color.set(c.s.warna); pl.intensity = c.n * 2.2; } else pl.intensity = 0; });
  }

  /* =====================================================================
     KAMERA (perspektif sempit, miring ±52°, putar 4 sudut)
     ===================================================================== */
  /* Kamera ortografis: zoom hanya mengubah skala (tidak ada perubahan perspektif, jadi dinding tidak 'bergerak'),
     dan posisinya dikunci ke grid piksel render target supaya piksel tidak 'berkedip' saat digeser. */
  var JAUH = 120, TAN_SETENGAH = Math.tan(FOV * Math.PI / 360);
  var kamera = new TH.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  var kam = { fx: MW / 2, fz: MH / 2, jarak: 60, yaw: SUDUT_DASAR, tfx: MW / 2, tfz: MH / 2, tjarak: 60, tyaw: SUDUT_DASAR, ikut: null, sudut: 0 };
  var dpr = 1, devW = 0, devH = 0, skalaPiksel = 2, rtW = 0, rtH = 0, rt = null;
  var adeganLayar = new TH.Scene(), kamLayar = new TH.OrthographicCamera(-1, 1, 1, -1, 0, 1), bahanLayar = new TH.MeshBasicMaterial({ map: null });
  adeganLayar.add(new TH.Mesh(new TH.PlaneGeometry(2, 2), bahanLayar));
  function ukurUlang() {
    dpr = Math.min(window.devicePixelRatio || 1, 3); devW = Math.round(innerWidth * dpr); devH = Math.round(innerHeight * dpr);
    renderer.setSize(devW, devH, false); layar.style.width = '100%'; layar.style.height = '100%';
    var target = hemat ? 300 : 480; skalaPiksel = Math.max(1, Math.round(devW / target));
    if (devW / skalaPiksel > 760) skalaPiksel = Math.ceil(devW / 760);
    rtW = Math.floor(devW / skalaPiksel); rtH = Math.floor(devH / skalaPiksel);
    if (rt) rt.dispose();
    rt = new TH.WebGLRenderTarget(rtW, rtH, { minFilter: TH.NearestFilter, magFilter: TH.NearestFilter, generateMipmaps: false, depthBuffer: true });
    bahanLayar.map = rt.texture; bahanLayar.needsUpdate = true;
    kamera.userData.aspect = rtW / rtH;
    renderer.shadowMap.enabled = !hemat;
  }
  var sumbuKanan = new TH.Vector3(), sumbuAtas = new TH.Vector3();
  function posisiKamera(k, cam, kunciPiksel) {
    // 'jarak' = ukuran pandangan (setara jarak kamera perspektif FOV 30); kamera sendiri selalu sejauh JAUH
    var hor = Math.cos(PITCH) * JAUH, atas = k.jarak * TAN_SETENGAH, asp = cam.userData.aspect || 1;
    cam.position.set(k.fx + Math.sin(k.yaw) * hor, Math.sin(PITCH) * JAUH, k.fz + Math.cos(k.yaw) * hor);
    cam.lookAt(k.fx, 0, k.fz);
    cam.top = atas; cam.bottom = -atas; cam.left = -atas * asp; cam.right = atas * asp; cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    if (kunciPiksel && rtH) { // geser posisi ke kelipatan 1 piksel render target
      var unit = 2 * atas / rtH;
      sumbuKanan.setFromMatrixColumn(cam.matrixWorld, 0); sumbuAtas.setFromMatrixColumn(cam.matrixWorld, 1);
      var pr = cam.position.dot(sumbuKanan), pu = cam.position.dot(sumbuAtas);
      cam.position.addScaledVector(sumbuKanan, Math.round(pr / unit) * unit - pr).addScaledVector(sumbuAtas, Math.round(pu / unit) * unit - pu);
      cam.updateMatrixWorld(true);
    }
  }
  var kamUji = new TH.OrthographicCamera(-1, 1, 1, -1, 1, 400), vUji = new TH.Vector3();
  function jarakPas(x0, z0, x1, z1, yaw, lebarPakai) { // ukuran pandangan terkecil yang memuat persegi (x0..x1, z0..z1) di layar
    kamUji.userData.aspect = (kamera.userData.aspect || 1) * (lebarPakai || 1);
    var lo = 3, hi = 160, sudut = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, TINGGI_DINDING, z0], [x1, TINGGI_DINDING, z0]];
    for (var i = 0; i < 22; i++) {
      var mid = (lo + hi) / 2; posisiKamera({ fx: (x0 + x1) / 2, fz: (z0 + z1) / 2, jarak: mid, yaw: yaw }, kamUji);
      var muat = sudut.every(function (s) { vUji.set(s[0], s[1], s[2]).project(kamUji); return Math.abs(vUji.x) <= 0.96 && Math.abs(vUji.y) <= 0.9; });
      if (muat) hi = mid; else lo = mid;
    }
    return hi;
  }
  var PIKSEL_PER_UBIN = [3, 4, 6, 8, 12, 16, 24, 32, 48, 64];
  function jarakDariPpu(ppu) { return rtH / (2 * ppu * TAN_SETENGAH); }
  function ppuDariJarak(j) { return rtH / (2 * j * TAN_SETENGAH); }
  function tingkatZoom(arah) { // satu tingkat lebih dekat (+1) / lebih jauh (-1)
    var p = ppuDariJarak(kam.tjarak), pilih = null, i;
    if (arah > 0) { for (i = 0; i < PIKSEL_PER_UBIN.length; i++) if (PIKSEL_PER_UBIN[i] > p * 1.02) { pilih = PIKSEL_PER_UBIN[i]; break; } }
    else { for (i = PIKSEL_PER_UBIN.length - 1; i >= 0; i--) if (PIKSEL_PER_UBIN[i] < p * 0.98) { pilih = PIKSEL_PER_UBIN[i]; break; } }
    if (!pilih) return arah > 0 ? kam.tjarak : batasJarak(); // sudah di tingkat paling dekat: tetap
    var j = jarakDariPpu(pilih); return j < JARAK_MIN ? kam.tjarak : Math.min(j, batasJarak());
  }
  function tingkatMuat(j) { // tingkat terdekat yang masih memuat ukuran pandangan j
    var p = ppuDariJarak(j), pilih = null;
    for (var i = PIKSEL_PER_UBIN.length - 1; i >= 0; i--) if (PIKSEL_PER_UBIN[i] <= p * 1.001) { pilih = PIKSEL_PER_UBIN[i]; break; }
    return pilih ? jarakDariPpu(pilih) : j;
  }
  function tingkatTerdekat(j) {
    var p = ppuDariJarak(j), terbaik = PIKSEL_PER_UBIN[0];
    PIKSEL_PER_UBIN.forEach(function (v) { if (Math.abs(Math.log(v / p)) < Math.abs(Math.log(terbaik / p))) terbaik = v; });
    return clamp(jarakDariPpu(terbaik), JARAK_MIN, batasJarak());
  }
  function batasJarak() { return jarakPas(-4, -3, 60, 36, kam.tyaw) * 1.1; }
  function lihatSemua() { kam.ikut = null; kam.tfx = MW / 2; kam.tfz = MH / 2 + 0.6; kam.tjarak = tingkatMuat(jarakPas(0, 0, MW, MH, kam.tyaw)); if (hematGerak) salinTarget(); }
  function salinTarget() { kam.fx = kam.tfx; kam.fz = kam.tfz; kam.jarak = kam.tjarak; kam.yaw = kam.tyaw; }
  function geserUntukPanel(x, z, jarak) { // supaya target tidak tertutup panel
    var lebarPanel = (panelAktif && innerWidth >= 760) ? 420 : 0, tinggiBawah = (panelAktif && innerWidth < 760) ? Math.min(innerHeight * 0.64, $('panel').offsetHeight || 0) : 0;
    var lebarTerlihat = 2 * jarak * TAN_SETENGAH * (kamera.userData.aspect || 1), tinggiTerlihat = 2 * jarak * Math.tan(FOV * Math.PI / 360) / Math.sin(PITCH);
    var kanan = [Math.cos(kam.tyaw), -Math.sin(kam.tyaw)], maju = [-Math.sin(kam.tyaw), -Math.cos(kam.tyaw)];
    var gk = lebarPanel / 2 / innerWidth * lebarTerlihat, gm = -(tinggiBawah / 2) / innerHeight * tinggiTerlihat;
    return [x + kanan[0] * gk + maju[0] * gm, z + kanan[1] * gk + maju[1] * gm];
  }
  function terbangKe(x, z, jarak) { var g = geserUntukPanel(x, z, jarak); kam.tfx = clamp(g[0], BATAS_DUNIA.x0, BATAS_DUNIA.x1); kam.tfz = clamp(g[1], BATAS_DUNIA.y0, BATAS_DUNIA.y1); kam.tjarak = tingkatTerdekat(clamp(jarak, JARAK_MIN, batasJarak())); if (hematGerak) salinTarget(); }
  function terbangKeRuang(id) {
    var r = RUANG.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    kam.ikut = null; var x0 = r.x0 - 0.5, x1 = r.x1 + 1.5, z0 = r.y0 - 1, z1 = r.y1 + 1.5;
    kam.tfx = (x0 + x1) / 2; kam.tfz = (z0 + z1) / 2; kam.tjarak = tingkatMuat(jarakPas(x0, z0, x1, z1, kam.tyaw)); if (hematGerak) salinTarget();
  }
  function terbangKePekerja(kode) {
    var w = pekerja[kode]; if (!w) return;
    terbangKe(w.x / T, w.y / T - 0.3, Math.min(kam.tjarak, 12 * clamp(900 / innerWidth, 1, 1.6))); kam.ikut = kode;
  }
  function pusatPandang() { return { x: kam.fx * T, y: kam.fz * T }; }
  function saatPanelTutup() { kam.ikut = null; }
  function putar(arah) { kam.tyaw += arah * Math.PI / 2; suara('blip'); if (hematGerak) salinTarget(); }
  function perbaruiKamera(dt) {
    if (kam.ikut && panelAktif) { var w = pekerja[kam.ikut]; if (w) { var g = geserUntukPanel(w.x / T, w.y / T - 0.3, kam.tjarak); kam.tfx = g[0]; kam.tfz = g[1]; } }
    var e = 1 - Math.pow(0.002, dt), ez = 1 - Math.pow(0.00002, dt);
    kam.fx += (kam.tfx - kam.fx) * e; kam.fz += (kam.tfz - kam.fz) * e; kam.jarak = kam.tjarak; /* zoom seketika: tanpa animasi antara yang membuat piksel berkedip */ kam.yaw += (kam.tyaw - kam.yaw) * e;
    if (Math.abs(kam.yaw - kam.tyaw) < 0.001) kam.yaw = kam.tyaw;
    if (Math.abs(kam.jarak - kam.tjarak) < kam.tjarak * 0.002) kam.jarak = kam.tjarak;
    posisiKamera(kam, kamera, kam.yaw === kam.tyaw);
  }
  /* ukuran minimum karakter di layar: saat zoom jauh, sprite diperbesar (maks 3x) supaya tetap terlihat */
  var TINGGI_KARAKTER_MIN = 40; // piksel CSS
  function faktorKarakter() {
    var ppu = rtH / (2 * kam.jarak * TAN_SETENGAH), tinggiCss = (SPR_H / T) * ppu * skalaPiksel / dpr;
    return clamp(TINGGI_KARAKTER_MIN / tinggiCss, 1, 3);
  }
  function ubahArah(arah) { // arah dunia -> arah di layar sesuai putaran kamera
    var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[arah] || [0, 1];
    var kx = Math.cos(kam.yaw), kz = -Math.sin(kam.yaw), mx = -Math.sin(kam.yaw), mz = -Math.cos(kam.yaw);
    var sx = v[0] * kx + v[1] * kz, sf = v[0] * mx + v[1] * mz;
    return Math.abs(sx) > Math.abs(sf) ? (sx > 0 ? 'right' : 'left') : (sf > 0 ? 'up' : 'down');
  }

  /* ---------- input: geser, zoom (roda/cubit), putar (klik-kanan / Q E), klik ---------- */
  var ray = new TH.Raycaster(), bidangLantai = new TH.Plane(new TH.Vector3(0, 1, 0), 0), titikTmp = new TH.Vector3(), ndc = new TH.Vector2();
  function keNdc(cx, cy) { var lebarTampil = rtW * skalaPiksel / dpr, tinggiTampil = rtH * skalaPiksel / dpr; ndc.set(cx / lebarTampil * 2 - 1, -(cy / tinggiTampil) * 2 + 1); return ndc; }
  function kenaLantai(cx, cy) { ray.setFromCamera(keNdc(cx, cy), kamera); return ray.ray.intersectPlane(bidangLantai, new TH.Vector3()); }
  function keLayar(x, y, z) { titikTmp.set(x, y, z).project(kamera); var lt = rtW * skalaPiksel / dpr, tt = rtH * skalaPiksel / dpr; return { x: (titikTmp.x + 1) / 2 * lt, y: (1 - titikTmp.y) / 2 * tt, z: titikTmp.z }; }
  var penunjuk = {}, seret = null, cubit = null, hoverPekerja = null;
  layar.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  layar.addEventListener('pointerdown', function (e) {
    try { layar.setPointerCapture(e.pointerId); } catch (err) {}
    siapkanAudio(); penunjuk[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(penunjuk);
    if (ids.length === 1) { var tanah = kenaLantai(e.clientX, e.clientY); seret = { x0: e.clientX, y0: e.clientY, gerak: 0, tanah: tanah, putar: e.button === 2, yaw0: kam.tyaw }; }
    if (ids.length === 2) { var a = penunjuk[ids[0]], b = penunjuk[ids[1]]; cubit = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, j0: kam.tjarak }; seret = null; }
  });
  layar.addEventListener('pointermove', function (e) {
    if (!penunjuk[e.pointerId]) { cekHover(e.clientX, e.clientY); return; }
    penunjuk[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(penunjuk);
    if (cubit && ids.length >= 2) { var a = penunjuk[ids[0]], b = penunjuk[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1; kam.tjarak = kam.jarak = clamp(cubit.j0 * cubit.d0 / d, JARAK_MIN, batasJarak()); kam.ikut = null; return; }
    if (!seret) return;
    var dx = e.clientX - seret.x0, dy = e.clientY - seret.y0; seret.gerak = Math.max(seret.gerak, Math.hypot(dx, dy));
    if (seret.gerak <= 6) return;
    layar.classList.add('geser'); kam.ikut = null;
    if (seret.putar) { kam.tyaw = kam.yaw = seret.yaw0 + dx * 0.008; return; }
    if (!seret.tanah) return;
    var kini = kenaLantai(e.clientX, e.clientY); if (!kini) return;
    kam.fx = kam.tfx = clamp(kam.fx + seret.tanah.x - kini.x, BATAS_DUNIA.x0, BATAS_DUNIA.x1); kam.fz = kam.tfz = clamp(kam.fz + seret.tanah.z - kini.z, BATAS_DUNIA.y0, BATAS_DUNIA.y1);
    posisiKamera(kam, kamera, true);
  });
  function lepas(e) {
    var adaCubit = !!cubit; delete penunjuk[e.pointerId];
    if (adaCubit && Object.keys(penunjuk).length < 2) { cubit = null; seret = null; kam.tjarak = kam.jarak = tingkatTerdekat(kam.jarak); return; }
    if (seret && seret.putar && seret.gerak > 6) { kam.tyaw = SUDUT_DASAR + Math.round((kam.tyaw - SUDUT_DASAR) / (Math.PI / 2)) * (Math.PI / 2); }
    else if (seret && e.type === 'pointerup' && seret.gerak <= 6 && e.button !== 2) klik(e.clientX, e.clientY);
    if (!Object.keys(penunjuk).length) { seret = null; layar.classList.remove('geser'); }
  }
  layar.addEventListener('pointerup', lepas); layar.addEventListener('pointercancel', lepas);
  function zoomInstan(jBaru, cx, cy) { // ganti tingkat zoom seketika; bila ada kursor, titik lantai di bawah kursor tetap di tempatnya
    var sebelum = cx != null ? kenaLantai(cx, cy) : null;
    kam.ikut = null; kam.tjarak = kam.jarak = jBaru; posisiKamera(kam, kamera);
    if (sebelum) { var sesudah = kenaLantai(cx, cy); if (sesudah) { kam.fx = kam.tfx = clamp(kam.fx + sebelum.x - sesudah.x, BATAS_DUNIA.x0, BATAS_DUNIA.x1); kam.fz = kam.tfz = clamp(kam.fz + sebelum.z - sesudah.z, BATAS_DUNIA.y0, BATAS_DUNIA.y1); } }
    posisiKamera(kam, kamera, true);
  }
  var akumRoda = 0; // gerakan roda/touchpad dijumlahkan; tiap ~60 satuan = satu tingkat
  layar.addEventListener('wheel', function (e) {
    e.preventDefault(); var dRoda = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; if (dRoda * akumRoda < 0) akumRoda = 0; akumRoda += dRoda;
    while (Math.abs(akumRoda) >= 60) { var arah = akumRoda < 0 ? 1 : -1; akumRoda += arah * 60; zoomInstan(tingkatZoom(arah), e.clientX, e.clientY); }
  }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'q' || e.key === 'Q') putar(-1); else if (e.key === 'e' || e.key === 'E') putar(1);
    else if (e.key === '+' || e.key === '=') zoomInstan(tingkatZoom(1)); else if (e.key === '-') zoomInstan(tingkatZoom(-1));
  });
  function pekerjaDi(cx, cy) {
    var kena = null, terbaik = Infinity, pad = layarSentuh ? 10 : 5;
    daftarPekerja.forEach(function (w) {
      var kaki = keLayar(w.x / T, 0, (w.y - 5) / T), kepala = keLayar(w.x / T, 1.45 * faktorKarakter(), (w.y - 5) / T), lebar = Math.abs(kepala.y - kaki.y) * 0.5 + pad;
      if (cx >= kaki.x - lebar && cx <= kaki.x + lebar && cy >= kepala.y - pad && cy <= kaki.y + pad) { var d = Math.hypot(cx - kaki.x, cy - (kaki.y + kepala.y) / 2); if (d < terbaik) { terbaik = d; kena = w; } }
    });
    return kena;
  }
  function diKotakLayar(cx, cy, x0, z0, x1, z1, tinggi) {
    var titik = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, tinggi, z1], [x1, tinggi, z1], [x0, tinggi, z0], [x1, tinggi, z0]].map(function (p) { return keLayar(p[0], p[1], p[2]); });
    var xs = titik.map(function (p) { return p.x; }), ys = titik.map(function (p) { return p.y; });
    return cx >= Math.min.apply(null, xs) && cx <= Math.max.apply(null, xs) && cy >= Math.min.apply(null, ys) && cy <= Math.max.apply(null, ys);
  }
  function cekHover(cx, cy) { var w = pekerjaDi(cx, cy); hoverPekerja = w; layar.classList.toggle('tunjuk', !!w || diKotakLayar(cx, cy, TITIK.papan.x0, TITIK.papan.y0 + 1, TITIK.papan.x1, TITIK.papan.y0 + 2, 1.3)); }
  function klik(cx, cy) {
    suara('blip');
    var w = pekerjaDi(cx, cy);
    if (w) { bukaPanel(w.kode === 'DIREKTUR' ? { jenis: 'direktur' } : { jenis: 'pekerja', kode: w.kode }); terbangKePekerja(w.kode); return; }
    var pj = keLayar(pijar.x / T, 1.1, pijar.y / T);
    if (diKotakLayar(cx, cy, TITIK.papan.x0, TITIK.papan.y0 + 1, TITIK.papan.x1, TITIK.papan.y0 + 2, 1.3) || Math.hypot(cx - pj.x, cy - pj.y) < 24) { bukaPanel({ jenis: 'papan' }); kam.ikut = null; terbangKe((TITIK.papan.x0 + TITIK.papan.x1) / 2 + 0.5, TITIK.papan.y1 + 0.3, Math.min(kam.tjarak, 12)); return; }
    if (diKotakLayar(cx, cy, TITIK.mejaBos.x0, TITIK.mejaBos.y1 - 1, TITIK.mejaBos.x1, TITIK.mejaBos.y1, 0.5)) { bukaPanel({ jenis: 'direktur' }); terbangKePekerja('DIREKTUR'); return; }
    var t = kenaLantai(cx, cy); if (!t) return;
    var r = ruangDi(Math.floor(t.x), Math.floor(t.z)); if (r) terbangKeRuang(r.id);
  }
  $('bPlus').addEventListener('click', function () { suara('blip'); zoomInstan(tingkatZoom(1)); });
  $('bMin').addEventListener('click', function () { suara('blip'); zoomInstan(tingkatZoom(-1)); });
  $('bSemua').addEventListener('click', function () { suara('blip'); lihatSemua(); });
  $('bPutarKiri').addEventListener('click', function () { putar(-1); });
  $('bPutarKanan').addEventListener('click', function () { putar(1); });
  (function () { var v = $('bVersi'); if (v) v.href = v.getAttribute('href') + location.search; })();
  // cutaway dinding: mati secara default (dinding selalu tegak & tidak bergerak saat zoom)
  var potongDinding = ambilLS('kantor3d.potong') === '1';
  $('iPotong').checked = potongDinding;
  $('iPotong').addEventListener('change', function () { potongDinding = $('iPotong').checked; simpanLS('kantor3d.potong', potongDinding ? '1' : '0'); });
  $('iHemat').checked = hemat;
  $('iHemat').addEventListener('change', function () {
    hemat = $('iHemat').checked; simpanLS('kantor3d.hemat', hemat ? '1' : '0');
    toast(hemat ? '🔋 Mode hemat nyala' : '✨ Mode hemat mati', null);
    setTimeout(function () { location.reload(); }, 400); // jumlah lampu & bayangan diatur ulang saat muat
  });

  /* =====================================================================
     UPDATE PER FRAME
     ===================================================================== */
  function perbaruiCutaway(dt) {
    var mx = -Math.sin(kam.yaw), mz = -Math.cos(kam.yaw);
    segmen.forEach(function (s) {
      var d = (s.cx - kam.fx) * mx + (s.cz - kam.fz) * mz;
      s.target = (potongDinding && d < -0.6) ? 0.14 : 1; // default: semua dinding tetap tegak
      s.tinggi += (s.target - s.tinggi) * Math.min(1, dt * 8);
      s.mesh.scale.y = s.tinggi; s.mesh.visible = s.tinggi > 0.02;
    });
    dinDinding.forEach(function (o) { o.mesh.visible = !o.seg || o.seg.tinggi > 0.9; });
  }
  function gambarAtas(w, t, tampilLabel) { // gelembung, ikon, label di atas kepala (kanvas kecil per pekerja)
    var c = w.atasKanvas, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    var by = c.height - 1, dipilih = hoverPekerja === w || (panelAktif && (panelAktif.kode === w.kode || (panelAktif.jenis === 'direktur' && w.kode === 'DIREKTUR')));
    if (tampilLabel || dipilih) { gambarLabel(g, w.label, c.width / 2, by - 8, dipilih); by -= 10; }
    if (w.gelembung) { gambarGelembung(g, w.gelembung, c.width / 2 + 6, by, t); by -= 13; }
    if (w.ikon && IKON[w.ikon]) { var ik = IKON[w.ikon]; g.drawImage(ik, Math.round(c.width / 2 - ik.width / 2), by - ik.height - 1 + Math.round(Math.sin(t * 5))); }
    w.atasTeks.needsUpdate = true;
  }
  var waktuDinamis = 0, waktuAtas = 0, jamTerakhir = -1, malamSekarang = false, waktuLampu = 0;
  function perbaruiAdegan(dt, t) {
    var jam = jamSekarang();
    if (jam !== jamTerakhir) { jamTerakhir = jam; malamSekarang = aturCahaya(jam); }
    waktuLampu -= dt; if (waktuLampu <= 0) { waktuLampu = 0.25; aturLampuTitik(malamSekarang, t); }
    waktuDinamis -= dt;
    if (waktuDinamis <= 0) { waktuDinamis = hemat ? 0.22 : 0.1; gdin.clearRect(0, 0, WW, WH); gambarDinamis(gdin, t, { mode3d: true }); teksDinamis.needsUpdate = true; }
    var redupSprite = malamSekarang ? 0.72 : 1, dekat = kam.jarak < 18, fk = faktorKarakter();
    waktuAtas -= dt; var gambarUlangAtas = waktuAtas <= 0; if (gambarUlangAtas) waktuAtas = 0.12;
    daftarPekerja.forEach(function (w) {
      var sp = spriteUntuk(w, ubahArah), x = w.x / T + (w.getar && !hematGerak ? (Math.floor(t * 30) % 2 ? 0.06 : -0.06) : 0), z = (w.y - 5) / T;
      w.sp3.material.map = teksSprite(sp); w.sp3.material.color.setScalar(redupSprite);
      w.sp3.scale.set(SPR_W / T * fk, SPR_H / T * fk, 1); w.sp3.position.set(x, (w.loncat || 0) / T * fk, z); w.bayang3.position.set(w.x / T, 0.012, z); w.bayang3.scale.setScalar(fk);
      w.kursi3d.visible = !w.dudukDiKursi;
      w.atas3.scale.set(56 / T * fk, 44 / T * fk, 1); w.atas3.position.set(w.x / T, (1.42 + (w.loncat || 0) / T - (w.pose === 'tidur' ? 0.35 : 0)) * fk, z);
      if (gambarUlangAtas) gambarAtas(w, t, dekat);
    });
    // Oyen & Pijar
    oyen3.material.map = teksSprite(spriteOyen(oyen.pose, oyen.f, ubahArah(oyen.kanan ? 'right' : 'left') === 'right')); oyen3.material.color.setScalar(redupSprite);
    oyen3.scale.set(18 / T * fk, 12 / T * fk, 1); oyenBayang.scale.setScalar(fk * 0.8); pijar3.scale.set(14 / T * fk, 16 / T * fk, 1);
    var naik = oyen.naik ? 0.5 : 0; oyen3.position.set(oyen.x / T, naik, (oyen.naik ? oyen.y + 6 : oyen.y - 4) / T); oyenBayang.position.set(oyen.x / T, 0.012 + naik, (oyen.naik ? oyen.y + 6 : oyen.y - 4) / T);
    pijar3.material.map = teksSprite(spritePijar(Math.floor(t * 12) % 3)); pijar3.position.set(pijar.x / T, (1.0 + Math.sin(t * 2.2) * 0.15) * Math.max(1, fk * 0.8), pijar.y / T);
    // tumpukan laporan
    var n = Math.min(dunia.tumpukan, 40); tumpukan3d.visible = n > 0; tumpukan3d.scale.y = Math.max(0.001, n * 0.022); tumpukan3d.position.y = 0.5 + n * 0.011;
    redupLaptop.visible = !st.laptopAktif;
    bahanLaut.map = malamSekarang ? teksLautMalam : teksLautSiang; bahanLaut.map.offset.set(-(t * 2 % 64) / 64, Math.sin(t * 0.8) * 0.7 / 32);
    sorotMercusuar.visible = malamSekarang; sorotMercusuar.rotation.y = t * 1.4; lampuMercusuar.material.color.set(malamSekarang ? PAL[K.pale] : PAL[K.gryL]);
    lampuGantung.forEach(function (g) { g.children[0].material = malamSekarang ? bahanLampuNyala : bahanTudung; });
    // titik-titik kecil: partikel, bola ping-pong, bola kertas, titik cahaya
    var i = 0;
    function titik(x, y, z, warna) { if (i >= MAKS_TITIK) return; posTitik[i * 3] = x; posTitik[i * 3 + 1] = y; posTitik[i * 3 + 2] = z; var c = warnaRGB[warna]; warnaTitik[i * 3] = c[0]; warnaTitik[i * 3 + 1] = c[1]; warnaTitik[i * 3 + 2] = c[2]; i++; }
    partikelList.forEach(function (p) { titik(p.x / T, Math.max(0.02, (p.tanah - p.y) / T), (p.tanah - 6) / T, p.w); });
    proyektil.forEach(function (p) { var k = Math.min(1, p.t / p.dur), x = p.x0 + (p.x1 - p.x0) * k, tanah = p.tanah0 + (p.tanah1 - p.tanah0) * k; titik(x / T, 1.3 * (1 - k) + 0.3 + Math.sin(k * Math.PI) * 1.1, (tanah - 6) / T, K.milk); });
    if (dunia.bolaLantai) titik(dunia.bolaLantai[0] / T, 0.05, dunia.bolaLantai[1] / T, K.milk);
    if (titikCahaya.aktif) titik(titikCahaya.x / T, 0.03, titikCahaya.y / T, K.pale);
    for (var cm = 0; cm < (malamSekarang ? 2 : 5); cm++) { var lin = t * (18 + cm * 4) / T + cm * 10.6, cx = (lin % 82) - 12, cz = -4 + cm * 9; titik(cx, 3.2 + Math.sin(t * 1.3 + cm) * 0.4, cz, K.wht); titik(cx - 0.12, 3.25 + (Math.floor(t * 6 + cm) % 2) * 0.08, cz, K.wht); titik(cx + 0.12, 3.25 + (Math.floor(t * 6 + cm) % 2) * 0.08, cz, K.wht); }
    for (var bu = 0; bu < 24; bu++) { var jr = (bu * 0.6 + t * 1.1) % 15, sb = jr * 0.33; titik(-3.6 - jr, -1.2, 4 - sb + Math.sin(bu) * 0.2, malamSekarang ? K.navyM : K.wht); titik(-3.6 - jr, -1.2, 28 + sb + Math.cos(bu) * 0.2, malamSekarang ? K.navyM : K.wht); }
    var pA = daftarPekerja.filter(function (w) { return w.akt === 'pingpong' && w.q[0] && w.q[0].k === 'do'; });
    if (pA.length >= 2) { var pp = TITIK.pingpong, u = (Math.sin(t * 4) + 1) / 2; titik(pp.x + 0.3 + u * (pp.w - 0.6), 0.5 + Math.abs(Math.sin(t * 8)) * 0.4, pp.y + pp.h / 2, K.wht); }
    geoTitik.setDrawRange(0, i); geoTitik.attributes.position.needsUpdate = true; geoTitik.attributes.color.needsUpdate = true;
    // ikon & teks melayang
    kolamIkon.forEach(function (s) { s.visible = false; });
    melayang.slice(-kolamIkon.length).forEach(function (m, k) {
      if (m.t > m.maks * 0.75 && Math.floor(m.t * 10) % 2) return;
      var s = kolamIkon[k], ti = teksIkon(m), naikM = m.jatuh ? -m.t * m.jatuh : m.t * 10;
      s.material.map = ti.t; s.scale.set(ti.w / T, ti.h / T, 1); s.visible = true;
      s.position.set(m.x / T, Math.max(0, (m.tanah - m.y + naikM) / T), (m.tanah - 6) / T);
    });
    // mode hemat: dekor kecil jauh dari kamera disembunyikan
    if (hemat) billboard.forEach(function (b) { b.sp.visible = !b.kecil || Math.hypot(b.sp.position.x - kam.fx, b.sp.position.z - kam.fz) < 12; });
    perbaruiCutaway(dt);
  }
  var bahanLampuNyala = new TH.MeshBasicMaterial({ color: PAL[K.pale] });

  /* =====================================================================
     LOOP & MULAI (3D)
     ===================================================================== */
  var msKerja = 0, waktuLalu = performance.now(), waktuMulai = waktuLalu, hitFrame = 0, detikFps = 0, fps = 0, tampilFps = /[?&]fps=1/.test(location.search);
  function loop(now) {
    var dt = Math.min(0.1, (now - waktuLalu) / 1000); waktuLalu = now; var t = (now - waktuMulai) / 1000, mulaiKerja = performance.now();
    perbaruiDunia(dt); perbaruiKamera(dt); perbaruiAdegan(dt, t);
    renderer.setRenderTarget(rt); renderer.render(adegan, kamera);
    renderer.setRenderTarget(null); renderer.setViewport(0, devH - rtH * skalaPiksel, rtW * skalaPiksel, rtH * skalaPiksel); renderer.render(adeganLayar, kamLayar);
    msKerja += (performance.now() - mulaiKerja - msKerja) * 0.05;
    hitFrame++; detikFps += dt; if (detikFps >= 1) { fps = Math.round(hitFrame / detikFps); hitFrame = 0; detikFps = 0; if (tampilFps) $('fpsUji').textContent = fps + ' fps · ' + msKerja.toFixed(1) + ' ms · ' + rtW + '×' + rtH + (hemat ? ' · hemat' : ''); }
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', function () { ukurUlang(); if (!kam.ikut && !panelAktif) lihatSemua(); });
  setInterval(perbaruiHUD, 15000);
  bangunTombolRuang(); ukurUlang(); tampilSuara(); perbaruiHUD(); setKoneksi(false);
  lihatSemua(); salinTarget(); posisiKamera(kam, kamera);
  mulaiData();
  requestAnimationFrame(function (n) { waktuLalu = waktuMulai = n; loop(n); });

  window.__kantor = { st: st, kam: kam, pekerja: pekerja, oyen: oyen, dunia: dunia, demoDetak: function () { demoDetak(); return muatData(); },
    setJam: function (j) { JAM_UJI = j; }, masalahPeta: MASALAH_PETA, fps: function () { return fps; }, info: function () { return { rt: [rtW, rtH, skalaPiksel], hemat: hemat, msPerFrame: Math.round(msKerja * 100) / 100, drawCalls: renderer.info.render.calls, segmen: segmen.length, billboard: billboard.length, atlas: [kanvasAtlas.width, kanvasAtlas.height] }; },
    keLayar: keLayar, putar: putar, segmen: segmen, faktorKarakter: function () { return faktorKarakter(); } };
