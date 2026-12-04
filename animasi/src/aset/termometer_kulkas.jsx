import React from 'react';
import * as THREE from 'three';

/*
 * Termometer jarum bulat untuk kulkas (dial fridge/freezer thermometer) merek fiktif "KULINA".
 *
 * Acuan benda nyata (termometer bimetal kulkas ±Ø 7-10 cm):
 *  - wadah baja tahan karat (stainless) bulat, tebal ±2 cm, bibir depan di-crimp menjepit kaca/akrilik bening
 *  - muka putih dengan garis skala 270°, pita warna: biru (beku) – HIJAU (aman, #1F9E78) – kuning – merah (terlalu hangat)
 *    di sini TANPA angka suhu: hanya garis skala, ikon kepingan salju, centang, segitiga peringatan, logo & tulisan semu
 *  - jarum merah dengan pemberat ekor, poros berkubah krom
 *  - belakang: pelat belakang ber-cincin tekan, mur kalibrasi di tengah, stiker petunjuk, bilah gantungan logam
 *    yang menjadi KAIT di atas (dicantolkan ke kawat rak kulkas) dan kaki penyangga lipat di bawah (bisa berdiri)
 *  - di dalam kulkas: embun di kaca, bunga es tipis di bibir bawah, noda air di pelat belakang
 *
 * Ukuran: Ø 10 cm, tinggi total dgn kait ±13,7 cm. Muka dial menghadap +X. Alas (kaki & bantalan) di y = 0.
 * Gerak (deterministik dari frame): jarum bergerak dari zona hangat ke zona HIJAU dengan sedikit melewati lalu
 * mengendap (pegas teredam) + getar halus, termometer berayun pelan pada kaitnya lalu diam, tetes embun meluncur di kaca.
 * Props: warna (warna jarum), malam (ujung jarum berpendar), frame, fps.
 */
export const meta = {
  nama: 'termometer_kulkas',
  jenis: 'properti',
  keterangan: 'termometer jarum bulat Ø10 cm berwadah stainless dengan kait rak kulkas, skala tanpa angka, zona hijau #1F9E78; jarum bergerak ke zona hijau',
  ukuran: 0.14,
};

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const DEG = Math.PI / 180;

const M = ({ c, r = 0.6, m = 0, e, ei = 1, side, op }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={Math.min(m, 0.4)} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    side={side} transparent={op != null} opacity={op ?? 1} />
);

/* ---------- nada warna ---------- */
const BAJA = ['#c9ccd1', '#b7bbc2', '#d8dbe0', '#a9adb4', '#c1c4c9', '#e2e4e8'];
const BAJA_GELAP = ['#8d9198', '#7c8087', '#9a9ea5'];
const MUKA = ['#fbfbf8', '#f4f3ee', '#ecebe4'];
const CETAK = '#23262d';
const HIJAU = '#1F9E78';
const HIJAU2 = ['#2bb58b', '#177a5d', '#24a983'];
const BIRU = ['#2f7fd8', '#5aa2ea', '#2569b8'];
const KUNING = ['#f2b632', '#f7c95a'];
const MERAH = ['#d9442b', '#e8603a', '#b8321e'];
const KARET = ['#2b2b2e', '#38383c', '#222225'];

/* batang lurus antara dua titik */
const Batang = ({ a, b, t = 0.0014, c = BAJA[0], m = 0.85, r = 0.3, seg = 10 }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const yaw = Math.atan2(dx, dz), pitch = Math.acos(dy / L);
  return (
    <mesh position={mid} rotation={[pitch, yaw, 0, 'YXZ']}>
      <cylinderGeometry args={[t, t, L, seg]} /><M c={c} m={m} r={r} />
    </mesh>
  );
};

/* busur pita datar di bidang XY (sudut derajat, berlawanan jarum jam dari +X) */
const Busur = ({ r, t, a0, a1, z, c, rough = 0.7, op, e }) => (
  <mesh position={[0, 0, z]} rotation={[0, 0, a0 * DEG]} scale={[1, 1, 0.08]}>
    <torusGeometry args={[r, t, 8, Math.max(8, Math.round(Math.abs(a1 - a0) / 3)), (a1 - a0) * DEG]} />
    <M c={c} r={rough} op={op} e={e} ei={0.25} />
  </mesh>
);

