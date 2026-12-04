  /* =====================================================================
     UI: HUD, toast, panel, modal
     ===================================================================== */
  function perbaruiHUD() {
    var d = new Date(); $('hudJam').textContent = '🕒 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var aktif = st.data ? (st.data.tugas || []).filter(function (t) { return t.status !== 'Selesai' && t.status !== 'Gagal'; }).length : 0;
    $('hudAktif').textContent = '⚙ ' + aktif + ' aktif';
    $('hudSuratN').textContent = st.suratBaru;
  }
  function setKoneksi(ok, pesanErr) {
    var t = $('titik'); t.className = 'titik' + (st.demo ? ' demo' : ok ? ' ok' : '');
    $('hudKoneksiTeks').textContent = st.demo ? 'DEMO' : ok ? 'online' : 'offline';
    $('hudKoneksi').title = pesanErr || '';
  }
  function toast(teks, onKlik, buruk) {
    var el = document.createElement('div'); el.className = 'toast' + (buruk ? ' bad' : ''); el.textContent = teks;
    el.setAttribute('role', 'status');
    el.addEventListener('click', function () { if (onKlik) onKlik(); el.remove(); });
    var wadah = $('toasts'); wadah.appendChild(el);
    while (wadah.children.length > 3) wadah.firstChild.remove();
    setTimeout(function () { el.remove(); }, onKlik ? 9000 : 5000);
  }

  /* --- konfirmasi Ya/Tidak --- */
  var tanyaJawab = null;
  function tanya(teks) {
    return new Promise(function (ok) {
      $('teksTanya').textContent = teks; bukaModal('lapisTanya'); tanyaJawab = ok; setTimeout(function () { $('bTidak').focus(); }, 30);
    });
  }
  $('bYa').addEventListener('click', function () { tutupModal('lapisTanya'); suara('blip'); if (tanyaJawab) tanyaJawab(true); tanyaJawab = null; });
  $('bTidak').addEventListener('click', function () { tutupModal('lapisTanya'); if (tanyaJawab) tanyaJawab(false); tanyaJawab = null; });
  function bukaModal(id) { $(id).classList.add('buka'); }
  function tutupModal(id) { $(id).classList.remove('buka'); }

  /* --- aksi yang mengubah data: selalu konfirmasi --- */
  function jalankanAksi(teksTanya, action, data, posisiEfek) {
    return tanya(teksTanya).then(function (ya) {
      if (!ya) return false;
      return api(action, data).then(function () {
        suara('jingle'); var p = posisiEfek || pusatPandang(); ledakanBintang(p.x, p.y);
        toast('✨ Berhasil! Data dimuat ulang…'); return muatData().then(function () { return true; });
      }).catch(function (e) { suara('error'); toast('😵 Waduh, gagal: ' + e.message + '. Coba lagi sebentar lagi ya.', null, true); return false; });
    });
  }

  /* --- panel info --- */
  var panelAktif = null, halamanOutput = 0;
  function bukaPanel(p) { panelAktif = p; halamanOutput = 0; $('panel').classList.add('buka'); document.body.classList.add('panel-buka'); renderPanel(false); suara('blip'); }
  function tutupPanel() { panelAktif = null; saatPanelTutup(); $('panel').classList.remove('buka'); document.body.classList.remove('panel-buka'); }
  $('panelTutup').addEventListener('click', tutupPanel);

  function badge(status) { var s = status || 'Nganggur'; return '<span class="badge b-' + esc(s.replace(/\s+/g, '-')) + '">' + esc(s) + '</span>'; }
  function halamanTeks(teks) {
    var s = String(teks || ''), hal = [], i = 0, ukuran = 900;
    while (i < s.length) { var j = Math.min(s.length, i + ukuran); if (j < s.length) { var sp = s.lastIndexOf('\n', j); if (sp <= i + 200) sp = s.lastIndexOf(' ', j); if (sp > i + 200) j = sp + 1; } hal.push(s.slice(i, j)); i = j; }
    return hal.length ? hal : [''];
  }
  function renderPanel(segarkan) {
    if (!panelAktif) return;
    var isi = $('panelIsi'), gulir = isi.scrollTop, gulirDalam = isi.querySelector('.gulir') ? isi.querySelector('.gulir').scrollTop : 0;
    if (panelAktif.jenis === 'pekerja') renderPanelPekerja(panelAktif.kode);
    else if (panelAktif.jenis === 'direktur') renderPanelDirektur();
    else if (panelAktif.jenis === 'papan') renderPanelPapan();
    if (segarkan) { isi.scrollTop = gulir; var g2 = isi.querySelector('.gulir'); if (g2) g2.scrollTop = gulirDalam; } else isi.scrollTop = 0;
  }
  function renderPanelPekerja(kode) {
    var w = pekerja[kode], inf = infoDivisi(kode), l = inf.utama, tg = inf.tugas, ing = w.inginan.jenis;
    gambarPotret($('potret'), w.s);
    $('panelNama').textContent = w.nama;
    var statusTampil = l && ing !== 'nganggur' ? l.status : 'Nganggur';
    $('panelSub').innerHTML = badge(statusTampil) + ' <span class="meta">' + (l ? 'sejak ' + esc(lalu(l.diupdate)) : 'belum ada riwayat') + '</span>';
    var h = '';
    h += '<h3>Sedang mengerjakan</h3>';
    if (l && ing !== 'nganggur') {
      h += '<div class="kotak"><b>' + esc(bersih(tg ? tg.tugas : '(tugas #' + l.id_tugas + ')')) + '</b>';
      if (l.instruksi) h += '<div class="teks" style="margin-top:6px">' + linkify(bersih(l.instruksi)) + '</div>';
      h += '<div class="meta" style="margin-top:6px">🧠 Model: ' + esc(l.model || '-') + '</div></div>';
    } else {
      var akt = w.akt && AKT[w.akt] ? AKT[w.akt].label : 'Lagi santai';
      h += '<div class="kotak">' + esc(akt) + ' — belum ada tugas</div>';
    }
    var denganOutput = inf.semua.filter(function (x) { return String(x.output || '').trim(); })[0];
    h += '<h3>Hasil terakhir</h3>';
    if (denganOutput) {
      var hal = halamanTeks(denganOutput.output), n = hal.length; halamanOutput = clamp(halamanOutput, 0, n - 1);
      h += '<div class="kotak gulir"><div class="teks">' + linkify(hal[halamanOutput]) + '</div></div>';
      h += '<div class="halaman"><span class="meta">' + esc(bersih(tugasById(denganOutput.id_tugas) ? tugasById(denganOutput.id_tugas).tugas : '').slice(0, 40)) + ' · ' + esc(lalu(denganOutput.diupdate)) + '</span>';
      if (n > 1) h += '<button class="pb kecil" data-hal="-1" ' + (halamanOutput === 0 ? 'disabled' : '') + ' aria-label="Halaman sebelumnya">◀</button><span>' + (halamanOutput + 1) + '/' + n + '</span><button class="pb kecil" data-hal="1" ' + (halamanOutput === n - 1 ? 'disabled' : '') + ' aria-label="Halaman berikutnya">▶</button>';
      h += '</div>';
    } else h += '<div class="kotak meta">Belum ada hasil.</div>';
    h += '<h3>Riwayat singkat</h3>';
    var riw = inf.semua.slice(0, 5);
    if (riw.length) riw.forEach(function (x) { var t2 = tugasById(x.id_tugas); h += '<div class="baris"><div class="kiri">' + esc(bersih(t2 ? t2.tugas : '#' + x.id_tugas).slice(0, 70)) + '<div class="meta">' + esc(lalu(x.diupdate)) + '</div></div>' + badge(x.status) + '</div>'; });
    else h += '<div class="meta">Belum ada riwayat.</div>';
    if (tg && tg.status === 'Gagal') h += '<div class="aksi"><button class="pb bahaya" id="bUlang">🔁 Ulangi tugas</button></div>';
    $('panelIsi').innerHTML = h;
    Array.prototype.forEach.call($('panelIsi').querySelectorAll('[data-hal]'), function (b) { b.addEventListener('click', function () { halamanOutput += Number(b.getAttribute('data-hal')); renderPanel(true); suara('blip'); }); });
    if ($('bUlang')) $('bUlang').addEventListener('click', function () { jalankanAksi('Ulangi tugas "' + bersih(tg.tugas).slice(0, 60) + '"? Langkah yang gagal akan dijalankan lagi.', 'ulang', { id: tg.id }, { x: w.x, y: w.y - 20 }); });
  }
  function renderPanelDirektur() {
    var w = pekerja.DIREKTUR; gambarPotret($('potret'), w.s);
    $('panelNama').textContent = 'Raka · Direktur';
    var tugas = (st.data && st.data.tugas) || [], lap = ((st.data && st.data.laporan) || []).slice().sort(function (a, b) { return waktuMs(b.waktu) - waktuMs(a.waktu); });
    $('panelSub').innerHTML = '<span class="meta">📥 ' + dunia.tumpukan + ' kertas laporan di meja hari ini</span>';
    var hit = { kerja: 0, antre: 0, selesai: 0, gagal: 0 };
    tugas.forEach(function (t) {
      if (t.status === 'Selesai') hit.selesai++; else if (t.status === 'Gagal') hit.gagal++;
      else if (/Laptop|Claude|Aset/.test(t.status)) hit.antre++; else hit.kerja++;
    });
    var h = '<h3>Rekap tugas</h3><div class="angka"><div><b>' + hit.kerja + '</b>Dikerjakan</div><div><b>' + hit.antre + '</b>Antre laptop/Claude</div><div><b>' + hit.selesai + '</b>Selesai</div><div><b>' + hit.gagal + '</b>Gagal</div></div>';
    h += '<h3>Tugas aktif</h3>';
    var aktif = tugas.filter(function (t) { return t.status !== 'Selesai' && t.status !== 'Gagal'; });
    if (!aktif.length) h += '<div class="meta">Tidak ada tugas aktif. Kantor lagi santai ☕</div>';
    aktif.forEach(function (t) {
      var m = String(t.progres || '').match(/(\d+)\s*\/\s*(\d+)/), persen = m ? Math.round(Number(m[1]) / Math.max(1, Number(m[2])) * 100) : null;
      h += '<div class="baris" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><div class="kiri">' + esc(bersih(t.tugas).slice(0, 90)) + '</div>' + badge(t.status) + '</div>' +
        '<div class="meta">Progres: ' + esc(t.progres || '-') + ' · ' + esc(lalu(t.diupdate)) + '</div>' + (persen != null ? '<div class="bar"><i style="width:' + persen + '%"></i></div>' : '') + '</div>';
    });
    h += '<h3>5 laporan terbaru</h3>';
    if (!lap.length) h += '<div class="meta">Belum ada laporan.</div>';
    lap.slice(0, 5).forEach(function (r) {
      h += '<details class="item"><summary>' + esc(bersih(r.judul)) + ' <span class="meta">· ' + esc(NAMA[kodeDivisi(r.divisi)] || r.divisi) + ' · ' + esc(lalu(r.waktu)) + '</span></summary><div class="dalam teks">' + linkify(r.isi) + '</div></details>';
    });
    $('panelIsi').innerHTML = h;
  }
  function renderPanelPapan() {
    gambarPotret($('potret'), { pijar: true });
    $('panelNama').textContent = 'Papan pengumuman';
    $('panelSub').innerHTML = '<span class="meta">Dijaga Pijar ✦ usulan video &amp; ide cerita</span>';
    var us = (st.data && st.data.usulan) || [], seri = (st.data && st.data.seri) || [];
    var h = '<h3>Usulan video</h3>';
    if (st.data && st.data.usulanStatus) h += '<div class="meta">' + esc(st.data.usulanStatus) + '</div>';
    if (!us.length) h += '<div class="meta">Belum ada usulan baru.</div>';
    us.forEach(function (u) {
      var lv = (u.skor && u.skor.level) || 'rendah', em = lv === 'tinggi' ? '🟢' : lv === 'sedang' ? '🟡' : '⚪';
      h += '<details class="item"><summary>' + em + ' ' + esc(u.judul) + ' <span class="meta">· ' + esc(lv) + (u.skor && u.skor.total != null ? ' ' + esc(u.skor.total) : '') + '</span></summary><div class="dalam">' +
        '<div><b>Hook:</b> ' + linkify(u.hook || '-') + '</div><div style="margin-top:4px"><b>Alasan:</b> ' + linkify(u.alasan || '-') + '</div>' +
        '<div class="meta" style="margin-top:4px">' + esc([u.durasi, u.gaya, u.latar].filter(Boolean).join(' · ')) + '</div>' +
        '<div class="aksi"><button class="pb utama kecil" data-us="jadi" data-id="' + esc(u.id) + '">Jadikan tugas</button><button class="pb kecil" data-us="buang" data-id="' + esc(u.id) + '">Buang</button></div></div></details>';
    });
    h += '<h3>Ide cerita</h3>';
    if (st.data && st.data.ceritaStatus) h += '<div class="meta">' + esc(st.data.ceritaStatus) + '</div>';
    if (!seri.length) h += '<div class="meta">Belum ada ide cerita.</div>';
    seri.forEach(function (s) {
      var eps = s.episode || [], semuaSelesai = eps.length && eps.every(function (e) { return e.statusTugas === 'Selesai'; });
      h += '<details class="item"><summary>' + (s.jenis === 'fiksi' ? '🧚 Fiksi' : '📜 Kisah nyata') + ' · ' + (s.bentuk === 'kompilasi' ? 'Kompilasi' : 'Bersambung') + ' · ' + esc(s.judul) + ' <span class="meta">(' + esc(s.status) + ')</span></summary><div class="dalam">' +
        '<div>' + linkify(s.ringkasan || '') + '</div>';
      eps.forEach(function (e, i) { h += '<div class="baris"><div class="kiri">' + (i + 1) + '. ' + esc(e.judul) + '</div>' + (e.statusTugas ? badge(e.statusTugas) : '<span class="meta">belum dibuat</span>') + '</div>'; });
      if (s.statusGabung) h += '<div class="meta">Gabungan: ' + esc(s.statusGabung) + '</div>';
      h += '<div class="aksi">';
      if (s.status === 'baru') h += '<button class="pb utama kecil" data-seri="buat" data-id="' + esc(s.id) + '">Buat episode</button>';
      if (semuaSelesai && s.status !== 'digabung') h += '<button class="pb utama kecil" data-seri="gabung" data-id="' + esc(s.id) + '">Gabung jadi video panjang</button>';
      if (s.status !== 'digabung') h += '<button class="pb kecil" data-seri="buang" data-id="' + esc(s.id) + '">Buang</button>';
      h += '</div></div></details>';
    });
    $('panelIsi').innerHTML = h;
    var posPapan = { x: (TITIK.papan.x0 + TITIK.papan.x1) / 2 * T, y: (TITIK.papan.y0 + 1.5) * T };
    Array.prototype.forEach.call($('panelIsi').querySelectorAll('[data-us]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), u = us.filter(function (x) { return String(x.id) === id; })[0] || {}, jadi = b.getAttribute('data-us') === 'jadi';
        jalankanAksi(jadi ? 'Jadikan usulan "' + u.judul + '" sebagai tugas baru?' : 'Buang usulan "' + u.judul + '"?', jadi ? 'usulanJadikan' : 'usulanBuang', { id: id }, posPapan);
      });
    });
    Array.prototype.forEach.call($('panelIsi').querySelectorAll('[data-seri]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), s = seri.filter(function (x) { return String(x.id) === id; })[0] || {}, jenis = b.getAttribute('data-seri');
        var teks = jenis === 'buat' ? 'Buat semua episode seri "' + s.judul + '" sebagai tugas?' : jenis === 'gabung' ? 'Gabung semua episode "' + s.judul + '" jadi 1 video panjang?' : 'Buang ide cerita "' + s.judul + '"?';
        jalankanAksi(teks, jenis === 'buat' ? 'seriBuat' : jenis === 'gabung' ? 'seriGabung' : 'seriBuang', { id: id }, posPapan);
      });
    });
  }

  /* --- tombol & modal --- */
  function bangunTombolRuang() {
    var wadah = $('ruangan');
    URUT_TOMBOL.forEach(function (id) {
      var r = RUANG.filter(function (x) { return x.id === id; })[0], b = document.createElement('button');
      b.className = 'pb'; b.textContent = r.tombol; b.addEventListener('click', function () { suara('blip'); terbangKeRuang(id); }); wadah.appendChild(b);
    });
  }
  $('hudSurat').addEventListener('click', function () { st.suratBaru = 0; perbaruiHUD(); bukaPanel({ jenis: 'direktur' }); terbangKePekerja('DIREKTUR'); });
  $('bAtur').addEventListener('click', function () { bukaAtur(); });
  function bukaAtur() {
    var k = konfig(); $('iUrl').value = k.url; $('iToken').value = k.token;
    $('infoAtur').textContent = st.demo ? 'Sekarang: Mode Demo (data contoh).' : k.url ? 'Sekarang: tersambung ke Web App tersimpan.' : 'Belum ada koneksi. Coba Mode Demo dulu kalau mau lihat-lihat.';
    bukaModal('lapisAtur'); setTimeout(function () { $('iUrl').focus(); }, 30);
  }
  $('bTutupAtur').addEventListener('click', function () { tutupModal('lapisAtur'); });
  $('bDemo').addEventListener('click', function () { suara('blip'); masukDemo(); });
  $('bSimpanAtur').addEventListener('click', function () {
    var url = $('iUrl').value.trim(), token = $('iToken').value.trim();
    if (!/^https:\/\//.test(url) || !token) { toast('URL harus diawali https:// dan token wajib diisi.', null, true); return; }
    simpanLS('kantorai.url', url); simpanLS('kantorai.token', token);
    st.demo = false; demo = null; st.pertama = true; st.statusLama = {}; st.laporanLihat = {}; st.suratBaru = 0;
    tutupModal('lapisAtur'); setKoneksi(false); toast('🔌 Menyambungkan…');
    muatData().then(function () { if (st.online) toast('✅ Tersambung ke kantor!'); }); mulaiPolling();
  });
  $('bTugas').addEventListener('click', function () { suara('blip'); $('iTugas').value = ''; bukaModal('lapisTugas'); setTimeout(function () { $('iTugas').focus(); }, 30); });
  $('bBatalTugas').addEventListener('click', function () { tutupModal('lapisTugas'); });
  $('bKirimTugas').addEventListener('click', function () {
    var teks = $('iTugas').value.trim(), pr = $('iPrioritas').value;
    if (!teks) { toast('Tulis dulu tugasnya ya.', null, true); return; }
    if (!st.demo && !konfig().url) { toast('Atur koneksi dulu (⚙️) atau pakai Mode Demo.', null, true); return; }
    tutupModal('lapisTugas');
    jalankanAksi('Kirim tugas ini ke Direktur? (prioritas ' + pr + ')', 'tambah', { tugas: teks, divisi: 'AUTO', prioritas: pr, deadline: '', gaya: '' }, { x: pekerja.DIREKTUR.x, y: pekerja.DIREKTUR.y - 20 })
      .then(function (ok) { if (!ok) { bukaModal('lapisTugas'); $('iTugas').value = teks; } });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if ($('lapisTanya').classList.contains('buka')) { $('bTidak').click(); return; }
    if ($('lapisTugas').classList.contains('buka')) { tutupModal('lapisTugas'); return; }
    if ($('lapisAtur').classList.contains('buka')) { tutupModal('lapisAtur'); return; }
    if (panelAktif) tutupPanel();
  });

