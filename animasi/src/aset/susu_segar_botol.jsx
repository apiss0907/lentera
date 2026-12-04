import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Botol susu segar pasteurisasi 1 liter dari plastik HDPE putih susu, bertutup ulir biru (38 mm) dengan cincin segel.
 * Ukuran asli ±Ø8,6 x 25 cm, di sini diperbesar 3x (Ø0,26 x 0,75 m) supaya terbaca di samping manusia 1,75 m
 * (sama seperti susu_karton / kaleng_makanan).
 *
 * Susunan (meniru botol susu segar di rak pendingin minimarket):
 *  - badan silinder dengan alas cekung & dua rusuk penguat bawah/atas, bahu melengkung berlekuk (flute), leher meruncing
 *  - garis isi susu di bahu: bawah garis putih susu pekat, atas (ruang kosong) plastik lebih bening keabuan
 *  - label lingkar (sleeve) merek fiktif "SAPIKU": langit, bukit, sapi, pita PASTEURISASI, lencana 100%,
 *    panel samping (+Z) simpan dingin 2-6 C, panel samping (-Z) 1 L & daur ulang HDPE, panel belakang (-X) tabel gizi + kode batang
 *  - LABEL TANGGAL DI LEHER: pita susut putih bergaris biru, "BAIK DIGUNAKAN SEBELUM" + tanggal dot-matrix + LOT
 *  - tutup ulir biru bergerigi, cincin segel (tamper ring) dengan jembatan, flensa leher
 *  - embun dingin: butir-butir air + beberapa tetes yang meluncur turun (animasi dari frame), uap dingin tipis di alas
 *
 * Props tambahan (opsional): warna → ganti warna tutup & aksen biru, teks → isi tanggal (bawaan '12-06-26').
 */
export const meta = {
  nama: 'susu_segar_botol',
  jenis: 'properti',
  keterangan: 'botol plastik HDPE susu segar pasteurisasi 1 L (diperbesar 3x) bertutup ulir biru, label lingkar merek fiktif SAPIKU, pita label tanggal dot-matrix di leher, embun dingin menetes',
  ukuran: 0.76,
};

/* ---------- ukuran (meter, sudah x3) ---------- */
const R = 0.129;            // jari-jari badan
const L0 = 0.1, L1 = 0.405; // batas bawah/atas label lingkar
const RL = R + 0.0012;      // permukaan label
const LAP = 0.00042;        // tebal satu lapis cetakan
const ISI = 0.548;          // tinggi permukaan susu (garis isi)
const NB0 = 0.594, NB1 = 0.648; // pita label tanggal di leher
const TH0 = Math.PI / 2;    // sudut depan (+X)

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

const NAMA_WARNA = {
  hijau: '#2ecc40', kuning: '#ffd21f', merah: '#e53935', biru: '#1f5fd1', oranye: '#ff8c1a', ungu: '#8e44ad',
  green: '#2ecc40', yellow: '#ffd21f', red: '#e53935', blue: '#1f5fd1',
};
const rapikanWarna = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);

/* nada warna */
const PLASTIK = ['#f8f6ef', '#f1eee5', '#ece9df', '#fbfaf5', '#e4e1d7'];
const BENING = ['#e2e6e4', '#d6dbd9', '#eef0ee'];
const TINTA = '#1b2a48';
const ABU = ['#9aa3ad', '#8a929c', '#b6bcc3', '#6f7782'];
const HIJAU = ['#a6d983', '#8fcb6e', '#69b356', '#57a04a', '#3f8a3a', '#2f7330'];

/* ---------- profil botol (jari-jari, tinggi) untuk lathe ---------- */
const PROFIL = [
  [0.0, 0.014], [0.04, 0.0125], [0.075, 0.008], [0.1, 0.003], [0.112, 0.0005], [0.12, 0.0], [0.125, 0.0025], [0.128, 0.008], [R, 0.016],
  [R, 0.455], [0.1285, 0.468], [0.1265, 0.484], [0.1225, 0.5], [0.1165, 0.516], [0.109, 0.532], [0.1005, 0.547], [0.0915, 0.561],
  [0.083, 0.574], [0.0765, 0.585], [0.0725, 0.595], [0.069, 0.61], [0.0655, 0.63], [0.0625, 0.648], [0.0605, 0.658], [0.059, 0.664], [0.0575, 0.666],
];
const IDX_BADAN = 8;
/* jari-jari permukaan botol pada tinggi y */
const rAt = (y) => {
  if (y <= PROFIL[IDX_BADAN][1]) return R;
  for (let i = IDX_BADAN; i < PROFIL.length - 1; i++) {
    const [r0, y0] = PROFIL[i], [r1, y1] = PROFIL[i + 1];
    if (y >= y0 && y <= y1) return r0 + (r1 - r0) * ((y - y0) / Math.max(1e-6, y1 - y0));
  }
  return PROFIL[PROFIL.length - 1][0];
};
const rLabel = () => RL;
const rLeher = (y) => rAt(y) + 0.0016;
/* permukaan terluar (untuk embun) */
const rLuar = (y) => {
  if (y >= L0 && y <= L1) return RL + 6 * LAP;
  if (y >= NB0 && y <= NB1) return rLeher(y) + 3 * LAP;
  return rAt(y);
};

/* material dasar */
const M = ({ c, r = 0.55, m = 0, e, ei = 0.45, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} depthWrite={op == null || op > 0.6} />
);
const TIPIS = { garisTipis: 0 };

/* ---------- huruf 5x7 ---------- */
const HURUF = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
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
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
};

/* ============ penempatan di permukaan putar ============
 * rf: fungsi jari-jari permukaan terhadap tinggi v. a: sudut panel (0 = depan +X), u: geser sepanjang keliling (m), l: lapis cetak.
 * Anak-anak digambar di bidang XY lokal, menghadap keluar (+Z lokal). */
const Tempel = ({ rf, a = 0, u = 0, v, l = 0, rot = 0, children }) => {
  const r0 = rf(v);
  const r = r0 + l * LAP;
  const th = TH0 + a + u / r0;
  const e = 0.002;
  const miring = Math.atan2(rf(v - e) - rf(v + e), 2 * e);
  return (
    <group position={[r * Math.sin(th), v, r * Math.cos(th)]} rotation={[0, th, 0]}>
      <group rotation={[-miring, 0, rot]}>{children}</group>
    </group>
  );
};

/* pita lengkung (persegi mengikuti lengkung permukaan) */
const Band = ({ rf, a = 0, u = 0, v, w, h, l = 0, c, kasar = 0.5, e, op, penuh }) => {
  const rm = rf(v);
  const rT = rf(v + h / 2) + l * LAP, rB = rf(v - h / 2) + l * LAP;
  const th = TH0 + a + u / rm;
  const span = penuh ? Math.PI * 2 : Math.min(Math.PI * 2, w / rm);
  const seg = Math.min(96, Math.max(2, Math.ceil(span / 0.05)));
  return (
    <mesh position={[0, v, 0]} userData={TIPIS}>
      <cylinderGeometry args={[rT, rB, h, seg, 1, true, penuh ? 0 : th - span / 2, span]} />
      <M c={c} r={kasar} e={e} ei={0.3} op={op} ds />
    </mesh>
  );
};

