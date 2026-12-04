  /* =====================================================================
     SPRITE PEKERJA (digambar lewat kode, di-cache)
     ===================================================================== */
  var SPR_W = 20, SPR_H = 24; // kaki di (10, 23)

  function gambarKepala(g, s, arah, ox, oy, o) {
    var x = 6 + ox, y = 5 + oy, sk = s.kulit, skD = gelap(s.kulit);
    R(g, x, y, 8, 8, sk);
    if (arah !== 'up') {
      R(g, x + 7, y + 1, 1, 7, skD); R(g, x, y + 7, 8, 1, skD);
      if (arah === 'down') {
        if (o.mata === 'tutup') { P(g, x + 2, y + 5, K.esp); P(g, x + 5, y + 5, K.esp); }
        else if (o.mata === 'bawah') { P(g, x + 2, y + 5, K.esp); P(g, x + 5, y + 5, K.esp); P(g, x + 2, y + 6, K.esp); P(g, x + 5, y + 6, K.esp); }
        else { R(g, x + 2, y + 4, 1, 2, K.esp); R(g, x + 5, y + 4, 1, 2, K.esp); }
        if (o.mulut) R(g, x + 3, y + 6, 2, 2, K.esp);
        if (s.pipi) { P(g, x + 1, y + 6, K.pink); P(g, x + 6, y + 6, K.pink); }
      } else {
        if (o.mata === 'tutup' || o.mata === 'bawah') P(g, x + 1, y + 5, K.esp); else R(g, x + 1, y + 4, 1, 2, K.esp);
        P(g, x - 1, y + 5, sk); // hidung
      }
    }
    gambarRambut(g, s, arah, x, y);
    gambarAksesKepala(g, s, arah, x, y, o);
  }

  function gambarRambut(g, s, arah, x, y) {
    var c = s.rambut, st = s.gaya;
    if (st === 'botak') { R(g, x, y, 8, 1, c); return; }
    if (arah === 'up') {
      R(g, x, y, 8, 7, c);
      if (st === 'panjang') R(g, x, y + 7, 8, 4, c);
      if (st === 'bob') R(g, x, y + 7, 8, 1, c);
      if (st === 'cepol') R(g, x + 2, y - 3, 4, 3, c);
      if (st === 'jabrik') { P(g, x, y - 1, c); P(g, x + 2, y - 2, c); P(g, x + 2, y - 1, c); P(g, x + 4, y - 1, c); P(g, x + 5, y - 2, c); P(g, x + 7, y - 1, c); }
      return;
    }
    if (arah === 'down') {
      R(g, x, y, 8, 2, c); R(g, x, y + 2, 1, 3, c); R(g, x + 7, y + 2, 1, 3, c);
      if (st === 'pendek') { R(g, x + 1, y + 2, 3, 1, c); R(g, x + 5, y + 2, 2, 1, c); }
      else if (st === 'panjang') { R(g, x + 1, y + 2, 6, 1, c); R(g, x - 1, y + 2, 1, 8, c); R(g, x + 8, y + 2, 1, 8, c); R(g, x, y + 5, 1, 4, c); R(g, x + 7, y + 5, 1, 4, c); }
      else if (st === 'bob') { R(g, x + 1, y + 2, 6, 1, c); R(g, x, y + 5, 1, 3, c); R(g, x + 7, y + 5, 1, 3, c); }
      else if (st === 'cepol') { R(g, x + 2, y - 3, 4, 3, c); R(g, x + 1, y + 2, 2, 1, c); R(g, x + 5, y + 2, 2, 1, c); }
      else if (st === 'jabrik') { R(g, x + 1, y + 2, 6, 1, c); P(g, x + 3, y + 3, c); P(g, x, y - 1, c); P(g, x + 2, y - 2, c); P(g, x + 2, y - 1, c); P(g, x + 4, y - 1, c); P(g, x + 5, y - 2, c); P(g, x + 7, y - 1, c); P(g, x + 6, y - 1, c); }
      return;
    }
    // left: belakang kepala di sisi kanan
    R(g, x, y, 8, 2, c); R(g, x + 4, y + 2, 4, 4, c); P(g, x + 3, y + 2, c); R(g, x + 7, y + 6, 1, 1, c);
    if (st === 'panjang') R(g, x + 5, y + 6, 3, 5, c);
    if (st === 'bob') R(g, x + 5, y + 6, 3, 2, c);
    if (st === 'cepol') R(g, x + 5, y - 3, 3, 3, c);
    if (st === 'jabrik') { P(g, x + 1, y - 1, c); P(g, x + 3, y - 2, c); P(g, x + 3, y - 1, c); P(g, x + 5, y - 1, c); P(g, x + 6, y - 2, c); P(g, x + 7, y - 1, c); }
  }

  function gambarAksesKepala(g, s, arah, x, y, o) {
    var a = s.aks || {};
    if ((a.kacamata) && arah !== 'up') {
      if (arah === 'down') { R(g, x + 1, y + 4, 3, 1, K.cobD); R(g, x + 4, y + 4, 3, 1, K.cobD); P(g, x + 2, y + 5, K.sky); P(g, x + 5, y + 5, K.sky); }
      else { R(g, x, y + 4, 3, 1, K.cobD); P(g, x + 1, y + 5, K.sky); }
    }
    if (a.headphone || o.headphone) {
      R(g, x, y - 1, 8, 1, K.esp);
      if (arah === 'down' || arah === 'up') { R(g, x - 1, y + 3, 2, 3, K.tom); R(g, x + 7, y + 3, 2, 3, K.tom); }
      else R(g, x + 4, y + 3, 2, 3, K.tom);
    }
    if (a.baret) { R(g, x, y - 2, 7, 3, K.tom); R(g, x - 1, y - 1, 2, 1, K.tom); P(g, x + 3, y - 3, K.tomD); R(g, x, y, 7, 1, K.tomD); }
    if (a.topi) {
      var tc = a.topi; R(g, x, y - 1, 8, 3, tc); R(g, x, y + 1, 8, 1, gelap(tc));
      if (arah === 'down' && !a.topiBalik) R(g, x - 1, y + 2, 10, 1, gelap(tc));
      if (arah === 'left') R(g, x - 3, y + 1, 4, 1, gelap(tc));
      if (arah === 'up' && a.topiBalik) R(g, x - 1, y + 2, 10, 1, gelap(tc));
    }
  }

  function gambarBadan(g, s, arah, oy, lengan, f) {
    var sh = s.baju, shD = gelap(s.baju), sk = s.kulit;
    if (arah === 'left') {
      R(g, 7, 13 + oy, 6, 6, sh); R(g, 12, 13 + oy, 1, 6, shD);
      if (s.hoodie) R(g, 11, 11 + oy, 3, 3, sh);
    } else {
      R(g, 6, 13 + oy, 8, 6, sh); R(g, 13, 13 + oy, 1, 6, shD);
      if (arah === 'down') {
        if (s.aks && s.aks.dasi) R(g, 9, 13 + oy, 2, 5, s.aks.dasi);
        if (s.aks && s.aks.syal) { R(g, 6, 13 + oy, 8, 1, s.aks.syal); R(g, 8, 14 + oy, 2, 2, s.aks.syal); }
        if (s.hoodie) { R(g, 8, 14 + oy, 1, 2, K.milk); R(g, 11, 14 + oy, 1, 2, K.milk); R(g, 8, 17 + oy, 4, 1, shD); }
      } else if (arah === 'up' && s.hoodie) { R(g, 7, 12 + oy, 6, 2, sh); R(g, 7, 13 + oy, 6, 1, shD); }
    }
    gambarLengan(g, s, arah, oy, lengan, f, sh, shD, sk);
  }

  function gambarLengan(g, s, arah, oy, m, f, sh, shD, sk) {
    var y = 13 + oy;
    if (arah === 'left') {
      switch (m) {
        case 'ayun1': R(g, 8, y, 2, 5, shD); R(g, 8, y + 5, 2, 1, sk); break;
        case 'ayun2': R(g, 10, y, 2, 5, shD); R(g, 10, y + 5, 2, 1, sk); break;
        case 'depan': R(g, 6, y + 1, 4, 2, shD); R(g, 5, y + 1, 1, 2, sk); break;
        case 'bawa': R(g, 6, y + 1, 4, 2, shD); R(g, 3, y, 4, 4, K.milk); R(g, 4, y + 1, 2, 1, K.gryL); R(g, 4, y + 3, 2, 1, K.gryL); break;
        case 'dayung': R(g, 6, y + 1, 4, 2, shD); P(g, 5, y + 1, sk); R(g, 2, y - 2 + (f ? 2 : 0), 3, 3, K.tom); P(g, 4, y + 1, K.wd); break;
        case 'siram': R(g, 6, y + 1, 4, 2, shD); P(g, 5, y + 1, sk); R(g, 1, y + 1, 4, 3, K.cob); R(g, 2, y + 1, 2, 1, K.sky);
          R(g, -1 + 1, y + (f ? 2 : 0), 2, 1, K.cob); break;
        default: R(g, 9, y, 2, 5, shD); R(g, 9, y + 5, 2, 1, sk);
      }
      return;
    }
    function kiri(yy, h) { R(g, 5, yy, 1, h, sh); P(g, 5, yy + h, sk); }
    function kanan(yy, h) { R(g, 14, yy, 1, h, sh); P(g, 14, yy + h, sk); }
    switch (m) {
      case 'ayun1': kiri(y + 1, 5); kanan(y, 4); break;
      case 'ayun2': kiri(y, 4); kanan(y + 1, 5); break;
      case 'ketik': R(g, 5, y - 2, 1, 4, sh); R(g, 14, y - 2, 1, 4, sh); P(g, 5, y - 3 + (f ? 1 : 0), sk); P(g, 14, y - 2 - (f ? 1 : 0), sk); break;
      case 'atas': R(g, 5, y - 7, 1, 7, sh); R(g, 14, y - 7, 1, 7, sh); P(g, 5, y - 8, sk); P(g, 14, y - 8, sk); break;
      case 'setengah': R(g, 5, y - 4, 1, 4, sh); R(g, 14, y - 4, 1, 4, sh); P(g, 5, y - 5, sk); P(g, 14, y - 5, sk); break;
      case 'minum': kiri(y, 5); R(g, 14, y, 1, 3, sh); R(g, 13, y - 2, 2, 2, sk); R(g, 10, y - 3, 3, 3, s.cangkir || K.milk); P(g, 13, y - 2, s.cangkir || K.milk); break;
      case 'minumBawah': kiri(y, 5); kanan(y, 4); R(g, 14, y + 3, 2, 2, s.cangkir || K.milk); break;
      case 'hp': R(g, 5, y, 1, 3, sh); R(g, 14, y, 1, 3, sh); R(g, 6, y + 3, 2, 1, sk); R(g, 12, y + 3, 2, 1, sk); R(g, 8, y + 2, 4, 3, K.navy); P(g, 9, y + 3, f ? K.sky : K.mus); P(g, 10, y + 3, K.sky); break;
      case 'buku': R(g, 5, y, 1, 3, sh); R(g, 14, y, 1, 3, sh); R(g, 6, y + 2, 8, 4, K.cob); R(g, 7, y + 2, 6, 3, K.milk); R(g, f ? 9 : 10, y + 2, 1, 3, K.gry); break;
      case 'tulis': kiri(y, 5); if (f) { R(g, 14, y - 4, 1, 4, sh); P(g, 14, y - 5, sk); P(g, 14, y - 6, K.tom); } else { R(g, 14, y - 6, 1, 6, sh); P(g, 14, y - 7, sk); P(g, 14, y - 8, K.tom); } break;
      case 'bawa': R(g, 5, y, 1, 3, sh); R(g, 14, y, 1, 3, sh); R(g, 6, y + 1, 8, 4, K.milk); R(g, 7, y + 2, 6, 1, K.gryL); R(g, 7, y + 4, 4, 1, K.gryL); break;
      case 'bawaAtas': R(g, 5, y - 2, 1, 4, sh); R(g, 14, y - 2, 1, 4, sh); R(g, 6, y - 4, 8, 3, K.milk); break;
      case 'elus': R(g, 5, y, 1, 6, sh); R(g, 14, y, 1, 6, sh); P(g, 5 + (f ? 1 : 0), y + 6, sk); P(g, 14 - (f ? 1 : 0), y + 6, sk); break;
      case 'lempar': kiri(y, 5); if (!f) { R(g, 14, y - 6, 1, 6, sh); P(g, 14, y - 7, sk); P(g, 14, y - 8, K.milk); } else { R(g, 14, y - 3, 1, 3, sh); P(g, 14, y - 4, sk); } break;
      case 'ketikBawah': R(g, 5, y, 1, 5, sh); R(g, 14, y, 1, 5, sh); P(g, 6, y + 5 + (f ? 0 : -1), sk); P(g, 13, y + 5 + (f ? -1 : 0), sk); break;
      default: kiri(y, 5); kanan(y, 5);
    }
  }

  function gambarKaki(g, s, arah, m) {
    var pa = s.celana, sp = K.wd;
    if (m === 'none') return;
    if (m === 'kursiDepan') { R(g, 4, 19, 12, 3, K.wm); R(g, 4, 19, 12, 1, K.wl); P(g, 5, 22, K.wd); P(g, 14, 22, K.wd); return; }
    if (m === 'duduk') { R(g, 5, 21, 10, 1, K.wl); R(g, 7, 21, 2, 1, pa); R(g, 11, 21, 2, 1, pa); R(g, 7, 22, 2, 1, sp); R(g, 11, 22, 2, 1, sp); return; }
    if (m === 'jongkok') { R(g, 6, 21, 3, 1, pa); R(g, 11, 21, 3, 1, pa); R(g, 5, 22, 3, 1, sp); R(g, 12, 22, 3, 1, sp); return; }
    if (m === 'dudukSamping') { R(g, 6, 20, 8, 2, K.wm); R(g, 5, 19, 6, 2, pa); R(g, 4, 21, 2, 1, sp); P(g, 7, 22, K.wd); P(g, 12, 22, K.wd); return; }
    if (arah === 'left') {
      if (m === 'jalan1') { R(g, 7, 19, 2, 3, pa); R(g, 6, 22, 3, 1, sp); R(g, 11, 19, 2, 2, pa); R(g, 11, 21, 2, 1, sp); }
      else if (m === 'jalan2') { R(g, 8, 19, 2, 2, pa); R(g, 7, 21, 3, 1, sp); R(g, 10, 19, 2, 3, pa); R(g, 10, 22, 3, 1, sp); }
      else { R(g, 8, 19, 4, 3, pa); R(g, 7, 22, 3, 1, sp); R(g, 10, 22, 2, 1, sp); }
      return;
    }
    if (m === 'jalan1') { R(g, 7, 19, 2, 2, pa); R(g, 7, 21, 2, 1, sp); R(g, 11, 19, 2, 3, pa); R(g, 11, 22, 2, 1, sp); }
    else if (m === 'jalan2') { R(g, 7, 19, 2, 3, pa); R(g, 7, 22, 2, 1, sp); R(g, 11, 19, 2, 2, pa); R(g, 11, 21, 2, 1, sp); }
    else { R(g, 7, 19, 2, 3, pa); R(g, 11, 19, 2, 3, pa); R(g, 7, 22, 2, 1, sp); R(g, 11, 22, 2, 1, sp); }
  }

  /* pose -> cara menggambar. Setiap pose: kaki, offset badan, lengan, opsi kepala. */
  function bangunSprite(s, pose, arah, f) {
    var c = kanvas(SPR_W, SPR_H), g = c.getContext('2d');
    var oy = 0, ox = 0, kaki = 'diri', lengan = 'samping', o = {}, kursiBelakang = false;
    switch (pose) {
      case 'jalan': kaki = (f === 1 ? 'jalan1' : f === 3 ? 'jalan2' : 'diri'); lengan = (f === 1 ? 'ayun1' : f === 3 ? 'ayun2' : 'samping'); break;
      case 'bawa': kaki = (f === 1 ? 'jalan1' : f === 3 ? 'jalan2' : 'diri'); lengan = arah === 'up' ? 'bawaAtas' : 'bawa'; break;
      case 'duduk': // menghadap atas di meja, sandaran kursi di depan
        oy = 2; kaki = 'none'; lengan = 'ketik'; break;
      case 'ketik': oy = 2; kaki = 'none'; lengan = 'ketik'; break;
      case 'tidur': oy = 5; kaki = 'none'; lengan = 'samping'; break;
      case 'dudukDepan': oy = 2; kaki = 'duduk'; lengan = 'samping'; kursiBelakang = true; break;
      case 'ketikDepan': oy = 2; kaki = 'duduk'; lengan = 'ketikBawah'; kursiBelakang = true; break;
      case 'ngulet': oy = 2; kaki = 'duduk'; lengan = f ? 'setengah' : 'atas'; kursiBelakang = true; o.mata = 'tutup'; o.mulut = !f; break;
      case 'goyang': oy = 2; kaki = 'duduk'; lengan = 'samping'; kursiBelakang = true; ox = f ? 1 : -1; o.headphone = true; o.mata = 'tutup'; break;
      case 'dudukSamping': oy = 1; kaki = 'dudukSamping'; lengan = 'samping'; break;
      case 'minum': lengan = f ? 'minumBawah' : 'minum'; o.mata = f ? null : 'tutup'; break;
      case 'tuang': lengan = 'ketik'; f = f || 0; break;
      case 'hp': lengan = 'hp'; o.mata = 'bawah'; break;
      case 'baca': lengan = 'buku'; o.mata = 'bawah'; break;
      case 'tulis': lengan = 'tulis'; break;
      case 'siram': lengan = 'siram'; break;
      case 'elus': oy = 3; kaki = 'jongkok'; lengan = 'elus'; break;
      case 'lompat': lengan = f ? 'samping' : 'atas'; break;
      case 'ngobrol': oy = f ? 1 : 0; ox = 0; o.mulut = !!f; break;
      case 'lempar': lengan = 'lempar'; break;
      case 'dayung': lengan = 'dayung'; break;
      case 'rapikan': lengan = 'ketik'; break;
      case 'main': oy = 4; kaki = 'none'; lengan = 'ketik'; break;
      case 'gemetar': o.mata = 'bawah'; break;
      default: break;
    }
    if (pose === 'pushup') return beriGaris(bangunPushup(s, f));
    if (kursiBelakang) { R(g, 4, 8, 12, 10, K.wm); R(g, 4, 8, 12, 1, K.wl); R(g, 5, 9, 1, 8, K.wl); }
    gambarKaki(g, s, arah, kaki);
    if (pose === 'tidur') {
      // badan membungkuk ke meja, kepala di atas lengan
      R(g, 6, 15, 8, 5, s.baju); R(g, 13, 15, 1, 5, gelap(s.baju)); R(g, 4, 13, 12, 2, s.baju); R(g, 4, 13, 2, 2, s.kulit); R(g, 14, 13, 2, 2, s.kulit);
      gambarKepala(g, s, 'up', 0, 4, o);
      R(g, 4, 19, 12, 3, K.wm); R(g, 4, 19, 12, 1, K.wl);
      return beriGaris(c);
    }
    gambarBadan(g, s, arah, oy, lengan, f);
    gambarKepala(g, s, arah, ox, oy, o);
    if (pose === 'duduk' || pose === 'ketik') { R(g, 4, 19, 12, 3, K.wm); R(g, 4, 19, 12, 1, K.wl); P(g, 5, 22, K.wd); P(g, 14, 22, K.wd); }
    if (pose === 'tuang' || pose === 'rapikan') { /* tangan di depan, tetap berdiri */ }
    return beriGaris(c);
  }
  function bangunPushup(s, f) {
    var c = kanvas(SPR_W, SPR_H), g = c.getContext('2d'), y = f ? 2 : 0;
    R(g, 7, 15 + y, 9, 3, s.baju); R(g, 15, 16 + y, 4, 2, s.celana); P(g, 19, 17 + y, K.wd);
    R(g, 1, 12 + y, 6, 6, s.kulit); R(g, 1, 12 + y, 6, 2, s.rambut); R(g, 5, 12 + y, 2, 4, s.rambut); P(g, 2, 15 + y, K.esp);
    R(g, 7, 18 + y, 2, 5 - y, s.baju); P(g, 7, 22, s.kulit);
    return c;
  }

  var cacheSprite = {};
  function sprite(s, pose, arah, f) {
    var kunci = s.id + '|' + pose + '|' + arah + '|' + f + '|' + (s.cangkir || 0);
    var c = cacheSprite[kunci];
    if (c) return c;
    if (arah === 'right') c = cermin(sprite(s, pose, 'left', f));
    else c = bangunSprite(s, pose, arah, f);
    cacheSprite[kunci] = c; return c;
  }

  /* potret 32x32 untuk panel */
  function gambarPotret(cv, s) {
    var g = cv.getContext('2d'); g.clearRect(0, 0, 32, 32); g.imageSmoothingEnabled = false;
    var t = kanvas(32, 32), h = t.getContext('2d');
    if (s.pijar) { gambarPijarBesar(h); g.drawImage(beriGaris(t), 0, 0); return; }
    var sk = s.kulit, skD = gelap(sk), c = s.rambut, st = s.gaya;
    R(h, 3, 26, 26, 6, s.baju); R(h, 3, 26, 26, 1, gelap(s.baju)); R(h, 13, 22, 6, 5, sk);
    if (s.hoodie) { R(h, 11, 26, 2, 4, K.milk); R(h, 19, 26, 2, 4, K.milk); R(h, 6, 22, 4, 5, s.baju); R(h, 22, 22, 4, 5, s.baju); }
    if (s.aks && s.aks.dasi) R(h, 15, 26, 3, 6, s.aks.dasi);
    if (s.aks && s.aks.syal) R(h, 9, 25, 14, 3, s.aks.syal);
    R(h, 8, 7, 16, 17, sk); R(h, 22, 8, 2, 15, skD); R(h, 9, 23, 13, 1, skD);
    // rambut
    if (st !== 'botak') {
      R(h, 7, 4, 18, 5, c); R(h, 7, 9, 2, 6, c); R(h, 23, 9, 2, 6, c);
      if (st === 'pendek') { R(h, 9, 9, 6, 2, c); R(h, 17, 9, 4, 1, c); }
      if (st === 'panjang') { R(h, 9, 9, 14, 2, c); R(h, 5, 9, 3, 20, c); R(h, 24, 9, 3, 20, c); }
      if (st === 'bob') { R(h, 9, 9, 14, 3, c); R(h, 6, 12, 3, 9, c); R(h, 23, 12, 3, 9, c); }
      if (st === 'cepol') { R(h, 11, 0, 10, 5, c); R(h, 9, 9, 5, 2, c); R(h, 18, 9, 5, 2, c); }
      if (st === 'jabrik') { R(h, 9, 9, 14, 2, c); for (var i = 0; i < 5; i++) { R(h, 7 + i * 4, 1, 2, 3, c); R(h, 8 + i * 4, 0, 1, 1, c); } R(h, 12, 11, 2, 2, c); }
    } else R(h, 8, 6, 16, 2, c);
    // mata, pipi, mulut
    R(h, 11, 14, 2, 4, K.esp); R(h, 19, 14, 2, 4, K.esp); P(h, 11, 14, K.wht); P(h, 19, 14, K.wht);
    R(h, 9, 19, 3, 1, K.pink); R(h, 20, 19, 3, 1, K.pink); R(h, 14, 20, 4, 1, K.moc); P(h, 13, 19, K.moc); P(h, 18, 19, K.moc);
    var a = s.aks || {};
    if (a.kacamata) { R(h, 9, 13, 6, 1, K.cobD); R(h, 17, 13, 6, 1, K.cobD); R(h, 9, 13, 1, 5, K.cobD); R(h, 14, 13, 1, 5, K.cobD); R(h, 17, 13, 1, 5, K.cobD); R(h, 22, 13, 1, 5, K.cobD); R(h, 9, 18, 6, 1, K.cobD); R(h, 17, 18, 6, 1, K.cobD); R(h, 15, 14, 2, 1, K.cobD); }
    if (a.headphone) { R(h, 7, 2, 18, 2, K.esp); R(h, 4, 11, 4, 7, K.tom); R(h, 24, 11, 4, 7, K.tom); }
    if (a.baret) { R(h, 6, 1, 18, 6, K.tom); R(h, 4, 4, 4, 2, K.tom); R(h, 14, 0, 2, 1, K.tomD); R(h, 6, 6, 18, 1, K.tomD); }
    if (a.topi) { R(h, 7, 1, 18, 6, a.topi); R(h, 7, 6, 18, 1, gelap(a.topi)); if (!a.topiBalik) R(h, 5, 7, 22, 2, gelap(a.topi)); }
    g.drawImage(beriGaris(t), 0, 0);
  }

  /* Pijar: maskot bulat oranye berbaling-baling */
  var cachePijar = [];
  function spritePijar(f) {
    if (cachePijar[f]) return cachePijar[f];
    var c = kanvas(14, 16), g = c.getContext('2d');
    R(g, 3, 6, 8, 8, K.ora); R(g, 2, 7, 10, 6, K.ora); R(g, 4, 5, 6, 10, K.ora); R(g, 9, 8, 2, 5, K.tomD); R(g, 5, 14, 5, 1, K.tomD);
    P(g, 4, 7, K.pale); P(g, 5, 6, K.pale);
    R(g, 5, 9, 1, 2, K.esp); R(g, 8, 9, 1, 2, K.esp); P(g, 4, 12, K.pink); P(g, 9, 12, K.pink); R(g, 6, 12, 2, 1, K.esp);
    R(g, 7, 2, 1, 3, K.wd);
    if (f === 0) R(g, 2, 1, 11, 1, K.mus); else if (f === 1) R(g, 5, 1, 5, 1, K.mus); else { R(g, 3, 0, 3, 1, K.mus); R(g, 9, 2, 3, 1, K.mus); }
    cachePijar[f] = beriGaris(c); return cachePijar[f];
  }
  function gambarPijarBesar(h) {
    R(h, 8, 10, 16, 18, K.ora); R(h, 6, 13, 20, 12, K.ora); R(h, 10, 8, 12, 22, K.ora); R(h, 20, 14, 4, 10, K.tomD);
    R(h, 10, 11, 3, 2, K.pale); R(h, 12, 16, 2, 4, K.esp); R(h, 19, 16, 2, 4, K.esp); R(h, 10, 22, 3, 1, K.pink); R(h, 20, 22, 3, 1, K.pink); R(h, 14, 23, 4, 1, K.esp);
    R(h, 15, 3, 2, 5, K.wd); R(h, 6, 2, 20, 2, K.mus);
  }

  /* Oyen: kucing oranye */
  var cacheOyen = {};
  function spriteOyen(pose, f, kanan) {
    var k = pose + f + (kanan ? 'R' : 'L');
    if (cacheOyen[k]) return cacheOyen[k];
    var c = kanvas(18, 12), g = c.getContext('2d'), O = K.ora, D = K.tomD;
    if (pose === 'tidur') {
      R(g, 4, 5, 10, 5, O); R(g, 3, 6, 12, 3, O); R(g, 5, 5, 2, 1, D); R(g, 9, 5, 2, 1, D); R(g, 12, 6, 1, 3, D);
      R(g, 3, 9, 8, 1, O); P(g, 2, 8, O); R(g, 3, 4, 4, 2, O); P(g, 3, 3, O); P(g, 6, 3, O); P(g, 4, 6, K.esp); P(g, 6, 6, K.esp); P(g, 5, 7, K.pink);
    } else if (pose === 'regang') {
      R(g, 6, 3, 8, 4, O); R(g, 2, 5, 5, 4, O); P(g, 2, 4, O); P(g, 5, 4, O); P(g, 3, 6, K.esp); P(g, 4, 7, K.pink);
      R(g, 7, 3, 1, 4, D); R(g, 10, 3, 1, 4, D); R(g, 2, 9, 2, 2, O); R(g, 5, 9, 2, 2, O); R(g, 12, 7, 2, 4, O); R(g, 14, 1, 1, 3, O); R(g, 15, 0, 1, 2, O);
    } else if (pose === 'duduk') {
      R(g, 6, 4, 6, 7, O); R(g, 5, 1, 6, 5, O); P(g, 5, 0, O); P(g, 10, 0, O); P(g, 7, 3, K.esp); P(g, 9, 3, K.esp); P(g, 8, 4, K.pink);
      R(g, 7, 6, 1, 4, D); R(g, 10, 6, 1, 4, D); R(g, 12, 8, 3, 2, O); R(g, 14, 6, 1, 3, O); R(g, 6, 10, 2, 1, K.milk); R(g, 10, 10, 2, 1, K.milk);
    } else {
      var kk = f % 2;
      R(g, 5, 4, 9, 4, O); R(g, 1, 2, 5, 5, O); P(g, 1, 1, O); P(g, 4, 1, O); P(g, 2, 4, K.esp); P(g, 1, 5, K.pink);
      R(g, 7, 4, 1, 4, D); R(g, 10, 4, 1, 4, D); R(g, 14, 2, 1, 3, O); R(g, 15, 1, 1, 2, O); R(g, 13, 4, 1, 1, O);
      R(g, 5 + kk, 8, 1, 2, O); R(g, 8 - kk, 8, 1, 2, O); R(g, 11 + kk, 8, 1, 2, O); R(g, 13 - kk, 8, 1, 2, O);
    }
    var hasil = beriGaris(c); if (kanan) hasil = cermin(hasil);
    cacheOyen[k] = hasil; return hasil;
  }

