import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Bakteri beku — bakteri kartun lonjong (basil) hijau pucat #7FB8A6 yang tertidur di dalam balok es bening ±30 cm.
 *
 * Acuan dunia nyata: sel basil (batang berujung bulat, sedikit melengkung) dengan pili pendek, bintik isi sel dan satu
 * flagela bergelombang; balok es cetak yang mulai meleleh: sudut membulat tak rata, inti keruh putih, gelembung udara
 * memanjang ke arah inti, retakan dalam, goresan, bunga es di sudut, salju halus di atas, genangan lelehan, serta
 * kerikil & tanah beku di kakinya.
 *
 * Arah: wajah menghadap serong depan-kanan (antara +Z dan +X) supaya terbaca di kamera pada hadap "kanan" maupun diputar.
 * Gerak (dari frame): HANYA huruf "Z" yang naik, kilau es, tetes lelehan dan uap dingin. Bakteri & balok diam (beku).
 */
export const meta = {
  nama: 'bakteri_beku',
  jenis: 'properti',
  keterangan: 'bakteri kartun lonjong hijau pucat berwajah lucu mengantuk, tidur diam di dalam balok es bening ±30 cm, dengan simbol zzz',
  ukuran: 0.33,
};

const TAU = Math.PI * 2;
const HADAP = 0.42; // putaran seluruh aset: wajah serong ke arah +X
const ATAS = new THREE.Vector3(0, 1, 0);
const DEPAN = new THREE.Vector3(0, 0, 1);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const acak = (i) => { const s = Math.sin(i * 12.9898 + 4.137) * 43758.5453; return s - Math.floor(s); };
const antara = (i, a, b) => a + (b - a) * acak(i);
const jepit = (x, a, b) => Math.min(b, Math.max(a, x));
const TETAP = { tetapMaterial: true }; // bahan tembus pandang tidak boleh diganti gaya gambar

/* ================= bahan ================= */
const M = ({ c, r = 0.6, m = 0, e, ei = 0.12, flat = false }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || c} emissiveIntensity={ei} flatShading={flat} />
);
const Bening = ({ c = '#ffffff', op = 0.5, r = 0.08, e, ei = 0.35, side, flat = false }) => (
  <meshStandardMaterial color={c} transparent opacity={op} roughness={r} metalness={0.05} emissive={e || c}
    emissiveIntensity={ei} depthWrite={false} side={side ?? THREE.FrontSide} flatShading={flat} />
);

/* tabung mengikuti deretan titik, ujungnya dibulatkan */
const Tali = ({ titik, r, c, op, ujung = true, seg = 32, sisi = 8, urut = 0, ei = 0.12 }) => {
  const kurva = useMemo(() => new THREE.CatmullRomCurve3(titik), [titik]);
  const bahan = op == null ? <M c={c} ei={ei} /> : <Bening c={c} op={op} ei={0.5} />;
  const data = op == null ? undefined : TETAP;
  return (
    <group>
      <mesh renderOrder={urut} userData={data}>
        <tubeGeometry args={[kurva, seg, r, sisi, false]} />
        {bahan}
      </mesh>
      {ujung && [titik[0], titik[titik.length - 1]].map((p, i) => (
        <mesh key={i} position={p} renderOrder={urut} userData={data}>
          <sphereGeometry args={[r, 10, 8]} />
          {bahan}
        </mesh>
      ))}
    </group>
  );
};

/* ================= BAKTERI ================= */
const A = 0.092;   // setengah panjang
const B = 0.057;   // jari-jari badan
const LENGKUNG = 0.007;
const jari = (x) => B * Math.pow(Math.max(0, 1 - (x / A) ** 2), 0.34);
const turun = (x) => -LENGKUNG * (x / A) ** 2;
/* titik di permukaan: x sepanjang badan, sudut 0 = atas, PI/2 = depan */
const kulit = (x, sudut, angkat = 0) => {
  const r = jari(x) + angkat;
  return v3(x, turun(x) + Math.cos(sudut) * r, Math.sin(sudut) * r);
};
/* titik muka depan dari koordinat (x, y) */
const muka = (x, y, angkat = 0.001) => {
  const r = jari(x);
  const yy = jepit(y - turun(x), -r * 0.98, r * 0.98);
  return v3(x, y, Math.sqrt(r * r - yy * yy) + angkat);
};
const normalKulit = (p) => {
  const e = 0.0005;
  const x = jepit(p.x, -A * 0.97, A * 0.97);
  const sudut = Math.atan2(p.z, p.y - turun(x));
  const dx = kulit(x + e, sudut).sub(kulit(x - e, sudut));
  const ds = kulit(x, sudut + 0.01).sub(kulit(x, sudut - 0.01));
  const n = ds.cross(dx).normalize();
  if (n.dot(v3(p.x * 0.3, p.y - turun(x), p.z)) < 0) n.negate();
  return n;
};
const tempel = (p, arah = DEPAN) => new THREE.Quaternion().setFromUnitVectors(arah, normalKulit(p));

const paletBakteri = (warna) => {
  const dasar = new THREE.Color(warna || '#7FB8A6');
  const n = (l, s = 0, h = 0) => '#' + dasar.clone().offsetHSL(h, s, l).getHexString();
  return {
    dasar: n(0), terang: n(0.1, 0.03), pucat: n(0.2, 0.05, -0.02), tua: n(-0.1, 0.02, 0.01), pekat: n(-0.2, 0.05, 0.02),
    garis: '#1f433c',
  };
};