/* kotak kecil pada posisi polar di muka dial */
const Polar = ({ rad, ang, z, w, h, d = 0.0003, c = CETAK, rot = 0 }) => (
  <mesh position={[rad * Math.cos(ang * DEG), rad * Math.sin(ang * DEG), z]} rotation={[0, 0, ang * DEG + rot]}>
    <boxGeometry args={[w, h, d]} /><M c={c} r={0.8} />
  </mesh>
);

/* ---------- ukuran (meter, koordinat lokal badan: pusat dial di 0,0,0; muka ke +Z) ---------- */
const R_WADAH = 0.05;
const Z_BELAKANG = -0.010;
const Z_DEPAN = 0.011;
const Z_MUKA = 0.0084;   // pusat cakram muka (tebal 0.0008)
const Z_CETAK = 0.0090;  // cetakan di muka
const Z_IKON = 0.00925;
const Z_JARUM = 0.0106;
const Z_KACA = 0.0125;
const YC = 0.052;        // tinggi pusat dial dari lantai
const PIVOT = [0, 0.0815, -0.026]; // titik kait (untuk ayunan)

/* sudut skala: 225° (ujung dingin, kiri bawah) → -45° (ujung hangat, kanan bawah) */
const A_DINGIN = 225, A_HANGAT = -45;
const A_HIJAU0 = 58, A_HIJAU1 = 118, A_TARGET = 87, A_MULAI = 4;

/* ====================== WADAH STAINLESS ====================== */
const Wadah = () => {
  const crimp = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    crimp.push(
      <mesh key={i} position={[0.0478 * Math.cos(a), 0.0478 * Math.sin(a), Z_KACA + 0.0027]} rotation={[0, 0, a]}>
        <boxGeometry args={[0.0022, 0.0007, 0.0005]} /><M c={BAJA_GELAP[i % 3]} m={0.85} r={0.4} />
      </mesh>
    );
  }
  return (
    <group>
      {/* dinding samping (terbuka depan-belakang) */}
      <mesh position={[0, 0, (Z_BELAKANG + Z_DEPAN) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[R_WADAH, R_WADAH, Z_DEPAN - Z_BELAKANG, 48, 1, true]} />
        <M c={BAJA[0]} m={0.9} r={0.28} side={THREE.DoubleSide} />
      </mesh>
      {/* garis sikat / alur tekan di dinding samping */}
      {[-0.0062, 0.0058].map((z, i) => (
        <mesh key={i} position={[0, 0, z]}>
          <torusGeometry args={[R_WADAH + 0.0001, 0.00028, 4, 64]} /><M c={BAJA_GELAP[i]} m={0.9} r={0.3} />
        </mesh>
      ))}
      {/* pita sikat samar (nada baja sedikit berbeda) */}
      <mesh position={[0, 0, -0.0002]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[R_WADAH + 0.00008, R_WADAH + 0.00008, 0.0105, 48, 1, true]} /><M c={BAJA[1]} m={0.9} r={0.36} />
      </mesh>
      {/* stempel kecil di sisi atas (logo & kode, tanpa angka suhu) */}
      {[-6, -2, 2, 6].map((dx, i) => (
        <mesh key={i} position={[dx * 0.0012, R_WADAH + 0.0001, -0.0002]}>
          <boxGeometry args={[0.0016, 0.0002, 0.0026]} /><M c={BAJA_GELAP[1]} m={0.8} r={0.5} />
        </mesh>
      ))}
      {/* sambungan las memanjang di sisi bawah-kanan */}
      <mesh position={[0.0355, -0.0355, 0.0005]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.0006, 0.0012, 0.02]} /><M c={BAJA_GELAP[1]} m={0.8} r={0.45} />
      </mesh>
      {/* bibir belakang tergulung */}
      <mesh position={[0, 0, Z_BELAKANG]}>
        <torusGeometry args={[R_WADAH - 0.0012, 0.0016, 10, 64]} /><M c={BAJA[3]} m={0.9} r={0.3} />
      </mesh>
      {/* bezel depan crimp */}
      <mesh position={[0, 0, Z_KACA]}>
        <torusGeometry args={[0.0472, 0.003, 14, 72]} /><M c={BAJA[5]} m={0.95} r={0.16} />
      </mesh>
      <mesh position={[0, 0, Z_KACA + 0.0016]}>
        <torusGeometry args={[0.0462, 0.0009, 8, 72]} /><M c={BAJA[2]} m={0.95} r={0.12} />
      </mesh>
      {crimp}
      {/* pelat belakang */}
      <mesh position={[0, 0, Z_BELAKANG - 0.0003]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[R_WADAH - 0.0015, R_WADAH - 0.0015, 0.0006, 48]} /><M c={BAJA[4]} m={0.85} r={0.38} />
      </mesh>
      {/* cincin tekan di pelat belakang */}
      {[0.041, 0.033, 0.017].map((r, i) => (
        <mesh key={i} position={[0, 0, Z_BELAKANG - 0.0007]} scale={[1, 1, 0.35]}>
          <torusGeometry args={[r, 0.0009, 6, 64]} /><M c={BAJA[(i * 2 + 1) % 6]} m={0.85} r={0.32} />
        </mesh>
      ))}
      {/* bantalan karet bawah (alas di y = 0) */}
      {[-0.013, 0.013].map((x, i) => (
        <mesh key={i} position={[x, -R_WADAH + 0.0006, -0.002]}>
          <boxGeometry args={[0.012, 0.0028, 0.012]} /><M c={KARET[i]} r={0.95} />
        </mesh>
      ))}
    </group>
  );
};

