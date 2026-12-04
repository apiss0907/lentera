import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Gumpalan kristal es ±20 cm: gugus prisma es segi enam (ujung runcing miring) yang tumbuh dari bongkah es beku,
 * duduk di genangan lelehan berembun beku.
 * Acuan: prisma heksagonal es/kuarsa, garis tumbuh melintang, inti keruh putih susu, gelembung udara terperangkap,
 * retakan dalam, bunga es (dendrit enam lengan), butiran salju kasar, tetes air lelehan.
 * Gerak (dari props.frame): gugus berputar pelan, bintang kilau berkelip, tetes jatuh + riak air, uap dingin.
 */
export const meta = {
  nama: 'kristal_es',
  jenis: 'properti',
  keterangan: 'gumpalan kristal es bening kebiruan ±21 cm, berkilau dan berputar pelan di genangan lelehan',
  ukuran: 0.25,
};

const TAU = Math.PI * 2;
/* acak berbenih, selalu 0..1 */
const acak = (i) => {
  const v = Math.sin(i * 12.9898 + 4.137) * 43758.5453;
  return v - Math.floor(v);
};
const antara = (i, a, b) => a + (b - a) * acak(i);
const ATAS = new THREE.Vector3(0, 1, 0);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- palet es ---------- */
const buatPalet = (warna) => {
  const p = {
    dalam: '#1273d6', sedang: '#33b0f2', muda: '#7bdcff', pucat: '#c2f1ff', putih: '#f4fdff', toska: '#52dcec',
  };
  if (warna) {
    const c = new THREE.Color(warna);
    Object.keys(p).forEach((k) => { p[k] = '#' + new THREE.Color(p[k]).lerp(c, 0.45).getHexString(); });
  }
  return p;
};

/* ---------- bahan ---------- */
const Es = ({ warna = '#ffffff', opacity = 0.7, nyala = '#0d3f63', kuat = 0.35, vc = false, kasar = 0.08, tulisDalam = false }) => (
  <meshStandardMaterial color={warna} transparent opacity={opacity} roughness={kasar} metalness={0.12}
    emissive={nyala} emissiveIntensity={kuat} vertexColors={vc} flatShading depthWrite={tulisDalam} />
);
const Beku = ({ warna, kasar = 0.85, nyala = '#27475c', kuat = 0.3 }) => (
  <meshStandardMaterial color={warna} roughness={kasar} metalness={0} emissive={nyala} emissiveIntensity={kuat} flatShading />
);

/* batang tipis dari titik a ke titik b */
const Batang = ({ a, b, r = 0.0004, r2, warna = '#f2fcff', opacity = 0.85, sisi = 5 }) => {
  const arah = b.clone().sub(a);
  const L = arah.length();
  if (L < 1e-5) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, arah.normalize());
  const tengah = a.clone().add(b).multiplyScalar(0.5);
  return (
    <mesh position={tengah} quaternion={q}>
      <cylinderGeometry args={[r2 ?? r, r, L, sisi]} />
      <meshStandardMaterial color={warna} roughness={0.15} metalness={0.1} emissive={warna} emissiveIntensity={0.25}
        transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};

/* ---------- bentuk prisma es segi enam tak beraturan ---------- */
const bentukKristal = (seed, h, r) => {
  const dasar = [];
  const bahu = [];
  const putar = acak(seed) * TAU;
  const miringBahu = antara(seed + 1, 0.04, 0.09);
  const arahPahat = acak(seed + 2) * TAU;
  for (let k = 0; k < 6; k++) {
    const a = putar + (k / 6) * TAU + antara(seed + 10 + k, -0.09, 0.09);
    const rk = r * antara(seed + 20 + k, 0.82, 1.16);
    const yb = h * (antara(seed + 3, 0.68, 0.77) + Math.cos(a - arahPahat) * miringBahu + antara(seed + 30 + k, -0.025, 0.025));
    dasar.push(v3(Math.sin(a) * rk * 0.86, 0, Math.cos(a) * rk * 0.86));
    bahu.push(v3(Math.sin(a) * rk, yb, Math.cos(a) * rk));
  }
  const puncak = v3(antara(seed + 4, -0.28, 0.28) * r, h, antara(seed + 5, -0.28, 0.28) * r);
  return { dasar, bahu, puncak, h, r };
};

