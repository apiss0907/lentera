  /* =====================================================================
     SUARA CHIPTUNE (Web Audio)
     ===================================================================== */
  var modeSuara = ambilLS('kantorpixel.suara'); modeSuara = modeSuara === '' ? (layarSentuh ? 0 : 1) : Number(modeSuara) || 0;
  var actx = null, musikTimer = null, musikLangkah = 0, musikWaktu = 0;
  function siapkanAudio() {
    if (modeSuara === 0 || actx) { if (actx && actx.state === 'suspended') actx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    actx = new AC(); if (modeSuara === 2) mulaiMusik();
  }
  function nada(frek, mulai, durasi, tipe, vol) {
    if (!actx) return;
    var o = actx.createOscillator(), gn = actx.createGain(); o.type = tipe || 'square'; o.frequency.value = frek;
    gn.gain.setValueAtTime(0, mulai); gn.gain.linearRampToValueAtTime(vol || 0.05, mulai + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, mulai + durasi);
    o.connect(gn); gn.connect(actx.destination); o.start(mulai); o.stop(mulai + durasi + 0.02);
  }
  function suara(jenis) {
    if (modeSuara === 0 || !actx || document.hidden) return;
    var t = actx.currentTime;
    if (jenis === 'blip') nada(880, t, 0.06, 'square', 0.03);
    else if (jenis === 'tik') nada(1320, t, 0.05, 'triangle', 0.05);
    else if (jenis === 'ding') { nada(988, t, 0.12, 'square', 0.04); nada(1319, t + 0.1, 0.25, 'square', 0.04); }
    else if (jenis === 'jingle') [523, 659, 784, 1047].forEach(function (f, i) { nada(f, t + i * 0.09, 0.18, 'square', 0.04); });
    else if (jenis === 'error') { nada(220, t, 0.15, 'square', 0.05); nada(165, t + 0.13, 0.25, 'square', 0.05); }
  }
  var MELODI = [523, 0, 659, 784, 659, 0, 587, 523, 440, 0, 523, 587, 659, 0, 523, 0, 587, 0, 698, 880, 698, 0, 659, 587, 523, 0, 494, 523, 587, 0, 0, 0];
  var BASS = [131, 131, 165, 165, 110, 110, 131, 131, 147, 147, 175, 175, 131, 131, 98, 98];
  function mulaiMusik() {
    if (!actx || musikTimer) return;
    musikWaktu = actx.currentTime + 0.1;
    musikTimer = setInterval(function () {
      if (!actx) return;
      while (musikWaktu < actx.currentTime + 0.4) {
        var m = MELODI[musikLangkah % MELODI.length]; if (m) nada(m, musikWaktu, 0.16, 'square', 0.018);
        if (musikLangkah % 2 === 0) nada(BASS[(musikLangkah / 2) % BASS.length], musikWaktu, 0.3, 'triangle', 0.035);
        musikWaktu += 0.18; musikLangkah++;
      }
    }, 120);
  }
  function hentikanMusik() { clearInterval(musikTimer); musikTimer = null; }
  function tampilSuara() { $('bSuara').textContent = ['🔇', '🔊', '🎵'][modeSuara]; $('bSuara').setAttribute('aria-label', ['Suara mati', 'Efek suara nyala', 'Efek suara + musik nyala'][modeSuara]); }
  $('bSuara').addEventListener('click', function () {
    modeSuara = (modeSuara + 1) % 3; simpanLS('kantorpixel.suara', String(modeSuara)); tampilSuara();
    if (modeSuara === 0) { hentikanMusik(); if (actx) actx.suspend(); return; }
    siapkanAudio(); if (actx && actx.state === 'suspended') actx.resume();
    if (modeSuara === 2) mulaiMusik(); else hentikanMusik();
    suara('blip'); toast(modeSuara === 1 ? '🔊 Efek suara nyala' : '🎵 Efek suara + musik latar nyala');
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) hentikanMusik(); else if (modeSuara === 2 && actx) mulaiMusik(); });

