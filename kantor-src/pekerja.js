  /* =====================================================================
     PEKERJA (NPC)
     ===================================================================== */
  var DIVISI = [
    { kode: 'DIREKTUR', nama: 'Direktur', label: 'RAKA', s: { kulit: K.sk1, rambut: K.navy, gaya: 'jabrik', baju: K.ora, celana: K.navy, hoodie: true, pipi: true } },
    { kode: 'RISET', nama: 'Riset & Ide', label: 'RISET', s: { kulit: K.sk2, rambut: K.wd, gaya: 'pendek', baju: K.cob, celana: K.navy } },
    { kode: 'DATA', nama: 'Riset Data & Fakta', label: 'DATA', s: { kulit: K.sk1, rambut: K.esp, gaya: 'bob', baju: K.mat, celana: K.wd, aks: { kacamata: false, syal: K.mus } } },
    { kode: 'VISUAL', nama: 'Riset Visual', label: 'VISUAL', s: { kulit: K.sk1, rambut: K.pink, gaya: 'cepol', baju: K.mus, celana: K.cobD, pipi: true } },
    { kode: 'TREN', nama: 'Pemantau Tren', label: 'TREN', s: { kulit: K.sk3, rambut: K.esp, gaya: 'pendek', baju: K.tom, celana: K.gryD, aks: { topi: K.cob } } },
    { kode: 'WRITER', nama: "Writers' Room", label: 'WRITER', s: { kulit: K.sk2, rambut: K.moc, gaya: 'panjang', baju: K.milk, celana: K.wd, aks: { syal: K.tom } } },
    { kode: 'STORY', nama: 'Story Writer', label: 'STORY', s: { kulit: K.sk1, rambut: K.ora, gaya: 'cepol', baju: K.pur, celana: K.navy, pipi: true } },
    { kode: 'QC', nama: 'Quality Control', label: 'QC', s: { kulit: K.sk2, rambut: K.gry, gaya: 'pendek', baju: K.wht, celana: K.navyM, aks: { kacamata: true, dasi: K.cob } } },
    { kode: 'REVISI', nama: 'Divisi Revisi', label: 'REVISI', s: { kulit: K.sk3, rambut: K.esp, gaya: 'jabrik', baju: K.navyM, celana: K.esp, aks: { dasi: K.tom } } },
    { kode: 'ANIMASI', nama: 'Studio Animasi', label: 'ANIMASI', s: { kulit: K.sk1, rambut: K.wd, gaya: 'bob', baju: K.mus, celana: K.navy, aks: { baret: true }, pipi: true } },
    { kode: 'PAKET', nama: 'Paket Upload / SEO', label: 'PAKET', s: { kulit: K.sk2, rambut: K.esp, gaya: 'pendek', baju: K.cobD, celana: K.gryD, aks: { topi: K.mus, topiBalik: true } } },
    { kode: 'SUARA', nama: 'Studio Suara', label: 'SUARA', s: { kulit: K.sk3, rambut: K.esp, gaya: 'panjang', baju: K.matD, celana: K.navy, aks: { headphone: true } } },
    { kode: 'VIDEO', nama: 'Studio Video', label: 'VIDEO', s: { kulit: K.sk2, rambut: K.moc, gaya: 'pendek', baju: K.gry, celana: K.navy, aks: { topi: K.tom, topiBalik: true } } },
    { kode: 'GABUNG', nama: 'Studio Gabung', label: 'GABUNG', s: { kulit: K.sk1, rambut: K.esp, gaya: 'cepol', baju: K.pink, celana: K.navyM } },
    { kode: 'RENCANA', nama: 'Perencana Konten', label: 'RENCANA', s: { kulit: K.sk2, rambut: K.esp, gaya: 'pendek', baju: K.navyM, celana: K.navy, aks: { dasi: K.mus } } },
    { kode: 'EVALUASI', nama: 'Divisi Evaluasi', label: 'EVALUASI', s: { kulit: K.sk1, rambut: K.gry, gaya: 'bob', baju: K.moc, celana: K.wd, aks: { kacamata: true } } },
    { kode: 'AUDIT', nama: 'Audit Channel', label: 'AUDIT', s: { kulit: K.sk3, rambut: K.esp, gaya: 'panjang', baju: K.tomD, celana: K.navy, aks: { dasi: K.navy } } }
  ];
  var FAVORIT = {
    DIREKTUR: ['santai', 'hp', 'kopi', 'kucing'], RISET: ['baca', 'coret', 'kopi', 'jendela'], DATA: ['baca', 'rapikan', 'kopi', 'donat'],
    VISUAL: ['coret', 'jendela', 'siram', 'ikan'], TREN: ['hp', 'kopi', 'ngobrol', 'boardgame'], WRITER: ['kopi', 'ngulet', 'jendela', 'donat'],
    STORY: ['baca', 'kucing', 'tidur', 'ikan'], QC: ['rapikan', 'kopi', 'baca', 'siram'], REVISI: ['coret', 'putar', 'kertas', 'kopi'],
    ANIMASI: ['coret', 'musik', 'kucing', 'konsol'], PAKET: ['hp', 'kertas', 'pingpong', 'donat'], SUARA: ['musik', 'ngobrol', 'kopi', 'jendela'],
    VIDEO: ['pingpong', 'camilan', 'konsol', 'kertas'], GABUNG: ['pingpong', 'camilan', 'olahraga', 'konsol'], RENCANA: ['coret', 'kopi', 'ngobrol', 'boardgame'],
    EVALUASI: ['baca', 'rapikan', 'kopi', 'ngulet'], AUDIT: ['olahraga', 'kertas', 'kucing', 'makanOyen']
  };
  var NAMA = {}; DIVISI.forEach(function (d) { NAMA[d.kode] = d.nama; });
  function kodeDivisi(k) {
    k = String(k || '').toUpperCase().trim();
    if (k === 'AUTO' || k === 'DIREKTUR') return 'DIREKTUR';
    if (k === 'SEO' || k === 'PAKET') return 'PAKET';
    if (k === 'CERITA') return 'STORY';
    if (MEJA[k]) return k;
    for (var i = 0; i < DIVISI.length; i++) if (DIVISI[i].nama.toUpperCase() === k) return DIVISI[i].kode;
    return 'DIREKTUR';
  }

  var pekerja = {}, daftarPekerja = [];
  DIVISI.forEach(function (d, i) {
    var m = MEJA[d.kode], s = d.s; s.id = d.kode; s.cangkir = [K.milk, K.tom, K.cob, K.mus][i % 4];
    var w = { kode: d.kode, nama: d.nama, label: d.label, s: s, m: m, x: m.kursi[0] * T + 8, y: m.kursi[1] * T + 13,
      arah: m.hadap || 'up', pose: m.hadap === 'down' ? 'dudukDepan' : 'duduk', f: 0, animT: Math.random(), q: [], rencana: '', akt: null,
      ikon: null, ikonT: 0, gelembung: null, gelT: 0, antar: 0, getar: 0, inginan: { jenis: 'nganggur' }, dudukDiKursi: true };
    pekerja[d.kode] = w; daftarPekerja.push(w);
  });

  /* reservasi titik */
  var dipakai = {};
  function kunciT(t) { return t[0] + ',' + t[1]; }
  function pesan(t, w) { dipakai[kunciT(t)] = w.kode; }
  function lepasSemua(w) { Object.keys(dipakai).forEach(function (k) { if (dipakai[k] === w.kode) delete dipakai[k]; }); }
  function bebas(t, w) { var p = dipakai[kunciT(t)]; return !p || p === w.kode; }
  function titikBebas(list, w) { var l = list.filter(function (t) { return bebas(t, w); }); return l.length ? pick(l) : null; }

  function ubinDari(w) { return [Math.floor(w.x / T), Math.floor(w.y / T)]; }
  function jalanKe(t, pose) { return { k: 'jalan', ke: [t[0], t[1]], pose: pose || 'jalan' }; }
  function lakukan(pose, arah, dur, opsi) { var a = { k: 'do', pose: pose, arah: arah, dur: dur }; if (opsi) for (var k in opsi) a[k] = opsi[k]; return a; }
  function fungsi(f) { return { k: 'fn', f: f }; }
  function kursi(w) { return w.m.kursi; }

  function setIkon(w, ikon, durasi) { w.ikon = ikon; w.ikonT = durasi == null ? Infinity : durasi; }
  function setGelembung(w, isi, durasi) { w.gelembung = isi; w.gelT = durasi == null ? 2 : durasi; }

  /* ---------- aktivitas nganggur ---------- */
  var AKT = {
    ngulet: { label: 'Lagi menguap & ngulet di kursinya 🥱', buat: function (w) { return [jalanKe(kursi(w)), lakukan('ngulet', 'down', rnd(2.5, 4), { anim: 1.4 }), lakukan('dudukDepan', 'down', rnd(3, 8))]; } },
    putar: { label: 'Lagi muter-muter di kursi kantor 🌀', buat: function (w) { return [jalanKe(kursi(w)), lakukan('putar', 'down', rnd(4, 7), { putar: true }), lakukan('dudukDepan', 'down', rnd(2, 5))]; } },
    kopi: { label: 'Lagi ngopi di pantry ☕', buat: function (w) {
      var t = titikBebas(TEMPAT.kopi, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('tuang', 'up', 2, { anim: 0.25 }), lakukan('minum', 'down', rnd(4, 10), { anim: 1.6, uap: true }), fungsi(function () { lepasSemua(w); })];
    } },
    camilan: { label: 'Lagi ambil camilan dari kulkas 🍪', buat: function (w) {
      var t = titikBebas(TEMPAT.kulkas, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), fungsi(function () { dunia.kulkasBuka = 1.6; }), lakukan('diri', 'up', 1.6), lakukan('minum', 'down', rnd(3, 6), { anim: 0.8, camilan: true })];
    } },
    ngobrol: { label: 'Lagi ngobrol di dispenser 💬', buat: function (w) {
      var t = titikBebas(TEMPAT.ngobrol, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('ngobrol', t[2], rnd(8, 15), { anim: 0.5, obrolan: true })];
    } },
    pingpong: { label: 'Lagi main ping-pong 🏓', buat: function (w) {
      var t = titikBebas(TEMPAT.pingpong, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('dayung', t[2], rnd(10, 18), { anim: 0.35, pingpong: true })];
    } },
    kertas: { label: 'Lagi lempar bola kertas ke tong sampah 🗑️', buat: function (w) {
      var t = titikBebas(TEMPAT.lempar, w); if (!t) return null; pesan(t, w);
      var hasil = [jalanKe(t)], n = rint(2, 3);
      for (var i = 0; i < n; i++) {
        var masuk = Math.random() < 0.55, jatuh = pick(TEMPAT.meleset);
        hasil.push(lakukan('lempar', 'up', 0.6, { frame: 0 }));
        hasil.push(fungsi((function (masuk, jatuh) { return function (w) { lemparKertas(w, masuk, jatuh); }; })(masuk, jatuh)));
        hasil.push(lakukan('lempar', 'up', 1.3, { frame: 1 }));
        if (!masuk) { hasil.push(jalanKe(jatuh)); hasil.push(lakukan('elus', 'up', 0.8)); hasil.push(fungsi(function () { dunia.bolaLantai = null; })); hasil.push(jalanKe(t)); }
        else hasil.push(lakukan('diri', 'down', 1.2, { gel: pick(['senyum', 'HORE']) }));
      }
      return hasil;
    } },
    siram: { label: 'Lagi nyiram tanaman 🪴', buat: function (w) {
      var tn = pick(TANAMAN), dekat = null;
      [[1, 0, 'left'], [-1, 0, 'right'], [0, 1, 'up'], [0, -1, 'down']].some(function (d) { var x = tn.x + d[0], y = tn.y + d[1]; if (bisaLewat(x, y) && bebas([x, y], w)) { dekat = [x, y, d[2]]; return true; } return false; });
      if (!dekat) return null; pesan(dekat, w);
      var arah = dekat[2] === 'up' || dekat[2] === 'down' ? 'left' : dekat[2];
      return [jalanKe(dekat), lakukan('siram', arah, rnd(4, 7), { anim: 0.5, siram: [tn.x * T + 8, tn.y * T + 4] })];
    } },
    baca: { label: 'Lagi baca buku di rak 📚', buat: function (w) {
      var t = titikBebas(TEMPAT.rak, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('diri', 'up', 1.4), lakukan('baca', 'down', rnd(6, 12), { anim: 1.2 })];
    } },
    coret: { label: 'Lagi corat-coret papan tulis ✏️', buat: function (w) {
      var t = titikBebas(TEMPAT.papanTulis, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('tulis', 'up', rnd(6, 12), { anim: 0.3, coret: t[3] })];
    } },
    hp: { label: 'Lagi main game di HP sambil nyender 📱', buat: function (w) {
      var t = titikBebas(TEMPAT.nyender, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('hp', 'down', rnd(6, 14), { anim: 0.4 })];
    } },
    musik: { label: 'Lagi dengerin musik pakai headphone 🎧', buat: function (w) { return [jalanKe(kursi(w)), lakukan('goyang', 'down', rnd(6, 14), { anim: 0.4, nada: true })]; } },
    tidur: { label: 'Lagi tidur di meja 😴', buat: function (w) { if (!w.m.meja && !w.m.laptop) return null; return [jalanKe(kursi(w)), lakukan(w.m.hadap === 'down' ? 'dudukDepan' : 'tidur', w.m.hadap === 'down' ? 'down' : 'up', rnd(8, 20), { zzz: true })]; } },
    kucing: { label: 'Lagi main sama Oyen 🐈', buat: function (w) {
      if (oyen.dipanggil) return null;
      var t = titikBebas(TEMPAT.kucing, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), fungsi(function () { panggilOyen(w, [t[0], t[1] + 1]); }), lakukan('elus', 'down', rnd(7, 11), { anim: 0.45, kucing: true }), fungsi(function () { lepasOyen(w); })];
    } },
    olahraga: { label: 'Lagi olahraga kecil di lobi 💪', buat: function (w) {
      var t = titikBebas(TEMPAT.olahraga, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('pushup', 'down', rnd(3, 5), { anim: 0.45 }), lakukan('lompat', 'down', rnd(3, 5), { anim: 0.3, loncat: true })];
    } },
    jendela: { label: 'Lagi lihat ke luar jendela 🪟', buat: function (w) {
      var t = titikBebas(TEMPAT.jendela, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('diri', 'up', rnd(5, 10))];
    } },
    rapikan: { label: 'Lagi rapiin meja 🧹', buat: function (w) { if (!w.m.meja) return null; return [jalanKe(kursi(w)), lakukan('rapikan', 'up', rnd(4, 8), { anim: 0.25, kilau: true })]; } },
    santai: { label: 'Lagi baca-baca laporan di mejanya 📄', buat: function (w) { return [jalanKe(kursi(w)), lakukan(w.m.hadap === 'down' ? 'ketikDepan' : 'ketik', w.m.hadap || 'up', rnd(8, 15), { anim: 0.6 })]; } },
    donat: { label: 'Lagi ambil donat di meja pantry 🍩', buat: function (w) {
      var t = titikBebas(TEMPAT.donat, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('elus', 'down', 0.9, { anim: 0.45 }), lakukan('minum', 'down', rnd(4, 8), { anim: 0.8, camilan: true })];
    } },
    konsol: { label: 'Lagi main konsol retro di depan TV 🎮', buat: function (w) {
      var t = titikBebas(TEMPAT.konsol, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('main', 'up', rnd(9, 16), { anim: 0.18, gel: 'senyum' })];
    } },
    ikan: { label: 'Lagi kasih makan ikan di akuarium 🐟', buat: function (w) {
      var t = titikBebas(TEMPAT.ikan, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('rapikan', 'up', rnd(3, 5), { anim: 0.35, pakanIkan: [t[0] * T + 8, TITIK.akuariumAtas] }), lakukan('diri', 'up', rnd(3, 6))];
    } },
    makanOyen: { label: 'Lagi isi mangkuk makan Oyen 🐈', buat: function (w) {
      var t = titikBebas(TEMPAT.makanOyen, w); if (!t || oyen.dipanggil) return null; pesan(t, w);
      return [jalanKe(t), lakukan('elus', 'down', 2, { anim: 0.4 }), fungsi(function () { dunia.mangkukPenuh = 16; oyen.q = []; }), lakukan('diri', 'down', rnd(4, 7), { gel: 'hati' })];
    } },
    boardgame: { label: 'Lagi pilih boardgame dari rak 🎲', buat: function (w) {
      var t = titikBebas(TEMPAT.boardgame, w); if (!t) return null; pesan(t, w);
      return [jalanKe(t), lakukan('diri', 'up', 1.6), lakukan('baca', 'down', rnd(4, 8), { anim: 1.1 })];
    } },
  };

  function pilihAktivitas(w) {
    var h = jamSekarang(), malam = h >= 22 || h < 6, pagi = h >= 6 && h < 10, bobot = {};
    Object.keys(AKT).forEach(function (k) {
      if (k === 'santai' && w.kode !== 'DIREKTUR') return;
      var b = (FAVORIT[w.kode] || []).indexOf(k) >= 0 ? 4 : 1;
      if (malam && (k === 'tidur' || k === 'ngulet')) b *= 4;
      if (malam && (k === 'olahraga' || k === 'pingpong')) b *= 0.3;
      if (pagi && (k === 'kopi' || k === 'camilan')) b *= 3;
      var lagi = daftarPekerja.filter(function (o) { return o !== w && o.akt === k; }).length;
      if (k === 'ngobrol' || k === 'pingpong') b *= lagi === 1 ? 2.5 : lagi >= 2 ? 0.4 : 1; else if (lagi >= 2) b *= 0.2;
      if (w.akt === k) b *= 0.3;
      bobot[k] = b;
    });
    var tot = 0; Object.keys(bobot).forEach(function (k) { tot += bobot[k]; });
    var r = Math.random() * tot;
    for (var k in bobot) { r -= bobot[k]; if (r <= 0) return k; }
    return 'ngulet';
  }

  /* ---------- rencana sesuai status data ---------- */
  function rencanakan(w) {
    lepasSemua(w); w.akt = null; w.layarNyala = false;
    var ing = w.inginan;
    if (w.antar > 0) { w.rencana = 'antar'; w.q = skripAntar(w); return; }
    w.rencana = ing.jenis;
    var k = kursi(w), arahKursi = w.m.hadap || 'up', dudukPose = arahKursi === 'down' ? 'ketikDepan' : 'ketik';
    switch (ing.jenis) {
      case 'kerja':
        w.q = [jalanKe(k), lakukan(dudukPose, arahKursi, Infinity, { anim: 0.18, layar: true, gel: 'titik' })]; break;
      case 'tunggu':
        var t = titikBebas(TEMPAT.kopi, w);
        if (t) { pesan(t, w); w.q = [jalanKe(t), lakukan('minum', 'down', Infinity, { anim: 1.8, uap: true, ikon: 'jam' })]; }
        else w.q = [jalanKe(k), lakukan('diri', 'down', Infinity, { ikon: 'jam' })];
        break;
      case 'laptop':
        var tl = titikBebas(TEMPAT.laptop, w) || TEMPAT.laptop[0]; pesan(tl, w);
        w.q = [jalanKe(tl), lakukan('rapikan', 'up', Infinity, { anim: 0.2, gel: 'titik' })]; break;
      case 'claude':
        var tc = titikBebas(TEMPAT.claude, w) || TEMPAT.claude[0]; pesan(tc, w);
        w.q = [jalanKe(tc), lakukan('diri', 'down', Infinity, { ikon: 'ungu' })]; break;
      case 'aset':
        w.q = [jalanKe(k), lakukan(arahKursi === 'down' ? 'dudukDepan' : 'duduk', arahKursi, Infinity, { ikon: 'tanya' })]; break;
      case 'gagal':
        w.q = [jalanKe(k), lakukan('gemetar', 'down', Infinity, { ikon: 'seruM', getar: true, keringat: true })]; break;
      case 'selesai':
        w.q = [jalanKe(k), lakukan(arahKursi === 'down' ? 'dudukDepan' : 'duduk', arahKursi, Infinity, { ikon: 'seruK' })]; break;
      default:
        var a = pilihAktivitas(w), sk = AKT[a].buat(w);
        if (!sk) { a = 'ngulet'; sk = AKT.ngulet.buat(w); }
        w.akt = a; w.q = sk.concat([lakukan('diri', w.arah, rnd(0.3, 1.2)), fungsi(function (w) { w.akt = null; lepasSemua(w); })]);
    }
  }
  function skripAntar(w) {
    var t = TEMPAT.antar;
    if (w.kode === 'DIREKTUR') return [fungsi(function (w) { setIkon(w, 'seruK', 0.9); }), lakukan('ketikDepan', 'down', 0.9, { anim: 0.2 }),
      fungsi(function (w) { taruhLaporan(w); w.antar--; })];
    return [fungsi(function (w) { setIkon(w, 'seruK', 1); }), lakukan(w.pose, w.arah, 0.9), jalanKe(t, 'bawa'), lakukan('bawa', 'up', 0.5),
      fungsi(function (w) { taruhLaporan(w); w.antar--; }), lakukan('diri', 'up', 0.6, { gel: 'senyum' })];
  }

  function perbaruiPekerja(w, dt) {
    w.animT += dt;
    if (w.ikonT !== Infinity) { w.ikonT -= dt; if (w.ikonT <= 0) w.ikon = null; }
    if (w.gelT > 0) { w.gelT -= dt; if (w.gelT <= 0) w.gelembung = null; }
    var kunciIngin = w.inginan.jenis;
    if (w.rencana !== 'antar' && (w.rencana !== kunciIngin || (w.antar > 0))) {
      var dariNganggur = w.rencana === 'nganggur' && w.akt;
      if (w.rencana !== kunciIngin || w.antar > 0) {
        if (dariNganggur && kunciIngin !== 'nganggur') { setIkon(w, 'seruK', 0.7); if (w.akt === 'kucing') lepasOyen(w); }
        if (w.akt === 'kucing' && w.antar > 0) lepasOyen(w);
        w.q = []; w.ikon = dariNganggur ? 'seruK' : null; w.ikonT = dariNganggur ? 0.7 : 0; w.gelembung = null; w.getar = 0;
        rencanakan(w);
      }
    }
    if (!w.q.length) rencanakan(w);
    var a = w.q[0]; if (!a) return;
    if (a.k === 'fn') { w.q.shift(); a.f(w); return; }
    if (a.k === 'jalan') {
      if (!a.jalur) {
        var u = ubinDari(w); a.jalur = cariJalur(u[0], u[1], a.ke[0], a.ke[1]);
        if (!a.jalur) { // tidak ada jalan: teleport kecil supaya tidak macet
          w.x = a.ke[0] * T + 8; w.y = a.ke[1] * T + 13; w.q.shift(); return;
        }
        if (!a.jalur.length && (Math.abs(w.x - (a.ke[0] * T + 8)) > 0.5 || Math.abs(w.y - (a.ke[1] * T + 13)) > 0.5)) a.jalur = [a.ke];
        w.dudukDiKursi = false;
      }
      if (!a.jalur.length) { w.q.shift(); w.f = 0; return; }
      var tuj = a.jalur[0], tx = tuj[0] * T + 8, ty = tuj[1] * T + 13, dx = tx - w.x, dy = ty - w.y, jarak = Math.hypot(dx, dy), v = 46 * dt;
      if (Math.abs(dx) > Math.abs(dy)) w.arah = dx < 0 ? 'left' : 'right'; else if (dy !== 0) w.arah = dy < 0 ? 'up' : 'down';
      if (jarak <= v) { w.x = tx; w.y = ty; a.jalur.shift(); } else { w.x += dx / jarak * v; w.y += dy / jarak * v; }
      w.pose = a.pose; w.f = Math.floor(w.animT * 7) % 4; return;
    }
    if (a.k === 'do') {
      if (a.t == null) {
        a.t = 0; w.pose = a.pose; if (a.arah) w.arah = a.arah;
        w.layarNyala = !!a.layar; if (a.ikon) setIkon(w, a.ikon); else if (w.ikonT === Infinity) w.ikon = null;
        if (a.gel === 'titik') setGelembung(w, 'titik', Infinity); else if (a.gel) setGelembung(w, a.gel, 1.4);
        var kk = kursi(w); w.dudukDiKursi = Math.floor(w.x / T) === kk[0] && Math.floor(w.y / T) === kk[1] && /duduk|ketik|tidur|ngulet|goyang|putar|Depan/.test(a.pose);
        if (a.getar) w.getar = 1;
      }
      a.t += dt;
      var fr = a.frame != null ? a.frame : (a.anim ? Math.floor(a.t / a.anim) % 2 : 0);
      w.f = fr;
      if (a.putar) { var urut = ['down', 'left', 'up', 'right']; w.arah = urut[Math.floor(a.t / 0.35) % 4]; w.pose = w.arah === 'down' ? 'dudukDepan' : w.arah === 'up' ? 'duduk' : 'dudukSamping'; }
      if (a.loncat) w.loncat = (Math.floor(a.t / 0.3) % 2) ? 3 : 0; else w.loncat = 0;
      efekAksi(w, a, dt);
      if (a.t >= a.dur) { w.q.shift(); w.loncat = 0; w.getar = 0; if (a.gel === 'titik') w.gelembung = null; }
    }
  }

  function efekAksi(w, a, dt) {
    a.efT = (a.efT || 0) + dt;
    var kepalaX = w.x, kepalaY = w.y - 20;
    if (a.uap && a.efT > 0.35 && w.f === 0) { a.efT = 0; partikel(w.x + (w.arah === 'down' ? 1 : 3), w.y - 13, rnd(-2, 2), -10, 1.2, K.wht, 0, w.y); }
    if (a.zzz && a.efT > 1.3) { a.efT = 0; teksMelayang('Z', w.x + 4, kepalaY + 2, K.cob, w.y); }
    if (a.nada && a.efT > 1.1) { a.efT = 0; ikonMelayang('not', w.x + rnd(-6, 6), kepalaY, 0, 0, w.y); }
    if (a.kilau && a.efT > 0.7) { a.efT = 0; ikonMelayang('kilau', w.x + rnd(-8, 8), w.y - 18, 0, 0, w.y); }
    if (a.siram && a.efT > 0.12) { a.efT = 0; partikel(a.siram[0] + rnd(-3, 3), a.siram[1] - 2, rnd(-4, 4), 18, 0.5, K.sky, 30, a.siram[1] + 10); }
    if (a.keringat && a.efT > 0.9) { a.efT = 0; ikonMelayang('keringat', w.x + 7, kepalaY + 4, 0.8, 8, w.y);
    if (a.pakanIkan && a.efT > 0.25) { a.efT = 0; partikel(a.pakanIkan[0] + rnd(-4, 4), a.pakanIkan[1], rnd(-2, 2), 8, 0.9, K.musD, 6, a.pakanIkan[1] + 22); } }
    if (a.camilan) w.s.cangkirSementara = K.mus;
    if (a.coret && a.efT > 0.35) { a.efT = 0; tambahCoretan(a.coret); }
    if (a.obrolan && a.efT > rnd(1.4, 2.6)) { a.efT = 0; var ada = daftarPekerja.some(function (o) { return o !== w && o.akt === 'ngobrol'; }); setGelembung(w, ada ? pick(['not', 'HAHA', '?!', 'senyum', 'hati', 'WKWK']) : pick(['not', '...']), 1.3); }
    if (a.kucing && a.efT > 1.4 && oyen.dekatDengan === w) { a.efT = 0; ikonMelayang('hati', w.x + rnd(-4, 4), w.y - 10, 0, 0, w.y); }
  }

  function taruhLaporan(w) {
    dunia.tumpukan++; suara('tik');
    for (var i = 0; i < (hematGerak ? 3 : 8); i++) partikel(TITIK.tumpukan[0] + 4, TITIK.tumpukan[1] - 3, rnd(-30, 30), rnd(-50, -20), 0.7, pick([K.mus, K.pale, K.wht]), 60, TITIK.tumpukan[1] + 5);
  }

  /* ---------- Pijar & Oyen ---------- */
  var pijar = { x: TITIK.pijar[0], y: TITIK.pijar[1], t: 0 };
  var oyen = { x: TITIK.kejar.mulai[0] * T + 8, y: TITIK.kejar.mulai[1] * T + 12, pose: 'jalan', kanan: true, f: 0, t: 0, q: [], dipanggil: null, dekatDengan: null, naik: null };
  function panggilOyen(w, ubin) { oyen.dipanggil = { w: w, ubin: ubin }; oyen.q = []; }
  function lepasOyen(w) { if (oyen.dipanggil && oyen.dipanggil.w === w) { oyen.dipanggil = null; oyen.dekatDengan = null; oyen.q = []; } }
  var titikCahaya = { aktif: false, x: 0, y: 0, t: 0 };
  function rencanaOyen() {
    oyen.naik = null;
    if (oyen.dipanggil) {
      var u = oyen.dipanggil.ubin; var tujuan = bisaLewat(u[0], u[1]) ? u : [u[0] + 1, u[1]];
      oyen.q = [{ k: 'jalan', ke: tujuan }, { k: 'do', pose: 'duduk', dur: Infinity, dekat: oyen.dipanggil.w }]; return;
    }
    if (dunia.mangkukPenuh > 0) { // makan dari mangkuk yang baru diisi
      oyen.menujuMangkuk = true;
      oyen.q = [{ k: 'jalan', ke: TEMPAT.mangkuk }, { k: 'do', pose: 'duduk', dur: Math.min(8, dunia.mangkukPenuh + 2), makan: true }, { k: 'fn', f: function () { oyen.menujuMangkuk = false; dunia.mangkukPenuh = 0; } }]; return;
    }
    var r = Math.random();
    if (r < 0.12) { // tidur di atas printer
      var pr = TEMPAT.printer; oyen.q = [{ k: 'jalan', ke: pr }, { k: 'naik', ke: [pr[0] * T + 8, (pr[1] - 1) * T + 4] }, { k: 'do', pose: 'tidur', dur: rnd(12, 25) }, { k: 'turun', ke: [pr[0] * T + 8, pr[1] * T + 12] }];
    } else if (r < 0.24) { // tidur di kasurnya
      oyen.q = [{ k: 'jalan', ke: TEMPAT.kasurOyen }, { k: 'do', pose: 'tidur', dur: rnd(12, 25) }];
    } else if (r < 0.4) { // kejar titik cahaya
      oyen.q = [{ k: 'jalan', ke: TITIK.kejar.mulai }, { k: 'kejar', dur: rnd(6, 10) }];
    } else if (r < 0.55) {
      oyen.q = [{ k: 'do', pose: 'regang', dur: 1.6 }, { k: 'do', pose: 'duduk', dur: rnd(2, 5) }];
    } else if (r < 0.72) { // jalan di atas keyboard pekerja yang sedang pergi
      var kosong = daftarPekerja.filter(function (w) { return w.m.meja && !w.dudukDiKursi && w.kode !== 'DIREKTUR' && Math.hypot(w.x - (w.m.kursi[0] * T + 8), w.y - (w.m.kursi[1] * T + 13)) > 40; });
      if (kosong.length) {
        var w = pick(kosong), kk = w.m.kursi, mj = w.m.meja;
        oyen.q = [{ k: 'jalan', ke: [kk[0] + 1, kk[1]] }, { k: 'naik', ke: [mj[0] * T + 10, mj[1] * T + 9] }, { k: 'do', pose: 'jalan', dur: 2.5, geser: 1 }, { k: 'do', pose: 'duduk', dur: rnd(2, 4) }, { k: 'turun', ke: [(kk[0] + 1) * T + 8, kk[1] * T + 12] }];
      } else oyen.q = [{ k: 'do', pose: 'duduk', dur: 3 }];
    } else {
      var tx, ty, coba = 0;
      var lb = ruangById(Math.random() < 0.6 ? 'lobi' : 'santai'); do { tx = rint(lb.x0, lb.x1); ty = rint(lb.y0, lb.y1); coba++; } while ((!bisaLewat(tx, ty) || ruangDi(tx, ty) !== lb) && coba < 60);
      if (Math.random() < 0.35) { var ru = pick(RUANG); do { tx = rint(ru.x0, ru.x1); ty = rint(ru.y0, ru.y1); coba++; } while (!bisaLewat(tx, ty) && coba < 80); }
      oyen.q = [{ k: 'jalan', ke: [tx, ty] }, { k: 'do', pose: 'duduk', dur: rnd(1.5, 4) }];
    }
  }
  function perbaruiOyen(dt) {
    oyen.t += dt;
    if (!oyen.q.length) rencanaOyen();
    if (dunia.mangkukPenuh > 0 && !oyen.menujuMangkuk && !oyen.dipanggil) { oyen.naik = null; titikCahaya.aktif = false; oyen.q = []; rencanaOyen(); }
    var a = oyen.q[0];
    if (a && a.k === 'fn') { oyen.q.shift(); a.f(); return; }
    if (a && a.makan && Math.random() < 0.02) ikonMelayang('hati', oyen.x, oyen.y - 12, 0, 0, oyen.y);
    if (oyen.dipanggil && (!a || a.k !== 'jalan' && !a.dekat)) { oyen.naik = null; titikCahaya.aktif = false; oyen.q = []; rencanaOyen(); a = oyen.q[0]; }
    if (a.k === 'jalan') {
      if (!a.jalur) { a.jalur = cariJalur(Math.floor(oyen.x / T), Math.floor(oyen.y / T), a.ke[0], a.ke[1]); if (!a.jalur) { oyen.q.shift(); return; } }
      if (!a.jalur.length) { oyen.q.shift(); return; }
      var tuj = a.jalur[0], tx = tuj[0] * T + 8, ty = tuj[1] * T + 12, dx = tx - oyen.x, dy = ty - oyen.y, j = Math.hypot(dx, dy), v = 58 * dt;
      if (dx !== 0) oyen.kanan = dx > 0;
      if (j <= v) { oyen.x = tx; oyen.y = ty; a.jalur.shift(); } else { oyen.x += dx / j * v; oyen.y += dy / j * v; }
      oyen.pose = 'jalan'; oyen.f = Math.floor(oyen.t * 9) % 2; return;
    }
    if (a.k === 'naik' || a.k === 'turun') {
      if (!a.dari) { a.dari = [oyen.x, oyen.y]; a.t = 0; }
      a.t += dt / 0.35; var p = Math.min(1, a.t);
      oyen.x = a.dari[0] + (a.ke[0] - a.dari[0]) * p; oyen.y = a.dari[1] + (a.ke[1] - a.dari[1]) * p - Math.sin(p * Math.PI) * 6;
      oyen.naik = a.k === 'naik' ? true : null;
      if (p >= 1) { oyen.q.shift(); if (a.k === 'naik') oyen.naik = true; }
      oyen.pose = 'jalan'; return;
    }
    if (a.k === 'kejar') {
      if (a.t == null) { a.t = 0; titikCahaya.aktif = true; }
      a.t += dt; titikCahaya.t += dt;
      var kj = TITIK.kejar; titikCahaya.x = kj.x * T + (Math.sin(titikCahaya.t * 1.7) * 0.75 + Math.sin(titikCahaya.t * 3.1) * 0.25) * kj.rx * T;
      titikCahaya.y = kj.y * T + Math.sin(titikCahaya.t * 2.3) * kj.ry * T;
      var ddx = titikCahaya.x - oyen.x, ddy = titikCahaya.y + 4 - oyen.y, jj = Math.hypot(ddx, ddy);
      if (jj > 3) { var vv = Math.min(jj, 75 * dt); oyen.x += ddx / jj * vv; oyen.y += ddy / jj * vv; oyen.kanan = ddx > 0; oyen.pose = 'jalan'; oyen.f = Math.floor(oyen.t * 12) % 2; }
      else oyen.pose = 'duduk';
      if (a.t > a.dur) { titikCahaya.aktif = false; oyen.q.shift(); }
      return;
    }
    if (a.k === 'do') {
      if (a.t == null) a.t = 0;
      a.t += dt; oyen.pose = a.pose;
      if (a.geser) { oyen.x += (oyen.kanan ? 1 : -1) * 6 * dt; oyen.f = Math.floor(oyen.t * 6) % 2; }
      if (a.dekat) { oyen.dekatDengan = a.dekat; oyen.kanan = a.dekat.x > oyen.x; if (Math.random() < dt * 0.6) ikonMelayang('hati', oyen.x, oyen.y - 12, 0, 0, oyen.y); }
      if (a.pose === 'tidur' && Math.random() < dt * 0.5) teksMelayang('Z', oyen.x + 4, oyen.y - 10, K.cob, oyen.y);
      if (a.t >= a.dur) oyen.q.shift();
    }
  }

  /* ---------- efek: partikel, teks/ikon melayang, proyektil ---------- */
  var partikelList = [], melayang = [], proyektil = [];
  var dunia = { tumpukan: 0, kulkasBuka: 0, bolaLantai: null, ppT: 0 };
  function partikel(x, y, vx, vy, umur, warna, gravitasi, tanah) {
    if (hematGerak && Math.random() < 0.7) return;
    if (partikelList.length > 260) return;
    partikelList.push({ x: x, y: y, vx: vx, vy: vy, umur: umur, maks: umur, w: warna, g: gravitasi || 0, tanah: tanah != null ? tanah : y + 16 });
  }
  function teksMelayang(teks, x, y, warna, tanah) { melayang.push({ teks: teks, x: x, y: y, t: 0, maks: 1.6, w: warna, tanah: tanah != null ? tanah : y + 20 }); }
  function ikonMelayang(ikon, x, y, maks, jatuh, tanah) { melayang.push({ ikon: ikon, x: x, y: y, t: 0, maks: maks || 1.4, jatuh: jatuh || 0, tanah: tanah != null ? tanah : y + 20 }); }
  function ledakanBintang(x, y) {
    for (var i = 0; i < (hematGerak ? 6 : 24); i++) { var a = Math.random() * Math.PI * 2, v = rnd(20, 70); partikel(x, y, Math.cos(a) * v, Math.sin(a) * v - 20, rnd(0.6, 1.2), pick([K.mus, K.pale, K.wht, K.tom]), 40); }
    for (var j = 0; j < 4; j++) ikonMelayang('kilau', x + rnd(-14, 14), y + rnd(-10, 4), 1.2);
  }
  function lemparKertas(w, masuk, jatuh) {
    var tujuan = masuk ? [TEMPAT.tong[0] * T + 8, TEMPAT.tong[1] * T + 6] : [jatuh[0] * T + 8, jatuh[1] * T + 11];
    proyektil.push({ x0: w.x + 4, y0: w.y - 22, x1: tujuan[0], y1: tujuan[1], t: 0, dur: 0.75, masuk: masuk, jatuh: jatuh, tanah0: w.y, tanah1: masuk ? tujuan[1] + 8 : tujuan[1] });
  }
  function tambahCoretan(id) {
    var arr = papanCoret[id]; if (!arr) return;
    var b = SEMUA_BENDA.filter(function (p) { return p.id === id; })[0] || (id === 'grafik' ? { x: 25, y: 22, w: 3 } : null); if (!b) return;
    var x0 = b.x * T + 4, y0 = b.y * T - 8, lebar = b.w * T - 9, tinggi = 14;
    var px = x0 + rint(0, lebar - 6), py = y0 + rint(0, tinggi - 2);
    arr.push({ x0: px, y0: py, x1: px + rint(2, 6), y1: py + rint(-2, 2), w: pick([K.tom, K.cob, K.esp, K.mat]) });
    if (arr.length > 40) arr.splice(0, 12);
  }


  /* ---------- update dunia (dipakai 2D & 3D) ---------- */
  function perbaruiDunia(dt) {
    daftarPekerja.forEach(function (w) { perbaruiPekerja(w, dt); });
    perbaruiOyen(dt);
    if (dunia.kulkasBuka > 0) dunia.kulkasBuka -= dt;
    if (dunia.mangkukPenuh > 0 && !oyen.menujuMangkuk) dunia.mangkukPenuh -= dt;
    // uap mengepul: mesin kopi di pantry & mug di meja yang sedang dipakai
    dunia.uapT = (dunia.uapT || 0) + dt;
    if (dunia.uapT > 0.5) {
      dunia.uapT = 0; partikel(TITIK.mesinKopi[0] + rnd(-1, 1), TITIK.mesinKopi[1], rnd(-2, 2), -9, 1.3, K.wht, 0, TITIK.mesinKopi[1] + 10);
      daftarPekerja.forEach(function (w) { if (w.layarNyala && w.dudukDiKursi && w.m.meja && Math.random() < 0.5) partikel(w.m.meja[0] * T + 25 + rnd(-1, 1), w.m.meja[1] * T + 4, rnd(-2, 2), -8, 1.1, K.wht, 0, w.m.meja[1] * T + 12); });
    }
    pijar.t += dt; pijar.x = TITIK.pijar[0] + Math.sin(pijar.t * 0.7) * 10; pijar.y = TITIK.pijar[1] + Math.sin(pijar.t * 1.1) * 2;
    for (var i = partikelList.length - 1; i >= 0; i--) { var p = partikelList[i]; p.umur -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.umur <= 0) partikelList.splice(i, 1); }
    for (i = melayang.length - 1; i >= 0; i--) { melayang[i].t += dt; if (melayang[i].t > melayang[i].maks) melayang.splice(i, 1); }
    for (i = proyektil.length - 1; i >= 0; i--) {
      var pr = proyektil[i]; pr.t += dt;
      if (pr.t >= pr.dur) {
        proyektil.splice(i, 1);
        if (pr.masuk) { ikonMelayang('kilau', pr.x1, pr.y1 - 6, 0, 0, pr.y1 + 8); ikonMelayang('kilau', pr.x1 + 5, pr.y1 - 2, 0, 0, pr.y1 + 8); suara('tik'); }
        else dunia.bolaLantai = [pr.x1, pr.y1];
      }
    }
  }

  /* ---------- pilih sprite pekerja; ubahArah memetakan arah dunia -> arah layar (3D berputar) ---------- */
  var HANYA_BAWAH = ['minum', 'hp', 'baca', 'lompat', 'gemetar', 'pushup'], HANYA_ATAS = ['tulis', 'lempar', 'rapikan', 'tuang', 'main'];
  function spriteUntuk(w, ubahArah) {
    var pose = w.pose, arah = w.arah, f = w.f;
    if (pose === 'tidur' || pose === 'duduk' || pose === 'ketik' || pose === 'main') arah = 'up';
    if (/Depan|ngulet|goyang/.test(pose)) arah = 'down';
    if (pose === 'dudukSamping') arah = (w.arah === 'right') ? 'right' : 'left';
    if (HANYA_BAWAH.indexOf(pose) >= 0) arah = 'down';
    if (HANYA_ATAS.indexOf(pose) >= 0) arah = 'up';
    if ((pose === 'dayung' || pose === 'siram') && arah !== 'left' && arah !== 'right') arah = 'left';
    if (ubahArah) {
      var al = ubahArah(arah);
      if (al !== arah) {
        var duduk = /^(duduk|ketik|dudukDepan|ketikDepan|ngulet|goyang|dudukSamping)$/.test(pose);
        if (duduk) pose = al === 'up' ? (/ketik/.test(pose) ? 'ketik' : 'duduk') : al === 'down' ? (/ketik/.test(pose) ? 'ketikDepan' : 'dudukDepan') : 'dudukSamping';
        else if (HANYA_BAWAH.indexOf(pose) >= 0 || HANYA_ATAS.indexOf(pose) >= 0 || pose === 'dayung' || pose === 'siram') { if (pose !== 'pushup') pose = 'diri'; }
        arah = al;
      }
    }
    var simpanC = w.s.cangkir; if (w.s.cangkirSementara && pose === 'minum') w.s.cangkir = w.s.cangkirSementara;
    var sp = sprite(w.s, pose, arah, pose === 'jalan' || pose === 'bawa' ? f : (f % 2));
    w.s.cangkir = simpanC; w.s.cangkirSementara = null;
    return sp;
  }
