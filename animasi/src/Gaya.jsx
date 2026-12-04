import React, { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

/*
 * Daftar gaya gambar. Setiap gaya mengatur:
 *  material  : lambert (3D biasa) | toon (bayangan bertingkat) | flat (tanpa cahaya) | garis (isi polos + garis tepi)
 *  outline   : garis tinta di sekeliling objek (tebal dalam satuan dunia)
 *  langit    : warna latar (menimpa warna waktu)
 *  cahaya    : pengali cahaya ambien/matahari + warna matahari
 *  fov       : sudut kamera; kecil = tampak datar seperti 2D
 *  filter    : filter CSS untuk seluruh gambar
 *  overlay   : hiasan layar (lihat Overlay di bawah)
 *  karakter  : normal | stick
 */
export const GAYA = {
  standar: { nama: '3D Standar', material: 'lambert' },
  kartun: {
    nama: 'Kartun', material: 'toon', outline: 0.022, outlineWarna: '#1b1410', tanpaToneMap: true,
    cahaya: { ambien: 1.25, matahari: 1.3 }, filter: 'saturate(1.3) brightness(1.04)', overlay: 'kertas',
    dua: { stiker: true, getar: 3, lentur: 0.07 },   // mesin 2D: tokoh & benda seperti stiker + garis bergetar + badan kenyal
  },
  relief: {
    nama: 'Relief', material: 'toon', fov: 20, outline: 0.006, outlineWarna: '#5b4a3a', tanpaToneMap: true,
    langit: '#dfe9e6', cahaya: { ambien: 1.0, matahari: 1.5 }, filter: 'saturate(0.7) brightness(1.06)', overlay: 'kontur',
  },
  sinema: {
    nama: 'Sinema', material: 'lambert', cahaya: { ambien: 0.35, matahari: 2.4, warna: '#ffb36b' },
    filter: 'contrast(1.18) saturate(0.85) brightness(0.95)', overlay: 'sinema',
  },
  cetak_biru: {
    nama: 'Cetak Biru', material: 'garis', isi: '#0f4b92', garis: '#e6f3ff', outline: 0.01, outlineWarna: '#e6f3ff',
    langit: '#0b3d7a', kabut: false, overlay: 'biru',
  },
  berkas_kasus: {
    nama: 'Berkas Kasus', material: 'toon', outline: 0.008, outlineWarna: '#2a2420', tanpaToneMap: true,
    filter: 'sepia(0.35) saturate(0.85) contrast(1.05)', overlay: 'kasus', bingkai: 'foto',
  },
  atlas: {
    nama: 'Atlas Perjalanan', material: 'toon', outline: 0.007, outlineWarna: '#5a4128',
    langit: '#eadbb8', kabut: false, tanpaToneMap: true, filter: 'sepia(0.8) saturate(0.75) contrast(1.05)', overlay: 'atlas',
  },
  stickman: {
    nama: 'Stickman', material: 'garis', isi: '#ffffff', garis: '#1a1a1a', outline: 0.012, outlineWarna: '#1a1a1a',
    langit: '#fbfbf7', kabut: false, overlay: 'buku', karakter: 'stick',
  },
  claymation: {
    nama: 'Claymation', material: 'clay', langkah: 2, tanpaToneMap: false, langit: '#e9c9a0',
    cahaya: { ambien: 1.0, matahari: 1.8, warna: '#ffd9a8' }, filter: 'blur(0.6px) saturate(1.15) contrast(1.05)', overlay: 'clay',
  },
  anime: {
    nama: 'Anime', material: 'toon', gradien: [120, 255], outline: 0.008, outlineWarna: '#2b2235', tanpaToneMap: true,
    langit: '#7cc8ff', cahaya: { ambien: 1.3, matahari: 1.4 }, filter: 'saturate(1.3) contrast(1.06) brightness(1.05)', overlay: 'anime',
    dua: { cel: true, mataBesar: 1.28, kilau: true, latarBlur: 5, garis: 0.6 },   // mesin 2D: shading tajam + mata besar berkilau + latar blur
  },
  pixel_art: {
    nama: 'Pixel Art', material: 'toon', piksel: 7, tanpaToneMap: true, kabut: false,
    filter: 'saturate(1.35) contrast(1.12)', overlay: 'scanline',
  },
  komik: {
    nama: 'Komik', material: 'toon', gradien: [90, 255], outline: 0.03, outlineWarna: '#000000', tanpaToneMap: true,
    filter: 'saturate(1.4) contrast(1.15)', overlay: 'halftone',
    dua: { tinta: 4, raster: true, garisAksi: true, panel: true },   // mesin 2D: tinta tebal + titik raster + garis aksi + panel
  },
  low_poly: {
    nama: 'Low-Poly Retro', material: 'poly', piksel: 3, kabut: true,
    langit: '#f49a6c', cahaya: { ambien: 0.8, matahari: 2.0, warna: '#ffc38a' }, filter: 'saturate(1.2) contrast(1.08)', overlay: 'scanline',
  },
  storybook: {
    nama: 'Storybook', material: 'toon', gradien: [150, 210, 255], outline: 0.006, outlineWarna: '#6b4a2e', tanpaToneMap: true,
    langit: '#f6e7c8', kabut: false, cahaya: { ambien: 1.3, matahari: 1.1 }, filter: 'blur(0.8px) saturate(0.75) sepia(0.25) brightness(1.08) contrast(0.92)', overlay: 'cat_air',
  },
  hibrida: {
    // latar & benda 3D bercahaya sinematik, tokoh 2D datar di atasnya (lihat Hibrida.jsx)
    nama: 'Hibrida', material: 'lambert', hibrida: true, tanpaToneMap: false, kameraDekat: 0.6,
    cahaya: { ambien: 0.95, matahari: 2.1, warna: '#ffe3bd' }, filter: 'saturate(1.12) contrast(1.06)', overlay: 'hibrida',
  },
  animasi_2d: {
    nama: 'Animasi 2D', material: 'flat', fov: 14, outline: 0.02, outlineWarna: '#111111',
    kabut: false, filter: 'saturate(1.2)',
  },
};

export const ambilGaya = (kode) => GAYA[kode] || GAYA.kartun;
// gaya yang bergantung pada material/geometri 3D (tidak bisa ditiru di mesin 2D)
export const GAYA_3D_SAJA = ['cetak_biru', 'claymation', 'low_poly', 'relief', 'pixel_art', 'standar', 'hibrida'];
/** Mesin untuk satu adegan: '3d' bila gaya adegan butuh 3D, selain itu mesin adegan/storyboard (bawaan 3d untuk storyboard lama). */
export const mesinAdegan = (a, props, kode) => (GAYA_3D_SAJA.includes(kode) ? '3d' : (a && a.mesin) || props.mesin || '3d');

// ---------- penerapan material di dalam kanvas 3D ----------
const GRADIEN = {};
const gradien = (nilai = [70, 160, 255]) => {
  const k = nilai.join(',');
  if (!GRADIEN[k]) {
    const t = new THREE.DataTexture(new Uint8Array(nilai), nilai.length, 1, THREE.RedFormat);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    GRADIEN[k] = t;
  }
  return GRADIEN[k];
};

// tekstur benjolan halus untuk efek plastisin
let BENJOL = null;
const benjol = () => {
  if (!BENJOL) {
    const n = 64, d = new Uint8Array(n * n * 4);
    let a = 7;
    for (let i = 0; i < n * n; i++) {
      a = (a * 16807) % 2147483647;
      const v = 110 + (a % 60);
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    BENJOL = new THREE.DataTexture(d, n, n);
    BENJOL.wrapS = BENJOL.wrapT = THREE.RepeatWrapping;
    BENJOL.magFilter = THREE.LinearFilter;
    BENJOL.needsUpdate = true;
  }
  return BENJOL;
};

// Render kecil lalu diperbesar tanpa dihaluskan = piksel kotak-kotak
export const Piksel = ({ ukuran, width, height, children }) => {
  if (!ukuran || ukuran <= 1) return children;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: width / ukuran, height: height / ukuran,
      transform: `scale(${ukuran})`, transformOrigin: '0 0', imageRendering: 'pixelated' }}>
      {children}
    </div>
  );
};