/* cakram kecil datar menempel */
const Titik = ({ rad, c, t = 0.0007, sx = 1, sy = 1, e, seg = 20 }) => (
  <mesh position={[0, 0, t / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[sx, 1, sy]} userData={TIPIS}>
    <cylinderGeometry args={[rad, rad, t, seg]} />
    <M c={c} r={0.5} e={e} ei={0.35} />
  </mesh>
);
const Kotak = ({ w, h, c, t = 0.0007, e, x = 0, y = 0, rot = 0 }) => (
  <mesh position={[x, y, t / 2]} rotation={[0, 0, rot]} userData={TIPIS}>
    <boxGeometry args={[w, h, t]} />
    <M c={c} r={0.5} e={e} ei={0.35} />
  </mesh>
);

/* cakram lengkung besar: disusun dari pita-pita horizontal supaya menempel rapat di lengkungan */
const CakramL = ({ rf, a = 0, u, v, rad, c, l, n = 14, sx = 1 }) => {
  if (rad <= 0.013) return <Tempel rf={rf} a={a} u={u} v={v} l={l}><Titik rad={rad} c={c} sx={sx} /></Tempel>;
  const h = (2 * rad) / n;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const yy = -rad + (i + 0.5) * h;
        const lebar = 2 * Math.sqrt(Math.max(0, rad * rad - yy * yy)) * sx;
        return <Band key={i} rf={rf} a={a} u={u} v={v + yy} w={lebar} h={h * 1.04} l={l} c={c} />;
      })}
    </group>
  );
};

/* satu huruf (dipusatkan) */
const Huruf = ({ ch, d, c, mode, tebal = 0.0007 }) => {
  const g = HURUF[ch];
  if (!g) return null;
  const isi = [];
  g.forEach((baris, r) => {
    const y = (3 - r) * d;
    if (mode === 'titik') {
      for (let k = 0; k < 5; k++) if (baris[k] === '1') isi.push({ t: 1, x: (k - 2) * d, y, w: d, k: `${r}-${k}` });
    } else {
      let k = 0;
      while (k < 5) {
        if (baris[k] === '1') {
          let j = k; while (j < 5 && baris[j] === '1') j++;
          isi.push({ t: 0, x: ((k + j) / 2 - 2.5) * d, y, w: (j - k) * d, k: `${r}-${k}` });
          k = j;
        } else k++;
      }
    }
  });
  return (
    <group>
      {isi.map((h) => (h.t ? (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
          <cylinderGeometry args={[d * 0.42, d * 0.42, tebal, 8]} /><M c={c} e={c} ei={0.5} r={0.9} />
        </mesh>
      ) : (
        <mesh key={h.k} position={[h.x, h.y, tebal / 2]} userData={TIPIS}>
          <boxGeometry args={[h.w - d * 0.12, d * 0.9, tebal]} /><M c={c} e={c} ei={0.5} r={0.5} />
        </mesh>
      )))}
    </group>
  );
};

/* tulisan melengkung mengikuti permukaan (tiap huruf ditempel sendiri) */
const TeksL = ({ rf, t, a = 0, u = 0, v, d, c = TINTA, l = 2, mode = 'piksel', rata = 'tengah' }) => {
  const kar = String(t ?? '').toUpperCase().split('');
  const total = kar.length * 6 * d - d;
  const x0 = rata === 'tengah' ? -total / 2 : rata === 'kanan' ? -total : 0;
  return (
    <group>
      {kar.map((ch, ci) => (ch === ' ' ? null : (
        <Tempel key={ci} rf={rf} a={a} u={u + x0 + ci * 6 * d + 2.5 * d} v={v} l={l}>
          <Huruf ch={ch} d={d} c={c} mode={mode} />
        </Tempel>
      )))}
    </group>
  );
};

/* baris tulisan kecil tak terbaca */
const TulisanKecil = ({ rf, a = 0, u = 0, v, lebar, baris, jarak = 0.0052, seed = 0, c = ABU[1], l = 2 }) => (
  <group>
    {Array.from({ length: baris }).map((_, i) => {
      const L = lebar * (i === baris - 1 ? 0.35 + acak(seed + i) * 0.3 : 0.78 + acak(seed + i) * 0.22);
      return <Band key={i} rf={rf} a={a} u={u - lebar / 2 + L / 2} v={v - i * jarak} w={L} h={0.0018} l={l} c={c} />;
    })}
  </group>
);

