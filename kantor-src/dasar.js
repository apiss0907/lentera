  /* =====================================================================
     UTIL
     ===================================================================== */
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function linkify(s) {
    return esc(s).replace(/https?:\/\/[^\s<>"']+/g, function (u) {
      var bersihU = u.replace(/[).,;:!?]+$/, ''), sisa = u.slice(bersihU.length);
      return '<a href="' + bersihU + '" target="_blank" rel="noopener noreferrer">' + bersihU + '</a>' + sisa;
    });
  }
  function bersih(t) {
    return String(t == null ? '' : t).replace(/\[SERI:[^\]]*\]\s*/g, '').replace(/\[GABUNG\]\s*\{[\s\S]*$/, '').trim();
  }
  function waktuMs(iso) { var t = Date.parse(iso); return isNaN(t) ? 0 : t; }
  function lalu(iso) {
    var t = waktuMs(iso); if (!t) return '-';
    var d = Math.max(0, (Date.now() - t) / 1000);
    if (d < 45) return 'baru saja';
    if (d < 3600) return Math.round(d / 60) + ' menit lalu';
    if (d < 86400) return Math.round(d / 3600) + ' jam lalu';
    return Math.round(d / 86400) + ' hari lalu';
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rint(a, b) { return Math.floor(rnd(a, b + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function kanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var hematGerak = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layarSentuh = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  function simpanLS(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ambilLS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  // variabel uji: ?jam=23 memaksa jam (untuk menguji siang/malam); null = jam asli
  var JAM_UJI = (function () { var m = /[?&]jam=(\d{1,2})/.exec(location.search); return m ? Number(m[1]) % 24 : null; })();

  /* =====================================================================
     PALET (31 warna + transparan) & FONT PIXEL 3x5
     ===================================================================== */
  var PAL = ['', '#2B1E16', '#4A3426', '#6B5444', '#8C6A4E', '#B08A63', '#D9C7A3', '#F1E4C8', '#FAF3E3', '#FF5A36', '#C23A22',
    '#FFC23D', '#D98E1F', '#2F5BFF', '#1F3A9E', '#8FB0FF', '#8CC26B', '#4E8A3A', '#F2C9A0', '#C98E62', '#8A5A3C', '#1F2A48',
    '#3E4C78', '#FF7A2F', '#FFE08A', '#9B6BFF', '#5A3FB0', '#E8E0D0', '#9C9488', '#5C5650', '#FFFFFF', '#E05A8A'];
  var K = { esp: 1, wd: 2, moc: 3, wm: 4, wl: 5, oat: 6, foam: 7, milk: 8, tom: 9, tomD: 10, mus: 11, musD: 12, cob: 13, cobD: 14,
    sky: 15, mat: 16, matD: 17, sk1: 18, sk2: 19, sk3: 20, navy: 21, navyM: 22, ora: 23, pale: 24, pur: 25, purD: 26, gryL: 27,
    gry: 28, gryD: 29, wht: 30, pink: 31 };
  var GELAP = {}; // warna -> versi lebih gelap (untuk shading)
  [[K.tom, K.tomD], [K.mus, K.musD], [K.cob, K.cobD], [K.mat, K.matD], [K.ora, K.tomD], [K.milk, K.oat], [K.wht, K.gryL],
    [K.gryL, K.gry], [K.gry, K.gryD], [K.navyM, K.navy], [K.navy, K.esp], [K.pur, K.purD], [K.pink, K.tomD], [K.foam, K.oat],
    [K.oat, K.wl], [K.moc, K.wd], [K.wl, K.wm], [K.wm, K.wd], [K.sk1, K.sk2], [K.sk2, K.sk3], [K.sk3, K.wd], [K.sky, K.cob],
    [K.pale, K.mus], [K.gryD, K.esp], [K.tomD, K.wd], [K.matD, K.gryD], [K.musD, K.wm], [K.cobD, K.navy], [K.purD, K.navy],
    [K.wd, K.esp], [K.esp, K.esp]].forEach(function (p) { GELAP[p[0]] = p[1]; });
  function gelap(c) { return GELAP[c] || c; }

  function R(g, x, y, w, h, c) { if (!c) return; g.fillStyle = PAL[c]; g.fillRect(x, y, w, h); }
  function P(g, x, y, c) { R(g, x, y, 1, 1, c); }

  var FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
    '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111',
    '9': '111101111001110', "'": '010010000000000', '.': '000000000000010', '-': '000000111000000', '!': '010010010000010',
    '?': '110001010000010', '/': '001001010100100', '&': '010101010101011', ':': '000010000010000', '+': '000010111010000',
    ' ': '000000000000000', '>': '100010001010100', '<': '001010100010001', '_': '000000000000111', ',': '000000000010100', '#': '101111101111101', '=': '000111000111000', '*': '000101010101000', '%': '101001010100101', '(': '010100100100010', ')': '010001001001010'
  };
  function lebarTeks(s, sk) { return Math.max(0, String(s).length * 4 - 1) * (sk || 1); }
  function tulis(g, s, x, y, c, sk) {
    sk = sk || 1; s = String(s).toUpperCase(); g.fillStyle = PAL[c];
    for (var i = 0; i < s.length; i++) {
      var f = FONT[s[i]] || FONT['?'];
      for (var k = 0; k < 15; k++) if (f[k] === '1') g.fillRect(x + (i * 4 + (k % 3)) * sk, y + Math.floor(k / 3) * sk, sk, sk);
    }
  }

  /* outline otomatis: piksel transparan yang menempel ke piksel isi jadi espresso */
  function beriGaris(c, warna) {
    var g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), a = d.data, isi = new Uint8Array(w * h);
    for (var i = 0; i < w * h; i++) isi[i] = a[i * 4 + 3] > 0 ? 1 : 0;
    var hex = PAL[warna || K.esp], r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var j = y * w + x; if (isi[j]) continue;
      if ((x > 0 && isi[j - 1]) || (x < w - 1 && isi[j + 1]) || (y > 0 && isi[j - w]) || (y < h - 1 && isi[j + w])) {
        a[j * 4] = r; a[j * 4 + 1] = gg; a[j * 4 + 2] = b; a[j * 4 + 3] = 255;
      }
    }
    g.putImageData(d, 0, 0); return c;
  }
  function cermin(c) { var d = kanvas(c.width, c.height), g = d.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return d; }

  /* ikon kecil dari peta karakter */
  var IKON_WARNA = { '1': K.esp, a: K.mus, b: K.milk, r: K.tom, p: K.pink, c: K.cob, s: K.sky, w: K.wht, n: K.navy, g: K.mat, o: K.ora, u: K.pur, m: K.moc };
  function ikonDari(rows, garis) {
    var c = kanvas(rows[0].length + 2, rows.length + 2), g = c.getContext('2d');
    rows.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (IKON_WARNA[row[x]]) P(g, x + 1, y + 1, IKON_WARNA[row[x]]); });
    return garis === false ? c : beriGaris(c);
  }
  var IKON = {
    seruK: ikonDari(['aa', 'aa', 'aa', 'aa', '..', 'aa']),
    seruM: ikonDari(['rr', 'rr', 'rr', 'rr', '..', 'rr']),
    jam: ikonDari(['bbbbb', 'baaab', '.bab.', '..a..', '.b.b.', 'baaab', 'bbbbb']),
    tanya: ikonDari(['aaaaaaa', 'aa111aa', 'aaaaa1a', 'aaa11aa', 'aaaaaaa', 'aaa1aaa', 'aaaaaaa']),
    hati: ikonDari(['.p.p.', 'ppppp', 'ppppp', '.ppp.', '..p..']),
    not: ikonDari(['...1.', '...11', '...1.', '.111.', '1111.', '.11..'], false),
    kilau: ikonDari(['..a..', '..a..', 'aawaa', '..a..', '..a..'], false),
    senyum: ikonDari(['.aaa.', 'a1a1a', 'aaaaa', 'a111a', '.aaa.']),
    keringat: ikonDari(['.s', 'ss', 'ss'], false),
    ungu: ikonDari(['uuuuuuu', 'u1uuuuu', 'uu1uuuu', 'u1uu11u', 'uuuuuuu'])
  };