const geoBadan = (pal) => {
  const NX = 72;
  const NS = 64;
  const pos = [];
  const warna = [];
  const idx = [];
  const dasar = new THREE.Color(pal.dasar);
  const terang = new THREE.Color(pal.pucat);
  const tua = new THREE.Color(pal.tua);
  for (let i = 0; i <= NX; i++) {
    const x = -A * Math.cos((i / NX) * Math.PI);
    for (let j = 0; j <= NS; j++) {
      const s = (j / NS) * TAU;
      const p = kulit(x, s);
      pos.push(p.x, p.y, p.z);
      const atas = Math.cos(s);
      const c = dasar.clone();
      if (atas > 0.1) c.lerp(tua, (atas - 0.1) * 0.6);
      else c.lerp(terang, jepit((0.1 - atas) * 0.7, 0, 0.7)); // perut lebih pucat
      const belang = Math.sin(x * 190 + s * 3) * Math.sin(x * 97 - s * 5);
      c.offsetHSL(0, 0, belang * 0.018);
      warna.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NS; j++) {
      const a = i * (NS + 1) + j;
      const b = a + NS + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  // pastikan normal menghadap luar, termasuk kedua kutub
  for (let i = 0; i <= NX; i++) {
    for (let j = 0; j <= NS; j++) {
      const k = i * (NS + 1) + j;
      if (i === 0 || i === NX) nr.setXYZ(k, i === 0 ? -1 : 1, 0, 0);
    }
  }
  return g;
};

/* bercak pipih menempel di kulit */
const Bercak = ({ p, rx, ry, c, tebal = 0.0012, putar = 0, ei = 0.12, op }) => (
  <group position={p} quaternion={tempel(p)}>
    <mesh rotation={[0, 0, putar]} scale={[rx, ry, tebal]} userData={op == null ? undefined : TETAP}>
      <sphereGeometry args={[1, 24, 16]} />
      {op == null ? <M c={c} ei={ei} /> : <Bening c={c} op={op} ei={ei} />}
    </mesh>
  </group>
);

const MATA_X = [-0.006, 0.05];
const MATA_Y = 0.01;

const Wajah = ({ pal }) => {
  const g = useMemo(() => {
    const mata = MATA_X.map((cx) => ({
      /* garis kelopak tertutup: lengkung ke bawah */
      kelopak: Array.from({ length: 13 }).map((_, i) => {
        const u = i / 12 * 2 - 1;
        return muka(cx + u * 0.0145, MATA_Y - (1 - u * u) * 0.0085, 0.0024);
      }),
      /* lipatan kelopak atas */
      lipat: Array.from({ length: 11 }).map((_, i) => {
        const u = i / 10 * 2 - 1;
        return muka(cx + u * 0.012, MATA_Y + 0.0065 + (1 - u * u) * 0.0042, 0.0013);
      }),
      bulu: [-0.7, 0, 0.7].map((u) => {
        const y = MATA_Y - (1 - u * u) * 0.0085;
        return [muka(cx + u * 0.0145, y, 0.0024), muka(cx + u * 0.0195, y - 0.0062, 0.0024)];
      }),
      alis: Array.from({ length: 9 }).map((_, i) => {
        const u = i / 8 * 2 - 1;
        const miring = (cx < 0.02 ? 1 : -1) * u * 0.0032; // alis turun di sisi luar = mengantuk
        return muka(cx + u * 0.0095, MATA_Y + 0.019 + (1 - u * u) * 0.0022 + miring, 0.0018);
      }),
    }));
    return { mata };
  }, []);
  const mulut = muka(0.022, -0.019, 0.0008);
  return (
    <group>
      {g.mata.map((m, i) => (
        <group key={i}>
          {/* kelopak mata menggembung */}
          <Bercak p={muka(MATA_X[i], MATA_Y, -0.0004)} rx={0.0158} ry={0.0116} tebal={0.0028} c={pal.terang} />
          <Tali titik={m.kelopak} r={0.0022} c={pal.garis} />
          <Tali titik={m.lipat} r={0.0008} c={pal.tua} />
          {m.bulu.map((b, k) => <Tali key={k} titik={b} r={0.0011} c={pal.garis} seg={4} sisi={6} />)}
          <Tali titik={m.alis} r={0.0016} c={pal.pekat} />
          {/* kantung mata tipis */}
          <Tali titik={[-1, 0, 1].map((u) => muka(MATA_X[i] + u * 0.008, MATA_Y - 0.0165 - (1 - u * u) * 0.0022, 0.0006))}
            r={0.00065} c={pal.tua} seg={10} sisi={5} />
        </group>
      ))}
      {/* pipi merona + garis rona */}
      {[-0.022, 0.065].map((x, i) => (
        <group key={`pipi${i}`}>
          <Bercak p={muka(x, -0.012, 0.0002)} rx={0.0105} ry={0.0066} c="#f29a9c" ei={0.25} />
          {[-1, 0, 1].map((k) => (
            <Tali key={k} titik={[muka(x + k * 0.0042 - 0.0012, -0.0148, 0.0019), muka(x + k * 0.0042 + 0.0012, -0.0092, 0.0019)]}
              r={0.0006} c="#d9707a" seg={3} sisi={5} />
          ))}
        </group>
      ))}
      {/* mulut mungil menganga karena mendengkur */}
      <group position={mulut} quaternion={tempel(mulut)}>
        <mesh scale={[0.0074, 0.0088, 0.0024]}>
          <sphereGeometry args={[1, 24, 16]} />
          <M c="#33252e" ei={0.05} />
        </mesh>
        <mesh position={[0, -0.0036, 0.0016]} scale={[0.0048, 0.0034, 0.0016]}>
          <sphereGeometry args={[1, 18, 12]} />
          <M c="#e9858c" ei={0.2} />
        </mesh>
        <mesh scale={[1, 1.19, 0.8]} position={[0, 0, 0.0012]}>
          <torusGeometry args={[0.0074, 0.0011, 10, 32]} />
          <M c={pal.garis} />
        </mesh>
      </group>
      {/* hidung titik kecil */}
      <Bercak p={muka(0.022, -0.0045, 0.0004)} rx={0.0028} ry={0.002} tebal={0.0018} c={pal.tua} />
    </group>
  );
};

const Bakteri = ({ pal }) => {
  const badan = useMemo(() => geoBadan(pal), [pal]);

  /* pili pendek membulat di sekeliling sel, wajah dibiarkan bersih */
  const pili = useMemo(() => {
    const hasil = [];
    for (let i = 0; i < 110; i++) {
      const x = A * 0.95 * (1 - 2 * (i + 0.5) / 110);
      const s = i * 2.39996 + acak(i) * 0.3;
      const depan = Math.sin(s);
      const atasBawah = Math.cos(s);
      if (Math.abs(depan) > 0.45 && x > -0.05) continue;            // kedua sisi muka bersih
      if (depan > 0.05 && Math.abs(atasBawah) < 0.86) continue;
      const p = kulit(x, s);
      const n = normalKulit(p);
      const L = antara(i + 5, 0.0038, 0.0072);
      const bengkok = v3(antara(i + 9, -1, 1), antara(i + 11, -1, 1), antara(i + 13, -1, 1)).multiplyScalar(0.0034);
      hasil.push({ i, titik: [p.clone().addScaledVector(n, -0.001), p.clone().addScaledVector(n, L * 0.55).addScaledVector(bengkok, 0.4),
        p.clone().addScaledVector(n, L).add(bengkok)] });
    }
    return hasil;
  }, []);

  const flagela = useMemo(() => {
    const awal = kulit(-A * 0.985, Math.PI * 0.6);
    return Array.from({ length: 28 }).map((_, i) => {
      const u = i / 27;
      return v3(awal.x + 0.002 - u * 0.032, awal.y + Math.sin(u * Math.PI * 3.2) * 0.013 * (0.4 + u * 0.6) + u * 0.012,
        awal.z + (Math.cos(u * Math.PI * 3.2) - 1) * 0.006);
    });
  }, []);

  const flagelaKecil = useMemo(() => {
    const awal = kulit(-A * 0.93, Math.PI * 1.15);
    return Array.from({ length: 18 }).map((_, i) => {
      const u = i / 17;
      return v3(awal.x - u * 0.028, awal.y - u * 0.012 + Math.sin(u * Math.PI * 2.4) * 0.007, awal.z - u * 0.01);
    });
  }, []);

  return (
    <group>
      {/* badan utama */}
      <mesh geometry={badan}>
        <meshStandardMaterial vertexColors roughness={0.55} metalness={0} emissive={pal.dasar} emissiveIntensity={0.1} />
      </mesh>

      {/* pili */}
      {pili.map((d) => (
        <group key={d.i}>
          <Tali titik={d.titik} r={0.0017} c={d.i % 3 === 0 ? pal.tua : d.i % 3 === 1 ? pal.dasar : pal.terang} ujung={false} seg={6} sisi={7} />
          <mesh position={d.titik[2]}>
            <sphereGeometry args={[0.0018, 10, 8]} />
            <M c={d.i % 2 ? pal.terang : pal.pucat} />
          </mesh>
        </group>
      ))}

      {/* flagela ikal */}
      <Tali titik={flagela} r={0.0029} c={pal.tua} seg={64} />
      <Tali titik={flagelaKecil} r={0.0018} c={pal.dasar} seg={40} />

      {/* bintik isi sel */}
      {[
        [-0.062, 0.95, 0.0085, 0.0068], [-0.047, 1.75, 0.0062, 0.0055], [-0.069, 1.9, 0.0042, 0.004], [-0.038, 0.7, 0.0045, 0.0038],
        [-0.05, 2.35, 0.007, 0.005], [0.063, 0.52, 0.0058, 0.0044], [-0.012, 0.33, 0.0065, 0.0048], [-0.056, 1.38, 0.0028, 0.0028],
        [0.074, 2.25, 0.0045, 0.0038], [-0.02, 2.55, 0.0048, 0.004], [0.026, 2.7, 0.006, 0.0042], [-0.04, -0.7, 0.008, 0.006],
        [-0.062, -1.1, 0.007, 0.006], [-0.052, -2.1, 0.009, 0.007], [0.05, -0.4, 0.005, 0.004], [-0.065, -1.7, 0.006, 0.005],
      ].map(([x, s, rx, ry], i) => (
        <group key={`b${i}`}>
          <Bercak p={kulit(x, s, -0.0003)} rx={rx} ry={ry} c={i % 3 === 0 ? pal.pekat : pal.tua} putar={acak(i + 33) * 3} />
          <Bercak p={kulit(x + rx * 0.18, s - 0.025, 0.0005)} rx={rx * 0.45} ry={ry * 0.4} c={i % 2 ? pal.dasar : pal.terang} />
        </group>
      ))}

      {/* pori halus */}
      {Array.from({ length: 70 }).map((_, i) => {
        const x = antara(i + 600, -0.08, 0.08);
        const s = antara(i + 700, 0, TAU);
        if (Math.abs(Math.sin(s)) > 0.6 && x > -0.036) return null;
        return <Bercak key={`o${i}`} p={kulit(x, s, -0.0002)} rx={0.0014} ry={0.0014} tebal={0.0009} c={i % 2 ? pal.tua : pal.pucat} />;
      })}

      {/* kilap licin di punggung */}
      <Bercak p={kulit(0.044, 0.55, 0.0002)} rx={0.015} ry={0.0045} c="#effff9" putar={-0.25} ei={0.4} />
      <Bercak p={kulit(0.067, 0.8, 0.0002)} rx={0.0035} ry={0.0028} c="#effff9" ei={0.4} />
      <Bercak p={kulit(-0.052, 0.55, 0.0002)} rx={0.009} ry={0.0028} c="#d6f5ea" putar={0.2} ei={0.35} />

      {/* embun beku menempel di punggung sel */}
      {Array.from({ length: 54 }).map((_, i) => {
        const x = antara(i + 100, -0.075, 0.075);
        const s = antara(i + 200, -0.55, 0.38);
        return (
          <mesh key={`f${i}`} position={kulit(x, s, 0.0008)} rotation={[acak(i) * 3, acak(i + 1) * 3, 0]}>
            <tetrahedronGeometry args={[antara(i + 300, 0.0016, 0.0034), 0]} />
            <M c={i % 3 ? '#f3fcff' : '#cfeefa'} r={0.8} ei={0.3} flat />
          </mesh>
        );
      })}

      {/* wajah di kedua sisi (cermin) supaya tetap terbaca saat benda dibalik atau diputar */}
      <Wajah pal={pal} />
      <group scale={[1, 1, -1]}><Wajah pal={pal} /></group>
    </group>
  );
};

/* ================= BALOK ES ================= */
const W = 0.272;
const H = 0.188;
const D = 0.168;
const R = 0.024;
const DASAR = 0.007;
const CY = DASAR + H / 2;

/* kotak bersudut bulat tak rata, warna + alfa per titik (tepi lebih pekat daripada tengah) */
const geoEs = (w, h, d, r, kasar, alfaTengah, alfaTepi) => {
  const g = new THREE.BoxGeometry(w, h, d, 40, 32, 28);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const warna = new Float32Array(p.count * 4);
  const tengah = new THREE.Color('#6fcbf7');
  const tepi = new THREE.Color('#d6f3ff');
  const bawah = new THREE.Color('#2790d4');
  const half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)];
    const inti = q.map((c, k) => jepit(c, -half[k] + r, half[k] - r));
    const arah = v3(q[0] - inti[0], q[1] - inti[1], q[2] - inti[2]).normalize();
    const x = inti[0] + arah.x * r;
    const y = inti[1] + arah.y * r;
    const z = inti[2] + arah.z * r;
    const gel = (Math.sin(x * 71 + y * 43) + Math.sin(y * 83 - z * 59) + Math.sin(z * 67 + x * 37)) / 3;
    const k = gel * kasar;
    p.setXYZ(i, x + arah.x * k, y + arah.y * k, z + arah.z * k);
    n.setXYZ(i, arah.x, arah.y, arah.z);
    // seberapa dekat dengan rusuk: jarak ke tepi pada dua sumbu terdekat
    const jarak = q.map((c, j) => half[j] - Math.abs(c)).sort((a, b) => a - b);
    const rusuk = Math.pow(jepit(1 - (jarak[1] - r * 0.15) / (r * 1.7), 0, 1), 1.6);
    const t = jepit((y + h / 2) / h, 0, 1);
    const c = tengah.clone().lerp(bawah, jepit((0.55 - t) * 1.1, 0, 0.7)).lerp(tepi, rusuk * 0.9);
    c.offsetHSL(0, 0, gel * 0.04);
    warna.set([c.r, c.g, c.b, alfaTengah + (alfaTepi - alfaTengah) * rusuk + Math.max(0, gel) * 0.03], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(warna, 4));
  return g;
};