/* ====================== MUKA DIAL ====================== */
const Muka = ({ malam }) => {
  const garis = [];
  for (let i = 0; i <= 60; i++) {
    const a = A_DINGIN - (i * (A_DINGIN - A_HANGAT)) / 60;
    const besar = i % 5 === 0;
    const r0 = besar ? 0.0338 : 0.0356;
    const r1 = besar ? 0.0428 : 0.0412;
    garis.push(<Polar key={i} rad={(r0 + r1) / 2} ang={a} z={Z_CETAK} w={r1 - r0} h={besar ? 0.0009 : 0.00045} />);
  }
  /* titik-titik kecil di antara garis besar di lingkar luar */
  const titik = [];
  for (let i = 0; i < 12; i++) {
    const a = A_DINGIN - 11.25 - i * 22.5;
    titik.push(
      <mesh key={i} position={[0.0438 * Math.cos(a * DEG), 0.0438 * Math.sin(a * DEG), Z_CETAK]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0005, 0.0005, 0.0003, 8]} /><M c={CETAK} r={0.8} />
      </mesh>
    );
  }
  return (
    <group>
      {/* cakram muka putih + cincin luar sedikit krem */}
      <mesh position={[0, 0, Z_MUKA]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0478, 0.0478, 0.0008, 64]} /><M c={MUKA[0]} r={0.55} />
      </mesh>
      <Busur r={0.0458} t={0.0018} a0={0} a1={360} z={Z_MUKA + 0.0005} c={MUKA[2]} />
      {/* cincin cetak tipis */}
      <Busur r={0.0432} t={0.00025} a0={A_HANGAT} a1={A_DINGIN} z={Z_CETAK} c={CETAK} />
      <Busur r={0.0264} t={0.0002} a0={A_HANGAT} a1={A_DINGIN} z={Z_CETAK} c="#8a8f98" />

      {/* ---- pita zona warna ---- */}
      <Busur r={0.0305} t={0.0040} a0={A_HIJAU1 + 2} a1={A_DINGIN} z={Z_CETAK} c={BIRU[0]} />
      <Busur r={0.0292} t={0.0010} a0={A_HIJAU1 + 2} a1={A_DINGIN} z={Z_CETAK + 0.0002} c={BIRU[1]} />
      <Busur r={0.0305} t={0.0040} a0={A_HIJAU0} a1={A_HIJAU1} z={Z_CETAK} c={HIJAU} e={malam ? HIJAU : undefined} />
      <Busur r={0.0293} t={0.0011} a0={A_HIJAU0 + 1} a1={A_HIJAU1 - 1} z={Z_CETAK + 0.0002} c={HIJAU2[0]} />
      <Busur r={0.0342} t={0.00045} a0={A_HIJAU0} a1={A_HIJAU1} z={Z_CETAK + 0.0002} c={HIJAU2[1]} />
      <Busur r={0.0305} t={0.0040} a0={22} a1={A_HIJAU0 - 2} z={Z_CETAK} c={KUNING[0]} />
      <Busur r={0.0293} t={0.0010} a0={23} a1={A_HIJAU0 - 3} z={Z_CETAK + 0.0002} c={KUNING[1]} />
      <Busur r={0.0305} t={0.0040} a0={A_HANGAT} a1={20} z={Z_CETAK} c={MERAH[0]} />
      <Busur r={0.0293} t={0.0010} a0={A_HANGAT + 1} a1={19} z={Z_CETAK + 0.0002} c={MERAH[1]} />
      {/* braket tepi zona hijau (garis batas tebal) */}
      {[A_HIJAU0, A_HIJAU1].map((a, i) => <Polar key={i} rad={0.0305} ang={a} z={Z_CETAK + 0.0003} w={0.0098} h={0.0007} c={HIJAU2[1]} />)}

      {garis}
      {titik}

      {/* ---- ikon (tanpa angka) ---- */}
      {/* kepingan salju di zona biru */}
      <group position={[0.0205 * Math.cos(172 * DEG), 0.0205 * Math.sin(172 * DEG), Z_IKON]}>
        {[0, 60, 120].map((r, i) => (
          <group key={i} rotation={[0, 0, r * DEG]}>
            <mesh><boxGeometry args={[0.0085, 0.0007, 0.0003]} /><M c={BIRU[2]} r={0.8} /></mesh>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.003, 0, 0]}>
                <mesh rotation={[0, 0, 0.8]}><boxGeometry args={[0.0022, 0.0005, 0.0003]} /><M c={BIRU[2]} r={0.8} /></mesh>
                <mesh rotation={[0, 0, -0.8]}><boxGeometry args={[0.0022, 0.0005, 0.0003]} /><M c={BIRU[2]} r={0.8} /></mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
      {/* lencana centang di zona hijau */}
      <group position={[0.0195 * Math.cos(108 * DEG), 0.0195 * Math.sin(108 * DEG), Z_IKON]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0042, 0.0042, 0.0003, 24]} /><M c={HIJAU} r={0.6} /></mesh>
        <mesh position={[-0.0011, -0.0004, 0.0003]} rotation={[0, 0, -0.8]}><boxGeometry args={[0.0028, 0.0008, 0.0003]} /><M c="#ffffff" /></mesh>
        <mesh position={[0.0010, 0.0006, 0.0003]} rotation={[0, 0, 0.95]}><boxGeometry args={[0.0048, 0.0008, 0.0003]} /><M c="#ffffff" /></mesh>
      </group>
      {/* segitiga peringatan di zona merah */}
      <group position={[0.0205 * Math.cos(-12 * DEG), 0.0205 * Math.sin(-12 * DEG), Z_IKON]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0042, 0.0042, 0.0003, 3]} /><M c={MERAH[0]} /></mesh>
        <mesh position={[0, 0.0003, 0.0003]}><boxGeometry args={[0.0006, 0.0018, 0.0003]} /><M c="#ffffff" /></mesh>
        <mesh position={[0, -0.0011, 0.0003]}><boxGeometry args={[0.0006, 0.0006, 0.0003]} /><M c="#ffffff" /></mesh>
      </group>
      {/* ikon kulkas kecil di atas poros */}
      {/* panah arah dingin (kiri bawah) & hangat (kanan bawah) */}
      {[[-1, BIRU[0]], [1, MERAH[0]]].map(([s, c]) => (
        <group key={s} position={[s * 0.0105, -0.0285, Z_IKON]}>
          <mesh><boxGeometry args={[0.0075, 0.0009, 0.0003]} /><M c={c} /></mesh>
          <mesh position={[s * 0.0045, 0, 0]} rotation={[Math.PI / 2, 0, -s * Math.PI / 2]}><cylinderGeometry args={[0.0018, 0.0018, 0.0003, 3]} /><M c={c} /></mesh>
        </group>
      ))}
      <group position={[0.0195 * Math.cos(66 * DEG), 0.0195 * Math.sin(66 * DEG), Z_IKON]} scale={0.85}>
        {[[0, 0.0045, 0.0062, 0.0006], [0, -0.0045, 0.0062, 0.0006], [-0.0028, 0, 0.0006, 0.0096], [0.0028, 0, 0.0006, 0.0096], [0, 0.0012, 0.0056, 0.0004]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0]}><boxGeometry args={[w, h, 0.0003]} /><M c={CETAK} r={0.8} /></mesh>
        ))}
        <mesh position={[-0.0016, 0.0028, 0]}><boxGeometry args={[0.0005, 0.0016, 0.0003]} /><M c={CETAK} /></mesh>
        <mesh position={[-0.0016, -0.0022, 0]}><boxGeometry args={[0.0005, 0.0022, 0.0003]} /><M c={CETAK} /></mesh>
      </group>
      {/* merek fiktif "KULINA" (huruf semu) + tulisan kecil */}
      <group position={[0, -0.0145, Z_IKON]}>
        {[0.0026, 0.0024, 0.0022, 0.0012, 0.0026, 0.0026].map((w, i, arr) => {
          const x0 = -arr.reduce((s, v) => s + v + 0.0008, 0) / 2;
          const x = x0 + arr.slice(0, i).reduce((s, v) => s + v + 0.0008, 0) + w / 2;
          return <mesh key={i} position={[x, 0, 0]}><boxGeometry args={[w, 0.0034, 0.0003]} /><M c={i === 0 ? HIJAU2[1] : CETAK} r={0.8} /></mesh>;
        })}
        <mesh position={[0, -0.0036, 0]}><boxGeometry args={[0.0175, 0.0004, 0.0003]} /><M c={HIJAU} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.0048, -0.0062, 0]}><boxGeometry args={[0.0072, 0.0011, 0.0003]} /><M c="#5d626b" r={0.8} /></mesh>
        ))}
        <mesh position={[0, -0.0083, 0]}><boxGeometry args={[0.0095, 0.0008, 0.0003]} /><M c="#7a7f88" r={0.8} /></mesh>
      </group>
      {/* label kecil di ujung skala: biru kiri bawah, merah kanan bawah */}
      <Polar rad={0.0395} ang={232} z={Z_CETAK} w={0.0012} h={0.006} c={BIRU[2]} rot={Math.PI / 2} />
      <Polar rad={0.0395} ang={-52} z={Z_CETAK} w={0.0012} h={0.006} c={MERAH[2]} rot={Math.PI / 2} />
      {/* sekrup kecil penahan muka */}
      {[[-0.012, -0.034], [0.012, -0.034]].map(([x, y], i) => (
        <group key={i} position={[x, y, Z_CETAK]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0011, 0.0011, 0.0005, 12]} /><M c={BAJA[2]} m={0.9} r={0.3} /></mesh>
          <mesh position={[0, 0, 0.0003]} rotation={[0, 0, i ? 0.6 : -0.4]}><boxGeometry args={[0.0016, 0.0003, 0.0002]} /><M c="#55595f" /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ====================== JARUM ====================== */
const Jarum = ({ sudut, warna, malam }) => {
  const c = warna || '#d62828';
  const bentuk = (bayang) => {
    const mc = bayang ? { c: '#000000', op: 0.18, r: 1 } : { c, r: 0.45, m: 0.1 };
    return (
      <group>
        <mesh position={[0.016, 0, 0]}><boxGeometry args={[0.032, 0.0015, 0.0006]} /><M {...mc} /></mesh>
        <mesh position={[0.0355, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.0009, 0.007, 8]} /><M {...mc} e={!bayang && malam ? '#ff5a3c' : undefined} ei={0.8} /></mesh>
        <mesh position={[-0.006, 0, 0]}><boxGeometry args={[0.012, 0.0022, 0.0006]} /><M {...mc} /></mesh>
        <mesh position={[-0.0118, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0034, 0.0034, 0.0007, 24]} /><M {...mc} /></mesh>
      </group>
    );
  };
  return (
    <group>
      {/* bayangan jarum di muka */}
      <group position={[0.0009, -0.0011, Z_CETAK + 0.0004]} rotation={[0, 0, sudut]}>{bentuk(true)}</group>
      <group position={[0, 0, Z_JARUM]} rotation={[0, 0, sudut]}>
        {bentuk(false)}
        {/* lubang di pemberat ekor */}
        <mesh position={[-0.0118, 0, 0.0004]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0012, 0.0012, 0.0002, 16]} /><M c="#7d1414" /></mesh>
      </group>
      {/* poros: hub + kubah krom + titik */}
      <mesh position={[0, 0, Z_JARUM - 0.0008]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0042, 0.0046, 0.0012, 24]} /><M c={BAJA_GELAP[0]} m={0.8} r={0.35} /></mesh>
      <mesh position={[0, 0, Z_JARUM + 0.0004]} scale={[1, 1, 0.55]}><sphereGeometry args={[0.0032, 24, 16]} /><M c={BAJA[5]} m={1} r={0.12} /></mesh>
      <mesh position={[0, 0, Z_JARUM + 0.0021]}><sphereGeometry args={[0.0007, 10, 8]} /><M c="#f5f7fa" m={1} r={0.05} /></mesh>
    </group>
  );
};

