import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Kalender dinding bulanan (gaya kalender toko di Indonesia), ukuran asli ±30 x 45 cm,
 * di sini diperbesar 2,5x supaya terbaca di samping manusia 1,75 m (±0,75 x 1,13 m + gantungan).
 *
 * Susunan nyata:
 *   - papan karton abu-abu di belakang, tumpukan 12 lembar kertas, jilid kawat ganda (wire-o) di atas
 *   - gantungan kawat segitiga dengan kait di tengah jilid (titik gantung / poros ayun)
 *   - setengah atas: foto pemandangan (sawah terasering, gunung, pohon kelapa, gubuk)
 *   - pita judul: nama bulan + dua kalender mini (bulan lalu & bulan depan)
 *   - baris nama hari (Minggu merah) + kisi 7 x 5 kotak tanggal; angka dibuat abstrak (tanpa angka spesifik)
 *   - SATU kotak tanggal dilingkari spidol kuning (tergambar lalu berdenyut pelan)
 *   - pita kaki: merek toko fiktif "TOKO SUMBER REJEKI"
 *   - sisa sobekan bulan-bulan lalu di bawah jilid, garis perforasi, sudut kanan bawah melengkung tertiup angin
 *   - stabilo kuning digantung tali di sisi kiri (berayun)
 *
 * Muka kalender menghadap +Z (ke kamera) supaya langsung terbaca saat adegan memakai hadap bawaan.
 * Props: warna → mengganti warna lingkaran spidol (bawaan kuning). frame → animasi ayun, sudut kertas, stabilo.
 */
export const meta = {
  nama: 'kalender_dinding',
  jenis: 'properti',
  keterangan: 'kalender gantung bulanan 30x45 cm (diperbesar 2,5x): jilid kawat & gantungan, foto sawah, kisi tanggal 7x5 tanpa angka spesifik, satu kotak dilingkari spidol kuning, stabilo tergantung tali',
  ukuran: 1.28,
};

/* ---------- ukuran asli (meter), lalu diskalakan ---------- */
const S = 2.5;          // faktor perbesaran
const LB = 0.3;         // lebar lembar
const TG = 0.45;        // tinggi lembar
const X0 = -LB / 2;
const TEBAL_LBR = 0.0005;   // tebal satu lembar
const N_LBR = 10;           // lembar yang tersisa di tumpukan
const Z_PAPAN = -N_LBR * TEBAL_LBR;  // muka depan papan karton
const TEBAL_PAPAN = 0.0028;
const Y_JILID = 0.4458;     // pusat lingkar kawat
const Z_JILID = (Z_PAPAN - TEBAL_PAPAN) / 2;
const R_JILID = 0.0068;
const Y_LUBANG = Y_JILID - Math.sqrt(R_JILID * R_JILID - Z_JILID * Z_JILID);
const PIV = 0.5;            // puncak kait (poros ayun)
const POTONG = 0.032;       // kaki segitiga sudut kanan bawah yang melengkung

/* kisi tanggal */
const GX0 = -0.135, GW = 0.27, CW = GW / 7;
const GY_ATAS = 0.2, GY_BAWAH = 0.04, RH = (GY_ATAS - GY_BAWAH) / 5;
const KOTAK_LINGKAR = { baris: 1, kolom: 3 };

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lapis = (n) => n * 0.00011;   // jarak antarlapis cetakan di muka kertas

/* nada warna */
const KERTAS = ['#fbfaf6', '#f7f5ef', '#fdfcf8', '#f3f0e8', '#f9f7f1', '#efebe1'];
const KARTON = ['#8f8a80', '#86817a', '#9a948a', '#7d786f', '#a29d92'];
const KAWAT = ['#cfd2d7', '#c3c7cd', '#d9dbe0', '#b8bcc3'];
const TINTA = '#1f2433';
const MERAH = ['#c62828', '#b3261e', '#d84339', '#8e1b1b'];
const NAVY = ['#22325a', '#2b3d6b', '#1b2847'];
const ABU = ['#b9b4aa', '#a8a39a', '#cfcac0', '#8f8a82'];

const NAMA_WARNA = {
  kuning: '#ffd21f', yellow: '#ffd21f', merah: '#e53935', red: '#e53935', hijau: '#2ecc40', green: '#2ecc40',
  biru: '#1f6fd1', blue: '#1f6fd1', oranye: '#ff8c1a', jingga: '#ff8c1a', ungu: '#8e44ad', pink: '#ff5fa2',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* ---------- material ---------- */
const M = ({ c, r = 0.85, m = 0, e, ei = 0.3, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} />
);
const TIPIS = { garisTipis: 0 };

/* ---------- primitif cetakan di bidang XY (menghadap +Z) ---------- */
const Plat = ({ x, y, w, h, z = 0, c, rot = 0, t = 0.0002, r = 0.8, e, op }) => (
  <mesh position={[x, y, z + t / 2]} rotation={[0, 0, rot]} userData={TIPIS}>
    <boxGeometry args={[w, h, t]} /><M c={c} r={r} e={e} op={op} />
  </mesh>
);
const Cakram = ({ x, y, rad, z = 0, c, t = 0.0002, seg = 28, sx = 1, sy = 1, r = 0.8, mulai = 0, busur = Math.PI * 2 }) => (
  <mesh position={[x, y, z + t / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[sx, 1, sy]} userData={TIPIS}>
    <cylinderGeometry args={[rad, rad, t, seg, 1, false, mulai, busur]} /><M c={c} r={r} />
  </mesh>
);
const Poli = ({ titik, z = 0, c, t = 0.0002, r = 0.8, ud = TIPIS }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    titik.forEach(([px, py], i) => (i ? s.lineTo(px, py) : s.moveTo(px, py)));
    s.closePath();
    return s;
  }, [titik]);
  return (
    <mesh position={[0, 0, z]} userData={ud}>
      <extrudeGeometry args={[geo, { depth: t, bevelEnabled: false, curveSegments: 4 }]} /><M c={c} r={r} />
    </mesh>
  );
};
const Garis = ({ a, b, z = 0, l = 0.0008, c = TINTA, t = 0.0002 }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return <Plat x={(a[0] + b[0]) / 2} y={(a[1] + b[1]) / 2} w={Math.hypot(dx, dy)} h={l} z={z} c={c} t={t} rot={Math.atan2(dy, dx)} />;
};
/* batang silinder antara dua titik 3D (kawat, tali) */
const ATAS = new THREE.Vector3(0, 1, 0);
const Batang = ({ a, b, rad, c, m = 0, r = 0.6, seg = 10 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const arah = vb.clone().sub(va);
  const pjg = arah.length();
  const q = new THREE.Quaternion().setFromUnitVectors(ATAS, arah.normalize());
  const tengah = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={tengah} quaternion={q} userData={TIPIS}>
      <cylinderGeometry args={[rad, rad, pjg, seg]} /><M c={c} m={m} r={r} />
    </mesh>
  );
};
/* paragraf kecil tak terbaca */
const TulisanKecil = ({ x, y, z = 0, lebar, baris, jarak = 0.0032, seed = 0, c = ABU[1], tebal = 0.0011 }) => (
  <group>
    {Array.from({ length: baris }).map((_, i) => {
      const L = lebar * (i === baris - 1 ? 0.35 + acak(seed + i) * 0.3 : 0.78 + acak(seed + i) * 0.22);
      return <Plat key={i} x={x - lebar / 2 + L / 2} y={y - i * jarak} z={z} w={L} h={tebal} c={c} />;
    })}
  </group>
);