export const TerapkanGaya = ({ gaya }) => {
  const { scene } = useThree();
  useLayoutEffect(() => {
    // Model .glb disembunyikan sampai materialnya diganti, supaya tekstur tidak sempat dipakai material lama
    const buka = () => scene.traverse((o) => { if (o.userData.tungguGaya) { o.visible = true; delete o.userData.tungguGaya; } });
    if (gaya.material === 'lambert' && !gaya.outline) { buka(); return; }
    const hullMat = new THREE.MeshBasicMaterial({ color: gaya.outlineWarna || '#111111', side: THREE.BackSide, toneMapped: false });
    const garisMat = gaya.garis ? new THREE.LineBasicMaterial({ color: gaya.garis, toneMapped: false }) : null;
    scene.updateMatrixWorld(true);
    const baru = [];
    scene.traverse((o) => {
      if (!o.isMesh || o.userData.gayaSelesai || o.userData.hull || o.userData.tetapMaterial) return;
      baru.push(o);
    });
    baru.forEach((o) => {
      o.userData.gayaSelesai = true;
      const asli = o.material;
      const warna = asli && asli.color ? asli.color.clone() : new THREE.Color('#888888');
      const emisif = asli && asli.emissive ? asli.emissive.clone() : new THREE.Color('#000000');
      const nyala = emisif.r + emisif.g + emisif.b > 0.05;
      const tekstur = asli && asli.map ? asli.map : null;          // model .glb sering pakai tekstur
      const vc = !!(asli && asli.vertexColors);
      if (tekstur) warna.set('#ffffff').multiply(asli.color || new THREE.Color('#ffffff'));
      if (gaya.material === 'toon') {
        // Catatan: MeshToon + tekstur jadi hitam saat render video, jadi mesh bertekstur (model .glb) pakai Lambert
        o.material = tekstur
          ? new THREE.MeshLambertMaterial({ color: warna, emissive: emisif, map: tekstur, vertexColors: vc, toneMapped: !gaya.tanpaToneMap })
          : new THREE.MeshToonMaterial({ color: warna, emissive: emisif, vertexColors: vc, gradientMap: gradien(gaya.gradien), toneMapped: !gaya.tanpaToneMap });
      } else if (gaya.material === 'clay') {
        o.material = new THREE.MeshStandardMaterial({ color: warna, emissive: emisif, map: tekstur, vertexColors: vc, roughness: 0.92, metalness: 0,
          bumpMap: benjol(), bumpScale: 0.6 });
      } else if (gaya.material === 'poly') {
        const g = o.geometry, pr = g.parameters || {};
        if (g.type === 'SphereGeometry') o.geometry = new THREE.SphereGeometry(pr.radius, 6, 4, pr.phiStart, pr.phiLength, pr.thetaStart, pr.thetaLength);
        else if (g.type === 'CylinderGeometry') o.geometry = new THREE.CylinderGeometry(pr.radiusTop, pr.radiusBottom, pr.height, 5, 1, pr.openEnded);
        else if (g.type === 'CapsuleGeometry') o.geometry = new THREE.CapsuleGeometry(pr.radius, pr.length ?? pr.height, 2, 5);
        else if (g.type === 'TorusGeometry') o.geometry = new THREE.TorusGeometry(pr.radius, pr.tube, 4, 8, pr.arc);
        o.material = new THREE.MeshLambertMaterial({ color: warna, emissive: emisif, map: tekstur, vertexColors: vc, flatShading: true });
      } else if (gaya.material === 'flat') {
        o.material = new THREE.MeshBasicMaterial({ color: nyala ? warna.clone().lerp(new THREE.Color('#fff2b0'), 0.5) : warna, map: tekstur, vertexColors: vc, toneMapped: false });
      } else if (gaya.material === 'garis') {
        const tetap = o.userData.tetapWarna;
        o.material = new THREE.MeshBasicMaterial({ color: tetap ? (gaya.karakter === 'stick' ? warna : gaya.garis) : nyala ? gaya.garis : gaya.isi, toneMapped: false });
        const tepi = o.isSkinnedMesh ? null : new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), garisMat);
        if (tepi) {
        tepi.userData.hull = true;
        o.add(tepi);
        }
      }
      if (gaya.outline && !o.isSkinnedMesh) {
        o.geometry.computeBoundingSphere();
        const sw = o.getWorldScale(new THREE.Vector3());
        const sk = Math.max(sw.x, sw.y, sw.z) || 1;
        const r = (o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1) * sk;
        // garisTipis: pengali ketebalan per mesh (tokoh identitas lebih kecil & detail, jadi garisnya lebih tipis)
        const tebal = gaya.outline * (o.userData.garisTipis ?? 1);
        const minR = o.userData.garisTipis != null ? 0.03 : 0.004;   // detail mungil (kilau mata, gigi) tanpa garis
        if (r > minR && r < 6 && tebal > 0) {
          const hull = new THREE.Mesh(o.geometry, hullMat);
          hull.scale.setScalar(1 + tebal / r);
          hull.userData.hull = true;
          o.add(hull);
        }
      }
    });
    buka();
  });
  return null;
};