/* bukit melingkar penuh: satu mesh dengan tepi atas bergelombang */
const BukitLingkar = ({ r, v0, tinggi, c, kasar = 0.7 }) => {
  const geo = useMemo(() => {
    const n = 240, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * Math.PI * 2;
      const h = tinggi(th);
      pos.push(r * Math.sin(th), v0, r * Math.cos(th), r * Math.sin(th), v0 + h, r * Math.cos(th));
    }
    for (let i = 0; i < n; i++) {
      const a = 2 * i, b = 2 * i + 1, c2 = 2 * i + 2, d = 2 * i + 3;
      idx.push(a, c2, b, b, c2, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [r, v0, tinggi]);
  return <mesh geometry={geo} userData={TIPIS}><M c={c} r={kasar} ds /></mesh>;
};

/* fungsi tinggi bukit (periodik, deterministik) */
const hBelakang = (th) => 0.047 + 0.016 * Math.sin(3 * th + 0.6) + 0.007 * Math.sin(7 * th + 2.1);
const hDepan = (th) => 0.026 + 0.009 * Math.sin(4 * th + 2.4) + 0.004 * Math.sin(11 * th + 0.3);
const hDasar = (th) => 0.009 + 0.003 * Math.sin(13 * th + 1.1);
const thDariU = (u, a = 0) => TH0 + a + u / RL;

/* ================= BADAN BOTOL ================= */
const potongProfil = (y) => {
  const bawah = PROFIL.filter((p) => p[1] <= y);
  const atas = PROFIL.filter((p) => p[1] > y);
  const ri = rAt(y);
  return { bawah: [...bawah, [ri, y]], atas: [[ri, y], ...atas] };
};

const BadanBotol = () => {
  const { gBawah, gAtas } = useMemo(() => {
    const { bawah, atas } = potongProfil(ISI);
    const v2 = (arr) => arr.map(([r, y]) => new THREE.Vector2(r, y));
    return { gBawah: new THREE.LatheGeometry(v2(bawah), 72), gAtas: new THREE.LatheGeometry(v2(atas), 72) };
  }, []);
  return (
    <group>
      {/* bentuk utama: bagian berisi susu (putih pekat) */}
      <mesh geometry={gBawah}><M c={PLASTIK[0]} r={0.42} /></mesh>
      {/* ruang kosong di bahu & leher: plastik HDPE agak bening */}
      <mesh geometry={gAtas}><M c={BENING[0]} r={0.32} /></mesh>
      {/* garis permukaan susu terlihat samar dari luar */}
      <mesh position={[0, ISI, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[rAt(ISI) + 0.0004, 0.0012, 6, 72]} /><M c="#d3d7d2" r={0.5} />
      </mesh>
      {/* bayangan susu tipis di bawah garis isi */}
      <mesh position={[0, ISI - 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[rAt(ISI - 0.006) + 0.0002, 0.0026, 6, 72]} /><M c={PLASTIK[3]} r={0.4} />
      </mesh>

      {/* rusuk penguat bawah & atas (dua cincin timbul masing-masing) */}
      {[0.046, 0.07, 0.42, 0.437].map((y, i) => (
        <group key={i}>
          <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[R + 0.0004, 0.0026, 10, 72]} /><M c={PLASTIK[i % 2 ? 2 : 1]} r={0.45} />
          </mesh>
          {/* alur gelap tipis di antara rusuk */}
          <mesh position={[0, y + (i % 2 ? -0.0118 : 0.0118), 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
            <torusGeometry args={[R + 0.0001, 0.0009, 6, 72]} /><M c={PLASTIK[4]} r={0.7} />
          </mesh>
        </group>
      ))}

      {/* tepi alas sedikit kusam/aus (kena rak) */}
      <mesh position={[0, 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[0.1245, 0.0026, 8, 72]} /><M c="#dcd8cc" r={0.85} />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => {
        const th = acak(i + 3) * Math.PI * 2;
        return (
          <Tempel key={'gs' + i} rf={rAt} a={th - TH0} v={0.02 + acak(i + 13) * 0.02} l={1}>
            <Kotak w={0.006 + acak(i + 23) * 0.012} h={0.0009 + acak(i + 33) * 0.0012} c={i % 2 ? '#d9d5c9' : '#e2ded3'} rot={(acak(i + 43) - 0.5) * 0.4} />
          </Tempel>
        );
      })}

      {/* garis sambungan cetakan (parting line) di kiri-kanan badan */}
      {[0, Math.PI].map((th, k) => (
        <group key={'pl' + k}>
          <Band rf={rAt} a={th - TH0} v={0.058} w={0.0016} h={0.08} l={1} c={PLASTIK[2]} />
          <Band rf={rAt} a={th - TH0} v={0.43} w={0.0016} h={0.05} l={1} c={PLASTIK[2]} />
          {[0.47, 0.49, 0.51, 0.53, 0.55, 0.57, 0.59].map((y, i) => (
            <Tempel key={i} rf={rAt} a={th - TH0} v={y} l={0.6}>
              <Kotak w={0.0014} h={0.021} c={y < ISI ? PLASTIK[2] : BENING[1]} />
            </Tempel>
          ))}
        </group>
      ))}

      {/* lekuk-lekuk (flute) timbul di bahu */}
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2 + 0.17;
        return (
          <group key={'fl' + i}>
            {[0.474, 0.492, 0.51, 0.527].map((y, k) => (
              <Tempel key={k} rf={rAt} a={a} v={y} l={0}>
                <mesh scale={[0.0055 - k * 0.0006, 0.0115, 0.0024]} userData={TIPIS}>
                  <sphereGeometry args={[1, 14, 10]} /><M c={PLASTIK[k % 2 ? 1 : 3]} r={0.4} />
                </mesh>
              </Tempel>
            ))}
          </group>
        );
      })}

      {/* merek timbul (emboss) melingkar di pangkal bahu */}
      {[0, 1, 2].map((k) => (
        <group key={'em' + k}>
          <TeksL rf={rAt} a={(k * 2 * Math.PI) / 3} t="SAPIKU" v={0.4545} d={0.0019} l={1.2} c={PLASTIK[4]} />
          <Tempel rf={rAt} a={(k * 2 * Math.PI) / 3 + Math.PI / 3} v={0.4545} l={1}><Titik rad={0.0022} c={PLASTIK[4]} /></Tempel>
        </group>
      ))}

      {/* leher di bawah tutup (ulir) + flensa penyangga */}
      <mesh position={[0, 0.678, 0]}>
        <cylinderGeometry args={[0.0565, 0.0575, 0.026, 48]} /><M c={BENING[2]} r={0.35} />
      </mesh>
      <mesh position={[0, 0.6685, 0]}>
        <cylinderGeometry args={[0.0705, 0.0715, 0.0045, 56]} /><M c={BENING[0]} r={0.3} />
      </mesh>
      <mesh position={[0, 0.6705, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
        <torusGeometry args={[0.0708, 0.0011, 6, 56]} /><M c={BENING[1]} r={0.4} />
      </mesh>
    </group>
  );
};

/* ================= TUTUP ULIR BIRU ================= */
const Tutup = ({ aksen }) => {
  const c = new THREE.Color(aksen);
  const gelap = '#' + c.clone().multiplyScalar(0.82).getHexString();
  const terang = '#' + c.clone().lerp(new THREE.Color('#ffffff'), 0.16).getHexString();
  const tua = '#' + c.clone().multiplyScalar(0.66).getHexString();
  const RC = 0.066;
  return (
    <group>
      {/* cincin segel (tamper-evident) */}
      <mesh position={[0, 0.6795, 0]}>
        <cylinderGeometry args={[0.0652, 0.0655, 0.013, 56]} /><M c={gelap} r={0.38} />
      </mesh>
      {/* sirip-sirip kecil di cincin segel */}
      {Array.from({ length: 28 }).map((_, i) => {
        const a = (i / 28) * Math.PI * 2;
        return (
          <mesh key={'sr' + i} position={[Math.sin(a) * 0.0656, 0.6795, Math.cos(a) * 0.0656]} rotation={[0, a, 0]} userData={TIPIS}>
            <boxGeometry args={[0.0016, 0.009, 0.0014]} /><M c={tua} r={0.5} />
          </mesh>
        );
      })}
      {/* jembatan-jembatan tipis antara cincin & tutup (celah gelap) */}
      <mesh position={[0, 0.6875, 0]} userData={TIPIS}>
        <cylinderGeometry args={[0.061, 0.061, 0.003, 48]} /><M c="#1a2335" r={0.8} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.13;
        return (
          <mesh key={'jb' + i} position={[Math.sin(a) * 0.0636, 0.6875, Math.cos(a) * 0.0636]} rotation={[0, a, 0]} userData={TIPIS}>
            <boxGeometry args={[0.0042, 0.003, 0.004]} /><M c={gelap} r={0.4} />
          </mesh>
        );
      })}
      {/* rok tutup */}
      <mesh position={[0, 0.7155, 0]}>
        <cylinderGeometry args={[RC - 0.0006, RC, 0.052, 64]} /><M c={aksen} r={0.34} />
      </mesh>
      {/* bibir bawah tutup */}
      <mesh position={[0, 0.6905, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RC, 0.0019, 8, 64]} /><M c={gelap} r={0.36} />
      </mesh>
      {/* gerigi (knurling) */}
      {Array.from({ length: 84 }).map((_, i) => {
        const a = (i / 84) * Math.PI * 2;
        return (
          <mesh key={'g' + i} position={[Math.sin(a) * RC, 0.717, Math.cos(a) * RC]} rotation={[0, a, 0]} userData={TIPIS}>
            <boxGeometry args={[0.0021, 0.041, 0.0026]} /><M c={i % 2 ? aksen : gelap} r={0.4} />
          </mesh>
        );
      })}
      {/* bahu atas tutup & kubah */}
      <mesh position={[0, 0.7425, 0]}>
        <cylinderGeometry args={[RC - 0.003, RC - 0.0006, 0.0035, 64]} /><M c={terang} r={0.3} />
      </mesh>
      <mesh position={[0, 0.744, 0]} scale={[1, 0.09, 1]}>
        <sphereGeometry args={[RC - 0.003, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={terang} r={0.3} />
      </mesh>
      {/* cincin timbul & titik-titik di puncak tutup */}
      {[0.048, 0.03].map((rr, k) => (
        <mesh key={'ct' + k} position={[0, 0.7475 - k * 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]} userData={TIPIS}>
          <torusGeometry args={[rr, 0.0011, 6, 56]} /><M c={k ? terang : gelap} r={0.35} />
        </mesh>
      ))}
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return (
          <mesh key={'tt' + i} position={[Math.sin(a) * 0.039, 0.7478, Math.cos(a) * 0.039]} userData={TIPIS}>
            <sphereGeometry args={[0.0016, 8, 6]} /><M c={gelap} r={0.4} />
          </mesh>
        );
      })}
      {/* panah "putar" timbul di puncak */}
      <group position={[0, 0.749, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh rotation={[0, 0, 0.4]} userData={TIPIS}>
          <torusGeometry args={[0.019, 0.0013, 6, 28, 2.3]} /><M c="#ffffff" e="#ffffff" ei={0.3} r={0.4} />
        </mesh>
        <mesh position={[Math.cos(2.7) * 0.019, Math.sin(2.7) * 0.019, 0]} rotation={[0, 0, 2.7]} userData={TIPIS}>
          <coneGeometry args={[0.0038, 0.007, 10]} /><M c="#ffffff" e="#ffffff" ei={0.3} r={0.4} />
        </mesh>
      </group>
    </group>
  );
};

/* ================= LABEL LINGKAR ================= */
const LabelDasar = ({ aksen }) => (
  <group>
    {/* kertas/plastik label putih penuh */}
    <Band rf={rLabel} v={(L0 + L1) / 2} h={L1 - L0} penuh l={0} c="#fbfbf8" kasar={0.45} />
    {/* pita aksen atas */}
    <Band rf={rLabel} v={L1 - 0.005} h={0.01} penuh l={1} c={aksen} />
    <Band rf={rLabel} v={L1 - 0.0125} h={0.0016} penuh l={1} c="#8db8f2" />
    {/* bukit melingkar (tiga lapis) */}
    <BukitLingkar r={RL + 2 * LAP} v0={0.14} tinggi={hBelakang} c={HIJAU[0]} />
    <BukitLingkar r={RL + 3 * LAP} v0={0.14} tinggi={hDepan} c={HIJAU[2]} />
    <BukitLingkar r={RL + 4 * LAP} v0={0.14} tinggi={hDasar} c={HIJAU[4]} />
    {/* pita biru bawah */}
    <Band rf={rLabel} v={0.121} h={0.042} penuh l={5} c={aksen} />
    <Band rf={rLabel} v={0.1425} h={0.0018} penuh l={6} c="#ffffff" />
    <Band rf={rLabel} v={0.104} h={0.0014} penuh l={6} c="#8db8f2" />
    {/* rumput di punggung bukit depan */}
    {Array.from({ length: 150 }).map((_, i) => {
      const th = (i / 150) * Math.PI * 2 + acak(i) * 0.02;
      const tg = 0.004 + acak(i + 300) * 0.006;
      return (
        <Tempel key={'r' + i} rf={rLabel} a={th - TH0} v={0.14 + hDepan(th) + tg * 0.3} l={4}>
          <Kotak w={0.0013} h={tg} c={HIJAU[2 + (i % 3)]} rot={(acak(i + 7) - 0.5) * 0.6} />
        </Tempel>
      );
    })}
    {/* bunga kecil di bukit */}
    {Array.from({ length: 36 }).map((_, i) => {
      const th = acak(i + 500) * Math.PI * 2;
      const tinggiB = 0.14 + hDasar(th) + (hDepan(th) - hDasar(th)) * (0.3 + acak(i + 600) * 0.5);
      return (
        <Tempel key={'b' + i} rf={rLabel} a={th - TH0} v={tinggiB} l={5}>
          <Titik rad={0.0017 + acak(i + 700) * 0.001} c={['#ffffff', '#ffe066', '#ffd1e0'][i % 3]} />
        </Tempel>
      );
    })}
    {/* sambungan tumpang label (lap seam) */}
    <Band rf={rLabel} a={-0.75 * Math.PI} v={(L0 + L1) / 2} w={0.009} h={L1 - L0} l={7} c="#f1f0ea" />
    <Band rf={rLabel} a={-0.75 * Math.PI} u={0.0045} v={(L0 + L1) / 2} w={0.0012} h={L1 - L0} l={8} c={ABU[2]} />
  </group>
);

/* sapi perah kecil ilustrasi label */
const SapiL = ({ u, v }) => {
  const P = ({ du, dv, l, children, rot }) => <Tempel rf={rLabel} u={u + du} v={v + dv} l={l} rot={rot}>{children}</Tempel>;
  return (
    <group>
      {[-0.017, -0.009, 0.01, 0.018].map((kx, i) => (
        <group key={i}>
          <P du={kx} dv={-0.017} l={6}><Kotak w={0.0045} h={0.016} c={i % 2 ? '#f4f1ea' : '#e5e1d6'} /></P>
          <P du={kx} dv={-0.0255} l={7}><Kotak w={0.005} h={0.003} c="#3b3430" /></P>
        </group>
      ))}
      <Band rf={rLabel} u={u} v={v} w={0.05} h={0.024} l={6} c="#ffffff" />
      <P du={-0.024} dv={0} l={6}><Titik rad={0.012} c="#ffffff" /></P>
      <P du={0.023} dv={0.001} l={6}><Titik rad={0.012} c="#ffffff" /></P>
      {[[-0.012, 0.004, 0.007], [0.008, -0.004, 0.006], [0.02, 0.006, 0.0042], [-0.026, -0.004, 0.0045]].map(([bx, by, br], i) => (
        <P key={'s' + i} du={bx} dv={by} l={7}><Titik rad={br} sx={1.3} c="#2b2523" /></P>
      ))}
      <P du={0.004} dv={-0.013} l={7}><Titik rad={0.0055} sx={1.3} sy={0.8} c="#f2a7b0" /></P>
      <P du={-0.038} dv={-0.003} l={6} rot={1.3}><Kotak w={0.019} h={0.0016} c="#e5e1d6" /></P>
      <P du={-0.04} dv={-0.013} l={7}><Titik rad={0.0025} c="#2b2523" /></P>
      {/* kepala */}
      <P du={0.041} dv={0.012} l={6}><Kotak w={0.016} h={0.02} c="#ffffff" /></P>
      <P du={0.043} dv={0.003} l={7}><Titik rad={0.0075} sx={1.2} c="#f2b8bf" /></P>
      <P du={0.041} dv={0.003} l={8}><Titik rad={0.0012} c="#5a3a3a" /></P>
      <P du={0.046} dv={0.003} l={8}><Titik rad={0.0012} c="#5a3a3a" /></P>
      <P du={0.038} dv={0.016} l={7}><Titik rad={0.0016} c="#1d1d1d" /></P>
      <P du={0.045} dv={0.016} l={7}><Titik rad={0.0016} c="#1d1d1d" /></P>
      <P du={0.03} dv={0.019} l={6} rot={0.3}><Kotak w={0.008} h={0.004} c="#2b2523" /></P>
      <P du={0.052} dv={0.019} l={6} rot={-0.3}><Kotak w={0.008} h={0.004} c="#2b2523" /></P>
      <P du={0.036} dv={0.024} l={6} rot={0.4}><Kotak w={0.0025} h={0.006} c="#e8d9a8" /></P>
      <P du={0.046} dv={0.024} l={6} rot={-0.4}><Kotak w={0.0025} h={0.006} c="#e8d9a8" /></P>
      <P du={0.035} dv={-0.002} l={7}><Titik rad={0.003} c="#e2b93b" /></P>
    </group>
  );
};

/* panel depan (+X): langit, merek, pita pasteurisasi, sapi, lencana */
const PanelDepan = ({ aksen }) => {
  const uSapi = -0.07;
  const kakiSapi = 0.14 + hDepan(thDariU(uSapi)) + 0.004;
  return (
    <group>
      {/* langit bergradasi */}
      {['#b3d8fb', '#c0e0fd', '#cde7ff', '#dbeeff', '#e9f5ff'].map((c, i) => (
        <Band key={i} rf={rLabel} v={0.165 + 0.0215 + i * 0.043} w={0.28} h={0.0435} l={1} c={c} />
      ))}
      {/* awan berbentuk gumpalan di tepi langit */}
      {[[-0.12, 0.25], [-0.105, 0.36], [0.12, 0.27], [-0.04, 0.37], [0.045, 0.215]].map(([x, y], k) => (
        <group key={'aw' + k}>
          {[0, 1, 2, 3].map((i) => (
            <Tempel key={i} rf={rLabel} u={x + (i - 1.5) * 0.0085} v={y + (i % 2) * 0.004} l={2 + (i % 2) * 0.5}>
              <Titik rad={0.0065 + acak(k * 5 + i) * 0.004} c={i % 2 ? '#ffffff' : '#f3f9ff'} />
            </Tempel>
          ))}
        </group>
      ))}
      {/* matahari + sinar */}
      <CakramL rf={rLabel} u={0.103} v={0.362} rad={0.017} n={10} l={2} c="#ffd34d" />
      <CakramL rf={rLabel} u={0.103} v={0.362} rad={0.0115} l={3} c="#ffe68a" />
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <Tempel key={'sn' + i} rf={rLabel} u={0.103 + Math.cos(a) * 0.024} v={0.362 + Math.sin(a) * 0.024} l={2} rot={a}>
            <Kotak w={0.007} h={0.0022} c="#ffc93a" />
          </Tempel>
        );
      })}
      {/* burung */}
      {[[-0.07, 0.385], [-0.058, 0.379]].map(([x, y], i) => (
        <group key={'br' + i}>
          <Tempel rf={rLabel} u={x - 0.002} v={y + 0.001} l={2} rot={-0.45}><Kotak w={0.0045} h={0.0011} c="#4a5a72" /></Tempel>
          <Tempel rf={rLabel} u={x + 0.002} v={y + 0.001} l={2} rot={0.45}><Kotak w={0.0045} h={0.0011} c="#4a5a72" /></Tempel>
        </group>
      ))}
      {/* tulisan jenis produk */}
      <TeksL rf={rLabel} t="SUSU SEGAR" v={0.353} d={0.0026} l={3} c={aksen} />
      {/* spanduk merek */}
      <Band rf={rLabel} v={0.3} w={0.236} h={0.062} l={2} c="#0f3c7a" />
      <Band rf={rLabel} v={0.3} w={0.226} h={0.052} l={3} c={aksen} />
      <Band rf={rLabel} v={0.3235} w={0.214} h={0.0014} l={4} c="#cfe3ff" />
      <Band rf={rLabel} v={0.2765} w={0.214} h={0.0014} l={4} c="#cfe3ff" />
      <TeksL rf={rLabel} t="SAPIKU" v={0.3} d={0.0052} l={4.5} c="#ffffff" />
      {[-1, 1].map((s) => (
        <Tempel key={'bt' + s} rf={rLabel} u={s * 0.104} v={0.3} l={4}><Titik rad={0.0042} c="#ffd34d" seg={5} /></Tempel>
      ))}
      {/* pita PASTEURISASI */}
      {[-1, 1].map((s) => (
        <group key={'ek' + s}>
          <Band rf={rLabel} u={s * 0.092} v={0.24} w={0.024} h={0.018} l={2} c="#a82a2a" />
          <Tempel rf={rLabel} u={s * 0.1045} v={0.24} l={2.5} rot={Math.PI / 4}><Kotak w={0.0125} h={0.0125} c="#f5f9ff" /></Tempel>
        </group>
      ))}
      <Band rf={rLabel} v={0.246} w={0.17} h={0.023} l={3} c="#d63c3c" />
      <Band rf={rLabel} v={0.2553} w={0.162} h={0.0011} l={4} c="#ffb3b3" />
      <Band rf={rLabel} v={0.2367} w={0.162} h={0.0011} l={4} c="#ffb3b3" />
      <TeksL rf={rLabel} t="PASTEURISASI" v={0.246} d={0.0017} l={4.5} c="#ffffff" />
      {/* pagar kayu di bukit belakang */}
      {Array.from({ length: 5 }).map((_, i) => {
        const uu = -0.135 + i * 0.011;
        const kaki = 0.14 + hBelakang(thDariU(uu)) - 0.002;
        return (
          <Tempel key={'pg' + i} rf={rLabel} u={uu} v={kaki + 0.006} l={2.6}>
            <Kotak w={0.0022} h={0.013} c={['#8a5e36', '#9a6b3f', '#7d5430'][i % 3]} />
          </Tempel>
        );
      })}
      {[0.003, 0.009].map((dy, k) => (
        <Band key={'rl' + k} rf={rLabel} u={-0.113} v={0.14 + hBelakang(thDariU(-0.113)) + dy} w={0.048} h={0.0016} l={2.4} c="#7d5430" />
      ))}
      {/* sapi */}
      <SapiL u={uSapi} v={kakiSapi + 0.024} />
      {/* lencana 100% */}
      <group>
        <CakramL rf={rLabel} u={0.088} v={0.19} rad={0.029} n={14} l={6} c="#d9a12a" />
        <CakramL rf={rLabel} u={0.088} v={0.19} rad={0.0245} n={12} l={7} c="#f4c84a" />
        {Array.from({ length: 18 }).map((_, i) => {
          const a = (i / 18) * Math.PI * 2;
          return (
            <Tempel key={'ld' + i} rf={rLabel} u={0.088 + Math.cos(a) * 0.0215} v={0.19 + Math.sin(a) * 0.0215} l={8}>
              <Titik rad={0.0011} c="#b5811d" />
            </Tempel>
          );
        })}
        <TeksL rf={rLabel} t="100%" u={0.088} v={0.196} d={0.0019} l={8.5} c="#6b4210" />
        <TeksL rf={rLabel} t="SUSU SAPI" u={0.088} v={0.182} d={0.0008} l={8.5} c="#6b4210" />
      </group>
      {/* tulisan di pita bawah */}
      <TeksL rf={rLabel} t="SUSU SAPI MURNI" v={0.127} d={0.0017} l={7} c="#ffffff" />
      <TeksL rf={rLabel} t="1 LITER" v={0.111} d={0.0014} l={7} c="#cfe3ff" />
    </group>
  );
};