/* ---------- huruf 5x7 ---------- */
const HURUF = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};
const Teks = ({ t, x = 0, y = 0, z = 0, d = 0.001, c = TINTA, rata = 'tengah', tebal = 0.0002 }) => {
  const isi = useMemo(() => {
    const kar = String(t).toUpperCase().split('');
    const total = kar.length * 6 * d - d;
    const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
    const hasil = [];
    kar.forEach((ch, ci) => {
      const g = HURUF[ch];
      if (!g) return;
      const xc = x0 + ci * 6 * d;
      g.forEach((baris, r) => {
        let k = 0;
        while (k < 5) {
          if (baris[k] === '1') {
            let j = k; while (j < 5 && baris[j] === '1') j++;
            hasil.push({ x: xc + ((k + j) / 2) * d, y: (3 - r) * d, w: (j - k) * d, k: `${ci}-${r}-${k}` });
            k = j;
          } else k++;
        }
      });
    });
    return hasil;
  }, [t, d, rata]);
  return (
    <group position={[x, y, z]}>
      {isi.map((h) => (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={TIPIS}>
          <boxGeometry args={[h.w * 0.96, d * 0.92, tebal]} /><M c={c} r={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/* ================= FOTO PEMANDANGAN (setengah atas) ================= */
const FX0 = -0.135, FX1 = 0.135, FY0 = 0.26, FY1 = 0.425;
/* pita bergelombang horizontal (dipakai untuk bukit & petak sawah) */
const pitaGelombang = (yb, ya, fase, amp, k, x0 = FX0, x1 = FX1, n = 18) => {
  const atas = [], bawah = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    atas.push([x, ya + Math.sin(x * k + fase) * amp + Math.sin(x * k * 2.3 + fase * 1.7) * amp * 0.35]);
    bawah.push([x, yb + Math.sin(x * k + fase - 0.6) * amp * 0.8]);
  }
  return [...bawah, ...atas.reverse()];
};

const PohonKelapa = ({ x, y, tinggi, miring, seed }) => {
  // batang melengkung dari ruas-ruas pendek
  const ruas = 8;
  const titik = Array.from({ length: ruas + 1 }).map((_, i) => {
    const p = i / ruas;
    return [x + Math.sin(p * 1.4) * miring * tinggi, y + p * tinggi];
  });
  const puncak = titik[ruas];
  return (
    <group>
      {titik.slice(0, -1).map((a, i) => (
        <Garis key={i} a={a} b={titik[i + 1]} z={lapis(9)} l={0.0021 - i * 0.00012} c={i % 2 ? '#6b4f33' : '#7a5a3a'} />
      ))}
      {/* pelepah daun */}
      {Array.from({ length: 9 }).map((_, i) => {
        const a = -0.2 + (i / 8) * Math.PI * 1.15 + (acak(seed + i) - 0.5) * 0.3;
        const pj = 0.016 + acak(seed + i + 5) * 0.008;
        const ujung = [puncak[0] + Math.cos(a) * pj, puncak[1] + Math.sin(a) * pj * 0.6 - pj * 0.25];
        return <Garis key={'d' + i} a={puncak} b={ujung} z={lapis(10)} l={0.0024} c={['#2f6b2a', '#3d7d33', '#285c24'][i % 3]} />;
      })}
      {/* buah kelapa */}
      {[0, 1, 2].map((i) => <Cakram key={'k' + i} x={puncak[0] - 0.0015 + i * 0.0015} y={puncak[1] - 0.0025} rad={0.0011} z={lapis(11)} c="#5b4a1f" seg={10} />)}
    </group>
  );
};

const Foto = () => {
  const langit = ['#6fa8dc', '#83b5e2', '#9cc4e7', '#b8d3e8', '#d6dde0', '#ecd9bd', '#f4cfa0'];
  const hL = (FY1 - 0.318) / langit.length;
  const gunung1 = useMemo(() => [[FX0, 0.312], [-0.11, 0.33], [-0.08, 0.36], [-0.064, 0.385], [-0.058, 0.387], [-0.052, 0.385], [-0.036, 0.36], [-0.004, 0.33], [0.02, 0.312]], []);
  const gunung2 = useMemo(() => [[-0.02, 0.312], [0.02, 0.338], [0.055, 0.357], [0.075, 0.352], [0.1, 0.342], [FX1, 0.335], [FX1, 0.312]], []);
  const bukit1 = useMemo(() => pitaGelombang(0.3, 0.322, 0.4, 0.004, 40), []);
  const bukit2 = useMemo(() => pitaGelombang(0.295, 0.312, 2.1, 0.0035, 55), []);
  const petak = useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const yb = FY0 + i * 0.0068, ya = yb + 0.0074;
    return { badan: pitaGelombang(yb, ya, i * 1.3, 0.0016 + i * 0.0002, 30 + i * 3), pematang: pitaGelombang(ya - 0.0011, ya + 0.0002, i * 1.3, 0.0016 + i * 0.0002, 30 + i * 3) };
  }), []);
  const WARNA_PETAK = ['#6fae3f', '#8cc152', '#9fc6c9', '#7bb84a', '#a5d36a', '#5d9c36', '#93c95a'];
  const jalan = useMemo(() => {
    const kiri = [], kanan = [];
    for (let i = 0; i <= 10; i++) {
      const p = i / 10, y = FY0 + p * 0.05;
      const x = 0.02 + Math.sin(p * 3.2) * 0.02 + p * 0.03;
      const lbr = 0.006 * (1 - p * 0.75);
      kiri.push([x - lbr, y]); kanan.push([x + lbr, y]);
    }
    return [...kiri, ...kanan.reverse()];
  }, []);
  const atapGubuk = useMemo(() => [[0.07, 0.3], [0.098, 0.3], [0.091, 0.31], [0.077, 0.31]], []);
  return (
    <group>
      {/* alas foto (kertas foto agak mengilap) */}
      <Plat x={0} y={(FY0 + FY1) / 2} w={FX1 - FX0} h={FY1 - FY0} z={lapis(1)} c="#e9eef2" r={0.4} />
      {/* langit bergradasi pagi */}
      {langit.map((c, i) => (
        <Plat key={i} x={0} y={FY1 - hL * (i + 0.5)} w={FX1 - FX0} h={hL + 0.0003} z={lapis(2)} c={c} r={0.4} />
      ))}
      {/* matahari & halo */}
      <Cakram x={0.098} y={0.372} rad={0.018} z={lapis(3)} c="#f9e2b0" r={0.4} />
      <Cakram x={0.098} y={0.372} rad={0.011} z={lapis(3) + 0.00004} c="#ffe18a" r={0.4} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <Plat key={'sr' + i} x={0.098 + Math.cos(a) * 0.0145} y={0.372 + Math.sin(a) * 0.0145} w={0.004} h={0.0007} rot={a} z={lapis(3) + 0.00004} c="#ffd56b" />;
      })}
      {/* awan */}
      {[[-0.1, 0.405], [-0.02, 0.412], [0.06, 0.398], [0.11, 0.41]].map(([x, y], k) => (
        <group key={k}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Cakram key={i} x={x + (i - 2) * 0.0055} y={y + (i % 2) * 0.0025 - Math.abs(i - 2) * 0.001} rad={0.0042 + acak(k * 7 + i) * 0.0026}
              z={lapis(3) + i * 0.00002} c={i % 2 ? '#ffffff' : '#f1f4f8'} r={0.5} />
          ))}
        </group>
      ))}
      {/* burung */}
      {[[-0.035, 0.392], [-0.027, 0.396], [-0.03, 0.386]].map(([x, y], i) => (
        <group key={'b' + i}>
          <Garis a={[x - 0.0025, y + 0.0012]} b={[x, y]} z={lapis(4)} l={0.0005} c="#3d4a5c" />
          <Garis a={[x, y]} b={[x + 0.0025, y + 0.0012]} z={lapis(4)} l={0.0005} c="#3d4a5c" />
        </group>
      ))}
      {/* gunung api jauh + kepulan asap tipis */}
      <Poli titik={gunung2} z={lapis(4)} c="#93a4c3" r={0.5} />
      <Poli titik={gunung1} z={lapis(5)} c="#7c8eb2" r={0.5} />
      {/* alur lereng */}
      {[-0.07, -0.062, -0.054, -0.046].map((x, i) => (
        <Garis key={'l' + i} a={[x + 0.004 * (i - 1.5) * 0.3 + (x + 0.058) * 0.08, 0.382]} b={[x + (x + 0.058) * 1.2, 0.33]} z={lapis(6)} l={0.0006} c="#6f80a3" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Cakram key={'a' + i} x={-0.057 + i * 0.003 + acak(i) * 0.002} y={0.391 + i * 0.0035} rad={0.002 + i * 0.0007} z={lapis(6)} c={i % 2 ? '#eef0f2' : '#dfe3e8'} r={0.6} />
      ))}
      {/* bukit tengah + barisan pepohonan */}
      <Poli titik={bukit1} z={lapis(6)} c="#4f8a4a" />
      <Poli titik={bukit2} z={lapis(7)} c="#5f9a52" />
      {Array.from({ length: 34 }).map((_, i) => (
        <Cakram key={'p' + i} x={FX0 + 0.004 + i * 0.0079} y={0.316 + Math.sin(i * 0.9) * 0.002 + acak(i + 3) * 0.002}
          rad={0.0028 + acak(i + 11) * 0.0018} z={lapis(7) + 0.00003} c={['#2f6b2a', '#3b7a34', '#285c24', '#457f3b'][i % 4]} seg={12} />
      ))}
      {/* petak sawah terasering + pematang */}
      {petak.map((p, i) => (
        <group key={'s' + i}>
          <Poli titik={p.badan} z={lapis(8) + (6 - i) * 0.00002} c={WARNA_PETAK[i % WARNA_PETAK.length]} r={i % 3 === 2 ? 0.3 : 0.8} />
          <Poli titik={p.pematang} z={lapis(8) + (6 - i) * 0.00002 + 0.00002} c={i % 2 ? '#7a6a45' : '#6a5c3b'} />
        </group>
      ))}
      {/* pantulan langit di petak berair */}
      {[0, 1, 2].map((i) => (
        <Plat key={'pa' + i} x={-0.05 + i * 0.045} y={FY0 + 2 * 0.0068 + 0.0035} w={0.018} h={0.0007} z={lapis(9)} c="#dcecef" r={0.2} />
      ))}
      {/* jalan setapak */}
      <Poli titik={jalan} z={lapis(9)} c="#c9b48a" />
      {/* gubuk sawah */}
      <group>
        {[0.073, 0.095].map((x, i) => <Plat key={i} x={x} y={0.293} w={0.0012} h={0.008} z={lapis(9)} c="#4e3a24" />)}
        <Plat x={0.084} y={0.3} w={0.024} h={0.0016} z={lapis(9)} c="#6b4f33" />
        <Poli titik={atapGubuk} z={lapis(10)} c="#8a6a3a" />
        <Plat x={0.084} y={0.301} w={0.02} h={0.0008} z={lapis(11)} c="#a3844f" />
      </group>
      {/* petani bercaping */}
      <group position={[0.035, 0.272, 0]}>
        <Plat x={0} y={0.0035} w={0.0022} h={0.005} z={lapis(9)} c="#3f5a7a" />
        <Plat x={0} y={-0.0005} w={0.0018} h={0.004} z={lapis(9)} c="#2d2d2d" />
        <Poli titik={[[-0.0042, 0.0062], [0.0042, 0.0062], [0, 0.0092]]} z={lapis(10)} c="#e3cf98" />
      </group>
      {/* pohon kelapa di depan kiri */}
      <PohonKelapa x={-0.118} y={FY0} tinggi={0.07} miring={0.18} seed={3} />
      <PohonKelapa x={-0.1} y={FY0} tinggi={0.055} miring={-0.12} seed={17} />
      <PohonKelapa x={0.122} y={FY0} tinggi={0.062} miring={-0.2} seed={29} />
      {/* keterangan foto kecil putih di pojok kanan bawah */}
      <Teks t="TERASERING" x={0.105} y={0.265} z={lapis(12)} d={0.00052} c="#ffffff" />
      {/* kilau foto */}
      <Plat x={-0.03} y={0.4} w={0.12} h={0.0018} z={lapis(12)} c="#ffffff" op={0.25} rot={-0.15} r={0.2} />
    </group>
  );
};