// ---------- hiasan layar ----------
const Grain = ({ opacity = 0.08, gerak = false, id, frek = 0.85, warna = false, blend = 'multiply' }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity, mixBlendMode: blend, pointerEvents: 'none' }}>
      <svg width="100%" height="100%">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency={frek} numOctaves="3" seed={gerak ? Math.floor(frame / 2) % 50 : 3} />
          {warna ? null : <feColorMatrix type="saturate" values="0" />}
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
    </AbsoluteFill>
  );
};

const Kompas = ({ x, y, s = 1, warna = '#5a4128' }) => (
  <svg style={{ position: 'absolute', left: x, top: y }} width={180 * s} height={180 * s} viewBox="-90 -90 180 180">
    <circle r="70" fill="none" stroke={warna} strokeWidth="3" />
    <circle r="56" fill="none" stroke={warna} strokeWidth="1.5" strokeDasharray="4 4" />
    <polygon points="0,-78 10,0 0,78 -10,0" fill={warna} />
    <polygon points="-78,0 0,8 78,0 0,-8" fill={warna} opacity="0.6" />
    <text x="0" y="-80" textAnchor="middle" fontSize="20" fontFamily="Georgia, serif" fill={warna}>U</text>
  </svg>
);

export const Overlay = ({ jenis, nomor = 1 }) => {
  switch (jenis) {
    case 'kertas':
      return <Grain opacity={0.1} id="g-kertas" />;
    case 'kontur':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <Grain opacity={0.12} id="g-kontur" />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 60%, rgba(60,50,40,0.25) 100%)' }} />
        </AbsoluteFill>
      );
    case 'sinema':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.65) 100%)' }} />
          <AbsoluteFill style={{ background: 'rgba(255,140,60,0.06)', mixBlendMode: 'overlay' }} />
          <Grain opacity={0.12} gerak id="g-sinema" />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 150, background: '#000' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: '#000' }} />
        </AbsoluteFill>
      );
    case 'biru':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{
            backgroundImage: 'linear-gradient(rgba(230,243,255,0.13) 2px, transparent 2px), linear-gradient(90deg, rgba(230,243,255,0.13) 2px, transparent 2px),' +
              'linear-gradient(rgba(230,243,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(230,243,255,0.06) 1px, transparent 1px)',
            backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
          }} />
          <div style={{ position: 'absolute', right: 50, bottom: 60, border: '3px solid #e6f3ff', color: '#e6f3ff',
            fontFamily: 'Courier New, monospace', fontSize: 26, padding: '10px 18px', lineHeight: 1.5 }}>
            GBR. {String(nomor).padStart(2, '0')}<br />SKALA 1:50
          </div>
        </AbsoluteFill>
      );
    case 'atlas':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ background: '#e8d6b0', mixBlendMode: 'multiply', opacity: 0.35 }} />
          <svg style={{ position: 'absolute', inset: 0 }} width="1080" height="1920">
            {[260, 560, 860, 1160, 1460, 1760].map((y) => (
              <path key={y} d={`M0 ${y} Q540 ${y - 40} 1080 ${y}`} fill="none" stroke="#7a5a36" strokeWidth="2" strokeDasharray="10 12" opacity="0.45" />
            ))}
            {[180, 540, 900].map((x) => (
              <path key={x} d={`M${x} 0 Q${x + 40} 960 ${x} 1920`} fill="none" stroke="#7a5a36" strokeWidth="2" strokeDasharray="10 12" opacity="0.45" />
            ))}
          </svg>
          <Kompas x={850} y={1640} s={1.1} />
          <Grain opacity={0.14} id="g-atlas" />
          <AbsoluteFill style={{ boxShadow: 'inset 0 0 160px rgba(90,60,30,0.55)' }} />
        </AbsoluteFill>
      );
    case 'clay':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <Grain opacity={0.22} frek={0.035} gerak id="g-clay" blend="soft-light" />
          <Grain opacity={0.08} gerak id="g-clay2" />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(60,35,15,0.35) 100%)' }} />
        </AbsoluteFill>
      );
    case 'anime':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.18), transparent 35%, transparent 75%, rgba(255,170,200,0.12))' }} />
          <AbsoluteFill style={{ background: 'radial-gradient(circle at 85% 12%, rgba(255,255,230,0.45), transparent 30%)' }} />
        </AbsoluteFill>
      );
    case 'scanline':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none', backgroundImage: 'linear-gradient(rgba(0,0,0,0.14) 50%, transparent 50%)', backgroundSize: '100% 8px' }} />
      );
    case 'halftone':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.28) 28%, transparent 30%)', backgroundSize: '14px 14px', mixBlendMode: 'multiply', opacity: 0.55 }} />
          <AbsoluteFill style={{ border: '14px solid #111', boxShadow: 'inset 0 0 0 6px #fff' }} />
        </AbsoluteFill>
      );
    case 'cat_air':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{ background: '#f3e3c3', mixBlendMode: 'multiply', opacity: 0.3 }} />
          <Grain opacity={0.35} frek={0.012} warna id="g-catair1" blend="soft-light" />
          <Grain opacity={0.2} frek={0.9} id="g-catair" />
          <AbsoluteFill style={{ boxShadow: 'inset 0 0 140px rgba(150,110,60,0.45)' }} />
        </AbsoluteFill>
      );
    case 'hibrida':
      return <AbsoluteFill style={{ pointerEvents: 'none', boxShadow: 'inset 0 0 220px rgba(20,12,30,0.38)' }} />;
    case 'buku':
      return (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <AbsoluteFill style={{
            backgroundImage: 'linear-gradient(rgba(90,140,220,0.18) 2px, transparent 2px)', backgroundSize: '100% 64px',
          }} />
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 110, width: 3, background: 'rgba(220,70,70,0.45)' }} />
          <Grain opacity={0.06} id="g-buku" />
        </AbsoluteFill>
      );
    default:
      return null;
  }
};