/* ====================== KACA + EMBUN + BUNGA ES ====================== */
const Kaca = ({ f }) => {
  const embun = [];
  for (let i = 0; i < 26; i++) {
    const a = acak(i) * Math.PI * 2;
    const rr = 0.012 + Math.sqrt(acak(i + 40)) * 0.031;
    const s = 0.0005 + acak(i + 80) * 0.0011;
    embun.push(
      <mesh key={i} position={[rr * Math.cos(a), rr * Math.sin(a), Z_KACA + 0.0006]} scale={[1, 1 + acak(i + 3) * 0.4, 0.45]}>
        <sphereGeometry args={[s, 10, 8]} /><M c="#e8f6ff" r={0.05} op={0.55} />
      </mesh>
    );
  }
  /* tetes embun meluncur pelan ke bawah, berulang */
  const tetes = [0, 1].map((k) => {
    const siklus = 150 + k * 37;
    const p = ((f + k * 70) % siklus) / siklus;
    const x = k ? -0.019 : 0.024;
    const y = 0.032 - p * 0.058;
    const batas = Math.sqrt(Math.max(0, 0.044 * 0.044 - x * x));
    if (Math.abs(y) > batas) return null;
    return (
      <group key={'t' + k}>
        <mesh position={[x, y, Z_KACA + 0.0007]} scale={[1, 1.35, 0.5]}><sphereGeometry args={[0.0013, 12, 10]} /><M c="#e8f6ff" r={0.03} op={0.65} /></mesh>
        {/* jejak basah di atas tetes */}
        <mesh position={[x, y + 0.006, Z_KACA + 0.00055]}><boxGeometry args={[0.0009, 0.011 * klem(p * 4), 0.0002]} /><M c="#d9efff" r={0.05} op={0.35} /></mesh>
      </group>
    );
  });
  /* bunga es di bibir bawah bezel */
  const es = [];
  for (let i = 0; i < 34; i++) {
    const a = (-128 + acak(i + 200) * 76) * DEG;
    const rr = 0.0455 + acak(i + 230) * 0.004;
    es.push(
      <mesh key={'e' + i} position={[rr * Math.cos(a), rr * Math.sin(a), 0.0115 + acak(i + 260) * 0.0055]}>
        <sphereGeometry args={[0.0005 + acak(i + 290) * 0.0009, 6, 5]} /><M c={i % 3 ? '#f4fbff' : '#dbeefb'} r={0.9} />
      </mesh>
    );
  }
  return (
    <group>
      {/* kaca bening sedikit cembung */}
      <mesh position={[0, 0, Z_KACA]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0458, 0.0458, 0.0009, 64]} /><M c="#dff1fb" r={0.04} op={0.16} />
      </mesh>
      <mesh position={[0, 0, Z_KACA - 0.0032]} scale={[1, 1, 0.11]}>
        <sphereGeometry args={[0.0458, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#e9f6ff" r={0.03} op={0.1} />
      </mesh>
      {/* kilap pantulan */}
      <mesh position={[0, 0, Z_KACA + 0.0013]} rotation={[0, 0, 105 * DEG]} scale={[1, 1, 0.1]}>
        <torusGeometry args={[0.036, 0.0016, 6, 32, 0.95]} /><M c="#ffffff" r={0.05} op={0.42} />
      </mesh>
      <mesh position={[-0.024, 0.027, Z_KACA + 0.0013]} scale={[1, 1, 0.2]}><sphereGeometry args={[0.0018, 12, 8]} /><M c="#ffffff" r={0.05} op={0.5} /></mesh>
      {embun}
      {tetes}
      {es}
    </group>
  );
};

/* ====================== BELAKANG: BILAH, KAIT, KAKI, STIKER ====================== */
const Belakang = () => {
  const zb = Z_BELAKANG - 0.0006; // permukaan pelat belakang
  /* jalur kait kawat ganda */
  const jalur = (x) => new THREE.CatmullRomCurve3([
    [x, 0.028, -0.0119], [x, 0.046, -0.0122], [x, 0.067, -0.0128], [x, 0.0785, -0.0168],
    [x, 0.0825, -0.0245], [x, 0.0785, -0.0322], [x, 0.0685, -0.0352], [x, 0.0595, -0.0335],
  ].map((p) => new THREE.Vector3(...p)));
  const goresan = [];
  for (let i = 0; i < 9; i++) {
    const a = acak(i + 500) * Math.PI;
    const rr = 0.012 + acak(i + 520) * 0.026;
    const b = acak(i + 540) * Math.PI * 2;
    goresan.push(
      <mesh key={i} position={[rr * Math.cos(b), rr * Math.sin(b), zb - 0.00015]} rotation={[0, 0, a]}>
        <boxGeometry args={[0.004 + acak(i + 560) * 0.008, 0.00018, 0.0001]} /><M c={BAJA[5]} m={0.9} r={0.2} />
      </mesh>
    );
  }
  const noda = [];
  for (let i = 0; i < 7; i++) {
    const b = acak(i + 600) * Math.PI * 2;
    const rr = 0.01 + acak(i + 620) * 0.03;
    noda.push(
      <mesh key={i} position={[rr * Math.cos(b), rr * Math.sin(b), zb - 0.0001]} scale={[1, 0.7 + acak(i) * 0.5, 0.05]}>
        <sphereGeometry args={[0.0018 + acak(i + 640) * 0.003, 12, 8]} /><M c={i % 2 ? '#e3e6ea' : '#9fa4ab'} m={0.5} r={0.6} op={0.55} />
      </mesh>
    );
  }
  return (
    <group>
      {/* bilah gantungan stainless dipaku keling */}
      <mesh position={[0, 0.001, -0.0116]}><boxGeometry args={[0.015, 0.07, 0.0012]} /><M c={BAJA[2]} m={0.9} r={0.25} /></mesh>
      <mesh position={[0, 0.001, -0.0123]}><boxGeometry args={[0.009, 0.064, 0.0004]} /><M c={BAJA[3]} m={0.9} r={0.3} /></mesh>
      {[0.03, -0.022].map((y, i) => (
        <mesh key={i} position={[0, y, -0.0124]} scale={[1, 1, 0.5]}><sphereGeometry args={[0.0021, 14, 10]} /><M c={BAJA[1]} m={0.95} r={0.2} /></mesh>
      ))}
      {/* klem penjepit kawat kait */}
      <mesh position={[0, 0.032, -0.0124]}><boxGeometry args={[0.014, 0.004, 0.002]} /><M c={BAJA_GELAP[2]} m={0.9} r={0.3} /></mesh>
      {/* kait kawat ganda (dicantolkan ke kawat rak kulkas) */}
      {[-0.0045, 0.0045].map((x, i) => (
        <mesh key={i}><tubeGeometry args={[jalur(x), 40, 0.0013, 10, false]} /><M c={BAJA[i ? 4 : 0]} m={0.95} r={0.22} /></mesh>
      ))}
      <Batang a={[-0.0045, 0.0595, -0.0335]} b={[0.0045, 0.0595, -0.0335]} t={0.0013} />
      {/* sarung karet di ujung kait */}
      <mesh position={[0, 0.0598, -0.0335]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.0021, 0.0085, 6, 12]} /><M c={KARET[1]} r={0.9} /></mesh>
      {/* engsel kaki penyangga */}
      <mesh position={[0, -0.03, -0.0132]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0019, 0.0019, 0.021, 14]} /><M c={BAJA_GELAP[0]} m={0.9} r={0.3} /></mesh>
      {[-0.0105, 0.0105].map((x, i) => (
        <mesh key={i} position={[x, -0.03, -0.0132]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0011, 0.0011, 0.0012, 6]} /><M c={BAJA[5]} m={0.9} r={0.25} /></mesh>
      ))}
      {/* kaki penyangga lipat (kawat U) menyentuh lantai */}
      {[-0.0085, 0.0085].map((x, i) => (
        <Batang key={i} a={[x, -0.03, -0.0132]} b={[x, -YC + 0.0015, -0.041]} t={0.0013} c={BAJA[i ? 2 : 0]} />
      ))}
      <Batang a={[-0.0085, -YC + 0.0015, -0.041]} b={[0.0085, -YC + 0.0015, -0.041]} t={0.0013} />
      {[-0.0085, 0.0085].map((x, i) => (
        <mesh key={i} position={[x, -YC + 0.0018, -0.041]}><sphereGeometry args={[0.0018, 12, 10]} /><M c={KARET[i]} r={0.9} /></mesh>
      ))}
      {/* mur kalibrasi di tengah */}
      <mesh position={[0, 0, -0.0131]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0042, 0.0042, 0.0018, 6]} /><M c={BAJA[1]} m={0.9} r={0.3} /></mesh>
      <mesh position={[0, 0, -0.0143]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0022, 0.0022, 0.0012, 16]} /><M c={BAJA[5]} m={0.95} r={0.2} /></mesh>
      <mesh position={[0, 0, -0.015]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.0034, 0.0005, 0.0004]} /><M c="#4b4f55" /></mesh>
      {/* stiker petunjuk (kiri) */}
      <group position={[-0.026, -0.004, zb - 0.0002]} rotation={[0, Math.PI, 0.08]}>
        <mesh><boxGeometry args={[0.019, 0.026, 0.0003]} /><M c="#f3f1e8" r={0.8} /></mesh>
        <mesh position={[0, 0.0105, -0.0002]}><boxGeometry args={[0.019, 0.005, 0.0002]} /><M c={HIJAU} r={0.7} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k} position={[-0.0015 + (acak(k + 700) - 0.5) * 0.002, 0.004 - k * 0.0028, -0.0002]}>
            <boxGeometry args={[0.012 + acak(k + 720) * 0.003, 0.0007, 0.0002]} /><M c="#4a4d53" r={0.8} />
          </mesh>
        ))}
        <mesh position={[0, -0.0115, -0.0002]}><boxGeometry args={[0.013, 0.0012, 0.0002]} /><M c="#222" /></mesh>
        {/* sudut stiker terkelupas */}
        <mesh position={[0.0085, -0.0122, -0.0006]} rotation={[0.5, 0, 0.7]}><boxGeometry args={[0.003, 0.003, 0.0002]} /><M c="#e5e1d3" r={0.8} /></mesh>
      </group>
      {/* stiker kecil kode produksi (kanan) */}
      <group position={[0.026, 0.012, zb - 0.0002]} rotation={[0, Math.PI, -0.05]}>
        <mesh><boxGeometry args={[0.012, 0.007, 0.0003]} /><M c="#ffffff" r={0.7} /></mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
          <mesh key={k} position={[-0.0045 + k * 0.0011, 0.0005, -0.0002]}><boxGeometry args={[0.0003 + acak(k + 800) * 0.0005, 0.004, 0.0002]} /><M c="#111" /></mesh>
        ))}
      </group>
      {/* titik las di pelat belakang */}
      {[0, 120, 240].map((a, i) => (
        <mesh key={i} position={[0.0375 * Math.cos((a + 30) * DEG), 0.0375 * Math.sin((a + 30) * DEG), zb - 0.0001]} scale={[1, 1, 0.3]}>
          <sphereGeometry args={[0.0013, 10, 8]} /><M c={BAJA_GELAP[i]} m={0.8} r={0.45} />
        </mesh>
      ))}
      {goresan}
      {noda}
    </group>
  );
};