const geoKristal = ({ dasar, bahu, puncak, h }, seed, palet) => {
  const awal = new THREE.LatheGeometry(
    [new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, 0.7), new THREE.Vector2(0, 1)], 6);
  const pos = awal.attributes.position;
  for (let i = 0; i <= 6; i++) {
    const k = i % 6;
    [v3(0, 0, 0), dasar[k], bahu[k], puncak].forEach((p, j) => pos.setXYZ(i * 4 + j, p.x, p.y, p.z));
  }
  const g = awal.toNonIndexed();
  awal.dispose();
  g.computeVertexNormals();
  // warna per bidang: pangkal biru pekat -> ujung putih, tiap sisi beda nada
  const p = g.attributes.position;
  const warna = new Float32Array(p.count * 3);
  const nada = [palet.sedang, palet.muda, palet.toska, palet.pucat, palet.sedang, palet.muda].map((c) => new THREE.Color(c));
  const pekat = new THREE.Color(palet.dalam);
  const putih = new THREE.Color(palet.putih);
  for (let i = 0; i < p.count; i++) {
    const seg = Math.floor(i / (p.count / 6));
    const t = Math.min(1, Math.max(0, p.getY(i) / h));
    const c = nada[(seg + Math.floor(acak(seed) * 6)) % 6].clone();
    if (t < 0.45) c.lerp(pekat, (0.45 - t) * 1.7);
    else c.lerp(putih, (t - 0.45) * 0.9);
    warna.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(warna, 3));
  return g;
};

/* titik pada sisi prisma ke-k: u melintang 0..1, v dari pangkal ke bahu 0..1, sedikit di luar permukaan */
const diSisi = (b, k, u, v, angkat = 0.0003) => {
  const j = (k + 1) % 6;
  const kiri = b.dasar[k].clone().lerp(b.bahu[k], v);
  const kanan = b.dasar[j].clone().lerp(b.bahu[j], v);
  const p = kiri.lerp(kanan, u);
  return p.add(v3(p.x, 0, p.z).normalize().multiplyScalar(angkat));
};