/* panel samping +Z: simpan dingin */
const PanelDingin = ({ aksen }) => {
  const a = -Math.PI / 2;
  const Ik = ({ u, v, l, rot, children }) => <Tempel rf={rLabel} a={a} u={u} v={v} l={l} rot={rot}>{children}</Tempel>;
  return (
    <group>
      <TeksL rf={rLabel} a={a} t="SIMPAN" v={0.373} d={0.0026} l={2} c={aksen} />
      <TeksL rf={rLabel} a={a} t="DI LEMARI ES" v={0.354} d={0.0013} l={2} c={TINTA} />
      {/* ikon kepingan salju */}
      <CakramL rf={rLabel} a={a} u={-0.024} v={0.318} rad={0.019} n={12} l={2} c="#dcefff" />
      {Array.from({ length: 20 }).map((_, i) => {
        const t = (i / 20) * Math.PI * 2;
        return <Ik key={'cs' + i} u={-0.024 + Math.cos(t) * 0.0185} v={0.318 + Math.sin(t) * 0.0185} l={3}><Titik rad={0.0011} c="#2f7fc8" /></Ik>;
      })}
      {[0, 1, 2].map((k) => <Ik key={'sj' + k} u={-0.024} v={0.318} l={3.5} rot={(k * Math.PI) / 3}><Kotak w={0.026} h={0.0022} c="#2f7fc8" /></Ik>)}
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const t = (k * Math.PI) / 3;
        return <Ik key={'sc' + k} u={-0.024 + Math.cos(t) * 0.009} v={0.318 + Math.sin(t) * 0.009} l={3.6} rot={t + Math.PI / 2}><Kotak w={0.006} h={0.0016} c="#2f7fc8" /></Ik>;
      })}
      {/* ikon termometer */}
      <Ik u={0.024} v={0.322} l={2}><Kotak w={0.006} h={0.03} c="#eef2f6" /></Ik>
      <Ik u={0.024} v={0.316} l={2.6}><Kotak w={0.0026} h={0.018} c="#c9302c" /></Ik>
      <Ik u={0.024} v={0.305} l={2.6}><Titik rad={0.0046} c="#c9302c" /></Ik>
      {[0, 1, 2, 3].map((k) => <Ik key={'tm' + k} u={0.0295} v={0.334 - k * 0.005} l={2.6}><Kotak w={0.003} h={0.0008} c={TINTA} /></Ik>)}
      {/* suhu */}
      <TeksL rf={rLabel} a={a} t="2-6 C" v={0.278} d={0.0032} l={2} c={TINTA} />
      <Ik u={0.033} v={0.29} l={2}>
        <mesh userData={TIPIS}><torusGeometry args={[0.0028, 0.0009, 6, 16]} /><M c={TINTA} e={TINTA} ei={0.4} /></mesh>
      </Ik>
      <TeksL rf={rLabel} a={a} t="HABISKAN DALAM" v={0.256} d={0.0011} l={2} c={ABU[3]} />
      <TeksL rf={rLabel} a={a} t="3 HARI SETELAH" v={0.246} d={0.0011} l={2} c={ABU[3]} />
      <TeksL rf={rLabel} a={a} t="DIBUKA" v={0.236} d={0.0011} l={2} c={ABU[3]} />
      {/* tiga ikon kecil: kocok, gelas, jangan dibekukan */}
      {[-0.032, 0, 0.032].map((x, i) => (
        <group key={'ik' + i}>
          <CakramL rf={rLabel} a={a} u={x} v={0.218} rad={0.0115} l={2} c={['#eef8ec', '#e8f3ff', '#fff1f0'][i]} />
          {i === 0 && <Ik u={x} v={0.218} l={3} rot={0.35}><Kotak w={0.006} h={0.013} c={aksen} /></Ik>}
          {i === 1 && <><Ik u={x} v={0.2165} l={3}><Kotak w={0.008} h={0.012} c="#ffffff" /></Ik><Ik u={x} v={0.2245} l={3.4}><Kotak w={0.009} h={0.0012} c={ABU[1]} /></Ik></>}
          {i === 2 && <><Ik u={x} v={0.218} l={3}><Kotak w={0.013} h={0.0016} c="#c9302c" rot={0.78} /></Ik><Ik u={x} v={0.218} l={3.2}><Kotak w={0.013} h={0.0016} c="#c9302c" rot={-0.78} /></Ik></>}
        </group>
      ))}
    </group>
  );
};