/* ================= PITA JUDUL: nama bulan + kalender mini ================= */
const KalenderMini = ({ x, y, nama, mulai, jumlah }) => (
  <group position={[x, y, 0]}>
    <Teks t={nama} x={0} y={0.0105} z={lapis(2)} d={0.00055} c={NAVY[0]} />
    {Array.from({ length: 35 }).map((_, i) => {
      const k = i % 7, b = Math.floor(i / 7);
      const ada = i >= mulai && i < mulai + jumlah;
      if (!ada) return null;
      return <Plat key={i} x={(k - 3) * 0.0042} y={0.005 - b * 0.0033} w={0.0019} h={0.0016} z={lapis(2)} c={k === 0 ? MERAH[0] : '#4a4f5c'} />;
    })}
  </group>
);

const PitaJudul = () => (
  <group>
    {/* garis hias atas & bawah */}
    <Plat x={0} y={0.256} w={0.27} h={0.0009} z={lapis(1)} c={MERAH[3]} />
    <Plat x={0} y={0.2135} w={0.27} h={0.0012} z={lapis(1)} c={NAVY[0]} />
    {/* nama bulan */}
    <Teks t="AGUSTUS" x={-0.048} y={0.236} z={lapis(1)} d={0.003} c={MERAH[1]} />
    <Plat x={-0.048} y={0.2215} w={0.12} h={0.0006} z={lapis(1)} c={MERAH[2]} />
    {/* nama bulan jawa / hijriah (tulisan kecil) */}
    <Plat x={-0.083} y={0.2175} w={0.05} h={0.0011} z={lapis(1)} c={ABU[3]} />
    <Plat x={-0.022} y={0.2175} w={0.042} h={0.0011} z={lapis(1)} c={ABU[3]} />
    {/* pemisah tegak */}
    <Plat x={0.045} y={0.234} w={0.0006} h={0.03} z={lapis(1)} c={ABU[0]} />
    <KalenderMini x={0.072} y={0.234} nama="JULI" mulai={2} jumlah={31} />
    <KalenderMini x={0.112} y={0.234} nama="SEPTEMBER" mulai={6} jumlah={29} />
  </group>
);

