import React from 'react';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { posKamera } from './Adegan.jsx';
import { posisiKarakter } from './Karakter.jsx';
import { TOKOH, adaTokoh } from './tokoh/Tokoh.jsx';
import { Tokoh2D, ada2D, TINGGI2D } from './tokoh2d/Tokoh2D.jsx';
import { DATA2D } from './tokoh2d/data.js';
import { Figuran2D } from './Dunia2D.jsx';
import { pilihKostum } from './tokoh2d/Kostum2D.jsx';
import { ASET, adaAset } from './AsetBuatan.jsx';

/* Gaya Hibrida: latar & benda dirender mesin 3D (cahaya, kedalaman, kabut), tokoh digambar 2D datar di atasnya.
   Posisi tokoh 2D diproyeksikan dengan kamera yang SAMA persis dengan kamera 3D, jadi kaki tetap menapak di tanah 3D
   dan ukuran tokoh mengecil saat menjauh. */

const proyektor = (fov, w, h, P, L) => {
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 400);
  cam.position.set(P.x, P.y, P.z);
  cam.lookAt(L.x, L.y, L.z);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const v = new THREE.Vector3();
  return (x, y, z) => {
    v.set(x, y, z).project(cam);
    return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, depan: v.z < 1 };
  };
};

export const TokohHibrida = ({ data, karakter = {}, durasi, gaya = {}, kamera }) => {
  const { width, height, fps } = useVideoConfig();
  const langkah = gaya.langkah || 1;
  const frame = Math.floor(useCurrentFrame() / langkah) * langkah;
  const { P, L } = posKamera({ data, karakter, durasi, ...kamera, frame });
  const ke = proyektor(kamera.fov, width, height, P, L);
  // nuansa warna tokoh: dari meta latar buatan (nuansaTokoh) atau dari waktu
  const NUANSA_WAKTU = { sore: ['#ffc896', 0.28], malam: ['#8ea0e0', 0.32], pagi: ['#fff0d8', 0.12] };
  const nAset = adaAset(data.latar, 'latar') && ASET[data.latar].meta.nuansaTokoh;
  const [warnaN, kt] = nAset ? [nAset, 0.3] : NUANSA_WAKTU[data.waktu] || ['#ffffff', 0];
  const nt = [1, 3, 5].map((i) => parseInt(warnaN.slice(i, i + 2), 16) / 255);

  const daftar = (data.karakter || []).map((t, i) => {
    const cfg = karakter[t.id] || {};
    const nama = cfg.tokoh;
    const pos = posisiKarakter(t, frame, durasi);
    const info = adaTokoh(nama) ? TOKOH[nama] : null;
    // proporsi tokoh 2D (Raka = 1) dipakai supaya ukurannya sama dengan mesin 2D
    const dasarM = ada2D(nama) ? TOKOH.raka.tinggi * (TINGGI2D[nama] || 1) : info ? info.tinggi : 1.7;
    const tinggiM = dasarM * (cfg.tinggi || 1) * (t.skala || 1);
    const naik = (info && info.melayang) || 0;
    const z = pos.z || 0;
    const kaki = ke(pos.x, naik + (t.y || 0), z);
    const kepala = ke(pos.x, naik + (t.y || 0) + tinggiM, z);
    const tanah = ke(pos.x, 0, z);
    const lebarBayang = Math.abs(ke(pos.x + tinggiM * 0.35, 0, z).x - tanah.x);
    return { t, cfg, nama, pos, kaki, kepala, tanah, lebarBayang, z, tinggiPx: Math.max(4, kaki.y - kepala.y), i, naik };
  }).filter((o) => o.kaki.depan);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          {/* bayangan tegas di sisi yang membelakangi matahari 3D (matahari dari kanan-depan) supaya tokoh datar menyatu dengan cahaya latar */}
          <filter id="hb-cel" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
            {/* warna tokoh ikut nuansa cahaya latar (lentera, senja, malam) supaya tidak "menempel" */}
            <feColorMatrix in="SourceGraphic" type="matrix" result="SG" values={`${1 - kt + kt * nt[0]} 0 0 0 0  0 ${1 - kt + kt * nt[1]} 0 0 0  0 0 ${1 - kt + kt * nt[2]} 0 0  0 0 0 1 0`} />
            <feOffset in="SourceAlpha" dx="16" dy="-6" result="g" />
            <feComposite in="SourceAlpha" in2="g" operator="out" result="sisi" />
            <feFlood floodColor="#2b2050" floodOpacity="0.32" /><feComposite in2="sisi" operator="in" result="bayang" />
            <feMerge><feMergeNode in="SG" /><feMergeNode in="bayang" /></feMerge>
          </filter>
          <radialGradient id="hb-bayang"><stop offset="0" stopColor="#000" stopOpacity="0.38" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        </defs>
        {/* bayangan kontak di tanah */}
        {daftar.map((o) => (
          <ellipse key={'b' + o.i} cx={o.tanah.x} cy={o.tanah.y} rx={o.lebarBayang * (o.naik ? 0.6 : 1)} ry={o.lebarBayang * 0.22 * (o.naik ? 0.6 : 1)} fill="url(#hb-bayang)" />
        ))}
        <g filter="url(#hb-cel)">
          {daftar.slice().sort((a, b) => a.z - b.z).map((o) => {
            if (ada2D(o.nama)) {
              const d = DATA2D[o.nama];
              const kotakH = o.tinggiPx * d.h / (d.bawah - d.atas), kotakW = kotakH * d.w / d.h;
              return (
                <svg key={o.i} x={o.kaki.x - kotakW / 2} y={o.kaki.y - kotakH * d.bawah / d.h} width={kotakW} height={kotakH} style={{ overflow: 'visible' }}>
                  <Tokoh2D nama={o.nama} data={o.t} frame={frame} fps={fps} durasi={durasi} bergerak={o.pos.bergerak} opsi={{ kostum: pilihKostum(o.t, data, o.cfg) }} />
                </svg>
              );
            }
            const kotakH = o.tinggiPx * 760 / 700, kotakW = kotakH * 400 / 760;
            return (
              <svg key={o.i} x={o.kaki.x - kotakW / 2} y={o.kaki.y - kotakH * 745 / 760} width={kotakW} height={kotakH} style={{ overflow: 'visible' }}>
                <Figuran2D cfg={o.cfg} aksi={o.pos.bergerak ? 'jalan' : o.t.aksi} frame={frame} fps={fps} bicara={o.t.aksi === 'bicara'} />
              </svg>
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