/* panel samping -Z: volume, daur ulang, produsen */
const PanelVolume = ({ aksen }) => {
  const a = Math.PI / 2;
  return (
    <group>
      <TeksL rf={rLabel} a={a} t="1 L" v={0.35} d={0.0062} l={2} c={aksen} />
      <TeksL rf={rLabel} a={a} t="1000 ML" v={0.312} d={0.0019} l={2} c={TINTA} />
      {/* segitiga daur ulang HDPE 2 */}
      {[0, 1, 2].map((k) => {
        const t = Math.PI / 2 + (k * 2 * Math.PI) / 3;
        const ux = Math.cos(t) * 0.014, vy = Math.sin(t) * 0.014;
        return (
          <group key={'dr' + k}>
            <Tempel rf={rLabel} a={a} u={Math.cos(t + Math.PI / 3) * 0.0095} v={0.272 + Math.sin(t + Math.PI / 3) * 0.0095} l={2} rot={t + Math.PI / 3 + Math.PI / 2}>
              <Kotak w={0.016} h={0.0024} c="#2e8b57" />
            </Tempel>
            <Tempel rf={rLabel} a={a} u={ux} v={0.272 + vy} l={2.4} rot={t}>
              <mesh userData={TIPIS} rotation={[0, 0, -Math.PI / 2]} position={[0, 0, 0.0005]}><coneGeometry args={[0.0034, 0.006, 3]} /><M c="#2e8b57" /></mesh>
            </Tempel>
          </group>
        );
      })}
      <TeksL rf={rLabel} a={a} t="2" v={0.271} d={0.0011} l={2.5} c="#2e8b57" />
      <TeksL rf={rLabel} a={a} t="HDPE" v={0.248} d={0.0013} l={2} c="#2e8b57" />
      <TeksL rf={rLabel} a={a} t="DIPRODUKSI OLEH" v={0.232} d={0.0009} l={2} c={ABU[3]} />
      <TeksL rf={rLabel} a={a} t="PT SAPIKU DAIRY" v={0.222} d={0.0009} l={2} c={ABU[3]} />
      <TulisanKecil rf={rLabel} a={a} v={0.383} lebar={0.08} baris={2} seed={91} />
    </group>
  );
};