/* ================= KISI TANGGAL ================= */
const HARI = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
/* "angka" abstrak: bentuk digit tanpa nilai tertentu */
const Glif = ({ x, y, z, c, varian }) => (
  <group position={[x, y, 0]}>
    <Plat x={0} y={0} w={0.0052} h={0.0098} z={z} c={c} r={0.6} />
    <Plat x={varian % 2 ? 0.0008 : -0.0008} y={varian % 3 ? 0.0017 : -0.0017} w={0.0022} h={0.0032} z={z + 0.00008} c="#fbfaf6" />
  </group>
);

const KisiTanggal = () => {
  const sel = [];
  for (let b = 0; b < 5; b++) {
    for (let k = 0; k < 7; k++) {
      const i = b * 7 + k;
      const cx = GX0 + (k + 0.5) * CW, cy = GY_ATAS - (b + 0.5) * RH;
      const luar = i < 3 || i > 32;              // tanggal bulan lain (pudar)
      const libur = k === 0 || i === 19;          // Minggu & satu hari libur nasional
      const warna = luar ? '#cdc8bf' : libur ? MERAH[0] : TINTA;
      const duaDigit = !luar && i - 3 >= 9;
      sel.push(
        <group key={i}>
          <Glif x={cx - CW / 2 + 0.006} y={cy + RH / 2 - 0.0085} z={lapis(2)} c={warna} varian={i} />
          {duaDigit && <Glif x={cx - CW / 2 + 0.0122} y={cy + RH / 2 - 0.0085} z={lapis(2)} c={warna} varian={i + 3} />}
          {/* pasaran jawa & tanggal hijriah kecil di pojok kanan bawah */}
          {!luar && (
            <group>
              <Plat x={cx + CW / 2 - 0.0095} y={cy - RH / 2 + 0.0058} w={0.012} h={0.0011} z={lapis(2)} c={ABU[1]} />
              <Plat x={cx + CW / 2 - 0.0065} y={cy - RH / 2 + 0.0035} w={0.006} h={0.0011} z={lapis(2)} c={libur ? MERAH[2] : '#2e7d4f'} />
            </group>
          )}
          {/* keterangan hari libur */}
          {i === 19 && <Plat x={cx - 0.004} y={cy - 0.002} w={0.022} h={0.001} z={lapis(2)} c={MERAH[0]} />}
        </group>,
      );
    }
  }
  return (
    <group>
      {/* latar kolom Minggu kemerahan */}
      <Plat x={GX0 + CW / 2} y={(GY_ATAS + GY_BAWAH) / 2} w={CW} h={GY_ATAS - GY_BAWAH} z={lapis(1)} c="#fbe9e6" />
      {/* baris nama hari */}
      {HARI.map((h, k) => (
        <group key={h}>
          <Plat x={GX0 + (k + 0.5) * CW} y={GY_ATAS + 0.0062} w={CW - 0.0008} h={0.0112} z={lapis(1)} c={k === 0 ? MERAH[0] : NAVY[k % 2]} r={0.6} />
          <Teks t={h} x={GX0 + (k + 0.5) * CW} y={GY_ATAS + 0.0062} z={lapis(2)} d={0.00085} c="#ffffff" />
        </group>
      ))}
      {/* garis kisi */}
      {Array.from({ length: 6 }).map((_, b) => (
        <Plat key={'h' + b} x={0} y={GY_ATAS - b * RH} w={GW} h={b === 0 || b === 5 ? 0.0009 : 0.0005} z={lapis(1) + 0.00004} c={b === 0 || b === 5 ? ABU[3] : ABU[0]} />
      ))}
      {Array.from({ length: 8 }).map((_, k) => (
        <Plat key={'v' + k} x={GX0 + k * CW} y={(GY_ATAS + GY_BAWAH) / 2} w={k === 0 || k === 7 ? 0.0009 : 0.0005} h={GY_ATAS - GY_BAWAH} z={lapis(1) + 0.00004} c={k === 0 || k === 7 ? ABU[3] : ABU[0]} />
      ))}
      {sel}
      {/* coretan pensil pemilik di dua kotak lain (tanpa angka) */}
      {[[4, 2], [2, 5]].map(([b, k], n) => {
        const cx = GX0 + (k + 0.5) * CW, cy = GY_ATAS - (b + 0.5) * RH;
        return (
          <group key={'cr' + n}>
            {[0, 1, 2, 3].map((s) => (
              <Garis key={s} a={[cx - 0.01 + s * 0.005, cy - 0.003 + acak(n * 9 + s) * 0.003]} b={[cx - 0.006 + s * 0.005, cy - 0.003 + acak(n * 9 + s + 1) * 0.003]}
                z={lapis(3)} l={0.0006} c="#6f6f74" />
            ))}
            <Garis a={[cx - 0.011, cy - 0.0065]} b={[cx + 0.01, cy - 0.006]} z={lapis(3)} l={0.0005} c="#7d7d82" />
          </group>
        );
      })}
    </group>
  );
};