/* ====================== KOMPONEN UTAMA ====================== */
export default function TermometerKulkas(props) {
  const f = props.frame || 0;
  const fps = props.fps || 30;
  const t = f / fps;

  /* jarum: pegas teredam dari zona hangat menuju tengah zona hijau + getar halus */
  const awal = A_MULAI - A_TARGET;
  const sudutDeg = A_TARGET + awal * Math.exp(-t * 1.9) * Math.cos(t * 4.6) + Math.sin(f / 3.1) * 0.35 * Math.exp(-t * 0.5)
    + Math.sin(f / 7.3) * 0.25;
  const sudut = sudutDeg * DEG;

  /* ayunan pada kait: teredam (seperti baru dicantolkan / pintu kulkas dibuka) */
  const ayun = 0.035 * Math.exp(-t * 1.2) * Math.sin(t * 7.5) + (props.bergerak ? Math.sin(t * 6) * 0.01 : 0);

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <group position={[0, 0, 0.013]}>
        <group position={[PIVOT[0], YC + PIVOT[1], PIVOT[2]]} rotation={[0, 0, ayun]}>
          <group position={[-PIVOT[0], -PIVOT[1], -PIVOT[2]]}>
            <Wadah />
            <Muka malam={props.malam} />
            <Jarum sudut={sudut} warna={props.warna} malam={props.malam} />
            <Kaca f={f} />
            <Belakang />
          </group>
        </group>
      </group>
    </group>
  );
}