const KulitEs = ({ geo, urut, sisi, malam }) => (
  <mesh geometry={geo} position={[0, CY, 0]} renderOrder={urut} userData={TETAP}>
    <meshStandardMaterial vertexColors transparent depthWrite={false} roughness={0.06} metalness={0.08}
      emissive="#3f93c4" emissiveIntensity={malam ? 0.6 : 0.2} side={sisi} />
  </mesh>
);

/* bunga es enam lengan bercabang, pada bidang XY lokal */
const BungaEs = ({ r, tebal = 0.0006 }) => (
  <group>
    {Array.from({ length: 6 }).map((_, i) => (
      <group key={i} rotation={[0, 0, (i / 6) * TAU]}>
        <mesh position={[0, r * 0.5, 0]} renderOrder={5} userData={TETAP}>
          <boxGeometry args={[tebal, r, tebal]} />
          <Bening c="#ffffff" op={0.85} ei={0.4} />
        </mesh>
        {[0.38, 0.66].map((t, k) => [-1, 1].map((s) => (
          <mesh key={`${k}${s}`} position={[s * r * 0.11 * (1 - k * 0.3), r * (t + 0.09), 0]} rotation={[0, 0, -s * 0.9]}
            renderOrder={5} userData={TETAP}>
            <boxGeometry args={[tebal * 0.75, r * (0.28 - k * 0.08), tebal * 0.75]} />
            <Bening c="#ffffff" op={0.8} ei={0.4} />
          </mesh>
        )))}
      </group>
    ))}
  </group>
);

