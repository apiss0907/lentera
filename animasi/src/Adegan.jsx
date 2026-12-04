import React, { useLayoutEffect } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { Latar, WAKTU } from './Latar.jsx';
import { Properti } from './Properti.jsx';
import { ModelKarakter, ModelProperti, adaModel, MODEL } from './Model.jsx';
import { AsetKarakter, AsetLatar, AsetProperti, adaAset, ASET } from './AsetBuatan.jsx';
import { TokohKarakter, adaTokoh, TOKOH } from './tokoh/Tokoh.jsx';
import { Karakter, posisiKarakter } from './Karakter.jsx';
import { TerapkanGaya, Piksel } from './Gaya.jsx';
import { hitungSorot } from './Sorot.js';
import { TokohHibrida } from './Hibrida.jsx';

const KAMERA = {
  // jarak kamera ke subjek, tinggi kamera
  dekat: { z: 1.75, y: 1.6, ty: 1.42 },
  sedang: { z: 5.0, y: 1.7, ty: 1.0 },
  jauh: { z: 10, y: 3.2, ty: 1.3 },
};

const halus = (p) => p * p * (3 - 2 * p);

/** Posisi & titik bidik kamera pada satu frame (fungsi murni: dipakai kamera 3D dan lapisan tokoh 2D gaya Hibrida). */
export function posKamera({ data, karakter, durasi, fokusX, jarak, faktor = 1, tinggi = 1, frame, dekat = 1 }) {
  const kb = KAMERA[data.kamera] || KAMERA.sedang;
  // tokoh lebih pendek/tinggi dari manusia (model .glb): titik bidik ikut tinggi badannya
  const k0 = data.kamera === 'dekat' ? { ...kb, y: kb.y * tinggi, ty: kb.ty * tinggi - 0.12, z: kb.z * Math.max(1, tinggi) } : kb;
  // Mundurkan kamera kalau objek di adegan terlalu menyebar
  const kz = k0.z * faktor * dekat;
  const k = { ...k0, z: Math.max(kz, jarak), y: k0.y + Math.max(0, jarak - kz) * 0.22 / faktor };
  const p = halus(Math.min(1, frame / Math.max(1, durasi - 1)));
  let z = k.z, x = fokusX, y = k.y;
  switch (data.gerak_kamera) {
    case 'zoom_in': z = k.z * (1.18 - 0.3 * p); break;
    case 'zoom_out': z = k.z * (0.88 + 0.3 * p); break;
    case 'geser_kiri': x = fokusX + 1.2 - 2.4 * p; break;
    case 'geser_kanan': x = fokusX - 1.2 + 2.4 * p; break;
    case 'naik': y = k.y - 0.6 + 1.6 * p; break;
    case 'goyang': x = fokusX + Math.sin(frame / 2.2) * 0.06; y = k.y + Math.cos(frame / 1.7) * 0.05; break;
    default: break;
  }
  // Sorot: kamera mengarah/mengikuti objek tertentu (lihat Sorot.js)
  const so = hitungSorot(data, karakter, frame, durasi, { pos: { x, y, z }, look: { x: fokusX, y: k.ty, z: 0 } }, faktor);
  return { P: so ? so.pos : { x, y, z }, L: so ? so.look : { x: fokusX, y: k.ty, z: 0 } };
}

const KameraRig = (props) => {
  const { camera } = useThree();
  const frame = Math.floor(useCurrentFrame() / (props.langkah || 1)) * (props.langkah || 1);
  const { P, L } = posKamera({ ...props, frame });
  useLayoutEffect(() => {
    camera.position.set(P.x, P.y, P.z);
    camera.lookAt(L.x, L.y, L.z);
    camera.updateProjectionMatrix();
  });
  return null;
};

// Lampu sorot: sekitar diredupkan, objek yang disorot diterangi
const LampuSorot = ({ data, karakter, durasi, langkah }) => {
  const frame = Math.floor(useCurrentFrame() / langkah) * langkah;
  const so = hitungSorot(data, karakter, frame, durasi, { pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 } });
  if (!so || so.w <= 0.01) return null;
  const T = so.T;
  return <pointLight position={[T.x + 0.4, T.y + 1.4, T.z + 1.6]} intensity={so.w * 6} distance={6} decay={1.6} color="#fff3dc" />;
};

/** Bingkai otomatis adegan: fov, titik fokus, jarak kamera (fungsi murni). */
export function bingkaiAdegan({ data, karakter, durasi, gaya = {}, width, height }) {
  const fov = gaya.fov || 50;
  const faktor = Math.tan((25 * Math.PI) / 180) / Math.tan(((fov / 2) * Math.PI) / 180);
  const tokoh = data.karakter || [];

  // Bingkai otomatis: semua karakter (awal & akhir gerak) + properti di dekatnya harus masuk layar
  const xs = [];
  tokoh.forEach((t) => { xs.push(posisiKarakter(t, 0, durasi).x, posisiKarakter(t, durasi, durasi).x); });
  const pusat = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
  // gaya Hibrida membingkai tokoh saja (seperti mesin 2D), benda boleh terpotong tepi layar
  if (!gaya.kameraDekat) (data.properti || []).forEach((p) => {
    const tuju = p.ke_x != null ? p.ke_x : p.x ?? 0;
    if (Math.abs(tuju - pusat) < 6) xs.push(tuju);
  });
  if (!xs.length) xs.push(0);
  const min = Math.min(...xs), max = Math.max(...xs);
  const fokusX = data.fokus_x != null ? data.fokus_x : (min + max) / 2;
  // Tinggi rata-rata tokoh di adegan relatif terhadap manusia 1,75 m
  const tinggiList = (data.karakter || []).map((t) => {
    const c = karakter[t.id] || {};
    const m = adaTokoh(c.tokoh) ? Math.max(1.2, TOKOH[c.tokoh].tinggi) : adaModel(c.model) ? MODEL[c.model].tinggi || 1.75 : 1.75;
    return (m * (c.tinggi || 1) * (t.skala || 1)) / 1.75;
  });
  const tinggiTokoh = tinggiList.length ? Math.max(...tinggiList) : 1;
  const setengahLebar = Math.tan((fov / 2) * Math.PI / 180) * (width / height);
  const margin = (data.kamera === 'dekat' ? 0.35 : data.kamera === 'jauh' ? 1.0 : 0.75) * (gaya.kameraDekat ? 0.6 : 1);
  const jarak = Math.min(18 * faktor, ((max - min) / 2 + margin) / setengahLebar);
  return { fov, faktor, fokusX, jarak, tinggiTokoh, dekat: data.kamera === 'dekat' ? (gaya.kameraDekat ? 1.35 : 1) : gaya.kameraDekat || 1 };
}