/* lingkaran spidol tangan di satu kotak tanggal (tergambar, lalu berdenyut) */
const LingkaranSpidol = ({ frame, warna }) => {
  const { baris, kolom } = KOTAK_LINGKAR;
  const cx = GX0 + (kolom + 0.5) * CW, cy = GY_ATAS - (baris + 0.5) * RH;
  const p1 = klem(frame / 14);
  const mudah = 1 - Math.pow(1 - p1, 3);
  const busur1 = Math.max(0.02, mudah * Math.PI * 2 * 0.985);
  const p2 = klem((frame - 14) / 5);
  const busur2 = Math.max(0.02, p2 * 0.95);
  const denyut = 1 + Math.sin(frame / 8) * 0.018 * klem((frame - 20) / 10);
  const ud = { tetapMaterial: true, garisTipis: 0 };
  const mat = <meshBasicMaterial color={warna} toneMapped={false} />;
  return (
    <group position={[cx, cy, lapis(6)]} scale={[denyut, denyut, 1]}>
      {/* goresan utama */}
      <mesh rotation={[0, 0, 2.3]} scale={[0.0218, 0.0176, 0.005]} userData={ud}>
        <torusGeometry args={[1, 0.11, 8, 80, busur1]} />{mat}
      </mesh>
      {/* tepi tinta sedikit lebih pekat supaya terbaca di atas kertas putih */}
      <mesh position={[0, 0, -0.00025]} rotation={[0, 0, 2.3]} scale={[0.0218, 0.0176, 0.004]} userData={ud}>
        <torusGeometry args={[1, 0.135, 8, 80, busur1]} /><meshBasicMaterial color="#d9a400" toneMapped={false} />
      </mesh>
      {/* goresan lanjutan yang menumpuk awal (khas tulisan tangan) */}
      {p2 > 0 && (
        <mesh rotation={[0, 0, 2.05]} scale={[0.0232, 0.0186, 0.005]} userData={ud}>
          <torusGeometry args={[1, 0.09, 8, 30, busur2]} />{mat}
        </mesh>
      )}
      {/* tinta tipis tembus di dalam lingkaran (bekas stabilo) */}
      <mesh position={[0, 0, -0.0002]} rotation={[Math.PI / 2, 0, 0]} scale={[0.0195, 1, 0.0155]} userData={ud}>
        <cylinderGeometry args={[1, 1, 0.0001, 40]} />
        <meshBasicMaterial color={warna} transparent opacity={0.16 * mudah} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ================= PITA KAKI (merek toko fiktif) ================= */
const YK = 0.002, TINGGI_KAKI = 0.036;
const PitaKaki = () => {
  const bentuk = useMemo(() => [[X0, YK], [LB / 2 - POTONG, YK], [LB / 2, YK + POTONG], [LB / 2, YK + TINGGI_KAKI - 0.002], [X0, YK + TINGGI_KAKI - 0.002]], []);
  return (
    <group>
      <Poli titik={bentuk} z={lapis(1)} c={MERAH[3]} r={0.6} />
      <Plat x={-0.002} y={YK + TINGGI_KAKI - 0.0035} w={0.292} h={0.0007} z={lapis(2)} c="#e0b54a" />
      {/* logo bulat */}
      <Cakram x={-0.127} y={0.019} rad={0.0115} z={lapis(2)} c="#e0b54a" r={0.5} />
      <Cakram x={-0.127} y={0.019} rad={0.0095} z={lapis(3)} c={MERAH[1]} />
      <Poli titik={[[-0.131, 0.014], [-0.127, 0.026], [-0.123, 0.014]]} z={lapis(4)} c="#f7e7b0" />
      <Plat x={-0.127} y={0.0135} w={0.01} h={0.0012} z={lapis(4)} c="#f7e7b0" />
      {/* nama toko + alamat */}
      <Teks t="TOKO SUMBER REJEKI" x={-0.052} y={0.025} z={lapis(2)} d={0.00115} c="#ffffff" />
      <TulisanKecil x={-0.052} y={0.0145} z={lapis(2)} lebar={0.12} baris={2} jarak={0.0034} seed={7} c="#f2c9c4" />
      <Plat x={-0.052} y={0.0065} w={0.07} h={0.001} z={lapis(2)} c="#e0b54a" />
      {/* ikon telepon & kotak "menerima pesanan" */}
      <Cakram x={0.035} y={0.021} rad={0.0045} z={lapis(2)} c="#ffffff" />
      <Plat x={0.035} y={0.021} w={0.004} h={0.0015} z={lapis(3)} rot={0.6} c={MERAH[3]} />
      <Plat x={0.065} y={0.0225} w={0.035} h={0.0014} z={lapis(2)} c="#ffffff" />
      <Plat x={0.06} y={0.0175} w={0.025} h={0.0011} z={lapis(2)} c="#f2c9c4" />
      <Plat x={0.065} y={0.011} w={0.035} h={0.006} z={lapis(2)} c="#e0b54a" />
      <Plat x={0.065} y={0.011} w={0.03} h={0.0012} z={lapis(3)} c={MERAH[3]} />
    </group>
  );
};

/* ================= LEMBAR DEPAN (dengan sudut terpotong untuk lengkungan) ================= */
const LembarDepan = () => {
  const bentuk = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(X0, YK); s.lineTo(LB / 2 - POTONG, YK); s.lineTo(LB / 2, YK + POTONG); s.lineTo(LB / 2, TG); s.lineTo(X0, TG); s.closePath();
    return s;
  }, []);
  return (
    <mesh position={[0, 0, -TEBAL_LBR]}>
      <extrudeGeometry args={[bentuk, { depth: TEBAL_LBR, bevelEnabled: false }]} /><M c={KERTAS[0]} r={0.9} />
    </mesh>
  );
};

