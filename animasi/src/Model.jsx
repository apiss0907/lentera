import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { continueRender, delayRender, staticFile } from 'remotion';
import { useThree } from '@react-three/fiber';
import DAFTAR from './model.json';
import { posisiKarakter } from './Karakter.jsx';

export const MODEL = DAFTAR;
export const adaModel = (nama) => !!(nama && DAFTAR[nama] && DAFTAR[nama].file);

// Satu file dimuat sekali, dipakai banyak kali (di-clone per tokoh)
const CACHE = {};
const muat = (file) => {
  if (!CACHE[file]) {
    CACHE[file] = new Promise((ok, gagal) => new GLTFLoader().load(staticFile(file), ok, undefined, gagal));
  }
  return CACHE[file];
};

const useModel = (nama) => {
  const info = DAFTAR[nama];
  const [gltf, setGltf] = useState(null);
  const [h] = useState(() => delayRender('muat model ' + nama, { timeoutInMilliseconds: 60000 }));
  useEffect(() => {
    let hidup = true;
    muat(info.file).then((g) => { if (hidup) setGltf(g); }, (e) => { console.error('Model gagal dimuat', info.file, e); continueRender(h); });
    return () => { hidup = false; };
  }, [info.file, h]);
  const hasil = useMemo(() => {
    if (!gltf) return null;
    const obj = cloneSkinned(gltf.scene);
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    // skala otomatis: tinggi model = info.tinggi, telapak di y=0, tengah di x/z=0
    obj.updateMatrixWorld(true);
    const kotak = new THREE.Box3();
    obj.traverse((o) => {
      if (!o.isMesh) return;
      // pakai posisi verteks asli × matriks dunia (untuk mesh ber-tulang juga)
      let bb;
      if (o.isSkinnedMesh) {
        o.skeleton.update();
        o.computeBoundingBox();               // ikut pose tulang saat ini
        bb = o.boundingBox.clone().applyMatrix4(o.matrixWorld);
      } else {
        o.geometry.computeBoundingBox();
        bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      }
      kotak.union(bb);
    });
    const ukuran = kotak.getSize(new THREE.Vector3());
    const s = (info.tinggi || 1) / Math.max(ukuran.y, 1e-3);
    const pusat = kotak.getCenter(new THREE.Vector3());
    obj.position.set(-pusat.x * s, -kotak.min.y * s, -pusat.z * s);
    obj.scale.setScalar(s);
    const wadah = new THREE.Group();
    wadah.add(obj);
    wadah.visible = false;
    wadah.userData.tungguGaya = true;
    const mixer = new THREE.AnimationMixer(obj);
    return { wadah, mixer, klip: gltf.animations || [] };
  }, [gltf, info]);
  // Kanvas Remotion hanya menggambar saat frame berganti: setelah model terpasang, gambar ulang dulu baru lanjut
  const { advance } = useThree();
  useLayoutEffect(() => {
    if (!hasil || hasil.siap) return;
    hasil.siap = true;
    requestAnimationFrame(() => { advance(performance.now()); continueRender(h); });
  });
  return hasil;
};

const pilihKlip = (klip, info, aksi) => {
  const nama = (info.aksi || {})[aksi] || (info.aksi || {}).diam;
  return klip.find((k) => k.name === nama) || klip.find((k) => /idle|survey|stand/i.test(k.name)) || klip[0];
};

const ROT = { depan: 0, kanan: Math.PI / 2, kiri: -Math.PI / 2, belakang: Math.PI, serong_kanan: 0.6, serong_kiri: -0.6 };

/** Model .glb yang dipakai sebagai karakter (gantikan karakter bawaan). */
export const ModelKarakter = ({ nama, data, frame, durasi, fps, cfg }) => {
  const info = DAFTAR[nama];
  const m = useModel(nama);
  const aksiRef = useRef(null);
  const pos = posisiKarakter(data, frame, durasi);
  const aksi = pos.bergerak ? (data.aksi === 'lari' ? 'lari' : 'jalan') : data.aksi === 'jalan' || data.aksi === 'lari' ? 'diam' : (data.aksi || 'diam');
  const arah = data.ke_x != null ? Math.sign(data.ke_x - (data.x ?? 0)) : 0;
  const hadap = data.hadap || (pos.bergerak && arah ? (arah > 0 ? 'kanan' : 'kiri') : 'depan');
  const rotY = (ROT[hadap] ?? 0) + ((info.hadap_awal || 0) * Math.PI) / 180;

  useLayoutEffect(() => {
    if (!m) return;
    const k = pilihKlip(m.klip, info, aksi);
    if (!k) return;
    if (aksiRef.current !== k.name) {
      m.mixer.stopAllAction();
      const a = m.mixer.clipAction(k);
      const sekali = ['lompat', 'jatuh', 'duduk', 'kaget'].includes(aksi);
      a.setLoop(sekali ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      a.clampWhenFinished = true;
      a.reset().play();
      aksiRef.current = k.name;
    }
    m.mixer.setTime(frame / fps + (data.x || 0) * 0.37); // offset kecil supaya tokoh kembar tidak sinkron
  }, [m, aksi, frame, fps, info, data.x]);

  if (!m) return null;
  const skala = (cfg.tinggi || 1) * (data.skala || 1);
  return (
    <group position={[pos.x, 0, pos.z]} rotation={[0, rotY, 0]} scale={skala}>
      <primitive object={m.wadah} dispose={null} />
    </group>
  );
};

/** Model .glb sebagai properti/objek. */
export const ModelProperti = ({ data, frame, durasi, fps }) => {
  const info = DAFTAR[data.jenis];
  const m = useModel(data.jenis);
  useLayoutEffect(() => {
    if (!m || !m.klip.length) return;
    if (!m.jalan) { m.mixer.clipAction(pilihKlip(m.klip, info, data.aksi || 'diam')).play(); m.jalan = true; }
    m.mixer.setTime(frame / fps);
  }, [m, frame, fps, info, data.aksi]);
  if (!m) return null;
  const x0 = data.x ?? 0;
  let x = x0;
  if (data.ke_x != null) {
    const mulai = data.mulai ?? 0;
    const p = Math.min(1, Math.max(0, (frame / Math.max(1, durasi) - mulai) / Math.max(0.05, 1 - mulai)));
    x = x0 + (data.ke_x - x0) * (p * p * (3 - 2 * p));
  }
  const rotY = (ROT[data.hadap] ?? 0) + ((info.hadap_awal || 0) * Math.PI) / 180;
  return (
    <group position={[x, data.y ?? 0, data.z ?? 0]} rotation={[0, rotY, 0]} scale={data.skala || 1}>
      <primitive object={m.wadah} dispose={null} />
    </group>
  );
};
