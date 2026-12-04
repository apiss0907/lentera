import React, { createContext, useContext, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { TOKOH } from './bangun.js';
import { gerakkan, mulutVO } from './gerak.js';
import { posisiKarakter } from '../Karakter.jsx';

/** Data voice over untuk lip sync: kata bertimer (detik) + frame awal adegan ini di video. */
export const VoKonteks = createContext({ kata: [], mulai: 0 });
export const adaTokoh = (nama) => !!(nama && TOKOH[nama]);
export { TOKOH };

const ROT = { depan: 0, kanan: Math.PI / 2, kiri: -Math.PI / 2, belakang: Math.PI, serong_kanan: 0.6, serong_kiri: -0.6 };

export const TokohKarakter = ({ nama, data, cfg = {}, frame, durasi, fps }) => {
  const info = TOKOH[nama];
  const vo = useContext(VoKonteks);
  const rig = useMemo(() => {
    const r = info.buat();
    const s = info.tinggi / info.tinggiRig;
    const wadah = new THREE.Group();
    const dalam = new THREE.Group();
    dalam.scale.setScalar(s);
    dalam.position.y = -r.kakiY * s + (info.melayang || 0);
    dalam.add(r.root);
    // Garis tepi: siluet (kepala, badan, rambut) 0.35; detail di dalam wajah/badan sangat tipis supaya tidak saling tumpuk
    r.root.updateMatrixWorld(true);
    r.root.traverse((o) => { if (o.isMesh) o.userData.garisTipis = 0.35; });
    const pusat = r.head || r.rig;
    if (pusat) {
      const sp = pusat.getWorldScale(new THREE.Vector3()).x || 1;
      pusat.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.computeBoundingSphere();
        const sk = o.getWorldScale(new THREE.Vector3());
        const rel = ((o.geometry.boundingSphere?.radius || 1) * Math.max(sk.x, sk.y, sk.z)) / sp;
        if (rel < 0.45) o.userData.garisTipis = 0.07;      // mata, alis, mulut, pipi, plester, kacamata, perut Pijar…
      });
    }
    // helai rambut: poni depan saling tumpuk → tipis; helai atas/samping/belakang membentuk siluet → tetap bergaris
    (r.locks || []).forEach((L, i) => L.sw.traverse((o) => { if (o.isMesh) o.userData.garisTipis = i < 12 ? 0.1 : 0.3; }));
    // kantong & tali hoodie, sabuk dll. di badan juga detail dalam
    if (r.body) r.body.traverse((o) => {
      if (!o.isMesh || o.userData.garisTipis !== 0.35) return;
      o.geometry.computeBoundingSphere();
      const sk = o.getWorldScale(new THREE.Vector3());
      const sb = r.root.getWorldScale(new THREE.Vector3()).x || 1;
      if (((o.geometry.boundingSphere?.radius || 1) * Math.max(sk.x, sk.y, sk.z)) / sb < 0.1) o.userData.garisTipis = 0.07;
    });
    wadah.add(dalam);
    return { r, wadah };
  }, [info]);

  const pos = posisiKarakter(data, frame, durasi);
  const arah = data.ke_x != null ? Math.sign(data.ke_x - (data.x ?? 0)) : 0;
  const hadap = data.hadap || (pos.bergerak && arah ? (arah > 0 ? 'kanan' : 'kiri') : 'depan');
  const t = frame / fps;
  const aksi = data.aksi || 'diam';
  // Lip sync per pembicara: kata VO bisa berlabel tokoh (dialog multi-suara). Narasi tanpa label = Raka.
  const dasar = nama.replace(/_tudung$/, '');
  const adaLabel = vo.kata.some((k) => k[3]);
  const milik = adaLabel ? vo.kata.filter((k) => (k[3] || 'raka') === dasar) : vo.kata;
  const tg = (vo.mulai + frame) / fps;
  const sedangNgomong = adaLabel && milik.some((k) => tg >= k[0] - 0.05 && tg <= k[1] + 0.08);
  // Raka (narator) hanya menggerakkan mulut saat aksinya 'bicara'; tokoh lain otomatis saat dialognya terdengar
  const bicara = (aksi === 'bicara' || data.bicara === true) ? (!adaLabel || milik.length > 0) : (dasar !== 'raka' && sedangNgomong);

  useLayoutEffect(() => {
    gerakkan(rig.r, {
      t, aksi: pos.bergerak ? (aksi === 'lari' ? 'lari' : 'jalan') : aksi, ekspresi: data.ekspresi,
      bergerak: pos.bergerak || ((aksi === 'jalan' || aksi === 'lari') && data.ke_x == null),
      lari: aksi === 'lari',
      mulut: bicara ? mulutVO(milik, tg) : null,
      fase: ((data.x || 0) * 0.37 + nama.length * 0.11) % 1,
    });
  });

  const skala = (cfg.tinggi || 1) * (data.skala || 1);
  return (
    <group position={[pos.x, 0, pos.z]} rotation={[0, ROT[hadap] ?? 0, 0]} scale={skala}>
      <primitive object={rig.wadah} dispose={null} />
    </group>
  );
};
