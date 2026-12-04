  /* =====================================================================
     DATA, API & MODE DEMO
     ===================================================================== */
  var st = {
    data: null, demo: false, online: false, pertama: true, statusLama: {}, laporanLihat: {}, suratBaru: 0, muat: false,
    tumpukanAwal: 0, terakhirOk: 0, laptopAktif: false
  };
  function konfig() { return { url: ambilLS('kantorai.url'), token: ambilLS('kantorai.token') }; }
  function api(action, data) {
    if (st.demo) return demoApi(action, data || {});
    var k = konfig();
    if (!k.url || !k.token) return Promise.reject(new Error('Koneksi belum diatur'));
    return fetch(k.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action: action, token: k.token }, data || {})) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Gagal'); return j; });
  }

  /* --- data contoh untuk Mode Demo --- */
  var demo = null, demoNo = 100;
  function isoLalu(menit) { return new Date(Date.now() - menit * 60000).toISOString(); }
  function buatDemo() {
    var tugas = [], langkah = [], laporan = [];
    function t(id, judul, status, progres, menit, divisi) { tugas.push({ id: id, dibuat: isoLalu(menit + 30), tugas: judul, divisi: divisi || 'AUTO', prioritas: 'Normal', deadline: '', status: status, progres: progres, diupdate: isoLalu(menit), hasil_akhir: '', gaya: '' }); }
    function l(idT, urut, div, status, menit, output, model) { langkah.push({ id: 'L' + (demoNo++), id_tugas: idT, urutan: urut, divisi: div, instruksi: 'Kerjakan bagian ' + NAMA[kodeDivisi(div)] + ' untuk tugas ini sesuai brief channel.', status: status, output: output || '', model: model || (status === 'Menunggu' ? '' : pick(['gemini:gemini-2.5-flash', 'groq:llama-3.3-70b', 'cerebras:qwen-3-32b', 'laptop:qwen3:8b'])), diupdate: isoLalu(menit) }); }
    t('D1', 'Video Shorts: kenapa kucing selalu jatuh dengan kaki duluan?', 'Dikerjakan', '3/7', 2);
    l('D1', 1, 'DIREKTUR', 'Selesai', 30, 'Rencana: RISET → DATA → WRITER → QC → VISUAL → ANIMASI → SUARA. Fokus ke righting reflex.');
    l('D1', 2, 'RISET', 'Selesai', 22, 'Temuan: video "kucing jatuh" ramai di Shorts. Hook terbaik: slow motion + pertanyaan. Sumber: https://www.youtube.com/results?search_query=cat+righting+reflex+slow+motion+compilation+science');
    l('D1', 3, 'DATA', 'Selesai', 12, '=== FAKTA DATA ===\n1. Fakta: kucing memutar badan di udara (righting reflex) | Sumber: jurnal biomekanika | Keyakinan: TINGGI\n2. Fakta: refleks muncul di umur 3-4 minggu | Keyakinan: SEDANG');
    l('D1', 4, 'WRITER', 'Dikerjakan', 2, '');
    l('D1', 5, 'QC', 'Menunggu', 2); l('D1', 6, 'ANIMASI', 'Menunggu', 2); l('D1', 7, 'SUARA', 'Menunggu', 2);
    t('D2', '[SERI:S1|1/3] Buat 1 video Shorts, episode 1 dari 3 seri "Misteri Lampu Kota"', 'Di Laptop', '5/6', 1);
    l('D2', 1, 'STORY', 'Selesai', 40, 'Episode 1: Lampu yang menyala sendiri. Hook: "Kenapa lampu ini nyala tiap jam 3 pagi?"');
    l('D2', 2, 'VISUAL', 'Selesai', 25, '=== PANDUAN VISUAL ===\nPalet: navy #1F2A48, oranye #FF7A2F. Objek: tiang lampu, kabut.');
    l('D2', 3, 'ANIMASI', 'Selesai', 15, 'Storyboard 8 adegan siap. Gaya: kartun.');
    l('D2', 4, 'SUARA', 'Di Laptop', 1, '');
    l('D2', 5, 'VIDEO', 'Menunggu Laptop', 1, '');
    t('D3', 'Paket upload: 5 fakta gunung berapi', 'Dikerjakan', '4/5', 5);
    l('D3', 1, 'PAKET', 'Dikerjakan', 5, '');
    l('D3', 2, 'TREN', 'Dikerjakan', 3, '');
    t('D4', 'Aset baru: kapal selam mini 2D', 'Menunggu Claude', '2/4', 4);
    l('D4', 1, 'REVISI', 'Menunggu Claude', 4, '');
    l('D4', 2, 'GABUNG', 'Menunggu Aset', 6, '');
    t('D5', 'Evaluasi performa video minggu lalu', 'Gagal', '1/2', 9);
    l('D5', 1, 'EVALUASI', 'Gagal', 9, 'Error: kuota habis di semua model (429). Coba lagi nanti atau tambah model cadangan.');
    t('D6', 'Rencana konten minggu depan', 'Dikerjakan', '1/2', 3);
    l('D6', 1, 'RENCANA', 'Dikerjakan', 3, '');
    l('D6', 2, 'AUDIT', 'Selesai', 80, 'Audit channel: retensi naik 12%. Thumbnail dengan wajah Raka lebih banyak diklik.');
    laporan.push({ waktu: isoLalu(12), id_tugas: 'D1', divisi: 'DATA', judul: 'Fakta kucing jatuh terverifikasi', isi: '5 fakta dengan sumber primer. Lihat langkah DATA.' });
    laporan.push({ waktu: isoLalu(22), id_tugas: 'D1', divisi: 'RISET', judul: 'Riset tren: kucing & fisika', isi: 'Topik kucing jatuh sedang naik di Shorts. Tiga ide terbaik terlampir.' });
    laporan.push({ waktu: isoLalu(45), id_tugas: '', divisi: 'TREN', judul: 'Laporan tren · 3 outlier', isi: 'Video sains pendek dengan hook pertanyaan tumbuh 3x lipat minggu ini. https://www.youtube.com/shorts/contoh-outlier-panjang-sekali-untuk-uji-patah-baris' });
    laporan.push({ waktu: isoLalu(70), id_tugas: '', divisi: 'RENCANA', judul: 'Usulan video · 3 ide (1 skor tinggi)', isi: 'Usulan baru ada di papan pengumuman.' });
    return {
      ok: true, tugas: tugas, langkah: langkah, laporan: laporan,
      usulan: [
        { id: 'U1', judul: 'Kenapa langit sore berwarna oranye?', hook: 'Langit nggak pernah "dicat" oranye. Terus dari mana warnanya?', alasan: 'Pertanyaan anak-anak yang sering dicari; visual kuat.', latar: 'langit', durasi: '40 detik', gaya: 'kartun', skor: { level: 'tinggi', total: 86, tren: 9, niche: 9, produksi: 8 } },
        { id: 'U2', judul: '3 hewan yang tidur sambil berdiri', hook: 'Ada hewan yang tidur berdiri... dan nggak jatuh!', alasan: 'Format daftar cepat, cocok Shorts.', latar: 'savana', durasi: '35 detik', gaya: 'kartun', skor: { level: 'sedang', total: 64, tren: 6, niche: 7, produksi: 6 } },
        { id: 'U3', judul: 'Sejarah sendok', hook: 'Sendok pertama bukan dari logam.', alasan: 'Unik tapi pencarian rendah.', latar: 'museum', durasi: '45 detik', gaya: 'atlas', skor: { level: 'rendah', total: 38, tren: 3, niche: 5, produksi: 6 } }
      ], usulanStatus: 'Diperbarui 20 menit lalu',
      seri: [
        { id: 'S1', judul: 'Misteri Lampu Kota', jenis: 'fiksi', bentuk: 'bersambung', ringkasan: 'Raka menyelidiki lampu jalan yang menyala sendiri.', alasanBentuk: 'Cliffhanger tiap episode.', status: 'produksi',
          episode: [{ judul: 'Lampu jam 3 pagi', hook: '', isi: '', penutup: '', idTugas: 'D2', statusTugas: 'Di Laptop' }, { judul: 'Kabel misterius', idTugas: '', statusTugas: '' }, { judul: 'Ternyata kunang-kunang', idTugas: '', statusTugas: '' }] },
        { id: 'S2', judul: 'Penemu yang dilupakan', jenis: 'nyata', bentuk: 'kompilasi', ringkasan: 'Tiga penemu yang jasanya jarang diceritakan.', alasanBentuk: 'Cerita lepas satu tema.', status: 'produksi',
          episode: [{ judul: 'Penemu kulkas', idTugas: 'X1', statusTugas: 'Selesai' }, { judul: 'Penemu wifi', idTugas: 'X2', statusTugas: 'Selesai' }, { judul: 'Penemu kalkulator', idTugas: 'X3', statusTugas: 'Selesai' }] },
        { id: 'S3', judul: 'Hewan penjaga hutan', jenis: 'nyata', bentuk: 'bersambung', ringkasan: 'Kisah nyata hewan yang membantu hutan tumbuh.', alasanBentuk: 'Satu tokoh, tiga babak.', status: 'baru',
          episode: [{ judul: 'Si penanam biji', idTugas: '', statusTugas: '' }, { judul: 'Hujan pertama', idTugas: '', statusTugas: '' }] }
      ], ceritaStatus: 'Diperbarui pagi ini'
    };
  }
  function demoDetak() {
    if (!demo) return;
    var now = new Date().toISOString(), L = demo.langkah;
    var kerja = L.filter(function (l) { return l.status === 'Dikerjakan' || l.status === 'Di Laptop'; });
    if (kerja.length) {
      var l = pick(kerja); l.status = 'Selesai'; l.diupdate = now;
      l.output = 'Hasil ' + NAMA[kodeDivisi(l.divisi)] + ' (demo): bagian ini sudah beres dan dikirim ke divisi berikutnya. Catatan panjang untuk uji patah baris: https://contoh.lentera.test/hasil/' + l.id + '/sangat-panjang-tanpa-spasi-supaya-teruji-di-panel';
      var tg = demo.tugas.filter(function (t) { return t.id === l.id_tugas; })[0];
      demo.laporan.unshift({ waktu: now, id_tugas: l.id_tugas, divisi: l.divisi, judul: NAMA[kodeDivisi(l.divisi)] + ' selesai: ' + bersih(tg ? tg.tugas : 'tugas').slice(0, 50), isi: l.output });
      var lanjut = L.filter(function (x) { return x.id_tugas === l.id_tugas && x.status === 'Menunggu'; }).sort(function (a, b) { return a.urutan - b.urutan; })[0];
      if (lanjut) { lanjut.status = /SUARA|VIDEO|GABUNG/.test(lanjut.divisi) ? 'Di Laptop' : 'Dikerjakan'; lanjut.diupdate = now; }
      if (tg) {
        var semua = L.filter(function (x) { return x.id_tugas === tg.id; }), beres = semua.filter(function (x) { return x.status === 'Selesai'; }).length;
        tg.progres = beres + '/' + semua.length; tg.diupdate = now; if (beres === semua.length) tg.status = 'Selesai';
      }
    }
    var antre = L.filter(function (l) { return l.status === 'Menunggu Laptop'; });
    if (antre.length && Math.random() < 0.5) { antre[0].status = 'Di Laptop'; antre[0].diupdate = now; }
    if (demo.tugas.filter(function (t) { return t.status !== 'Selesai' && t.status !== 'Gagal'; }).length < 4) tambahTugasDemo(pick(['Video Shorts: kenapa bulan kadang terlihat siang hari?', 'Video: 5 fakta gurita yang bikin kaget', 'Shorts: kenapa es mengapung di air?']), 'Normal');
  }
  function tambahTugasDemo(teks, prioritas) {
    var id = 'D' + (demoNo++), now = new Date().toISOString();
    demo.tugas.unshift({ id: id, dibuat: now, tugas: teks, divisi: 'AUTO', prioritas: prioritas || 'Normal', deadline: '', status: 'Dikerjakan', progres: '0/4', diupdate: now, hasil_akhir: '', gaya: '' });
    var urutan = ['DIREKTUR', pick(['RISET', 'DATA']), pick(['WRITER', 'STORY']), pick(['QC', 'VISUAL'])];
    urutan.forEach(function (d, i) { demo.langkah.push({ id: 'L' + (demoNo++), id_tugas: id, urutan: i + 1, divisi: d, instruksi: 'Kerjakan bagian ' + NAMA[d] + ' untuk tugas ini.', status: i === 0 ? 'Dikerjakan' : 'Menunggu', output: '', model: i === 0 ? 'gemini:gemini-2.5-flash' : '', diupdate: now }); });
    return id;
  }
  function demoApi(action, d) {
    return new Promise(function (ok, gagal) {
      setTimeout(function () {
        try {
          var now = new Date().toISOString();
          if (action === 'list') return ok(JSON.parse(JSON.stringify(demo)));
          if (action === 'tambah') return ok({ ok: true, id: tambahTugasDemo(d.tugas, d.prioritas) });
          if (action === 'ulang') {
            demo.tugas.forEach(function (t) { if (t.id === d.id) { t.status = 'Dikerjakan'; t.diupdate = now; } });
            demo.langkah.forEach(function (l) { if (l.id_tugas === d.id && l.status !== 'Selesai') { l.status = 'Dikerjakan'; l.diupdate = now; l.output = ''; } });
            return ok({ ok: true });
          }
          if (action === 'usulanJadikan' || action === 'usulanBuang') {
            var u = demo.usulan.filter(function (x) { return x.id === d.id; })[0]; if (!u) throw new Error('Usulan tidak ditemukan');
            demo.usulan = demo.usulan.filter(function (x) { return x.id !== d.id; });
            if (action === 'usulanJadikan') tambahTugasDemo('Video: ' + u.judul, u.skor.level === 'tinggi' ? 'Tinggi' : 'Normal');
            return ok({ ok: true });
          }
          var s = demo.seri.filter(function (x) { return x.id === d.id; })[0];
          if (!s) throw new Error('Seri tidak ditemukan');
          if (action === 'seriBuang') { demo.seri = demo.seri.filter(function (x) { return x.id !== d.id; }); return ok({ ok: true }); }
          if (action === 'seriBuat') {
            if (s.status !== 'baru') throw new Error('Seri ini sudah diproduksi');
            s.status = 'produksi'; s.episode.forEach(function (e, i) { e.idTugas = tambahTugasDemo('[SERI:' + s.id + '|' + (i + 1) + '/' + s.episode.length + '] Episode ' + (i + 1) + ': ' + e.judul, 'Normal'); e.statusTugas = 'Dikerjakan'; });
            return ok({ ok: true });
          }
          if (action === 'seriGabung') { s.status = 'digabung'; s.idGabung = tambahTugasDemo('Gabung seri "' + s.judul + '" jadi 1 video panjang.\n[GABUNG]{"judul":"' + s.judul + '"}', 'Normal'); return ok({ ok: true }); }
          throw new Error('Aksi tidak dikenal');
        } catch (e) { gagal(e); }
      }, 350);
    });
  }

  /* --- olah hasil polling --- */
  function langkahTerbaru(kode) {
    if (!st.data) return [];
    return (st.data.langkah || []).filter(function (l) { return kodeDivisi(l.divisi) === kode; })
      .sort(function (a, b) { return waktuMs(b.diupdate) - waktuMs(a.diupdate) || (Number(b.urutan) - Number(a.urutan)); });
  }
  function tugasById(id) { return ((st.data && st.data.tugas) || []).filter(function (t) { return String(t.id) === String(id); })[0] || null; }
  var AKTIF = ['Dikerjakan', 'Di Laptop', 'Menunggu Laptop', 'Menunggu Claude', 'Di Claude', 'Menunggu Aset'];
  function infoDivisi(kode) {
    var semua = langkahTerbaru(kode), aktif = null, i;
    for (i = 0; i < semua.length; i++) { var tg = tugasById(semua[i].id_tugas); if (AKTIF.indexOf(semua[i].status) >= 0 && (!tg || (tg.status !== 'Selesai' && tg.status !== 'Gagal' || semua[i].status === 'Dikerjakan'))) { aktif = semua[i]; break; } }
    var utama = aktif || semua[0] || null;
    return { utama: utama, aktif: aktif, semua: semua, tugas: utama ? tugasById(utama.id_tugas) : null };
  }
  function hitungInginan(kode) {
    var inf = infoDivisi(kode), l = inf.utama, tg = inf.tugas;
    if (!l) return { jenis: 'nganggur' };
    var tgAktif = !tg || (tg.status !== 'Selesai' && tg.status !== 'Gagal');
    switch (l.status) {
      case 'Dikerjakan': return { jenis: 'kerja' };
      case 'Menunggu': return tgAktif ? { jenis: 'tunggu' } : { jenis: 'nganggur' };
      case 'Menunggu Laptop': case 'Di Laptop': return { jenis: 'laptop' };
      case 'Menunggu Claude': case 'Di Claude': return { jenis: 'claude' };
      case 'Menunggu Aset': return { jenis: 'aset' };
      case 'Gagal': return (tg && tg.status === 'Gagal') ? { jenis: 'gagal' } : { jenis: 'nganggur' };
      case 'Selesai': return (Date.now() - waktuMs(l.diupdate) < 120000) ? { jenis: 'selesai' } : { jenis: 'nganggur' };
    }
    return { jenis: 'nganggur' };
  }
  function kunciLaporan(r) { return String(r.waktu) + '|' + String(r.judul) + '|' + String(r.divisi); }
  function hariIni(iso) { var d = new Date(waktuMs(iso)), n = new Date(); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate(); }

  function olahData(j) {
    var lama = st.statusLama, baruStatus = {}, antarPoll = {};
    st.data = j;
    (j.langkah || []).forEach(function (l) { baruStatus[l.id] = l.status; });
    if (!st.pertama) {
      (j.langkah || []).forEach(function (l) {
        if (l.status === 'Selesai' && lama[l.id] && lama[l.id] !== 'Selesai') {
          var w = pekerja[kodeDivisi(l.divisi)]; if (w && !antarPoll[w.kode]) { w.antar++; antarPoll[w.kode] = true; }
        }
      });
      (j.laporan || []).slice().reverse().forEach(function (r) {
        var k = kunciLaporan(r); if (st.laporanLihat[k]) return; st.laporanLihat[k] = true;
        var kode = kodeDivisi(r.divisi), w = pekerja[kode];
        st.suratBaru++; suara('ding');
        toast('📨 ' + (NAMA[kode] || r.divisi) + ' mengirim laporan: ' + bersih(r.judul), function () { terbangKePekerja(kode); });
        if (w && !antarPoll[kode]) { w.antar++; antarPoll[kode] = true; }
      });
    } else {
      (j.laporan || []).forEach(function (r) { st.laporanLihat[kunciLaporan(r)] = true; });
      st.tumpukanAwal = (j.laporan || []).filter(function (r) { return hariIni(r.waktu); }).length;
      dunia.tumpukan = st.tumpukanAwal;
    }
    st.statusLama = baruStatus; st.pertama = false;
    daftarPekerja.forEach(function (w) { w.inginan = hitungInginan(w.kode); });
    st.laptopAktif = (j.langkah || []).some(function (l) {
      var k = kodeDivisi(l.divisi); if (k !== 'SUARA' && k !== 'VIDEO' && k !== 'GABUNG') return false;
      return l.status === 'Di Laptop' || l.status === 'Dikerjakan' || (Date.now() - waktuMs(l.diupdate) < 300000);
    });
    perbaruiHUD();
    if (panelAktif) renderPanel(true);
  }

  var timerPoll = null;
  function muatData() {
    if (st.muat) return Promise.resolve();
    if (!st.demo) { var k = konfig(); if (!k.url || !k.token) { setKoneksi(false); return Promise.resolve(); } }
    st.muat = true;
    return api('list').then(function (j) { st.online = true; st.terakhirOk = Date.now(); setKoneksi(true); olahData(j); })
      .catch(function (e) { st.online = false; setKoneksi(false, e.message); if (st.pertama) toast('😵 Gagal memuat data: ' + e.message, null, true); })
      .then(function () { st.muat = false; });
  }
  function mulaiPolling() {
    clearInterval(timerPoll);
    timerPoll = setInterval(function () {
      if (document.hidden) return;
      if (st.demo) demoDetak();
      muatData();
    }, st.demo ? 15000 : 20000);
  }
  function masukDemo() {
    st.demo = true; demo = buatDemo(); st.pertama = true; st.statusLama = {}; st.laporanLihat = {}; st.suratBaru = 0;
    tutupModal('lapisAtur'); muatData().then(function () { toast('🎮 Mode Demo: data contoh berubah tiap ±15 detik.'); }); mulaiPolling();
  }


  /* mulai data: Mode Demo (?demo=1), koneksi tersimpan, atau tampilkan pengaturan */
  function mulaiData() {
    var k = konfig(), paksaDemo = /[?&]demo=1/.test(location.search);
    if (paksaDemo) masukDemo();
    else if (k.url && k.token) { setKoneksi(false); muatData(); mulaiPolling(); }
    else { setKoneksi(false); bukaAtur(); }
  }