const Butir = ({ p, u, c = '#ffffff', i = 0 }) => (
  <mesh position={p} rotation={[acak(i) * 3, acak(i + 1) * 3, acak(i + 2) * 3]}>
    <icosahedronGeometry args={[u, 0]} />
    <M c={c} r={0.85} ei={0.22} flat />
  </mesh>
);

const BalokEs = ({ malam }) => {
  const luar = useMemo(() => geoEs(W, H, D, R, 0.0026, 0.11, 0.7), []);
  const dalam = useMemo(() => geoEs(W - 0.012, H - 0.012, D - 0.012, R - 0.004, 0.0035, 0.18, 0.46), []);
  const hx = W / 2;
  const hz = D / 2;
  const atas = DASAR + H;

  /* rusuk kilap putus-putus di sepanjang tepi bulat */
  const kilapTepi = useMemo(() => {
    const k = R * 0.29; // titik tengah lengkung sudut
    const x = hx - k;
    const y = H / 2 - k;
    const z = hz - k;
    const daftar = [
      [v3(-x + 0.03, y, z), v3(x - 0.07, y, z)], [v3(x - 0.055, y, z), v3(x - 0.028, y, z)],
      [v3(-x, -y + 0.04, z), v3(-x, y - 0.035, z)], [v3(x, -y + 0.05, z), v3(x, -y + 0.1, z)],
      [v3(x, y, -z + 0.035), v3(x, y, z - 0.035)], [v3(-x, y, -z + 0.04), v3(-x, y, z - 0.07)],
      [v3(-x + 0.05, y, -z), v3(x - 0.04, y, -z)], [v3(x, -y + 0.03, -z), v3(x, y - 0.04, -z)],
      [v3(-x, -y + 0.035, -z), v3(-x, y - 0.06, -z)], [v3(-x + 0.04, -y, z), v3(x - 0.09, -y, z)],
    ];
    return daftar.map(([a, b]) => [0, 0.33, 0.66, 1].map((t) => a.clone().lerp(b, t).add(v3(0, CY, 0))));
  }, [hx, hz]);

  /* retakan bercabang di dekat sudut, jauh dari wajah */
  const retak = useMemo(() => {
    const awal = [
      [v3(-hx + 0.008, atas - 0.016, hz - 0.012), v3(0.7, -0.55, -0.1)],
      [v3(hx - 0.01, DASAR + 0.018, hz - 0.01), v3(-0.75, 0.35, -0.1)],
      [v3(hx - 0.008, atas - 0.025, -hz + 0.02), v3(-0.5, -0.6, 0.3)],
      [v3(-hx + 0.012, DASAR + 0.02, -hz + 0.015), v3(0.55, 0.7, 0.2)],
    ];
    const hasil = [];
    awal.forEach(([a, arah], n) => {
      let p = a.clone();
      const utama = [p.clone()];
      for (let i = 0; i < 5; i++) {
        const s = n * 31 + i * 7;
        p = p.clone().addScaledVector(arah, 0.0095).add(v3(antara(s, -0.005, 0.005), antara(s + 1, -0.005, 0.005), antara(s + 2, -0.003, 0.003)));
        utama.push(p);
        if (i % 2 === 1) {
          hasil.push({ r: 0.00045, titik: [p, p.clone().add(v3(antara(s + 3, -0.012, 0.012), antara(s + 4, -0.014, 0.006), antara(s + 5, -0.006, 0.006)))] });
        }
      }
      hasil.push({ r: 0.0007, titik: utama });
    });
    return hasil;
  }, [hx, hz, atas]);

  return (
    <group>
      {/* dinding belakang (memberi tebal) lalu kulit depan yang bening */}
      <KulitEs geo={dalam} urut={1} sisi={THREE.BackSide} malam={malam} />
      <KulitEs geo={luar} urut={3} sisi={THREE.FrontSide} malam={malam} />

      {kilapTepi.map((t, i) => <Tali key={`k${i}`} titik={t} r={i % 3 === 0 ? 0.001 : 0.0007} c="#ffffff" op={0.6} urut={4} seg={16} sisi={6} />)}

      {retak.map((d, i) => <Tali key={`r${i}`} titik={d.titik} r={d.r} c="#f0fbff" op={0.75} urut={2} ujung={false} seg={14} sisi={4} />)}

      {/* serpih retak pipih di dalam es */}
      {[[-0.108, 0.05, -0.03, 0.017], [0.11, 0.14, -0.02, 0.014], [0.08, 0.035, -0.055, 0.019], [-0.07, 0.165, -0.05, 0.013]].map(([x, y, z, u], i) => (
        <mesh key={`s${i}`} position={[x, y, z]} rotation={[acak(i + 4), acak(i + 8) * 2, acak(i + 12) * 3]} scale={[u, u * 0.55, 1]}
          renderOrder={2} userData={TETAP}>
          <circleGeometry args={[1, 6]} />
          <Bening c="#ffffff" op={0.26} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* inti keruh putih susu di belakang sel */}
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={`i${i}`} position={[(i % 2 ? 1 : -1) * antara(i + 40, 0.092, 0.11), antara(i + 60, 0.04, 0.16), antara(i + 80, -0.062, 0.002)]}
          scale={[antara(i + 90, 0.012, 0.026), antara(i + 95, 0.008, 0.017), 0.006]} renderOrder={1} userData={TETAP}>
          <sphereGeometry args={[1, 16, 12]} />
          <Bening c="#e8f8ff" op={0.15} />
        </mesh>
      ))}

      {/* dasar balok tidak rata: bongkah es keruh, retak dasar & gelembung kecil */}
      {Array.from({ length: 46 }).map((_, i) => {
        const x = antara(i + 2100, -hx + 0.022, hx - 0.022);
        const z = antara(i + 2200, -hz + 0.02, hz - 0.02);
        const u = antara(i + 2300, 0.005, 0.012);
        return (
          <mesh key={`ds${i}`} position={[x, DASAR + 0.006 + u * 0.35, z]} rotation={[acak(i + 2400), acak(i + 2500) * 6, acak(i + 2600)]}
            scale={[1.25, 0.6, 1]} renderOrder={2} userData={TETAP}>
            <dodecahedronGeometry args={[u, 0]} />
            <Bening c={['#e8f8ff', '#a9def8', '#c9ecfd', '#7cc6ee'][i % 4]} op={0.55} ei={0.25} flat />
          </mesh>
        );
      })}
      {[[-0.085, -0.02, 0.5], [0.01, 0.045, -0.25], [0.07, -0.01, 0.9]].map(([x, z, a], n) => {
        const titik = Array.from({ length: 6 }).map((_, i) =>
          v3(x + Math.cos(a) * (i - 2.5) * 0.012 + antara(n * 9 + i, -0.004, 0.004), DASAR + 0.021 + antara(n * 7 + i, 0, 0.004),
            z + Math.sin(a) * (i - 2.5) * 0.012 + antara(n * 5 + i + 50, -0.006, 0.006)));
        return <Tali key={`rd${n}`} titik={titik} r={0.00065} c="#ffffff" op={0.8} urut={2} ujung={false} seg={18} sisi={4} />;
      })}
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh key={`gd${i}`} position={[antara(i + 2700, -hx + 0.02, hx - 0.02), DASAR + antara(i + 2800, 0.018, 0.034), antara(i + 2900, -hz + 0.018, hz - 0.012)]}
          renderOrder={2} userData={TETAP}>
          <sphereGeometry args={[antara(i + 3000, 0.0009, 0.0026), 10, 8]} />
          <Bening c="#ffffff" op={0.7} ei={0.5} />
        </mesh>
      ))}

      {/* gelembung udara terperangkap, kebanyakan di pinggir agar wajah tetap jelas */}
      {Array.from({ length: 74 }).map((_, i) => {
        const x = antara(i + 400, -hx + 0.014, hx - 0.014);
        const y = antara(i + 500, DASAR + 0.014, atas - 0.014);
        const z = antara(i + 600, -hz + 0.014, hz - 0.014);
        if (Math.abs(x - 0.012) < 0.085 && y > 0.045 && y < 0.158) return null;
        const u = 0.0009 + acak(i + 700) ** 2 * 0.0032;
        return (
          <group key={`g${i}`} position={[x, y, z]}>
            <mesh scale={[1, 1.25, 1]} renderOrder={2} userData={TETAP}>
              <sphereGeometry args={[u, 12, 10]} />
              <Bening c="#e4f7ff" op={0.5} />
            </mesh>
            <mesh position={[-u * 0.35, u * 0.5, u * 0.8]}>
              <sphereGeometry args={[u * 0.28, 8, 6]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* garis pantulan miring di muka depan (kesan kaca es) */}
      {[[-0.104, 0.158, 0.034, 0.0036], [-0.097, 0.146, 0.016, 0.0022], [0.106, 0.052, 0.028, 0.0028], [0.097, 0.044, 0.012, 0.0018]].map(([x, y, L, r], i) => (
        <mesh key={`p${i}`} position={[x, y, hz + 0.0026]} rotation={[0, 0, -0.75]} scale={[1, 1, 0.25]} renderOrder={5} userData={TETAP}>
          <capsuleGeometry args={[r, L, 4, 10]} />
          <Bening c="#ffffff" op={0.55} ei={0.7} />
        </mesh>
      ))}

      {/* goresan halus di permukaan */}
      {Array.from({ length: 18 }).map((_, i) => {
        const kiri = i % 2 ? 1 : -1;
        return (
          <mesh key={`gr${i}`} position={[kiri * antara(i + 810, 0.082, 0.112), antara(i + 820, 0.04, 0.16), hz + 0.0024]}
            rotation={[0, 0, antara(i + 830, 0.4, 1.1)]} renderOrder={5} userData={TETAP}>
            <boxGeometry args={[antara(i + 840, 0.006, 0.018), 0.00045, 0.0003]} />
            <Bening c="#ffffff" op={0.6} />
          </mesh>
        );
      })}

      {/* bunga es di sudut-sudut: depan, belakang, samping, atas */}
      {[
        [[-0.101, 0.041, hz + 0.0027], [0, 0, 0.2], 0.019], [[-0.08, 0.025, hz + 0.0027], [0, 0, 0.7], 0.01],
        [[0.102, 0.16, hz + 0.0027], [0, 0, 0.5], 0.014],
        [[0.101, 0.158, -hz - 0.0027], [0, Math.PI, 0], 0.018], [[-0.085, 0.055, -hz - 0.0027], [0, Math.PI, 0.4], 0.016],
        [[hx + 0.0027, 0.05, 0.036], [0, Math.PI / 2, 0.3], 0.018], [[hx + 0.0027, 0.145, -0.03], [0, Math.PI / 2, 0], 0.014],
        [[-hx - 0.0027, 0.14, 0.03], [0, -Math.PI / 2, 0.2], 0.018], [[-hx - 0.0027, 0.052, -0.032], [0, -Math.PI / 2, 0], 0.012],
        [[0.07, atas + 0.0028, 0.03], [-Math.PI / 2, 0, 0.1], 0.016],
      ].map(([p, rot, r], i) => (
        <group key={`bg${i}`} position={p} rotation={rot}><BungaEs r={r} /></group>
      ))}

      {/* gundukan salju tipis di atap balok */}
      {[[-0.076, -0.022, 0.034, 0.027], [-0.045, -0.038, 0.03, 0.022], [-0.096, 0.012, 0.022, 0.024], [0.088, -0.034, 0.025, 0.022]].map(([x, z, rx, rz], i) => (
        <group key={`sl${i}`} position={[x, atas - 0.0008, z]}>
          {/* gundukan tersusun dari gumpalan kecil supaya tepinya tidak licin */}
          {Array.from({ length: 11 }).map((_, k) => {
            const s = 3200 + i * 40 + k * 3;
            const a = k * 2.39996;
            const j = Math.sqrt(k / 11) * 0.82;
            const u = antara(s, 0.34, 0.52) * (1 - j * 0.35);
            return (
              <mesh key={k} position={[Math.cos(a) * j * rx, 0, Math.sin(a) * j * rz]} scale={[rx * u, (0.0085 - i * 0.0006) * (1 - j * 0.55), rz * u]}>
                <sphereGeometry args={[1, 18, 12]} />
                <M c={['#fbfeff', '#eaf8ff', '#dcf1fc'][k % 3]} r={0.9} ei={0.25} />
              </mesh>
            );
          })}
        </group>
      ))}
      {Array.from({ length: 150 }).map((_, i) => {
        const x = i < 100 ? antara(i + 900, -0.112, -0.028) : antara(i + 900, -0.11, 0.11);
        const z = i < 100 ? antara(i + 1000, -0.058, 0.032) : antara(i + 1000, -0.062, 0.062);
        const timbun = i < 100 ? Math.max(0, 1 - Math.hypot((x + 0.07) / 0.045, (z + 0.018) / 0.045)) * 0.0065 : 0;
        return <Butir key={`sj${i}`} i={i} p={[x, atas + 0.0012 + timbun, z]} u={antara(i + 1100, 0.0014, 0.0034)}
          c={['#ffffff', '#e2f5ff', '#cbeafa'][i % 3]} />;
      })}

      {/* embun beku merayap di kaki balok */}
      {Array.from({ length: 220 }).map((_, i) => {
        const u = acak(i + 1200) * 2 * (W + D);
        let x;
        let z;
        if (u < W) { x = u - hx; z = hz; } else if (u < W + D) { x = hx; z = hz - (u - W); }
        else if (u < 2 * W + D) { x = hx - (u - W - D); z = -hz; } else { x = -hx; z = -hz + (u - 2 * W - D); }
        const sudut = Math.abs(x) / hx > 0.8 && Math.abs(z) / hz > 0.7;
        const y = DASAR + 0.002 + acak(i + 1300) ** 2 * (sudut ? 0.04 : 0.02);
        const susut = y < DASAR + R ? 1 - (1 - (y - DASAR) / R) ** 2 * 0.07 : 1;
        return <Butir key={`em${i}`} i={i + 20} p={[jepit(x, -hx + 0.006, hx - 0.006) * susut * 1.002, y, jepit(z, -hz + 0.006, hz - 0.006) * susut * 1.008]}
          u={antara(i + 1400, 0.0012, 0.0033)} c={['#ffffff', '#d8f1fd', '#b7e2f6'][i % 3]} />;
      })}

      {/* tetes lelehan yang menempel diam di sisi balok */}
      {[
        [-0.114, 0.103, hz + 0.002, 0.0033], [-0.119, 0.082, hz + 0.0015, 0.0022], [0.117, 0.112, hz + 0.0018, 0.003],
        [0.062, 0.172, hz + 0.0018, 0.0024], [-0.03, 0.026, hz + 0.0022, 0.0028], [0.05, 0.02, hz + 0.002, 0.002],
        [hx + 0.002, 0.095, 0.01, 0.0032], [-hx - 0.002, 0.07, -0.02, 0.003], [-0.104, 0.115, -hz - 0.002, 0.0034],
      ].map(([x, y, z, u], i) => (
        <group key={`tt${i}`} position={[x, y, z]}>
          <mesh scale={[1, 1.3, 1]} renderOrder={5} userData={TETAP}>
            <sphereGeometry args={[u, 16, 12]} />
            <Bening c="#bfeaff" op={0.7} r={0.02} />
          </mesh>
          <mesh position={[0, u * 2, 0]} renderOrder={5} userData={TETAP}>
            <cylinderGeometry args={[u * 0.12, u * 0.45, u * 2.6, 8]} />
            <Bening c="#d9f4ff" op={0.5} />
          </mesh>
          <mesh position={[-u * 0.3, u * 0.5, z > 0 ? u : -u]}>
            <sphereGeometry args={[u * 0.22, 8, 6]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ================= ALAS: genangan, pecahan es, kerikil & tanah beku ================= */
const bentukGenangan = (rx, rz, seed) => {
  const titik = Array.from({ length: 22 }).map((_, i) => {
    const a = (i / 22) * TAU;
    const k = antara(seed + i, 0.91, 1.07);
    return new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * rz * k);
  });
  const s = new THREE.Shape();
  s.moveTo(titik[0].x, titik[0].y);
  s.splineThru([...titik.slice(1), titik[0]]);
  return s;
};

/* titik di cincin sekeliling balok */
const cincin = (i, a, dalam, luar) => {
  const k = antara(i + 7, dalam, luar);
  return [Math.cos(a) * 0.163 * k, Math.sin(a) * 0.114 * k];
};

const Alas = () => {
  const g1 = useMemo(() => bentukGenangan(0.162, 0.115, 11), []);
  const g2 = useMemo(() => bentukGenangan(0.148, 0.1, 57), []);
  const opsi = (d) => ({ depth: d, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.003, bevelSegments: 3, curveSegments: 10 });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0009, 0]} userData={TETAP}>
        <extrudeGeometry args={[g1, opsi(0.0016)]} />
        <Bening c="#86cbea" op={0.7} r={0.03} ei={0.18} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0034, 0]} userData={TETAP}>
        <extrudeGeometry args={[g2, opsi(0.0012)]} />
        <Bening c="#c6edfb" op={0.65} r={0.03} ei={0.2} />
      </mesh>

      {/* lapik es keruh tepat di bawah balok */}
      {Array.from({ length: 36 }).map((_, i) => {
        const a = (i / 36) * TAU;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const x = Math.sign(c) * Math.abs(c) ** 0.45 * (W / 2 - 0.006);
        const z = Math.sign(s) * Math.abs(s) ** 0.45 * (D / 2 - 0.004);
        return (
          <mesh key={`lp${i}`} position={[x, 0.007, z]} scale={[antara(i + 30, 0.01, 0.017), antara(i + 40, 0.0045, 0.007), antara(i + 50, 0.009, 0.014)]}
            rotation={[0, acak(i + 60) * 3, 0]}>
            <dodecahedronGeometry args={[1, 0]} />
            <M c={['#d4f0fc', '#eefaff', '#b4def3'][i % 3]} r={0.35} ei={0.18} flat />
          </mesh>
        );
      })}

      {/* pecahan es patah */}
      {Array.from({ length: 16 }).map((_, i) => {
        const [x, z] = cincin(i * 3, (i / 16) * TAU + antara(i + 70, -0.2, 0.2), 0.86, 0.98);
        const u = antara(i + 75, 0.0045, 0.0095);
        return (
          <mesh key={`pe${i}`} position={[x, 0.004 + u * 0.6, z]} rotation={[acak(i + 76), acak(i + 77) * 6, acak(i + 78)]}
            scale={[1.3, 0.75, 1]} renderOrder={2} userData={TETAP}>
            <octahedronGeometry args={[u, 0]} />
            <Bening c={['#bfe9ff', '#e6f8ff', '#8fd2f2'][i % 3]} op={0.82} flat />
          </mesh>
        );
      })}

      {/* kerikil permafrost berselimut salju */}
      {[
        [-0.142, 0.052, 0.015], [-0.12, 0.074, 0.009], [-0.154, 0.03, 0.007], [0.14, -0.05, 0.016], [0.153, -0.024, 0.008],
        [0.118, -0.079, 0.01], [0.13, 0.071, 0.009], [-0.13, -0.067, 0.012], [0.015, -0.107, 0.009], [0.144, 0.056, 0.006],
      ].map(([x, z, u], i) => (
        <group key={`kr${i}`} position={[x, 0.004 + u * 0.52, z]} rotation={[0, acak(i + 11) * 6, 0]}>
          <mesh scale={[1.25, 0.72, 1]}>
            <dodecahedronGeometry args={[u, 0]} />
            <M c={['#6f6a66', '#8c8179', '#57534f', '#9a938c'][i % 4]} r={0.95} ei={0.08} flat />
          </mesh>
          <mesh position={[0, u * 0.52, 0]} scale={[u * 0.82, u * 0.26, u * 0.68]}>
            <sphereGeometry args={[1, 16, 10]} />
            <M c="#f6fcff" r={0.9} ei={0.22} />
          </mesh>
          <Butir i={i + 3} p={[u * 0.6, u * 0.3, u * 0.5]} u={u * 0.18} c="#ffffff" />
        </group>
      ))}

      {/* tanah beku & salju kasar */}
      {Array.from({ length: 90 }).map((_, i) => {
        const [x, z] = cincin(i, acak(i + 1500) * TAU, 0.84, 1.04);
        const tanah = i % 4 === 0;
        return <Butir key={`bt${i}`} i={i + 50} p={[x, 0.0056, z]} u={antara(i + 1600, 0.0014, tanah ? 0.003 : 0.004)}
          c={tanah ? ['#6b5a4c', '#85705c'][(i / 4) % 2] : ['#ffffff', '#dff3fd', '#c4e8fa'][i % 3]} />;
      })}

      {/* tumpukan salju kecil */}
      {[[-0.104, 0.092, 0.02], [-0.08, 0.099, 0.012], [0.108, 0.084, 0.015], [0.147, 0.012, 0.013], [-0.146, -0.03, 0.017]].map(([x, z, u], i) => (
        <group key={`tp${i}`} position={[x, 0.005, z]}>
          <mesh scale={[u * 0.75, u * 0.38, u * 0.55]}>
            <sphereGeometry args={[1, 24, 14]} />
            <M c={i % 2 ? '#eaf8ff' : '#fbfeff'} r={0.9} ei={0.22} />
          </mesh>
          {Array.from({ length: 16 }).map((_, k) => {
            const a = k * 2.39996;
            const j = Math.sqrt((k + 0.5) / 16);
            return <Butir key={k} i={i * 20 + k} p={[Math.cos(a) * j * u * 0.85, u * 0.36 * (1 - j * 0.85), Math.sin(a) * j * u * 0.6]}
              u={u * antara(i * 20 + k + 3300, 0.14, 0.26)} c={['#ffffff', '#e4f5ff', '#cfebfa'][k % 3]} />;
          })}
        </group>
      ))}

      {/* tetes air terpisah */}
      {[[-0.048, 0.116, 0.0048], [0.044, 0.108, 0.0036], [0.07, 0.116, 0.0024], [-0.17, 0.004, 0.004], [0.168, 0.036, 0.0044], [-0.065, -0.116, 0.004]].map(([x, z, u], i) => (
        <group key={`ta${i}`} position={[x, 0, z]}>
          <mesh position={[0, u * 0.45, 0]} scale={[1, 0.48, 1]} userData={TETAP}>
            <sphereGeometry args={[u, 20, 14]} />
            <Bening c="#8fd0ee" op={0.75} r={0.02} />
          </mesh>
          <mesh position={[-u * 0.3, u * 0.86, u * 0.2]}>
            <sphereGeometry args={[u * 0.16, 8, 6]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ================= simbol Z ================= */
const bentukZ = () => {
  const s = new THREE.Shape();
  const t = 0.27; // tebal palang (huruf tinggi 1)
  s.moveTo(-0.42, 0.5);
  s.lineTo(0.42, 0.5);
  s.lineTo(0.42, 0.5 - t);
  s.lineTo(-0.04, -0.5 + t);
  s.lineTo(0.42, -0.5 + t);
  s.lineTo(0.42, -0.5);
  s.lineTo(-0.42, -0.5);
  s.lineTo(-0.42, -0.5 + t);
  s.lineTo(0.04, 0.5 - t);
  s.lineTo(-0.42, 0.5 - t);
  s.closePath();
  return s;
};

/* satu muka huruf (menghadap +Z lokal) */
const MukaZ = ({ bentuk, warna }) => (
  <group>
    {/* bidang satu sisi: tidak pernah mengintip dari arah berlawanan */}
    <mesh position={[0, 0, 0.036]}>
      <shapeGeometry args={[bentuk]} />
      <M c={warna} r={0.35} ei={0.25} />
    </mesh>
    {/* kilap di palang atas */}
    <mesh position={[-0.14, 0.38, 0.038]}>
      <planeGeometry args={[0.34, 0.06]} />
      <M c="#dfe9ff" ei={0.6} />
    </mesh>
  </group>
);

const HurufZ = ({ bentuk, warna }) => (
  <group>
    {/* lapis putih di tengah sebagai garis tepi stiker */}
    <mesh position={[0, 0, -0.02]}>
      <extrudeGeometry args={[bentuk, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.1, bevelSegments: 3 }]} />
      <M c="#ffffff" r={0.5} ei={0.45} />
    </mesh>
    <MukaZ bentuk={bentuk} warna={warna} />
    {/* muka belakang: dicerminkan kedalamannya saja, huruf Z tetap Z dari belakang karena diputar */}
    <group rotation={[0, Math.PI, 0]}><MukaZ bentuk={bentuk} warna={warna} /></group>
  </group>
);

const Zzz = ({ t }) => {
  const bentuk = useMemo(bentukZ, []);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        // naik berurutan: kecil di dekat kepala, membesar ke atas, lalu menghilang
        const u = (t * 0.2 + i / 3 + 0.12) % 1;
        const muncul = Math.min(1, u / 0.1) * Math.min(1, (1 - u) / 0.1);
        const s = (0.022 + u * 0.03) * muncul;
        return (
          <group key={i} position={[0.048 + u * 0.082 + Math.sin(u * 9) * 0.006, 0.214 + u * 0.098, 0.035]}
            rotation={[0, 0, -0.16 + Math.sin(u * 7 + i) * 0.12]} scale={Math.max(0.0001, s)}>
            <HurufZ bentuk={bentuk} warna={['#5566c9', '#4a58bd', '#3f4aa8'][i]} />
          </group>
        );
      })}
    </group>
  );
};

/* ================= efek hidup: kilau, tetes jatuh, uap dingin ================= */
const Kilau = ({ p, u, kuat }) => {
  if (kuat < 0.05) return null;
  return (
    <group position={p} scale={u * kuat}>
      {[[1, 0.09, 0.09], [0.09, 1.3, 0.09], [0.09, 0.09, 0.7]].map((s, i) => (
        <mesh key={i} scale={s} renderOrder={7} userData={TETAP}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

const TITIK_KILAU = [
  [-0.128, 0.186, 0.078], [0.125, 0.18, 0.08], [0.131, 0.03, 0.08], [-0.126, 0.035, 0.08],
  [0.124, 0.19, -0.074], [-0.12, 0.188, -0.07], [-0.01, 0.198, 0.074],
];

const Efek = ({ t }) => {
  const fase = (t * 0.55) % 1;
  const yTetes = 0.165 - 0.155 * Math.max(0, (fase - 0.35) / 0.65) ** 2;
  return (
    <group>
      {TITIK_KILAU.map((p, i) => (
        <Kilau key={i} p={p} u={antara(i + 20, 0.009, 0.016)}
          kuat={Math.max(0, Math.sin(t * antara(i + 30, 1.8, 3.6) + i * 1.9)) ** 4} />
      ))}
      {/* satu tetes meluncur di tepi kanan depan */}
      <group position={[0.1235, yTetes, D / 2 + 0.003]} scale={Math.min(1, fase / 0.3)}>
        <mesh scale={[1, 1.35, 0.8]} renderOrder={6} userData={TETAP}>
          <sphereGeometry args={[0.0036, 16, 12]} />
          <Bening c="#a8e0fb" op={0.85} r={0.02} />
        </mesh>
        <mesh position={[-0.001, 0.0016, 0.0032]}>
          <sphereGeometry args={[0.0008, 8, 6]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      </group>
      {/* uap dingin merayap di kaki balok */}
      {Array.from({ length: 18 }).map((_, i) => {
        const daur = (t * 0.14 + acak(i + 80)) % 1;
        const a = (i / 18) * TAU;
        const k = 0.88 + daur * 0.22;
        const u = 0.011 + daur * 0.012;
        return (
          <mesh key={`u${i}`} position={[Math.cos(a) * 0.148 * k, 0.01 + daur * 0.012, Math.sin(a) * 0.098 * k]} scale={[u, u * 0.42, u]}
            renderOrder={6} userData={TETAP}>
            <sphereGeometry args={[1, 16, 10]} />
            <Bening c="#ffffff" op={0.2 * Math.sin(daur * Math.PI)} ei={0.5} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================= rakitan ================= */
export default function BakteriBeku({ warna, malam, frame = 0, fps = 30 }) {
  const pal = useMemo(() => paletBakteri(warna), [warna]);
  const t = (frame || 0) / (fps || 30);
  return (
    <group rotation={[0, HADAP, 0]}>
      <Alas />
      {/* bakteri: diam membeku, agak miring dengan kepala sedikit terangkat */}
      <group position={[0.004, CY + 0.001, 0.004]} rotation={[0, 0, 0.1]}>
        <Bakteri pal={pal} />
      </group>
      <BalokEs malam={malam} />
      <Zzz t={t} />
      <Efek t={t} />
      {malam && <pointLight position={[0, 0.12, 0.12]} color="#bfe6ff" intensity={0.05} distance={0.8} />}
    </group>
  );
}