/* bunga es: enam lengan bercabang, menempel pada bidang XY lokal */
const BungaEs = ({ r = 0.006, tebal = 0.00022, warna = '#ffffff' }) => (
  <group>
    {Array.from({ length: 6 }).map((_, i) => (
      <group key={i} rotation={[0, 0, (i / 6) * TAU]}>
        <mesh position={[0, r * 0.5, 0]}>
          <boxGeometry args={[tebal, r, tebal]} />
          <Beku warna={warna} nyala="#cdefff" kuat={0.35} />
        </mesh>
        {[0.42, 0.7].map((t, n) => [-1, 1].map((s) => (
          <mesh key={`${n}${s}`} position={[s * r * 0.11 * (1 - n * 0.3), r * (t + 0.09), 0]} rotation={[0, 0, -s * 0.9]}>
            <boxGeometry args={[tebal * 0.7, r * (0.28 - n * 0.08), tebal * 0.7]} />
            <Beku warna={warna} nyala="#cdefff" kuat={0.35} />
          </mesh>
        )))}
      </group>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r * 0.17, r * 0.17, tebal * 1.4, 6]} />
      <Beku warna={warna} nyala="#cdefff" kuat={0.35} />
    </mesh>
  </group>
);

/* satu batang kristal lengkap dengan detailnya */
const Kristal = ({ seed, pangkal, miring, azimut, h, r, palet, malam, rinci = true, bunga = false }) => {
  const b = useMemo(() => bentukKristal(seed, h, r), [seed, h, r]);
  const geo = useMemo(() => geoKristal(b, seed, palet), [b, seed, palet]);
  const q = useMemo(() => {
    const arah = v3(Math.sin(miring) * Math.sin(azimut), Math.cos(miring), Math.sin(miring) * Math.cos(azimut));
    return new THREE.Quaternion().setFromUnitVectors(ATAS, arah);
  }, [miring, azimut]);
  const sisi = [0, 1, 2, 3, 4, 5];
  const tepi = r > 0.008 ? 0.0009 : 0.0005;
  return (
    <group position={pangkal} quaternion={q}>
      {/* inti keruh (es putih susu) */}
      <mesh position={[0, h * 0.34, 0]} scale={[r * 0.36, h * 0.34, r * 0.36]} rotation={[0, acak(seed + 7) * 3, 0]}>
        <octahedronGeometry args={[1, 0]} />
        <Es warna={palet.putih} opacity={0.42} nyala="#9fdcff" kuat={malam ? 0.9 : 0.35} />
      </mesh>

      {/* badan bening */}
      <mesh geometry={geo} renderOrder={1}>
        <Es vc opacity={0.76} nyala={palet.dalam} kuat={malam ? 0.85 : 0.42} />
      </mesh>

      {/* rusuk yang menangkap cahaya */}
      {sisi.map((k) => (
        <group key={`r${k}`}>
          <Batang a={b.dasar[k]} b={b.bahu[k]} r={tepi} warna={k % 2 ? palet.putih : palet.pucat} opacity={0.8} />
          <Batang a={b.bahu[k]} b={b.puncak} r={tepi} r2={tepi * 0.4} warna={palet.putih} opacity={0.9} />
          <Batang a={b.bahu[k]} b={b.bahu[(k + 1) % 6]} r={tepi * 0.75} warna={palet.pucat} opacity={0.7} />
        </group>
      ))}

      {rinci && (
        <>
          {/* garis tumbuh melintang */}
          {sisi.map((k) => Array.from({ length: 4 }).map((_, n) => {
            const s = seed + k * 13 + n * 7;
            const v = 0.3 + n * 0.17 + antara(s, -0.05, 0.05);
            const u0 = antara(s + 1, 0.04, 0.4);
            const u1 = u0 + antara(s + 2, 0.22, 0.55);
            return (
              <Batang key={`g${k}-${n}`} a={diSisi(b, k, u0, v)} b={diSisi(b, k, u1, v + antara(s + 3, -0.025, 0.025))}
                r={0.00042} warna={palet.putih} opacity={0.75} sisi={3} />
            );
          }))}
          {/* retakan dalam bercabang */}
          {[0, 1].map((n) => {
            const s = seed + 200 + n * 11;
            let p = v3(antara(s, -0.5, 0.5) * r, h * antara(s + 1, 0.25, 0.5), antara(s + 2, -0.5, 0.5) * r);
            return Array.from({ length: 4 }).map((_, m) => {
              const lanjut = p.clone().add(v3(antara(s + m * 3 + 3, -0.4, 0.4) * r, h * 0.055, antara(s + m * 3 + 4, -0.4, 0.4) * r));
              const el = <Batang key={`c${n}-${m}`} a={p} b={lanjut} r={0.0007} r2={0.0002} warna="#e8faff" opacity={0.85} sisi={3} />;
              p = lanjut;
              return el;
            });
          })}
          {/* gelembung udara terperangkap */}
          {Array.from({ length: 11 }).map((_, n) => {
            const s = seed + 300 + n * 5;
            const sd = acak(s) * TAU;
            const jr = acak(s + 1) * r * 0.62;
            return (
              <mesh key={`b${n}`} position={[Math.sin(sd) * jr, h * antara(s + 2, 0.12, 0.72), Math.cos(sd) * jr]}>
                <sphereGeometry args={[antara(s + 3, 0.0007, 0.0018), 10, 8]} />
                <meshStandardMaterial color="#ffffff" roughness={0.1} emissive="#bfe9ff" emissiveIntensity={0.55} transparent opacity={0.85} />
              </mesh>
            );
          })}
          {/* embun beku menggumpal di pangkal tiap sisi */}
          {sisi.map((k) => Array.from({ length: 9 }).map((_, n) => {
            const s = seed + 400 + k * 17 + n * 3;
            return (
              <mesh key={`e${k}-${n}`} position={diSisi(b, k, acak(s), 0.12 + acak(s + 1) * acak(s + 2) * 0.34, 0.0002)}
                rotation={[acak(s + 3) * 3, acak(s + 4) * 3, 0]}>
                <tetrahedronGeometry args={[antara(s + 5, 0.0011, 0.0027), 0]} />
                <Beku warna={n % 2 ? palet.putih : palet.pucat} />
              </mesh>
            );
          }))}
          {/* anak kristal yang tumbuh menempel di sisi */}
          {[0, 2, 4].map((k, n) => {
            const s = seed + 500 + n * 9;
            const p = diSisi(b, k, antara(s, 0.3, 0.7), antara(s + 1, 0.28, 0.62), -0.001);
            const arah = v3(p.x, 0, p.z).normalize().multiplyScalar(0.75).add(v3(0, 0.75, 0)).normalize();
            const hh = h * antara(s + 2, 0.13, 0.2);
            return (
              <group key={`a${k}`} position={p} quaternion={new THREE.Quaternion().setFromUnitVectors(ATAS, arah)}>
                <mesh position={[0, hh * 0.32, 0]}>
                  <cylinderGeometry args={[hh * 0.17, hh * 0.15, hh * 0.64, 6]} />
                  <Es warna={n % 2 ? palet.muda : palet.toska} opacity={0.78} />
                </mesh>
                <mesh position={[0, hh * 0.82, 0]}>
                  <coneGeometry args={[hh * 0.17, hh * 0.36, 6]} />
                  <Es warna={palet.pucat} opacity={0.85} />
                </mesh>
              </group>
            );
          })}
        </>
      )}

      {/* bunga es menempel di dua sisi */}
      {bunga && [1, 4].map((k, n) => {
        const p = diSisi(b, k, 0.5, 0.58 - n * 0.14, 0.0007);
        const j = (k + 1) % 6;
        const datar = b.bahu[j].clone().sub(b.bahu[k]).setY(0).normalize();
        const tegak = b.bahu[k].clone().add(b.bahu[j]).sub(b.dasar[k]).sub(b.dasar[j]).normalize();
        const normal = datar.clone().cross(tegak).normalize();
        if (normal.dot(v3(p.x, 0, p.z)) < 0) normal.negate();
        return (
          <group key={`f${k}`} position={p} quaternion={new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), normal)}>
            <BungaEs r={r * 0.62} tebal={0.00055} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- susunan gugus ---------- */
/* [azimut, miring, tinggi, radius, jarakPangkal, tinggiPangkal] */
const BESAR = [
  [0.3, 0.07, 0.182, 0.026, 0.004, 0.028],
  [1.55, 0.52, 0.128, 0.019, 0.022, 0.032],
  [2.75, 0.4, 0.142, 0.018, 0.022, 0.034],
  [3.95, 0.68, 0.108, 0.017, 0.026, 0.03],
  [5.15, 0.46, 0.135, 0.02, 0.022, 0.032],
  [0.85, 0.86, 0.09, 0.014, 0.032, 0.028],
];
const KECIL = Array.from({ length: 16 }).map((_, i) => {
  const s = 700 + i * 8;
  return [
    (i / 16) * TAU + antara(s, -0.18, 0.18), antara(s + 1, 0.75, 1.18), antara(s + 2, 0.032, 0.062),
    antara(s + 3, 0.0055, 0.0095), antara(s + 4, 0.036, 0.05), antara(s + 5, 0.017, 0.031),
  ];
});
const pangkalDari = ([az, , , , jr, y]) => [Math.sin(az) * jr, y, Math.cos(az) * jr];

/* bongkah es dasar: icosahedron yang dipahat tak rata, bagian bawah diratakan */
const geoBongkah = (radius, seed) => {
  const g = new THREE.IcosahedronGeometry(radius, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = v3(p.getX(i), p.getY(i), p.getZ(i));
    const kunci = Math.round(v.x * 4000) * 3 + Math.round(v.y * 4000) * 7 + Math.round(v.z * 4000) * 11;
    v.multiplyScalar(antara(kunci + seed, 0.82, 1.15));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

const Bongkah = ({ palet, malam }) => {
  const utama = useMemo(() => geoBongkah(0.052, 3), []);
  const dalam = useMemo(() => geoBongkah(0.034, 9), []);
  return (
    <group>
      <mesh geometry={dalam} position={[0, 0.026, 0]} scale={[1, 0.62, 1]}>
        <Es warna={palet.dalam} opacity={0.92} nyala={palet.dalam} kuat={malam ? 0.9 : 0.3} tulisDalam />
      </mesh>
      <mesh geometry={utama} position={[0, 0.029, 0]} scale={[1.08, 0.48, 1.02]}>
        <Es warna={palet.sedang} opacity={0.7} kuat={malam ? 0.7 : 0.3} />
      </mesh>
      {/* pecahan bersudut di lereng bongkah */}
      {Array.from({ length: 34 }).map((_, i) => {
        const s = 900 + i * 6;
        const a = (i / 34) * TAU + antara(s, -0.15, 0.15);
        const jr = antara(s + 1, 0.035, 0.056);
        const u = antara(s + 2, 0.0045, 0.0105);
        return (
          <mesh key={i} position={[Math.sin(a) * jr, u * 0.9 + (0.056 - jr) * antara(s + 3, 0.5, 1.2), Math.cos(a) * jr]}
            rotation={[antara(s + 4, -0.6, 0.6), acak(s + 5) * TAU, antara(s + 3, -0.6, 0.6)]} scale={[1, antara(s + 4, 0.6, 1.1), 1]}>
            <dodecahedronGeometry args={[u, 0]} />
            <Es warna={[palet.muda, palet.toska, palet.pucat, palet.sedang][i % 4]} opacity={0.82} />
          </mesh>
        );
      })}
      {/* salju kasar yang menempel di sela-sela */}
      {Array.from({ length: 240 }).map((_, i) => {
        const s = 1200 + i * 5;
        const a = acak(s) * TAU;
        const jr = antara(s + 1, 0.022, 0.06);
        const y = 0.004 + Math.max(0, 0.06 - jr) * antara(s + 2, 0.55, 1.15);
        return (
          <mesh key={`s${i}`} position={[Math.sin(a) * jr, y, Math.cos(a) * jr]} rotation={[acak(s + 3) * 3, acak(s + 4) * 3, 0]}>
            <icosahedronGeometry args={[antara(s + 2, 0.0016, 0.0038), 0]} />
            <Beku warna={[palet.putih, palet.pucat, '#ffffff'][i % 3]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- genangan lelehan + serpihan (diam di tanah) ---------- */
const bentukGenangan = (R, seed) => {
  const titik = Array.from({ length: 18 }).map((_, i) => {
    const a = (i / 18) * TAU;
    const r = R * antara(seed + i, 0.84, 1.1);
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  const s = new THREE.Shape();
  s.moveTo(titik[0].x, titik[0].y);
  s.splineThru([...titik.slice(1), titik[0]]);
  return s;
};

const Genangan = ({ palet }) => {
  const luar = useMemo(() => bentukGenangan(0.098, 31), []);
  const dalam = useMemo(() => bentukGenangan(0.072, 57), []);
  const opsi = (d) => ({ depth: d, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0016, bevelSegments: 2, curveSegments: 8 });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0004, 0]}>
        <extrudeGeometry args={[luar, opsi(0.0008)]} />
        <Es warna={palet.muda} opacity={0.66} nyala={palet.dalam} kuat={0.3} kasar={0.04} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0014, 0]}>
        <extrudeGeometry args={[dalam, opsi(0.0006)]} />
        <Es warna={palet.pucat} opacity={0.62} nyala={palet.sedang} kuat={0.25} kasar={0.04} />
      </mesh>
      {/* tetes air terpisah di tepi */}
      {Array.from({ length: 22 }).map((_, i) => {
        const s = 1600 + i * 4;
        const a = acak(s) * TAU;
        const jr = antara(s + 1, 0.098, 0.128);
        const u = antara(s + 2, 0.0012, 0.0038);
        return (
          <group key={i} position={[Math.sin(a) * jr, 0, Math.cos(a) * jr]}>
            <mesh position={[0, u * 0.25, 0]} scale={[1, 0.5, 1]}>
              <sphereGeometry args={[u, 14, 10]} />
              <Es warna={palet.muda} opacity={0.7} kasar={0.02} />
            </mesh>
            <mesh position={[-u * 0.3, u * 0.68, u * 0.25]}>
              <sphereGeometry args={[u * 0.17, 8, 6]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.7} />
            </mesh>
          </group>
        );
      })}
      {/* serpihan es patah tergeletak */}
      {Array.from({ length: 11 }).map((_, i) => {
        const s = 1800 + i * 7;
        const a = (i / 11) * TAU + antara(s, -0.25, 0.25);
        const jr = antara(s + 1, 0.072, 0.108);
        const u = antara(s + 2, 0.0035, 0.0068);
        const L = u * antara(s + 3, 2.2, 3.4);
        return (
          <group key={`p${i}`} position={[Math.sin(a) * jr, u * 0.87 + 0.0012, Math.cos(a) * jr]} rotation={[0, acak(s + 4) * TAU, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[u, u * 0.9, L, 6]} />
              <Es warna={[palet.muda, palet.sedang, palet.toska][i % 3]} opacity={0.82} />
            </mesh>
            <mesh position={[-L * 0.5 - u * 0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[u, u * 1.4, 6]} />
              <Es warna={palet.pucat} opacity={0.88} />
            </mesh>
            <Batang a={v3(-L * 0.5, u * 0.88, 0)} b={v3(L * 0.5, u * 0.8, 0)} r={0.0003} />
          </group>
        );
      })}
      {/* butiran beku bertebaran */}
      {Array.from({ length: 110 }).map((_, i) => {
        const s = 2000 + i * 5;
        const a = acak(s) * TAU;
        const jr = antara(s + 1, 0.056, 0.118);
        const u = antara(s + 2, 0.0007, 0.0021);
        return (
          <mesh key={`k${i}`} position={[Math.sin(a) * jr, u * 0.8 + 0.001, Math.cos(a) * jr]} rotation={[acak(s + 3) * 3, acak(s + 4) * 3, 0]}>
            <dodecahedronGeometry args={[u, 0]} />
            <Beku warna={[palet.putih, palet.pucat, palet.muda][i % 3]} />
          </mesh>
        );
      })}
      {/* bunga es di permukaan genangan */}
      {Array.from({ length: 7 }).map((_, i) => {
        const s = 2600 + i * 3;
        const a = (i / 7) * TAU + 0.4;
        const jr = antara(s, 0.068, 0.088);
        return (
          <group key={`f${i}`} position={[Math.sin(a) * jr, 0.0034, Math.cos(a) * jr]} rotation={[-Math.PI / 2, 0, acak(s + 1) * 2]}>
            <BungaEs r={antara(s + 2, 0.006, 0.011)} tebal={0.0005} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- bintang kilau: tiga jarum bersilang, terlihat dari semua arah ---------- */
const Kilau = ({ posisi, kuat, u }) => {
  if (kuat < 0.04) return null;
  return (
    <group position={posisi} scale={u * kuat} rotation={[0, 0, kuat * 0.5]}>
      {[[1, 0.075, 0.075], [0.075, 1.35, 0.075], [0.075, 0.075, 1]].map((s, i) => (
        <mesh key={i} scale={s} renderOrder={5}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
      <mesh renderOrder={5}>
        <sphereGeometry args={[0.2, 12, 8]} />
        <meshBasicMaterial color="#eafaff" toneMapped={false} />
      </mesh>
    </group>
  );
};

/* posisi ujung kristal (ruang gugus) */
const ujung = (d, seed) => {
  const [az, miring, h, r] = d;
  const b = bentukKristal(seed, h, r);
  const arah = v3(Math.sin(miring) * Math.sin(az), Math.cos(miring), Math.sin(miring) * Math.cos(az));
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, arah);
  const dunia = (p) => p.clone().applyQuaternion(q).add(v3(...pangkalDari(d)));
  return { puncak: dunia(b.puncak), bahu: b.bahu.map(dunia) };
};
const benihBesar = (i) => 11 + i * 41;

export default function KristalEs({ warna, malam, frame = 0, fps = 30, bergerak }) {
  const palet = useMemo(() => buatPalet(warna), [warna]);
  const t = (frame || 0) / (fps || 30);
  const laju = bergerak ? 0.9 : 0.5;                 // rad/detik, pelan
  const putar = t * laju;

  /* titik kilau menempel di ujung & sudut kristal */
  const titikKilau = useMemo(() => {
    const daftar = [];
    BESAR.forEach((d, i) => {
      const u = ujung(d, benihBesar(i));
      daftar.push(u.puncak, u.bahu[(i * 2) % 6], u.bahu[(i * 2 + 3) % 6]);
    });
    return daftar;
  }, []);

  /* tetes lelehan dari ujung kristal paling rebah */
  const asal = useMemo(() => ujung(BESAR[5], benihBesar(5)).puncak, []);
  const periode = 1.6;
  const fase = (t % periode) / periode;
  const tumbuh = Math.min(1, fase / 0.6);
  const jatuh = fase < 0.6 ? 0 : Math.min(1, (fase - 0.6) / 0.2);
  const yGantung = asal.y - 0.0055 * (0.35 + tumbuh * 0.65);   // ujung atas tetes tetap menempel di ujung kristal
  const yTetes = yGantung - (yGantung - 0.0065) * jatuh * jatuh;
  const riak = fase >= 0.8 ? (fase - 0.8) / 0.2 : -1;
  /* titik jatuh di tanah mengikuti putaran gugus saat tetes mendarat */
  const sudutJatuh = (Math.floor(t / periode) * periode + periode * 0.8) * laju;
  const titikJatuh = asal.clone().applyAxisAngle(ATAS, sudutJatuh);

  return (
    <group>
      <Genangan palet={palet} />

      {/* gugus yang berputar pelan */}
      <group rotation={[0, putar, 0]}>
        <Bongkah palet={palet} malam={malam} />
        {BESAR.map((d, i) => (
          <Kristal key={`B${i}`} seed={benihBesar(i)} pangkal={pangkalDari(d)} azimut={d[0]} miring={d[1]} h={d[2]} r={d[3]}
            palet={palet} malam={malam} bunga={i < 5} />
        ))}
        {KECIL.map((d, i) => (
          <Kristal key={`K${i}`} seed={400 + i * 29} pangkal={pangkalDari(d)} azimut={d[0]} miring={d[1]} h={d[2]} r={d[3]}
            palet={palet} malam={malam} rinci={false} />
        ))}

        {/* tetes menggantung lalu jatuh */}
        {jatuh < 1 && (
          <group position={[asal.x, yTetes, asal.z]} scale={0.35 + tumbuh * 0.65}>
            <mesh scale={[1, 1.15, 1]}>
              <sphereGeometry args={[0.0028, 16, 12]} />
              <Es warna={palet.muda} opacity={0.85} kasar={0.02} />
            </mesh>
            <mesh position={[0, 0.0039, 0]}>
              <coneGeometry args={[0.0021, 0.0042, 16, 1, true]} />
              <Es warna={palet.muda} opacity={0.75} kasar={0.02} />
            </mesh>
          </group>
        )}

        {/* kilau berkelip bergantian */}
        {titikKilau.map((p, i) => {
          const gel = Math.sin(t * antara(i + 50, 2.4, 4.6) + acak(i + 60) * TAU);
          return <Kilau key={i} posisi={p} kuat={Math.pow(Math.max(0, gel), 5)} u={antara(i + 70, 0.008, 0.015)} />;
        })}
      </group>

      {/* riak air saat tetes mendarat */}
      {riak >= 0 && (
        <mesh position={[titikJatuh.x, 0.0036, titikJatuh.z]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.003 + riak * 0.014, 0.0007 * (1 - riak) + 0.0001, 6, 32]} />
          <meshStandardMaterial color="#ffffff" emissive="#bfe9ff" emissiveIntensity={0.6} transparent opacity={0.9 * (1 - riak)} depthWrite={false} />
        </mesh>
      )}

      {/* uap dingin tipis merayap di dasar */}
      {Array.from({ length: 12 }).map((_, i) => {
        const daur = (t * 0.16 + acak(i + 80)) % 1;
        const a = (i / 12) * TAU + t * 0.12;
        const jr = 0.058 + daur * 0.056;
        const u = 0.009 + daur * 0.011;
        return (
          <mesh key={`u${i}`} position={[Math.sin(a) * jr, 0.007 + daur * 0.008, Math.cos(a) * jr]} scale={[u, u * 0.36, u]} renderOrder={4}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color="#ffffff" emissive="#dff4ff" emissiveIntensity={0.5} transparent
              opacity={0.17 * Math.sin(daur * Math.PI)} depthWrite={false} />
          </mesh>
        );
      })}

      {/* cahaya dingin dari dalam saat malam */}
      {malam && <pointLight position={[0, 0.08, 0]} color={palet.muda} intensity={0.04} distance={0.8} />}
    </group>
  );
}
