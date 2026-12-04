  /* =====================================================================
     PETA KANTOR (48x32 ubin, 16 px) — dipakai versi 2D & 3D
     Ruangan berbentuk bebas: gabungan beberapa persegi (L, ceruk, area terbuka),
     ditambah taman dalam ruangan, dinding kaca, dan pintu lengkung.
     ===================================================================== */
  var T = 16, MW = 48, MH = 32, WW = MW * T, WH = MH * T;
  /* kotak: [x0, y0, x1, y1, jenisLantai?] (inklusif). Lantai default = r.lantai.
     papan: [teks, x tengah (ubin), baris dinding, kecil?] — satu papan nama per ruangan, di dinding atas bagian dalamnya. */
  var RUANG = [
    { id: 'riset', nama: 'Ruang Riset', tombol: 'Riset', lantai: 'kayu', papan: ['RISET', 12.2, 1],
      kotak: [[1, 2, 13, 8], [1, 9, 6, 13]] },
    { id: 'writer', nama: "Writers' Room", tombol: "Writers' Room", lantai: 'karpet', papan: ["WRITERS' ROOM", 22, 1],
      kotak: [[15, 2, 29, 7], [18, 8, 23, 9, 'karpetCeruk']] },
    { id: 'anim', nama: 'Studio Animasi', tombol: 'Studio Animasi', lantai: 'catur', papan: ['STUDIO ANIMASI', 33, 1],
      kotak: [[31, 2, 46, 9], [36, 10, 46, 12]] },
    { id: 'lobi', nama: 'Lobi', tombol: 'Lobi', lantai: 'ubin', papan: ['LOBI', 18, 10],
      kotak: [[8, 11, 34, 20], [35, 14, 35, 20], [1, 15, 6, 20, 'ubinPantry'], [17, 15, 22, 18, 'taman']] },
    { id: 'santai', nama: 'Area Santai', tombol: 'Area Santai', lantai: 'parket', papan: ['AREA SANTAI', 43.8, 13, true],
      kotak: [[36, 14, 46, 21]] },
    { id: 'laptop', nama: 'Ruang Laptop', tombol: 'Ruang Laptop', lantai: 'tekno', papan: ['RUANG LAPTOP', 6.6, 21],
      kotak: [[1, 22, 13, 30], [15, 23, 20, 28, 'busa']] },
    { id: 'strat', nama: 'Ruang Strategi', tombol: 'Strategi', lantai: 'hijau', papan: ['STRATEGI', 24, 21],
      kotak: [[22, 22, 33, 30], [34, 23, 46, 30]] }
  ];
  var URUT_TOMBOL = ['lobi', 'riset', 'writer', 'anim', 'santai', 'laptop', 'strat'];
  var PINTU = [[7, 12], [7, 13], [11, 9], [12, 9], [11, 10], [12, 10], [20, 10], [21, 10], [32, 10], [33, 10], [40, 13], [41, 13],
    [7, 16], [7, 17], [7, 18], [7, 19], [10, 21], [11, 21], [14, 25], [27, 21], [28, 21]];
  var KACA = []; for (var kx = 37; kx <= 45; kx++) KACA.push([kx, 22]); // dinding kaca Area Santai | Strategi

  var lantai = [], blok = new Uint8Array(MW * MH), ruangGrid = [];
  for (var yy = 0; yy < MH; yy++) { lantai.push([]); ruangGrid.push([]); for (var xx = 0; xx < MW; xx++) { lantai[yy].push('W'); ruangGrid[yy].push(null); } }
  RUANG.forEach(function (r) {
    r.x0 = MW; r.y0 = MH; r.x1 = 0; r.y1 = 0;
    r.kotak.forEach(function (k) {
      for (var y = k[1]; y <= k[3]; y++) for (var x = k[0]; x <= k[2]; x++) { lantai[y][x] = k[4] || r.lantai; ruangGrid[y][x] = r; }
      r.x0 = Math.min(r.x0, k[0]); r.y0 = Math.min(r.y0, k[1]); r.x1 = Math.max(r.x1, k[2]); r.y1 = Math.max(r.y1, k[3]);
    });
  });
  PINTU.forEach(function (p) { lantai[p[1]][p[0]] = 'pintu'; });
  KACA.forEach(function (p) { lantai[p[1]][p[0]] = 'K'; });
  for (var y2 = 0; y2 < MH; y2++) for (var x2 = 0; x2 < MW; x2++) if (lantai[y2][x2] === 'W' || lantai[y2][x2] === 'K') blok[y2 * MW + x2] = 1;
  PINTU.forEach(function (p) { // pintu ikut ruangan tetangga pertama
    var t = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(function (d) { var r = ruangGrid[p[1] + d[1]]; return r ? r[p[0] + d[0]] : null; }).filter(Boolean)[0];
    ruangGrid[p[1]][p[0]] = t || null;
  });
  function ruangDi(tx, ty) { return (ruangGrid[ty] && ruangGrid[ty][tx]) || null; }
  function ruangById(id) { return RUANG.filter(function (r) { return r.id === id; })[0]; }

  /* perabot utama (struktur kantor) */
  var PERABOT = [
    // Riset
    { t: 'rak', x: 1, y: 2, w: 3 }, { t: 'papanTulis', id: 'wbRiset', x: 6, y: 2, w: 3, diagram: true }, { t: 'rak', x: 1, y: 9, w: 3 },
    // Writers
    { t: 'rak', x: 28, y: 2, w: 2 }, { t: 'sofa', x: 17, y: 7, w: 3 },
    // Animasi
    { t: 'layarBesar', x: 37, y: 2, w: 4 }, { t: 'papanTulis', id: 'wbAnim', x: 44, y: 2, w: 3 },
    // Lobi & pantry
    { t: 'karpetBos', x: 24, y: 12, w: 6, h: 5, lewat: true, lapis: 'lantai' },
    { t: 'konter', x: 1, y: 15, w: 3 }, { t: 'kulkas', x: 4, y: 15 }, { t: 'printer', x: 6, y: 15 }, { t: 'dispenser', x: 9, y: 11 },
    { t: 'papan', x: 13, y: 11, w: 3 }, { t: 'mejaBos', x: 25, y: 14, w: 4 }, { t: 'tong', x: 12, y: 16 },
    // Area santai
    { t: 'pingpong', x: 38, y: 18, w: 4, h: 2 },
    // Ruang Laptop & Bilik Suara
    { t: 'kabel', x: 1, y: 23, w: 4, h: 1, lewat: true, lapis: 'lantai' },
    { t: 'server', x: 1, y: 22 }, { t: 'server', x: 2, y: 22 }, { t: 'server', x: 3, y: 22 }, { t: 'server', x: 4, y: 22 }, { t: 'pcBesar', x: 5, y: 24, w: 3 },
    { t: 'panelBilik', x: 15, y: 23, w: 1, h: 2 }, { t: 'panelBilik', x: 20, y: 23, w: 1, h: 2, headphone: true },
    { t: 'mic', x: 17, y: 24 }, { t: 'terminal', x: 11, y: 29, w: 2 },
    // Strategi
    { t: 'grafik', x: 40, y: 23, w: 3 }, { t: 'grafik', x: 43, y: 23, w: 3, var: 1 }, { t: 'mejaRapat', x: 26, y: 25, w: 8, h: 2 }
  ];

  /* meja & kursi tiap divisi (kode divisi Lentera) */
  var MEJA = {
    DIREKTUR: { meja: [25, 14, 4], kursi: [26, 13], hadap: 'down', tipe: 'mejaBos' },
    RISET: { meja: [2, 5, 2], kursi: [2, 6], layar: 'grafik' }, DATA: { meja: [6, 5, 2], kursi: [6, 6], layar: 'tabel' },
    VISUAL: { meja: [10, 5, 2], kursi: [10, 6], layar: 'palet' },
    TREN: { meja: [4, 11, 2], kursi: [4, 12], tipe: 'mejaTren', layar: 'grafik' },
    WRITER: { meja: [16, 4, 2], kursi: [16, 5], layar: 'naskah' }, STORY: { meja: [20, 4, 2], kursi: [20, 5], layar: 'naskah' },
    QC: { meja: [23, 4, 2], kursi: [23, 5], layar: 'kode' }, REVISI: { meja: [26, 4, 2], kursi: [26, 5], layar: 'naskah' },
    ANIMASI: { meja: [32, 5, 2], kursi: [32, 6], tipe: 'mejaGambar', layar: 'gambar' },
    PAKET: { meja: [36, 5, 2], kursi: [36, 6], tipe: 'mejaGanda', layar: 'timeline' },
    SUARA: { meja: null, kursi: [17, 25], layar: 'gelombang' },
    VIDEO: { meja: [2, 27, 2], kursi: [2, 28], layar: 'timeline' }, GABUNG: { meja: [6, 27, 2], kursi: [6, 28], layar: 'timeline' },
    RENCANA: { meja: null, kursi: [28, 24], hadap: 'down', laptop: [28, 25], layar: 'grafik' },
    EVALUASI: { meja: null, kursi: [31, 24], hadap: 'down', laptop: [31, 25], layar: 'grafik' },
    AUDIT: { meja: null, kursi: [29, 27], hadap: 'up', laptop: [29, 26], layar: 'tabel' }
  };
  Object.keys(MEJA).forEach(function (k) { var m = MEJA[k]; if (m.meja) PERABOT.push({ t: m.tipe || 'meja', x: m.meja[0], y: m.meja[1], w: m.meja[2], milik: k }); });

  /* =====================================================================
     ASET_DEKOR — semua dekor kecil, satu daftar untuk versi 2D & 3D.
     lapis: 'lantai' (bisa dilewati, digambar di lantai), 'benda' (berdiri; menghalangi kecuali lewat:true),
            'dinding' (menempel di muka dinding baris y; x = tengah - 0,5), 'atas' (menggantung), 'atasMeja'.
     ===================================================================== */
  var ASET_DEKOR = [
    // ---- Ruang Riset (bentuk L, rak berdiri jadi pembatas)
    { t: 'tanaman', x: 13, y: 2 }, { t: 'globe', x: 13, y: 4 }, { t: 'lampuBaca', x: 6, y: 9 }, { t: 'tangga', x: 4, y: 9 },
    { t: 'papanGabus', x: 1, y: 13 }, { t: 'tumpukanBuku', x: 1, y: 11 }, { t: 'tumpukanBuku', x: 13, y: 7, var: 1 },
    { t: 'karpet', x: 7, y: 7, w: 4, h: 2, warna: 'cob', lewat: true, lapis: 'lantai' }, { t: 'tongKecil', x: 9, y: 8 },
    { t: 'petaDunia', x: 10, y: 1, lapis: 'dinding' }, { t: 'tanaman', x: 6, y: 13 },
    // ---- Writers' Room (+ ceruk baca)
    { t: 'tanaman', x: 15, y: 2 }, { t: 'tanaman', x: 29, y: 7 }, { t: 'rakArsip', x: 15, y: 5 }, { t: 'rakArsip', x: 15, y: 6, var: 1 },
    { t: 'mesinKetik', x: 22, y: 2 }, { t: 'tongKertas', x: 22, y: 6 }, { t: 'storyboard', x: 26, y: 7, w: 3 },
    { t: 'karpet', x: 18, y: 8, w: 6, h: 2, warna: 'mus', lewat: true, lapis: 'lantai' },
    { t: 'beanbag', x: 18, y: 9, warna: 'tom', lewat: true }, { t: 'beanbag', x: 23, y: 9, warna: 'cob', lewat: true },
    { t: 'lampuBaca', x: 18, y: 8 }, { t: 'tanaman', x: 23, y: 8 },
    { t: 'papanHook', x: 25, y: 1, lapis: 'dinding' }, { t: 'ventilasi', x: 19, y: 1, lapis: 'dinding' },
    // ---- Studio Animasi (bentuk L)
    { t: 'lampuSorot', x: 31, y: 7 }, { t: 'rollKertas', x: 31, y: 9 }, { t: 'rakKertas', x: 35, y: 9 },
    { t: 'easel', x: 44, y: 7 }, { t: 'catKuas', x: 45, y: 7 }, { t: 'rakFigur', x: 45, y: 9, w: 2 },
    { t: 'karpet', x: 37, y: 10, w: 6, h: 3, warna: 'tom', lewat: true, lapis: 'lantai' }, { t: 'tanaman', x: 46, y: 12 }, { t: 'tanaman', x: 36, y: 12 },
    { t: 'paletWarna', x: 43, y: 1, lapis: 'dinding' },
    // ---- Lobi: pantry (ceruk berpintu lengkung)
    { t: 'mejaPantry', x: 2, y: 18, w: 2 }, { t: 'galon', x: 6, y: 20 }, { t: 'lampuGantung', x: 2.5, y: 18, lewat: true, lapis: 'atas' },
    { t: 'papanNamaKecil', x: 5.5, y: 14, teks: 'PANTRY', lapis: 'dinding' }, { t: 'tanaman', x: 1, y: 20 },
    // ---- Lobi: resepsionis, Direktur, taman dalam ruangan
    { t: 'resepsionis', x: 9, y: 13, w: 3 }, { t: 'lampuGantung', x: 10, y: 13, lewat: true, lapis: 'atas' }, { t: 'payung', x: 8, y: 20 },
    { t: 'rakPiala', x: 29, y: 11, w: 2 }, { t: 'rakLaporan', x: 29, y: 14 }, { t: 'lampuGantung', x: 26.5, y: 14, lewat: true, lapis: 'atas' },
    { t: 'pohon', x: 18, y: 16 }, { t: 'kolam', x: 20, y: 16, w: 2, h: 2 }, { t: 'bangku', x: 17, y: 18, w: 2 },
    { t: 'batuSetapak', x: 22, y: 15, w: 1, h: 4, lewat: true, lapis: 'lantai' }, { t: 'tanaman', x: 22, y: 18 },
    { t: 'sofa', x: 30, y: 20, w: 3, warna: 'tom' }, { t: 'mejaKopi', x: 31, y: 19 },
    { t: 'tanamanBesar', x: 8, y: 11 }, { t: 'tanamanBesar', x: 16, y: 20 }, { t: 'tanamanBesar', x: 34, y: 11 },
    { t: 'kalender', x: 7.8, y: 10, lapis: 'dinding' }, { t: 'jamDinding', x: 22, y: 10, lapis: 'dinding', id: 'jamLobi' },
    { t: 'logoLentera', x: 24.5, y: 10, lapis: 'dinding' }, { t: 'poster', x: 27.5, y: 10, teks: ['TERUS', 'BELAJAR!'], warna: 'mus', lapis: 'dinding' },
    { t: 'ac', x: 16, y: 10, lapis: 'dinding' },
    // ---- Area Santai (terbuka ke lobi)
    { t: 'rakBoardgame', x: 36, y: 14, w: 2 }, { t: 'tvKonsol', x: 42, y: 14, w: 2 }, { t: 'akuarium', x: 45, y: 14, w: 2 },
    { t: 'karpet', x: 41, y: 15, w: 4, h: 3, warna: 'mat', lewat: true, lapis: 'lantai' },
    { t: 'beanbag', x: 42, y: 16, warna: 'cob', lewat: true }, { t: 'beanbag', x: 43, y: 16, warna: 'pur', lewat: true },
    { t: 'kasurOyen', x: 46, y: 21, lewat: true, lapis: 'lantai' }, { t: 'mangkuk', x: 45, y: 21, lewat: true, lapis: 'lantai' },
    { t: 'mainanKucing', x: 44, y: 20, lewat: true, lapis: 'lantai' }, { t: 'tanamanBesar', x: 46, y: 17 },
    { t: 'tandaKeluar', x: 37, y: 13, lapis: 'dinding' }, { t: 'tanamanGantung', x: 39, y: 13, lapis: 'dinding' },
    // ---- Ruang Laptop & Bilik Suara
    { t: 'ups', x: 9, y: 22 }, { t: 'kipas', x: 13, y: 22, id: 'kipas' }, { t: 'laptopWorker', x: 10, y: 24, w: 2 },
    { t: 'kabelBerantakan', x: 3, y: 26, w: 7, h: 1, lewat: true, lapis: 'lantai' }, { t: 'tongKecil', x: 13, y: 30 }, { t: 'tanaman', x: 1, y: 30 },
    { t: 'onAir', x: 15.6, y: 22, lapis: 'dinding' }, { t: 'papanNamaKecil', x: 18.5, y: 22, teks: 'BILIK SUARA', lapis: 'dinding' },
    { t: 'stopkontak', x: 9, y: 21, lapis: 'dinding' },
    // ---- Ruang Strategi (deretan papan di sepanjang dinding kaca)
    { t: 'kanban', x: 34, y: 23, w: 3 }, { t: 'papanRencana', x: 37, y: 23, w: 2 }, { t: 'tanamanBesar', x: 46, y: 23 }, { t: 'tanamanBesar', x: 22, y: 22 },
    { t: 'tanaman', x: 22, y: 30 }, { t: 'tanaman', x: 46, y: 30 }, { t: 'proyektor', x: 29, y: 25, lewat: true, lapis: 'atasMeja' },
    { t: 'kursiLepas', x: 26, y: 24, lewat: true }, { t: 'kursiLepas', x: 33, y: 24, lewat: true, var: 1 }, { t: 'kursiLepas', x: 25, y: 26, lewat: true, var: 2 },
    { t: 'kursiLepas', x: 34, y: 25, lewat: true, var: 1 }, { t: 'kursiLepas', x: 27, y: 27, lewat: true }, { t: 'kursiLepas', x: 32, y: 27, lewat: true, var: 2 },
    { t: 'lampuGantung', x: 29.5, y: 25.5, lewat: true, lapis: 'atas' },
    { t: 'sofa', x: 40, y: 30, w: 3, warna: 'cob' }, { t: 'beanbag', x: 44, y: 29, warna: 'mus', lewat: true },
    { t: 'layarProyektor', x: 31, y: 21, lapis: 'dinding' }, { t: 'jamDinding', x: 25.6, y: 21, lapis: 'dinding', id: 'jamStrat' }
  ];
  // keset di pintu & retakan ubin (posisi tetap, bukan acak tiap buka)
  [[7, 14, 1], [11, 11, 2], [20, 11, 2], [32, 11, 2], [40, 14, 2], [10, 20, 2], [27, 20, 2], [10, 22, 2], [27, 22, 2], [13, 25, 1]].forEach(function (k) { ASET_DEKOR.push({ t: 'keset', x: k[0], y: k[1], w: k[2], lewat: true, lapis: 'lantai' }); });
  [[14, 18], [24, 19], [33, 16], [10, 18], [20, 12], [28, 17], [15, 12]].forEach(function (k, i) { ASET_DEKOR.push({ t: 'retak', x: k[0], y: k[1], var: i, lewat: true, lapis: 'lantai' }); });

  var SEMUA_BENDA = PERABOT.concat(ASET_DEKOR);
  SEMUA_BENDA.forEach(function (p) {
    p.w = p.w || 1; p.h = p.h || 1; if (!p.lapis) p.lapis = 'benda';
    if (p.lewat || p.lapis === 'dinding' || p.lapis === 'lantai' || p.lapis === 'atas' || p.lapis === 'atasMeja') return;
    for (var y = p.y; y < p.y + p.h; y++) for (var x = p.x; x < p.x + p.w; x++) blok[y * MW + x] = 1;
  });
  function bendaPertama(t) { return SEMUA_BENDA.filter(function (p) { return p.t === t; })[0]; }

  var TEMPAT = {
    kopi: [[2, 16, 'up']], kulkas: [[4, 16, 'up']], ngobrol: [[8, 12, 'right'], [10, 12, 'left'], [9, 12, 'up']],
    antar: [28, 15, 'up'], tong: [12, 16], lempar: [[12, 19, 'up']], meleset: [[11, 17], [13, 17], [12, 17]],
    pingpong: [[37, 18, 'right'], [42, 18, 'left']], olahraga: [[36, 20, 'down'], [37, 21, 'down'], [39, 21, 'down']],
    nyender: [[17, 11, 'down'], [23, 11, 'down'], [31, 11, 'down'], [38, 14, 'down']],
    kucing: [[14, 18, 'down'], [24, 18, 'down'], [43, 19, 'down']],
    jendela: [[4, 2, 'up'], [5, 2, 'up'], [17, 2, 'up'], [18, 2, 'up'], [26, 2, 'up'], [27, 2, 'up'], [41, 2, 'up'], [42, 2, 'up']],
    rak: [[2, 3, 'up'], [3, 3, 'up'], [2, 10, 'up'], [28, 3, 'up'], [29, 3, 'up']],
    papanTulis: [[7, 3, 'up', 'wbRiset'], [45, 3, 'up', 'wbAnim'], [41, 24, 'up', 'grafik']],
    laptop: [[5, 25, 'up'], [6, 25, 'up'], [7, 25, 'up'], [4, 25, 'up'], [8, 25, 'up'], [9, 25, 'up']],
    claude: [[11, 28, 'down'], [12, 28, 'down'], [10, 28, 'down'], [13, 28, 'down']],
    donat: [[2, 17, 'down'], [3, 17, 'down']], konsol: [[42, 16, 'up'], [43, 16, 'up']], ikan: [[45, 15, 'up'], [46, 15, 'up']],
    makanOyen: [[45, 20, 'down']], boardgame: [[36, 15, 'up'], [37, 15, 'up']],
    printer: [6, 16], kasurOyen: [46, 21], mangkuk: [45, 21]
  };
  var JENDELA = [[4, 2], [17, 2], [26, 2], [41, 2]]; // dua ubin lebar, di dinding atas (baris 1)
  var TANAMAN = SEMUA_BENDA.filter(function (p) { return p.t === 'tanaman' || p.t === 'tanamanBesar' || p.t === 'pohon'; });

  /* titik-titik penting yang dipakai efek & interaksi (dihitung dari denah, bukan angka tetap) */
  var TITIK = (function () {
    var bos = MEJA.DIREKTUR.meja, papanP = bendaPertama('papan'), kulkasP = bendaPertama('kulkas'), konterP = bendaPertama('konter'),
      pp = bendaPertama('pingpong'), srv = bendaPertama('server'), term = bendaPertama('terminal'), lb = bendaPertama('layarBesar'), aku = bendaPertama('akuarium');
    return {
      tumpukan: [(bos[0] + bos[2] - 1) * T + 2, bos[1] * T + 9], // piksel: tumpukan laporan di ujung kanan meja Direktur
      papan: { x0: papanP.x, x1: papanP.x + papanP.w, y0: papanP.y - 1, y1: papanP.y + 1.6 },
      pijar: [(papanP.x + papanP.w) * T + 10, (papanP.y + 1) * T + 6],
      mejaBos: { x0: bos[0], x1: bos[0] + bos[2], y0: bos[1] - 0.6, y1: bos[1] + 1 },
      kulkas: [kulkasP.x * T, kulkasP.y * T], mesinKopi: [konterP.x * T + 6, konterP.y * T - 8],
      pingpong: { x: pp.x, y: pp.y, w: pp.w, h: pp.h }, akuariumAtas: aku.y * T - 8,
      server: [srv.x + 1.5, srv.y + 0.8], claude: [term.x + term.w / 2, term.y + 0.2], layarBesar: [lb.x + lb.w / 2, lb.y + 0.6],
      laptopKotak: ruangById('laptop').kotak, kejar: { x: 31.5, y: 16.5, rx: 2.4, ry: 1.2, mulai: [31, 17] }
    };
  })();

  var bisaLewat = function (x, y) { return x >= 0 && y >= 0 && x < MW && y < MH && !blok[y * MW + x]; };

  /* BFS jalur di grid */
  function cariJalur(sx, sy, tx, ty) {
    if (sx === tx && sy === ty) return [];
    if (!bisaLewat(tx, ty)) return null;
    var prev = new Int32Array(MW * MH).fill(-1), q = [sy * MW + sx], start = sy * MW + sx, tujuan = ty * MW + tx;
    prev[start] = start;
    for (var qi = 0; qi < q.length; qi++) {
      var cur = q[qi]; if (cur === tujuan) break;
      var cx = cur % MW, cy = (cur / MW) | 0;
      var tet = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
      for (var i = 0; i < 4; i++) {
        var nx = tet[i][0], ny = tet[i][1]; if (!bisaLewat(nx, ny)) continue;
        var n = ny * MW + nx; if (prev[n] !== -1) continue; prev[n] = cur; q.push(n);
      }
    }
    if (prev[tujuan] === -1) return null;
    var jalur = [], c = tujuan;
    while (c !== start) { jalur.push([c % MW, (c / MW) | 0]); c = prev[c]; }
    return jalur.reverse();
  }

  /* cek: semua tempat bisa dilewati & bisa dicapai dari tengah lobi (supaya tidak ada pekerja macet karena dekor) */
  var MASALAH_PETA = [];
  (function cekTempat() {
    var semua = [];
    Object.keys(TEMPAT).forEach(function (k) {
      var v = TEMPAT[k]; if (k === 'tong' || k === 'printer') return;
      if (typeof v[0] === 'number') semua.push(v); else v.forEach(function (t) { semua.push(t); });
    });
    Object.keys(MEJA).forEach(function (k) { semua.push(MEJA[k].kursi); });
    semua.push(TITIK.kejar.mulai);
    semua.forEach(function (t) {
      if (!bisaLewat(t[0], t[1])) MASALAH_PETA.push('tertutup: ' + t);
      else if (cariJalur(30, 17, t[0], t[1]) === null) MASALAH_PETA.push('tak terjangkau: ' + t);
    });
    for (var y = Math.floor(TITIK.kejar.y - TITIK.kejar.ry); y <= Math.ceil(TITIK.kejar.y + TITIK.kejar.ry); y++)
      for (var x = Math.floor(TITIK.kejar.x - TITIK.kejar.rx); x <= Math.ceil(TITIK.kejar.x + TITIK.kejar.rx); x++) if (!bisaLewat(x, y)) MASALAH_PETA.push('area kejar tertutup: ' + x + ',' + y);
    if (MASALAH_PETA.length) console.warn('Masalah peta:', MASALAH_PETA);
  })();