/* panel belakang -X: tabel gizi, komposisi, kode batang */
const BARIS_GIZI = [['TAKARAN SAJI', '200 ML'], ['ENERGI', '130 KKAL'], ['LEMAK', '7 G'], ['PROTEIN', '6 G'], ['KARBOHIDRAT', '10 G'], ['KALSIUM', '30%']];
const PanelBelakang = () => {
  const a = Math.PI;
  const ut = -0.052;
  return (
    <group>
      {/* tabel gizi */}
      <Band rf={rLabel} a={a} u={ut} v={0.3} w={0.1} h={0.16} l={1} c="#ffffff" />
      {[[0, 0.379, 0.1, 0.0018], [0, 0.221, 0.1, 0.0018]].map(([x, y, w, h], i) => (
        <Band key={'fb' + i} rf={rLabel} a={a} u={ut + x} v={y} w={w} h={h} l={2} c={TINTA} />
      ))}
      {[-1, 1].map((s) => <Band key={'fs' + s} rf={rLabel} a={a} u={ut + s * 0.0495} v={0.3} w={0.0018} h={0.16} l={2} c={TINTA} />)}
      <Band rf={rLabel} a={a} u={ut} v={0.364} w={0.098} h={0.028} l={2} c={TINTA} />
      <TeksL rf={rLabel} a={a} u={ut} t="INFORMASI" v={0.37} d={0.0012} l={3} c="#ffffff" />
      <TeksL rf={rLabel} a={a} u={ut} t="NILAI GIZI" v={0.357} d={0.0012} l={3} c="#ffffff" />
      {BARIS_GIZI.map(([kiri, kanan], i) => {
        const y = 0.338 - i * 0.017;
        return (
          <group key={'gz' + i}>
            <TeksL rf={rLabel} a={a} u={ut - 0.045} t={kiri} v={y} d={0.00085} rata="kiri" l={2} c={TINTA} />
            <TeksL rf={rLabel} a={a} u={ut + 0.045} t={kanan} v={y} d={0.00085} rata="kanan" l={2} c={TINTA} />
            <Band rf={rLabel} a={a} u={ut} v={y - 0.0085} w={0.094} h={i === 0 ? 0.0016 : 0.0008} l={2} c={i === 0 ? TINTA : ABU[2]} />
          </group>
        );
      })}
      <TulisanKecil rf={rLabel} a={a} u={ut} v={0.23} lebar={0.09} baris={2} seed={7} jarak={0.0045} />
      {/* komposisi */}
      <TeksL rf={rLabel} a={a} u={0.017} t="KOMPOSISI:" v={0.378} d={0.0011} rata="kiri" l={2} c={TINTA} />
      <TulisanKecil rf={rLabel} a={a} u={0.056} v={0.366} lebar={0.078} baris={5} seed={31} />
      <TeksL rf={rLabel} a={a} u={0.017} t="MD 205131009876" v={0.334} d={0.0009} rata="kiri" l={2} c={TINTA} />
      {/* kode batang */}
      <Band rf={rLabel} a={a} u={0.056} v={0.27} w={0.08} h={0.06} l={1} c="#ffffff" />
      {(() => {
        const bar = []; let x = -0.034, i = 0;
        while (x < 0.034) {
          const w = 0.0007 + Math.floor(acak(i + 100) * 3) * 0.0006;
          const pjg = i < 3 || i > 46 || (i > 22 && i < 26) ? 0.044 : 0.039;
          if (i % 2 === 0) bar.push(<Band key={'bc' + i} rf={rLabel} a={a} u={0.056 + x + w / 2} v={0.275 - (0.044 - pjg) / 2} w={w} h={pjg} l={2} c="#111111" />);
          x += w + 0.00035; i++;
        }
        return bar;
      })()}
      <TeksL rf={rLabel} a={a} u={0.056} t="8 991234 567890" v={0.247} d={0.0008} l={2} c="#111111" />
      {/* blok layanan konsumen: ikon telepon + nomor fiktif */}
      <Band rf={rLabel} a={a} u={0.044} v={0.229} w={0.104} h={0.016} l={1} c="#e8f1fd" />
      <Tempel rf={rLabel} a={a} u={-0.002} v={0.229} l={2}><Titik rad={0.0058} c="#1f5fd1" /></Tempel>
      <Tempel rf={rLabel} a={a} u={-0.002} v={0.229} l={2.6} rot={0.6}><Kotak w={0.0018} h={0.0062} c="#ffffff" /></Tempel>
      <TeksL rf={rLabel} a={a} u={0.008} t="LAYANAN KONSUMEN" v={0.2325} d={0.0007} rata="kiri" l={2} c={TINTA} />
      <TeksL rf={rLabel} a={a} u={0.008} t="0800 1 727 458" v={0.2245} d={0.0008} rata="kiri" l={2} c="#1f5fd1" />
      {/* logo sertifikasi fiktif & gelas susu kecil di kiri tabel */}
      <group>
        <CakramL rf={rLabel} a={a} u={-0.074} v={0.205} rad={0.0115} l={5} c="#2e8b57" />
        <Tempel rf={rLabel} a={a} u={-0.074} v={0.205} l={6}><Titik rad={0.0088} c="#ffffff" /></Tempel>
        <TeksL rf={rLabel} a={a} u={-0.074} t="OK" v={0.205} d={0.0011} l={6.5} c="#2e8b57" />
        <Tempel rf={rLabel} a={a} u={-0.03} v={0.207} l={5}><Kotak w={0.014} h={0.022} c="#d6e6f6" /></Tempel>
        <Tempel rf={rLabel} a={a} u={-0.03} v={0.204} l={5.6}><Kotak w={0.0115} h={0.015} c="#ffffff" /></Tempel>
        <Tempel rf={rLabel} a={a} u={-0.026} v={0.209} l={6}><Kotak w={0.0014} h={0.014} c="#ffffff" /></Tempel>
      </group>
    </group>
  );
};