/* sudut kanan bawah yang melengkung tertiup angin */
const SudutLengkung = ({ angkat }) => {
  const L = POTONG * Math.SQRT2;
  const h = POTONG / Math.SQRT2;
  const n = 4;   // pita sejajar engsel, tiap pita melengkung sedikit lebih jauh → gulungan kertas
  const pita = useMemo(() => Array.from({ length: n }).map((_, i) => {
    const d0 = (h * i) / n, d1 = (h * (i + 1)) / n;
    const w0 = L * (1 - d0 / h) / 2, w1 = L * (1 - d1 / h) / 2;
    const tl = 0.00002;
    return {
      kertas: i === n - 1 ? [[L / 2 - w0, 0], [L / 2 + w0, 0], [L / 2, -(d1 - d0)]] : [[L / 2 - w0, 0], [L / 2 + w0, 0], [L / 2 + w1, -(d1 - d0)], [L / 2 - w1, -(d1 - d0)]],
      cetak: i === n - 1 ? [[L / 2 - w0 + 0.0008, -tl], [L / 2 + w0 - 0.0008, -tl], [L / 2, -(d1 - d0) + 0.0008]] : [[L / 2 - w0 + 0.0008, -tl], [L / 2 + w0 - 0.0008, -tl], [L / 2 + w1 - 0.0008, -(d1 - d0)], [L / 2 - w1 + 0.0008, -(d1 - d0)]],
      tinggi: d1 - d0,
    };
  }), [L, h]);
  const susun = (i) => {
    if (i >= n) return null;
    const p = pita[i];
    return (
      <group rotation={[-angkat * (i === 0 ? 0.35 : 0.3 + i * 0.12), 0, 0]}>
        {/* kertas (punggung putih terlihat saat menggulung) */}
        <Poli titik={p.kertas} z={-TEBAL_LBR / 2} t={TEBAL_LBR} c={KERTAS[2 + (i % 3)]} r={0.9} ud={{}} />
        {/* cetakan pita kaki di muka depan */}
        <Poli titik={p.cetak} z={TEBAL_LBR / 2} c={MERAH[3]} r={0.6} />
        <group position={[0, -p.tinggi, 0]}>{susun(i + 1)}</group>
      </group>
    );
  };
  return (
    <group position={[LB / 2 - POTONG, YK, -TEBAL_LBR / 2]} rotation={[0, 0, Math.PI / 4]}>
      {susun(0)}
    </group>
  );
};

/* ================= TUMPUKAN LEMBAR, PAPAN, PERFORASI, SISA SOBEKAN ================= */
const Tumpukan = () => (
  <group>
    {Array.from({ length: N_LBR - 1 }).map((_, i) => {
      const n = i + 1;
      const turun = acak(n) * 0.0012;
      const geser = (acak(n + 20) - 0.5) * 0.0012;
      return (
        <mesh key={n} position={[geser, (YK + turun + TG) / 2, -TEBAL_LBR * (n + 0.5)]}>
          <boxGeometry args={[LB - acak(n + 40) * 0.0008, TG - YK - turun, TEBAL_LBR * 0.98]} /><M c={KERTAS[n % KERTAS.length]} r={0.9} />
        </mesh>
      );
    })}
    {/* cetakan pita kaki lembar bulan depan, terlihat di bawah sudut yang terangkat */}
    <Poli titik={[[LB / 2 - POTONG, YK], [LB / 2, YK], [LB / 2, YK + POTONG]]} z={-TEBAL_LBR - 0.0001} c={MERAH[3]} t={0.0001} />
    {/* papan karton belakang */}
    <mesh position={[0, (TG + 0.002) / 2, Z_PAPAN - TEBAL_PAPAN / 2]}>
      <boxGeometry args={[LB + 0.003, TG + 0.002, TEBAL_PAPAN]} /><M c={KARTON[0]} r={0.95} />
    </mesh>
    {/* lapisan tepi karton (bergaris) */}
    {[-1, 1].map((s) => [0, 1, 2].map((j) => (
      <mesh key={s + '-' + j} position={[s * (LB / 2 + 0.0016), (TG + 0.002) / 2, Z_PAPAN - 0.0005 - j * 0.0009]} userData={TIPIS}>
        <boxGeometry args={[0.0002, TG, 0.0003]} /><M c={KARTON[3 + (j % 2)]} r={1} />
      </mesh>
    )))}
  </group>
);

const XLUBANG = Array.from({ length: 35 }).map((_, i) => -0.1445 + i * 0.0085).filter((x) => Math.abs(x) > 0.015);