// Bingkai foto di papan gabus (gaya Berkas Kasus)
export const PapanKasus = ({ children, nomor = 1 }) => {
  const miring = ((nomor * 37) % 7 - 3) * 0.8;
  return (
    <AbsoluteFill style={{ background: '#a8794b' }}>
      <Grain opacity={0.35} id="g-gabus" />
      <AbsoluteFill style={{ boxShadow: 'inset 0 0 200px rgba(40,20,5,0.6)' }} />
      {/* kertas catatan di belakang */}
      <div style={{ position: 'absolute', left: 60, top: 1480, width: 330, height: 260, background: '#f4ecd2',
        transform: 'rotate(-6deg)', boxShadow: '0 8px 18px rgba(0,0,0,0.4)' }} />
      <div style={{ position: 'absolute', right: 70, top: 120, width: 280, height: 220, background: '#fff8c4',
        transform: 'rotate(5deg)', boxShadow: '0 8px 18px rgba(0,0,0,0.4)' }} />
      {/* foto adegan */}
      <div style={{ position: 'absolute', left: 90, top: 300, width: 900, height: 1250, background: '#fbfaf5',
        padding: '28px 28px 120px 28px', transform: `rotate(${miring}deg)`, boxShadow: '0 18px 40px rgba(0,0,0,0.55)' }}>
        <div style={{ position: 'relative', width: 844, height: 1102, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: -118, top: -409, width: 1080, height: 1920, transform: 'scale(1)' }}>
            {children}
          </div>
        </div>
        <div style={{ fontFamily: 'Courier New, monospace', fontSize: 44, fontWeight: 700, color: '#2b2b2b', marginTop: 22 }}>
          BUKTI #{String(nomor).padStart(2, '0')}
        </div>
      </div>
      {/* pin + benang merah */}
      <svg style={{ position: 'absolute', inset: 0 }} width="1080" height="1920">
        <path d="M540 300 Q 300 160 210 1500" fill="none" stroke="#c62828" strokeWidth="5" />
        <path d="M540 300 Q 820 200 930 150" fill="none" stroke="#c62828" strokeWidth="5" />
        <circle cx="540" cy="300" r="18" fill="#d32f2f" stroke="#7f0000" strokeWidth="3" />
        <circle cx="210" cy="1500" r="14" fill="#1976d2" />
        <circle cx="930" cy="150" r="14" fill="#388e3c" />
      </svg>
    </AbsoluteFill>
  );
};