/* ================= LABEL TANGGAL DI LEHER ================= */
const LabelLeher = ({ aksen, teks }) => {
  const vm = (NB0 + NB1) / 2;
  const t = String(teks || '12-06-26');
  const dT = Math.min(0.0022, 0.1 / Math.max(1, t.length * 6 - 1));
  const sisi = [-Math.PI / 2, Math.PI / 2];
  return (
    <group>
      {/* pita susut putih + tepi biru */}
      <Band rf={rLeher} v={vm} h={NB1 - NB0} penuh l={0} c="#fdfdfb" kasar={0.4} />
      <Band rf={rLeher} v={NB1 - 0.0028} h={0.0056} penuh l={1} c={aksen} />
      <Band rf={rLeher} v={NB0 + 0.0028} h={0.0056} penuh l={1} c={aksen} />
      <Band rf={rLeher} v={NB1 - 0.0068} h={0.0012} penuh l={1} c="#8db8f2" />
      <Band rf={rLeher} v={NB0 + 0.0068} h={0.0012} penuh l={1} c="#8db8f2" />
      {/* kotak tanggal di depan */}
      <TeksL rf={rLeher} t="BAIK DIGUNAKAN SEBELUM" v={0.6355} d={0.0009} l={2} c={TINTA} />
      <Band rf={rLeher} v={0.6205} w={0.122} h={0.0205} l={1} c="#eef3fa" />
      {[[0, 0.0098, 0.122, 0.0011], [0, -0.0098, 0.122, 0.0011]].map(([x, y, w, h], i) => (
        <Band key={'kt' + i} rf={rLeher} u={x} v={0.6205 + y} w={w} h={h} l={2} c={ABU[0]} />
      ))}
      {[-1, 1].map((s) => <Band key={'ks' + s} rf={rLeher} u={s * 0.0605} v={0.6205} w={0.0011} h={0.0205} l={2} c={ABU[0]} />)}
      <TeksL rf={rLeher} t={t} v={0.6205} d={dT} mode="titik" l={2.5} c="#111622" />
      <TeksL rf={rLeher} t="LOT B0712  06:15" v={0.6045} d={0.00085} mode="titik" l={2} c="#2a3142" />
      {/* sisi kanan/kiri: merek kecil & petunjuk */}
      <TeksL rf={rLeher} a={sisi[0]} t="SUSU SEGAR" v={0.628} d={0.0014} l={2} c={aksen} />
      <TeksL rf={rLeher} a={sisi[0]} t="PASTEURISASI" v={0.616} d={0.0009} l={2} c={TINTA} />
      <TeksL rf={rLeher} a={sisi[0]} t="SIMPAN 2-6 C" v={0.6065} d={0.0009} l={2} c={TINTA} />
      <TeksL rf={rLeher} a={sisi[1]} t="SAPIKU" v={0.623} d={0.0022} l={2} c={aksen} />
      <TeksL rf={rLeher} a={sisi[1]} t="PROD 10-06-26" v={0.6065} d={0.00085} mode="titik" l={2} c="#2a3142" />
      {/* garis sobek berlubang di belakang + lidah tarik */}
      {Array.from({ length: 9 }).map((_, i) => (
        <Tempel key={'pf' + i} rf={rLeher} a={Math.PI} v={NB0 + 0.009 + i * 0.0045} l={2}>
          <Kotak w={0.0011} h={0.0026} c={ABU[1]} />
        </Tempel>
      ))}
      <Band rf={rLeher} a={Math.PI} u={0.006} v={vm} w={0.0095} h={NB1 - NB0 - 0.012} l={1.5} c="#f3f3ef" />
      {/* kerutan susut kecil di tepi atas pita */}
      {Array.from({ length: 30 }).map((_, i) => (
        <Tempel key={'kr' + i} rf={rLeher} a={(i / 30) * Math.PI * 2 + 0.05} v={NB1 - 0.0085} l={1.2}>
          <Kotak w={0.0008} h={0.003 + acak(i + 77) * 0.002} c="#e6e6e1" />
        </Tempel>
      ))}
    </group>
  );
};