export const Adegan = ({ data, karakter, durasi, gaya = {} }) => {
  const { width, height, fps } = useVideoConfig();
  const langkah = gaya.langkah || 1; // 2 = gerak patah-patah ala stop motion
  const frame = Math.floor(useCurrentFrame() / langkah) * langkah;
  const w0 = WAKTU[data.waktu] || WAKTU.siang;
  // latar buatan yang tertutup (tambang, aula) boleh menentukan warna langit/kabut sendiri lewat meta.langit
  const langitAset = adaAset(data.latar, 'latar') && ASET[data.latar].meta.langit;
  const c = gaya.cahaya || {};
  const waktu = {
    ...w0,
    langit: langitAset || gaya.langit || w0.langit,
    ambien: w0.ambien * (c.ambien != null ? c.ambien / 1.1 : 1),
    matahari: w0.matahari * (c.matahari != null ? c.matahari / 1.6 : 1),
    cahaya: c.warna || w0.cahaya,
  };
  const { fov, faktor, fokusX, jarak, tinggiTokoh, dekat } = bingkaiAdegan({ data, karakter, durasi, gaya, width, height });
  const tokoh = data.karakter || [];
  // kekuatan sorot (untuk meredupkan sekitar)
  const soW = (hitungSorot(data, karakter, frame, durasi, { pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 } }) || { w: 0 }).w;
  const redup = 1 - 0.45 * soW;

  return (
    <>
    <Piksel ukuran={gaya.piksel} width={width} height={height}>
    <ThreeCanvas width={Math.round(width / (gaya.piksel || 1))} height={Math.round(height / (gaya.piksel || 1))} camera={{ fov, near: 0.1, far: 400, position: [0, 2, 6] }}>
      <color attach="background" args={[waktu.langit]} />
      {gaya.kabut === false ? null : <fog attach="fog" args={[waktu.langit, 18 * faktor, 60 * faktor]} />}
      <hemisphereLight args={[waktu.atas, waktu.bawah, waktu.ambien * redup]} />
      <directionalLight position={[4, 8, 6]} intensity={waktu.matahari * redup} color={waktu.cahaya} />
      <LampuSorot data={data} karakter={karakter} durasi={durasi} langkah={langkah} />
      <KameraRig data={data} karakter={karakter} durasi={durasi} fokusX={fokusX} jarak={jarak} faktor={faktor} langkah={langkah} tinggi={tinggiTokoh} dekat={dekat} />
      {adaAset(data.latar, 'latar') ? <AsetLatar jenis={data.latar} waktu={data.waktu} frame={frame} /> : <Latar jenis={data.latar} waktu={data.waktu} />}
      {(data.properti || []).map((p, i) => (
        adaModel(p.jenis)
          ? <ModelProperti key={i} data={p} frame={frame} durasi={durasi} fps={fps} />
          : adaAset(p.jenis, 'properti')
          ? <AsetProperti key={i} data={p} frame={frame} durasi={durasi} fps={fps} malam={data.waktu === 'malam'} />
          : <Properti key={i} data={p} frame={frame} durasi={durasi} fps={fps} malam={data.waktu === 'malam'} />
      ))}
      {gaya.hibrida ? null : tokoh.map((t, i) => (
        adaTokoh((karakter[t.id] || {}).tokoh) && gaya.karakter !== 'stick'
          ? <TokohKarakter key={i} nama={karakter[t.id].tokoh} data={t} cfg={karakter[t.id]} frame={frame} durasi={durasi} fps={fps} />
          : adaAset((karakter[t.id] || {}).aset, 'karakter') && gaya.karakter !== 'stick'
          ? <AsetKarakter key={i} nama={karakter[t.id].aset} data={t} cfg={karakter[t.id]} frame={frame} durasi={durasi} fps={fps} />
          : adaModel((karakter[t.id] || {}).model) && gaya.karakter !== 'stick'
          ? <ModelKarakter key={i} nama={karakter[t.id].model} data={t} cfg={karakter[t.id]} frame={frame} durasi={durasi} fps={fps} />
          : <Karakter key={i} data={t} cfg={karakter[t.id] || {}} frame={frame} durasi={durasi} fps={fps} stick={gaya.karakter === 'stick'} />
      ))}
      <TerapkanGaya gaya={gaya} />
    </ThreeCanvas>
    </Piksel>
    {gaya.hibrida ? <TokohHibrida data={data} karakter={karakter} durasi={durasi} gaya={gaya} kamera={{ fokusX, jarak, faktor, tinggi: tinggiTokoh, fov, dekat }} /> : null}
    </>
  );
};