const AtasLembar = () => (
  <group>
    {/* lubang pons (terlihat gelap tembus) */}
    {XLUBANG.map((x, i) => (
      <Cakram key={i} x={x} y={Y_LUBANG} rad={0.0021} z={lapis(1)} c="#3b3934" seg={16} />
    ))}
    {/* takik gantungan di tengah (karton terlihat di balik) */}
    <Cakram x={0} y={TG} rad={0.013} z={lapis(1)} c={KARTON[2]} seg={28} mulai={Math.PI / 2} busur={Math.PI} />
    {/* garis perforasi */}
    {Array.from({ length: 60 }).map((_, i) => (
      <Cakram key={'pf' + i} x={X0 + 0.004 + i * 0.00492} y={0.4322} rad={0.0006} z={lapis(1)} c={ABU[0]} seg={8} />
    ))}
    {/* sisa sobekan bulan-bulan lalu (3 lapis, tepi bawah bergerigi) */}
    {[0, 1, 2].map((l) => (
      <group key={'sb' + l}>
        {XLUBANG.slice(0, -1).map((x, i) => {
          const x2 = XLUBANG[i + 1];
          if (x2 - x > 0.01) return null;               // lewati celah gantungan
          return [0, 1, 2].map((k) => {
            const w = (x2 - x - 0.0048) / 3;
            const xs = x + 0.0024 + (k + 0.5) * w;
            const yb = 0.4328 + acak(l * 300 + i * 3 + k) * 0.0035 + l * 0.0012;
            return <Plat key={i + '-' + k} x={xs} y={(yb + 0.4485) / 2} w={w + 0.0002} h={0.4485 - yb} z={lapis(2) + l * 0.0003} c={KERTAS[(l + k) % KERTAS.length]} r={0.95} />;
          });
        })}
      </group>
    ))}
    {/* tepi kertas sedikit menguning */}
    {[-1, 1].map((s) => (
      <Plat key={'ku' + s} x={s * (LB / 2 - 0.0015)} y={0.24} w={0.003} h={0.37} z={lapis(1)} c="#f0eadb" r={0.95} />
    ))}
  </group>
);

/* ================= JILID KAWAT + GANTUNGAN ================= */
const Jilid = () => (
  <group>
    {XLUBANG.map((x, i) => (
      <group key={i}>
        {[-0.0012, 0.0012].map((dx, j) => (
          <mesh key={j} position={[x + dx, Y_JILID, Z_JILID]} rotation={[0, Math.PI / 2, 0]} userData={TIPIS}>
            <torusGeometry args={[R_JILID, 0.00065, 8, 28]} /><M c={KAWAT[(i + j) % KAWAT.length]} m={0.85} r={0.3} />
          </mesh>
        ))}
      </group>
    ))}
    {/* punggung kawat di tengah tempat gantungan duduk */}
    <Batang a={[-0.016, Y_JILID + R_JILID * 0.3, Z_JILID]} b={[0.016, Y_JILID + R_JILID * 0.3, Z_JILID]} rad={0.0008} c={KAWAT[0]} m={0.85} r={0.3} />
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.0155, Y_JILID, Z_JILID]} rotation={[0, Math.PI / 2, 0]} userData={TIPIS}>
        <torusGeometry args={[R_JILID, 0.0007, 8, 28]} /><M c={KAWAT[1]} m={0.85} r={0.3} />
      </mesh>
    ))}
    {/* gantungan segitiga */}
    <Batang a={[-0.013, Y_JILID + R_JILID * 0.3, Z_JILID]} b={[-0.0015, PIV - 0.012, Z_JILID]} rad={0.0009} c={KAWAT[2]} m={0.85} r={0.3} />
    <Batang a={[0.013, Y_JILID + R_JILID * 0.3, Z_JILID]} b={[0.0015, PIV - 0.012, Z_JILID]} rad={0.0009} c={KAWAT[2]} m={0.85} r={0.3} />
    {/* lilitan di leher kait */}
    {[0, 1, 2].map((i) => (
      <mesh key={'li' + i} position={[0, PIV - 0.0125 + i * 0.0014, Z_JILID]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[0.0019, 0.00055, 6, 16]} /><M c={KAWAT[3]} m={0.85} r={0.3} />
      </mesh>
    ))}
    <Batang a={[0, PIV - 0.012, Z_JILID]} b={[0, PIV - 0.0075, Z_JILID]} rad={0.0009} c={KAWAT[2]} m={0.85} r={0.3} />
    {/* kait melengkung */}
    <mesh position={[0, PIV - 0.0035, Z_JILID]} rotation={[0, 0, -Math.PI / 2]} userData={TIPIS}>
      <torusGeometry args={[0.004, 0.0009, 8, 24, Math.PI * 1.55]} /><M c={KAWAT[2]} m={0.85} r={0.3} />
    </mesh>
    <mesh position={[-0.0028, PIV - 0.0065, Z_JILID]} userData={TIPIS}>
      <sphereGeometry args={[0.0011, 10, 8]} /><M c={KAWAT[0]} m={0.85} r={0.3} />
    </mesh>
  </group>
);

/* ================= BELAKANG PAPAN ================= */
const Belakang = () => (
  <group position={[0, 0, Z_PAPAN - TEBAL_PAPAN]} rotation={[0, Math.PI, 0]}>
    {/* serat karton */}
    {Array.from({ length: 40 }).map((_, i) => (
      <Plat key={i} x={(acak(i) - 0.5) * 0.28} y={0.02 + acak(i + 50) * 0.41} w={0.004 + acak(i + 9) * 0.012} h={0.0006} rot={(acak(i + 3) - 0.5) * 0.4}
        c={KARTON[1 + (i % 4)]} />
    ))}
    {/* label cetak toko di punggung */}
    <Plat x={0} y={0.33} w={0.16} h={0.06} z={lapis(1)} c="#efe9dc" />
    <Teks t="SUMBER REJEKI" x={0} y={0.347} z={lapis(2)} d={0.0011} c={MERAH[3]} />
    <TulisanKecil x={0} y={0.335} z={lapis(2)} lebar={0.13} baris={4} seed={81} c="#8d877c" />
    {/* noda air kecokelatan */}
    <Cakram x={0.07} y={0.12} rad={0.018} z={lapis(1)} c="#857e70" sx={1.2} />
    <Cakram x={0.07} y={0.12} rad={0.014} z={lapis(2)} c={KARTON[0]} sx={1.2} />
    {/* lakban kertas di dua sudut bawah (bekas ditempel ke dinding) */}
    {[-1, 1].map((s) => (
      <group key={'lk' + s}>
        <Plat x={s * 0.13} y={0.018} w={0.04} h={0.016} rot={s * 0.7} z={lapis(1)} c="#e8d9b0" op={0.92} r={0.9} />
        <Plat x={s * 0.13 + 0.004} y={0.016} w={0.03} h={0.0009} rot={s * 0.7} z={lapis(2)} c="#cdbb8c" />
      </group>
    ))}
    {/* coretan pensil: catatan & hitungan (tanpa angka terbaca) */}
    {Array.from({ length: 5 }).map((_, i) => (
      <group key={'cp' + i}>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <Garis key={k} a={[-0.1 + k * 0.006, 0.24 - i * 0.012 + acak(i * 7 + k) * 0.003]} b={[-0.095 + k * 0.006, 0.24 - i * 0.012 + acak(i * 7 + k + 1) * 0.003]}
            z={lapis(1)} l={0.0006} c="#5c5a56" />
        ))}
      </group>
    ))}
    <Garis a={[-0.105, 0.18]} b={[-0.06, 0.181]} z={lapis(1)} l={0.0007} c="#5c5a56" />
    {/* cap tanggal produksi pudar dan sudut aus */}
    <Plat x={0.09} y={0.28} w={0.05} h={0.012} z={lapis(1)} c="#6d7a99" op={0.5} />
    {[-1, 1].map((s) => (
      <Plat key={'au' + s} x={s * 0.146} y={0.448} w={0.008} h={0.006} rot={s * 0.8} z={lapis(1)} c={KARTON[4]} />
    ))}
    {/* stiker harga */}
    <Plat x={-0.09} y={0.06} w={0.035} h={0.018} z={lapis(1)} c="#ffe066" />
    <Plat x={-0.09} y={0.06} w={0.025} h={0.0025} z={lapis(2)} c="#c0392b" />
  </group>
);

