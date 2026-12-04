/* Build kantor-pixel.html (2D) & kantor-3d.html (3D) dari sumber bersama di kantor-src/.
   Jalankan dari folder lentera:   node kantor-src/build.js
   Hasilnya dua file HTML mandiri (tanpa CDN, jalan dari file://). */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SRC = __dirname;
const ROOT = path.join(SRC, '..');
const baca = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

const MODUL_BERSAMA = ['dasar.js', 'sprite.js', 'dunia.js', 'gambar.js', 'lingkungan.js', 'pekerja.js', 'data.js', 'ui.js', 'suara.js'];

function bungkus(modul) {
  return '<script>\n(function () {\n  \'use strict\';\n' + modul.map((m) => '/* ---- ' + m + ' ---- */\n' + baca(m)).join('\n') + '})();\n</script>';
}

function halaman(opsi) {
  const css = baca('kantor.css');
  let ui = baca('ui.html')
    .replace('{{TOMBOL_VERSI}}', opsi.tombolVersi)
    .replace('{{TOMBOL_PUTAR}}', opsi.tombolPutar || '')
    .replace('{{ATUR_TAMBAHAN}}', opsi.aturTambahan || '');
  return [
    '<!DOCTYPE html>',
    '<html lang="id">',
    '<head>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">',
    '<meta name="theme-color" content="#1F2A48">',
    '<title>' + opsi.judul + '</title>',
    '<!-- Dibangun dari kantor-src/ oleh kantor-src/build.js. Jangan edit file ini langsung; edit sumbernya lalu build ulang. -->',
    '<style>',
    css + '</style>',
    '</head>',
    '<body>',
    ui + (opsi.htmlTambahan || '') + (opsi.skripLuar || '') + bungkus(MODUL_BERSAMA.concat(opsi.modul)),
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

/* ---------- Three.js: bundel IIFE minify, hanya kelas yang dipakai ---------- */
function bundelThree() {
  const animasi = path.join(ROOT, 'animasi');
  const masuk = path.join(SRC, '_alat', 'three-masuk.js');
  const keluar = path.join(SRC, '_alat', 'three-bundel.js');
  const pakai = ['WebGLRenderer', 'WebGLRenderTarget', 'Scene', 'PerspectiveCamera', 'OrthographicCamera', 'Mesh', 'Group', 'Sprite', 'SpriteMaterial',
    'BufferGeometry', 'BufferAttribute', 'Float32BufferAttribute', 'PlaneGeometry', 'BoxGeometry', 'CylinderGeometry', 'MeshLambertMaterial', 'MeshBasicMaterial',
    'CanvasTexture', 'Texture', 'NearestFilter', 'SRGBColorSpace', 'NoColorSpace', 'AmbientLight', 'HemisphereLight', 'DirectionalLight', 'PointLight', 'Color',
    'Vector2', 'Vector3', 'Raycaster', 'Plane', 'PCFShadowMap', 'BasicShadowMap', 'DoubleSide', 'FrontSide', 'Fog', 'MathUtils', 'InstancedMesh', 'Matrix4',
    'Object3D', 'LinearFilter', 'RGBAFormat', 'UnsignedByteType', 'ClampToEdgeWrapping', 'Box3', 'Frustum', 'Points', 'PointsMaterial', 'CircleGeometry', 'LinearSRGBColorSpace'];
  fs.writeFileSync(masuk, 'export { ' + pakai.join(', ') + " } from 'three';\n");
  const esbuild = path.join(animasi, 'node_modules', 'esbuild', 'bin', 'esbuild');
  execFileSync(process.execPath, [esbuild, masuk, '--bundle', '--format=iife', '--global-name=THREE', '--minify', '--legal-comments=none',
    '--target=es2018', '--outfile=' + keluar, '--log-level=warning'], { cwd: animasi, stdio: 'inherit',
    env: Object.assign({}, process.env, { NODE_PATH: path.join(animasi, 'node_modules') }) });
  const versi = JSON.parse(fs.readFileSync(path.join(animasi, 'node_modules', 'three', 'package.json'), 'utf8')).version;
  const lisensi = fs.readFileSync(path.join(animasi, 'node_modules', 'three', 'LICENSE'), 'utf8').trim();
  const kode = fs.readFileSync(keluar, 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script>\n/*! three.js r' + versi.split('.')[1] + ' (' + versi + ') — https://threejs.org — dibundel (IIFE, minify) dari animasi/node_modules/three\n' +
    lisensi.replace(/\*\//g, '* /') + '\n*/\n' + kode + '\n</script>\n';
}

/* ---------- tulis keduanya ---------- */
const file2d = halaman({
  judul: 'Kantor Lentera',
  tombolVersi: '<a class="pb" id="bVersi" href="kantor-3d.html" aria-label="Buka versi 3D" title="Buka versi 3D (HD-2D)">🧊 3D</a>',
  modul: ['render-2d.js']
});
fs.writeFileSync(path.join(ROOT, 'kantor-pixel.html'), file2d);

const salah = process.argv.includes('--tanpa-3d');
if (!salah) {
  const three = bundelThree();
  const file3d = halaman({
    judul: 'Kantor Lentera 3D',
    tombolVersi: '<a class="pb" id="bVersi" href="kantor-pixel.html" aria-label="Buka versi 2D" title="Buka versi 2D (lebih ringan)">🟫 2D</a>',
    tombolPutar: '<button class="pb" id="bPutarKiri" aria-label="Putar kamera ke kiri" title="Putar kiri (Q)">⟲</button>\n  <button class="pb" id="bPutarKanan" aria-label="Putar kamera ke kanan" title="Putar kanan (E)">⟳</button>',
    aturTambahan: '<label class="baris-cek" for="iHemat"><input type="checkbox" id="iHemat"> Mode hemat (HP): resolusi lebih rendah, tanpa bayangan, lampu dibatasi</label>' +
      '<label class="baris-cek" for="iPotong"><input type="checkbox" id="iPotong"> Turunkan dinding yang menghalangi pandangan (cutaway)</label>',
    htmlTambahan: '<div id="pesan3d" class="dlg"><div class="modal" style="max-width:440px"><h2>🧊 3D tidak bisa dibuka</h2><p>Browser ini tidak mendukung WebGL, jadi kantor 3D tidak bisa ditampilkan.</p><p><a class="pb utama" href="kantor-pixel.html">Buka versi 2D</a></p></div></div>\n<div id="fpsUji"></div>\n',
    skripLuar: three,
    modul: ['render-3d.js']
  });
  fs.writeFileSync(path.join(ROOT, 'kantor-3d.html'), file3d);
  console.log('kantor-3d.html   ', Math.round(file3d.length / 1024), 'KB');
}
console.log('kantor-pixel.html', Math.round(file2d.length / 1024), 'KB');