/* ================= EMBUN & TETESAN ================= */
const Butir = ({ s, op = 0.5 }) => (
  <mesh position={[0, 0, s * 0.18]} scale={[s, s * 1.25, s * 0.45]} userData={TIPIS}>
    <sphereGeometry args={[1, 12, 8]} />
    <meshStandardMaterial color="#ffffff" roughness={0.05} metalness={0.15} transparent opacity={op} depthWrite={false} />
  </mesh>
);

const Embun = ({ frame }) => {
  const butir = useMemo(() => Array.from({ length: 110 }).map((_, i) => {
    const y = 0.025 + acak(i + 900) * 0.6;
    return { y, a: acak(i + 1200) * Math.PI * 2, s: 0.0014 + Math.pow(acak(i + 1500), 2) * 0.0036 };
  }).filter((b) => !(b.y > 0.586 && b.y < NB0) && !(b.y > NB1 + 0.004)), []);
  // tetesan meluncur turun, berulang tiap P frame (deterministik)
  const P = 150;
  const tetes = [
    { a: 0.42, mulai: 0.39, akhir: 0.08, fase: 0 },
    { a: -0.55, mulai: 0.36, akhir: 0.09, fase: 60 },
    { a: 1.25, mulai: 0.44, akhir: 0.1, fase: 105 },
    { a: -1.35, mulai: 0.4, akhir: 0.06, fase: 30 },
  ];
  return (
    <group>
      {butir.map((b, i) => (
        <Tempel key={i} rf={rLuar} a={b.a} v={b.y} l={0}><Butir s={b.s} /></Tempel>
      ))}
      {tetes.map((t, i) => {
        const p = ((frame + t.fase) % P) / P;
        const lunc = p < 0.15 ? 0 : (p - 0.15) / 0.85;           // diam sebentar, lalu meluncur
        const halus = lunc * lunc * (3 - 2 * lunc);
        const y = t.mulai - (t.mulai - t.akhir) * halus;
        const pjg = Math.max(0.002, t.mulai - y);
        const pudar = p > 0.9 ? 1 - (p - 0.9) / 0.1 : 1;
        return (
          <group key={'tt' + i}>
            {/* jejak basah */}
            <Band rf={rLuar} a={t.a} v={y + pjg / 2} w={0.0022} h={pjg} l={0.5} c="#ffffff" op={0.28 * pudar} kasar={0.05} />
            <Tempel rf={rLuar} a={t.a} v={y} l={0.3}><Butir s={0.0034 + lunc * 0.0018} op={0.6 * pudar + 0.05} /></Tempel>
          </group>
        );
      })}
    </group>
  );
};

/* uap dingin tipis di alas (lingkaran mengembang & memudar) */
const UapDingin = ({ frame }) => (
  <group>
    {[0, 1, 2, 3].map((i) => {
      const p = ((frame + i * 22) % 88) / 88;
      return (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004 + p * 0.03, 0]} scale={1 + p * 0.6} userData={{ tetapMaterial: true }}>
          <ringGeometry args={[R * 1.02, R * 1.18, 48]} />
          <meshBasicMaterial color="#eef6ff" transparent opacity={0.16 * (1 - p) * Math.min(1, p * 5)} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      );
    })}
  </group>
);

/* ================= KOMPONEN UTAMA ================= */
export default function SusuSegarBotol(props) {
  const frame = props.frame || 0;
  const aksen = rapikanWarna(props.warna) || '#1f5fd1';
  // dibawa/bergerak: bergoyang kecil; diam: tenang
  const goyang = props.bergerak ? Math.sin(frame / 6) * 0.045 : 0;
  const angkat = props.bergerak ? Math.abs(Math.sin(frame / 6)) * 0.012 : 0;

  return (
    <group>
      {/* bayangan kontak di lantai */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0012, 0]} userData={{ tetapMaterial: true }}>
        <circleGeometry args={[R * 1.12, 48]} /><meshBasicMaterial color="#000000" transparent opacity={0.17} depthWrite={false} />
      </mesh>
      {/* genangan embun kecil di alas */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.03, 0.0016, 0.05]} scale={[1.4, 1, 1]} userData={{ tetapMaterial: true }}>
        <circleGeometry args={[0.05, 32]} /><meshBasicMaterial color="#cfe6ff" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <UapDingin frame={frame} />

      <group position={[0, angkat, 0]} rotation={[goyang * 0.4, 0, goyang]}>
        <BadanBotol />
        <LabelDasar aksen={aksen} />
        <PanelDepan aksen={aksen} />
        <PanelDingin aksen={aksen} />
        <PanelVolume aksen={aksen} />
        <PanelBelakang />
        <LabelLeher aksen={aksen} teks={props.teks} />
        <Tutup aksen={aksen} />
        <Embun frame={frame} />
      </group>
    </group>
  );
}