/* ================= STABILO TERGANTUNG TALI ================= */
const P_TALI = [-0.163, 0.4, 0.0025];
const Stabilo = ({ frame }) => {
  const tali = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.1445, Y_JILID + R_JILID, Z_JILID),
    new THREE.Vector3(-0.152, Y_JILID + 0.002, 0.001),
    new THREE.Vector3(-0.159, 0.43, 0.0022),
    new THREE.Vector3(...P_TALI),
  ]), []);
  const ayunX = Math.sin(frame / 26) * 0.05;
  const ayunZ = Math.sin(frame / 31 + 1) * 0.008;
  const PJ_TALI = 0.225;
  return (
    <group>
      <mesh userData={TIPIS}>
        <tubeGeometry args={[tali, 24, 0.0007, 6, false]} /><M c="#d8cbb0" r={1} />
      </mesh>
      {/* simpul di kawat */}
      <mesh position={[-0.1445, Y_JILID + R_JILID, Z_JILID]} userData={TIPIS}>
        <sphereGeometry args={[0.0018, 10, 8]} /><M c="#cbbd9f" r={1} />
      </mesh>
      <group position={P_TALI} rotation={[ayunX, 0, ayunZ]}>
        <Batang a={[0, 0, 0]} b={[0, -PJ_TALI, 0]} rad={0.0007} c="#d8cbb0" r={1} seg={6} />
        {/* stabilo: tutup di atas, ujung pena di bawah */}
        <group position={[0, -PJ_TALI, 0]}>
          {/* simpul pada klip */}
          <mesh position={[0, -0.0015, 0]} userData={TIPIS}><sphereGeometry args={[0.0016, 10, 8]} /><M c="#cbbd9f" r={1} /></mesh>
          {/* tutup */}
          <mesh position={[0, -0.018, 0]}><cylinderGeometry args={[0.0074, 0.0074, 0.03, 24]} /><M c="#f2c200" r={0.4} /></mesh>
          <mesh position={[0, -0.0025, 0]}><sphereGeometry args={[0.0074, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#f2c200" r={0.4} /></mesh>
          {/* klip tutup */}
          <mesh position={[0, -0.016, 0.0085]}><boxGeometry args={[0.0036, 0.026, 0.0016]} /><M c="#e0b000" r={0.4} /></mesh>
          <mesh position={[0, -0.0285, 0.0078]}><sphereGeometry args={[0.0018, 10, 8]} /><M c="#e0b000" r={0.4} /></mesh>
          {/* cincin sambungan */}
          <mesh position={[0, -0.0335, 0]}><cylinderGeometry args={[0.0078, 0.0078, 0.0015, 24]} /><M c="#2b2b2b" r={0.5} /></mesh>
          {/* badan */}
          <mesh position={[0, -0.07, 0]}><cylinderGeometry args={[0.0068, 0.0062, 0.072, 24]} /><M c="#ffd21f" r={0.45} /></mesh>
          {/* label badan */}
          <mesh position={[0, -0.072, 0]} userData={TIPIS}><cylinderGeometry args={[0.00685, 0.0065, 0.04, 24, 1, true, -0.9, 1.8]} /><M c="#1e6b45" r={0.5} /></mesh>
          <mesh position={[0, -0.072, 0]} userData={TIPIS}><cylinderGeometry args={[0.0069, 0.00655, 0.006, 24, 1, true, -0.9, 1.8]} /><M c="#ffffff" r={0.5} /></mesh>
          {/* ujung bawah & mata pena pahat */}
          <mesh position={[0, -0.109, 0]}><cylinderGeometry args={[0.0062, 0.0035, 0.007, 24]} /><M c="#f2c200" r={0.45} /></mesh>
          <mesh position={[0, -0.115, 0]}><boxGeometry args={[0.0042, 0.006, 0.0022]} /><M c="#ffe45c" r={0.9} /></mesh>
        </group>
      </group>
    </group>
  );
};

/* ================= KOMPONEN UTAMA ================= */
export default function KalenderDinding(props) {
  const frame = props.frame || 0;
  const warna = rapikanWarna(props.warna) || '#ffd21f';
  // kalender berayun pelan pada kaitnya; diangkat sedikit agar sudut terendah tak menembus lantai
  const ayun = Math.sin(frame / 40) * 0.008 + Math.sin(frame / 17) * 0.002;
  const naik = (LB / 2 + 0.002) * Math.abs(Math.sin(ayun)) + 0.0004;
  const angkat = 0.55 + Math.sin(frame / 21) * 0.15 + Math.sin(frame / 9) * 0.04;

  return (
    <group scale={S}>
      <group position={[0, PIV + naik, 0]} rotation={[0, 0, ayun]}>
        <group position={[0, -PIV, 0]}>
          {/* bentuk utama: papan + tumpukan lembar + lembar depan */}
          <Tumpukan />
          <LembarDepan />
          <SudutLengkung angkat={angkat} />
          {/* isi cetakan lembar bulan ini */}
          <AtasLembar />
          <Foto />
          <PitaJudul />
          <KisiTanggal />
          <LingkaranSpidol frame={frame} warna={warna} />
          <PitaKaki />
          {/* jilid kawat, gantungan & punggung */}
          <Jilid />
          <Belakang />
          {/* stabilo di tali */}
          <Stabilo frame={frame} />
        </group>
      </group>
    </group>
  );
}
