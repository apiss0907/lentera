import React, { useMemo } from 'react';
import * as THREE from 'three';

/*
 * Lampu sirene / rotator darurat ±30 cm, mengacu lampu rotary beacon industri & kendaraan darurat:
 *  - flange pemasangan bundar Ø20 cm (3 baut heksagon + ring), paking karet, alas polikarbonat hitam bersirip
 *  - plat nama logam fiktif "SIAGA RT-12" menghadap +X, stiker segitiga peringatan, cable gland + kabel di belakang (-X)
 *  - kerah bayonet bergerigi + 4 sekrup, kubah merah #E5484D transparan berusuk fresnel vertikal
 *  - di dalam kubah: rumah motor, roda gigi, poros, dua reflektor parabola krom berputar membelakangi + modul LED
 *  - sinar kerucut merah ikut berputar (1 putaran = 1,5 dtk), titik panas di kubah, pointLight menyapu sekitar
 *
 * Props tambahan (opsional):
 *   nyala   : false → sirene mati (tidak berputar, tanpa sinar)
 *   periode : detik per putaran (bawaan 1.5)
 */
export const meta = {
  nama: 'lampu_sirene',
  jenis: 'properti',
  keterangan: 'lampu sirene/rotator darurat ±30 cm: kubah merah #E5484D transparan berusuk di atas alas hitam bersirip dengan flange baut; dua reflektor krom berputar memancarkan sinar merah (1,5 dtk per putaran), simbol alarm otak',
  ukuran: 0.3,
};

/* ---------- warna ---------- */
const MERAH = '#E5484D';
const SINAR = '#ff5a5f';
const HITAM = ['#1b1b1e', '#232327', '#2c2c31', '#141416', '#37373c', '#45454b'];
const KARET = ['#111112', '#1a1a1a'];
const KROM = ['#d9dde2', '#b9bec6', '#eef1f4', '#9aa0a8'];
const BAJA = ['#a7abb0', '#8b9096', '#c4c8cc'];

const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const TIPIS = { garisTipis: 0 };
const TETAP = { tetapMaterial: true, garisTipis: 0 };

/* ---------- bentuk dasar ---------- */
const M = ({ c, r = 0.6, m = 0, e, ei = 1 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} />
);
const K = ({ p = [0, 0, 0], s, c, r, m, rot, e, tipis }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <boxGeometry args={s} /><M c={c} r={r} m={m} e={e} />
  </mesh>
);
const S = ({ p = [0, 0, 0], r, rb, h, c, seg = 32, rot, rr, m, e, tipis }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <cylinderGeometry args={[r, rb ?? r, h, seg]} /><M c={c} r={rr} m={m} e={e} />
  </mesh>
);
const B = ({ p = [0, 0, 0], r, c, sc, rr, m, e, ei, seg = 24, tipis }) => (
  <mesh position={p} scale={sc} userData={tipis ? TIPIS : undefined}>
    <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.7))]} /><M c={c} r={rr} m={m} e={e} ei={ei} />
  </mesh>
);
const To = ({ p = [0, 0, 0], R, t, c, rot = [-Math.PI / 2, 0, 0], arc = Math.PI * 2, rr, m, seg = 48, tipis }) => (
  <mesh position={p} rotation={rot} userData={tipis ? TIPIS : undefined}>
    <torusGeometry args={[R, t, 8, seg, arc]} /><M c={c} r={rr} m={m} />
  </mesh>
);
const Bubut = ({ titik, c, rr = 0.6, m = 0, seg = 64, p, rot }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(titik.map(([x, y]) => new THREE.Vector2(x, y)), seg), [titik, seg]);
  return <mesh geometry={geo} position={p} rotation={rot}><M c={c} r={rr} m={m} /></mesh>;
};
const Pipa = ({ titik, r, c, rr = 0.7, m = 0, seg = 64, tipis }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((v) => new THREE.Vector3(...v))), seg, r, 10, false), [titik, r, seg]);
  return <mesh geometry={geo} userData={tipis ? TIPIS : undefined}><M c={c} r={rr} m={m} /></mesh>;
};
/* benda radial: diletakkan di sudut a (dari +X menuju +Z), sumbu lokal X menghadap keluar */
const Radial = ({ a, r, y, children }) => (
  <group position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[0, -a, 0]}>{children}</group>
);

/* ---------- profil bubut ---------- */
const PROFIL_FLANGE = [
  [0.0, 0.0], [0.097, 0.0], [0.0995, 0.0012], [0.1003, 0.0035], [0.0996, 0.0062], [0.0972, 0.0078], [0.09, 0.0082], [0.0, 0.0082],
];
const PROFIL_BADAN = [
  [0.0, 0.0082], [0.0855, 0.0082], [0.0868, 0.0115], [0.0872, 0.018], [0.0858, 0.024], [0.0838, 0.03],
  [0.0818, 0.068], [0.0805, 0.0765], [0.0785, 0.081], [0.0768, 0.0835], [0.0, 0.0835],
];
const PROFIL_KERAH = [
  [0.0735, 0.0832], [0.0792, 0.0832], [0.0808, 0.0848], [0.0812, 0.0905], [0.0802, 0.0965], [0.0778, 0.099],
  [0.0742, 0.0998], [0.0735, 0.0998],
];
const PROFIL_KUBAH = [
  [0.0712, 0.0985], [0.0716, 0.112], [0.0716, 0.205], [0.0708, 0.226], [0.0676, 0.247], [0.0612, 0.266],
  [0.0515, 0.281], [0.0385, 0.2915], [0.0235, 0.2975], [0.009, 0.2998], [0.0, 0.3],
];
/* reflektor parabola: y = r²/(4f), f = 1,2 cm */
const F = 0.012;
const PROFIL_REFLEKTOR = Array.from({ length: 14 }, (_, i) => {
  const r = 0.0055 + (i / 13) * (0.0405 - 0.0055);
  return [r, (r * r) / (4 * F)];
});
const KUBAH_R = 0.0716;
const Y_POROS = 0.168;

/* ===================================================================== */
const Flange = () => {
  const debu = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const a = acak(i + 500) * Math.PI * 2, r = 0.088 + acak(i + 520) * 0.009;
    return { p: [Math.cos(a) * r, 0.0084, Math.sin(a) * r], s: [0.002 + acak(i + 540) * 0.004, 0.0003, 0.0015 + acak(i + 560) * 0.003], ro: acak(i + 580) * 3 };
  }), []);
  const gores = useMemo(() => Array.from({ length: 8 }, (_, i) => ({ a: acak(i + 600) * Math.PI * 2, arc: 0.12 + acak(i + 610) * 0.4 })), []);
  return (
    <group>
      {/* paking karet di bawah flange */}
      <S p={[0, 0.0007, 0]} r={0.0985} h={0.0014} c={KARET[0]} rr={0.95} seg={64} />
      <To p={[0, 0.0011, 0]} R={0.099} t={0.0009} c={KARET[1]} rr={0.95} seg={72} tipis />
      {/* flange pemasangan */}
      <Bubut titik={PROFIL_FLANGE} c={HITAM[1]} rr={0.55} seg={72} />
      <To p={[0, 0.0078, 0]} R={0.0955} t={0.0006} c={HITAM[4]} rr={0.4} seg={72} tipis />
      {/* goresan aus di tepi flange */}
      {gores.map((g, i) => (
        <To key={'g' + i} p={[0, 0.0055, 0]} rot={[-Math.PI / 2, 0, g.a]} R={0.0999} t={0.0008} arc={g.arc} c={HITAM[5]} rr={0.8} seg={10} tipis />
      ))}
      {/* 3 baut heksagon + ring pegas */}
      {[Math.PI / 3, Math.PI, -Math.PI / 3].map((a, i) => (
        <group key={'b' + i} position={[Math.cos(a + 0.5) * 0.0925, 0.0082, Math.sin(a + 0.5) * 0.0925]} rotation={[0, a * 1.7 + i, 0]}>
          <S p={[0, 0.0007, 0]} r={0.0062} h={0.0014} c={BAJA[0]} m={0.8} rr={0.35} />
          <To p={[0, 0.0014, 0]} R={0.0052} t={0.0006} c={BAJA[1]} m={0.8} rr={0.35} seg={20} tipis />
          <S p={[0, 0.0034, 0]} r={0.0048} h={0.0036} c={BAJA[2]} m={0.8} rr={0.3} seg={6} />
          <S p={[0, 0.0055, 0]} r={0.0022} h={0.0012} c={BAJA[1]} m={0.8} rr={0.4} seg={16} tipis />
          {/* noda karat kecil */}
          <K p={[0.003, 0.0017, 0.002]} s={[0.002, 0.0004, 0.0015]} c="#7a4a2a" r={0.95} tipis />
        </group>
      ))}
      {/* debu di permukaan flange */}
      {debu.map((d, i) => <K key={'d' + i} p={d.p} rot={[0, d.ro, 0]} s={d.s} c={i % 3 ? '#6e665a' : '#857c6d'} r={1} tipis />)}
    </group>
  );
};

const Badan = () => {
  const sirip = useMemo(() => {
    const n = 32; const out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.05;
      const dariDepan = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      if (dariDepan < 0.42 || Math.PI - dariDepan < 0.3) continue;   // ruang plat nama (+X) & gland (-X)
      out.push({ a, c: HITAM[i % 3 === 0 ? 2 : i % 2 ? 0 : 3] });
    }
    return out;
  }, []);
  return (
    <group>
      {/* badan alas polikarbonat hitam */}
      <Bubut titik={PROFIL_BADAN} c={HITAM[0]} rr={0.45} seg={72} />
      {/* lis bawah & alur atas */}
      <To p={[0, 0.0175, 0]} R={0.0872} t={0.0011} c={HITAM[4]} rr={0.4} seg={72} tipis />
      <To p={[0, 0.0305, 0]} R={0.0838} t={0.0008} c={HITAM[3]} rr={0.5} seg={72} tipis />
      <To p={[0, 0.0705, 0]} R={0.0815} t={0.0008} c={HITAM[3]} rr={0.5} seg={72} tipis />
      {/* sirip pendingin vertikal */}
      {sirip.map((s, i) => (
        <Radial key={'s' + i} a={s.a} r={0.0838} y={0.049}>
          <K s={[0.0045, 0.036, 0.0026]} c={s.c} r={0.5} />
          <K p={[0.0023, 0, 0]} s={[0.0006, 0.034, 0.0018]} c={HITAM[5]} r={0.35} tipis />
        </Radial>
      ))}
      {/* celah ventilasi kecil di antara sirip bawah */}
      {sirip.filter((_, i) => i % 2 === 0).map((s, i) => (
        <Radial key={'v' + i} a={s.a + 0.098} r={0.0855} y={0.022}>
          <K s={[0.0012, 0.0016, 0.006]} c="#050506" r={1} tipis />
        </Radial>
      ))}
      {/* 4 sekrup kerah */}
      {[Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].map((a, i) => (
        <Radial key={'k' + i} a={a} r={0.0805} y={0.0765}>
          <group rotation={[0, 0, -Math.PI / 2]}>
            <S p={[0, 0.0012, 0]} r={0.0034} rb={0.0038} h={0.0018} c={BAJA[i % 2 ? 0 : 2]} m={0.85} rr={0.3} seg={20} />
          </group>
          <K p={[0.0022, 0, 0]} rot={[i * 0.4, 0, 0]} s={[0.0006, 0.0046, 0.0008]} c="#3a3d42" r={0.5} tipis />
          <K p={[0.0022, 0, 0]} rot={[i * 0.4 + Math.PI / 2, 0, 0]} s={[0.0006, 0.0046, 0.0008]} c="#3a3d42" r={0.5} tipis />
        </Radial>
      ))}
      {/* goresan & pudar di badan */}
      {Array.from({ length: 7 }, (_, i) => (
        <Radial key={'gr' + i} a={acak(i + 700) * Math.PI * 2} r={0.0866} y={0.012 + acak(i + 710) * 0.01}>
          <K rot={[acak(i + 720) - 0.5, 0, 0]} s={[0.0004, 0.0008, 0.006 + acak(i + 730) * 0.01]} c={HITAM[5]} r={0.8} tipis />
        </Radial>
      ))}
    </group>
  );
};

const PlatNama = () => (
  /* plat nama logam di +X */
  <group position={[0.0832, 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
    <group rotation={[0.035, 0, 0]}>
      <K s={[0.056, 0.03, 0.0012]} c={KROM[1]} r={0.35} m={0.8} />
      <K p={[0, 0, 0.0007]} s={[0.053, 0.027, 0.0003]} c={KROM[2]} r={0.4} m={0.7} tipis />
      {/* pita merah atas */}
      <K p={[0, 0.0098, 0.0009]} s={[0.053, 0.0058, 0.0003]} c={MERAH} r={0.5} tipis />
      {/* "SIAGA" huruf putih di pita */}
      {Array.from({ length: 5 }, (_, i) => (
        <K key={'h' + i} p={[-0.012 + i * 0.006, 0.0098, 0.0012]} s={[0.0038, 0.0036, 0.0002]} c="#fbecec" r={0.5} tipis />
      ))}
      {/* "RT-12" & baris spesifikasi */}
      {Array.from({ length: 5 }, (_, i) => (
        <K key={'r' + i} p={[-0.019 + i * 0.0042, 0.0012, 0.0011]} s={[0.003, 0.0045, 0.0002]} c="#24262a" r={0.6} tipis />
      ))}
      {[-0.0055, -0.009].map((y, j) => (
        <K key={'b' + j} p={[-0.004 - j * 0.004, y, 0.0011]} s={[0.04 - j * 0.008, 0.0012, 0.0002]} c="#4a4e55" r={0.6} tipis />
      ))}
      {/* ikon tegangan 12V */}
      <K p={[0.018, 0.0005, 0.0011]} s={[0.009, 0.0075, 0.0002]} c="#24262a" r={0.6} tipis />
      <K p={[0.018, 0.0005, 0.0013]} rot={[0, 0, 0.5]} s={[0.0012, 0.006, 0.0002]} c="#f2c230" r={0.6} tipis />
      {/* paku keling sudut */}
      {[[-0.025, 0.0122], [0.025, 0.0122], [-0.025, -0.0122], [0.025, -0.0122]].map(([x, y], i) => (
        <B key={'p' + i} p={[x, y, 0.0008]} r={0.0013} sc={[1, 1, 0.5]} c={KROM[3]} m={0.85} rr={0.3} seg={10} tipis />
      ))}
    </group>
  </group>
);

const StikerPeringatan = () => (
  /* stiker segitiga kuning-hitam di sisi -Z */
  <Radial a={-Math.PI / 2 - 0.15} r={0.0838} y={0.05}>
    <group rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 0, 0.0016]} rotation={[-Math.PI / 2, 0, 0]} userData={TIPIS}>
        <cylinderGeometry args={[0.012, 0.012, 0.0004, 3]} />
        <M c="#f2c230" r={0.6} />
      </mesh>
      <mesh position={[0, -0.0006, 0.0012]} rotation={[-Math.PI / 2, 0, 0]} userData={TIPIS}>
        <cylinderGeometry args={[0.0135, 0.0135, 0.0004, 3]} />
        <M c="#141414" r={0.6} />
      </mesh>
      {/* tanda seru */}
      <K p={[0, 0.0018, 0.0022]} s={[0.0016, 0.0075, 0.0003]} c="#141414" r={0.6} tipis />
      <K p={[0, -0.0038, 0.0022]} s={[0.0016, 0.0016, 0.0003]} c="#141414" r={0.6} tipis />
      {/* sudut stiker terkelupas */}
      <K p={[0.009, -0.0055, 0.0026]} rot={[0.5, 0, 0.3]} s={[0.003, 0.002, 0.0003]} c="#d9c88f" r={0.8} tipis />
    </group>
  </Radial>
);

/* orientasi silinder ke arah sumbu putar (-π/2 pada Z) di dalam Radial */
const Gland = () => (
  <group>
    <Radial a={Math.PI} r={0.0838} y={0.042}>
      <group rotation={[0, 0, -Math.PI / 2]}>
        <S p={[0, 0.0015, 0]} r={0.0085} h={0.003} c={HITAM[2]} rr={0.5} seg={6} />
        <S p={[0, 0.0055, 0]} r={0.0068} h={0.005} c={HITAM[4]} rr={0.55} seg={24} />
        {Array.from({ length: 4 }, (_, i) => (
          <To key={i} p={[0, 0.0038 + i * 0.0012, 0]} R={0.0069} t={0.0004} c={HITAM[2]} rot={[0, 0, 0]} rr={0.5} seg={20} tipis />
        ))}
        <S p={[0, 0.011, 0]} r={0.006} rb={0.0072} h={0.006} c={HITAM[1]} rr={0.5} seg={6} />
        <B p={[0, 0.0145, 0]} r={0.0045} sc={[1, 0.6, 1]} c={KARET[1]} rr={0.9} seg={16} />
      </group>
    </Radial>
    {/* kabel karet keluar ke lantai lalu menjalar */}
    <Pipa r={0.0032} c={KARET[0]} rr={0.85} seg={80} titik={[
      [-0.1, 0.042, 0], [-0.112, 0.04, 0.001], [-0.124, 0.028, 0.004], [-0.13, 0.012, 0.009], [-0.14, 0.0034, 0.016],
      [-0.17, 0.0032, 0.028], [-0.21, 0.0032, 0.03], [-0.25, 0.0032, 0.016], [-0.28, 0.0032, -0.01],
    ]} />
    {/* pengikat kabel & label kabel */}
    <group position={[-0.19, 0.0034, 0.0305]} rotation={[0, 0.15, 0]}>
      <To R={0.0036} t={0.0009} c="#e8e4da" rot={[0, Math.PI / 2, 0]} rr={0.6} seg={16} tipis />
      <K p={[0, 0.004, 0]} s={[0.004, 0.003, 0.0022]} c="#e8e4da" r={0.6} tipis />
    </group>
    <group position={[-0.235, 0.0068, 0.024]} rotation={[0, 0.45, 0]}>
      <K s={[0.014, 0.0006, 0.008]} c="#f2c230" r={0.7} tipis />
      <K p={[0, 0.0004, 0]} s={[0.009, 0.0003, 0.0012]} c="#222" r={0.7} tipis />
    </group>
  </group>
);

const Kerah = () => (
  <group>
    <Bubut titik={PROFIL_KERAH} c={HITAM[2]} rr={0.35} seg={72} />
    {/* gerigi pegangan bayonet */}
    {Array.from({ length: 48 }, (_, i) => (
      <Radial key={i} a={(i / 48) * Math.PI * 2} r={0.0812} y={0.0912}>
        <K s={[0.0018, 0.0075, 0.0018]} c={HITAM[i % 2 ? 1 : 3]} r={0.45} tipis />
      </Radial>
    ))}
    {/* 3 tab kunci bayonet + panah buka */}
    {[0.4, 0.4 + (2 * Math.PI) / 3, 0.4 + (4 * Math.PI) / 3].map((a, i) => (
      <Radial key={'t' + i} a={a} r={0.0815} y={0.0912}>
        <K s={[0.0045, 0.009, 0.012]} c={HITAM[4]} r={0.4} />
        <K p={[0.0024, 0.001, 0]} s={[0.0004, 0.0012, 0.0075]} c="#d7d7d7" r={0.6} tipis />
        <K p={[0.0024, 0.001, 0.0042]} rot={[0.8, 0, 0]} s={[0.0004, 0.0012, 0.003]} c="#d7d7d7" r={0.6} tipis />
      </Radial>
    ))}
    {/* cincin seal karet antara kerah & kubah */}
    <To p={[0, 0.0995, 0]} R={0.0722} t={0.0012} c={KARET[0]} rr={0.95} seg={72} tipis />
  </group>
);

/* ---------- mekanisme dalam kubah (statis) ---------- */
const MekanismeStatis = () => (
  <group>
    {/* pelat dasar dalam */}
    <S p={[0, 0.1, 0]} r={0.071} h={0.002} c="#2a2a2e" rr={0.6} seg={64} />
    {/* rumah motor */}
    <S p={[0, 0.1105, 0]} r={0.026} rb={0.028} h={0.019} c={HITAM[2]} rr={0.4} />
    {Array.from({ length: 12 }, (_, i) => (
      <Radial key={i} a={(i / 12) * Math.PI * 2} r={0.0272} y={0.1105}>
        <K s={[0.002, 0.014, 0.0016]} c={HITAM[4]} r={0.4} tipis />
      </Radial>
    ))}
    {/* roda gigi besar (ring gear) */}
    <S p={[0, 0.1215, 0]} r={0.034} h={0.003} c="#e8e2d4" rr={0.5} seg={48} />
    {Array.from({ length: 40 }, (_, i) => (
      <Radial key={'gg' + i} a={(i / 40) * Math.PI * 2} r={0.0348} y={0.1215}>
        <K s={[0.0022, 0.003, 0.0018]} c="#d8d0bf" r={0.5} tipis />
      </Radial>
    ))}
    {/* motor penggerak kecil + pinion */}
    <S p={[-0.047, 0.112, 0.012]} r={0.0095} h={0.022} c={BAJA[1]} m={0.7} rr={0.35} />
    <S p={[-0.047, 0.124, 0.012]} r={0.0065} h={0.003} c="#e8e2d4" rr={0.5} seg={16} />
    <K p={[-0.047, 0.1035, 0.012]} s={[0.026, 0.003, 0.026]} c="#2f6b3c" r={0.6} />
    {/* kabel motor merah-hitam */}
    <Pipa r={0.0011} c="#c0392b" rr={0.6} seg={32} tipis titik={[[-0.04, 0.103, 0.022], [-0.03, 0.104, 0.035], [-0.012, 0.103, 0.04], [0.0, 0.104, 0.03]]} />
    <Pipa r={0.0011} c="#151515" rr={0.6} seg={32} tipis titik={[[-0.043, 0.103, 0.022], [-0.034, 0.104, 0.038], [-0.014, 0.103, 0.044], [0.003, 0.104, 0.032]]} />
    {/* kontak sikat (slip ring) */}
    <S p={[0, 0.126, 0]} r={0.008} h={0.006} c={KROM[3]} m={0.85} rr={0.3} />
  </group>
);

/* ---------- unit berputar: poros, 2 reflektor, LED ---------- */
const Reflektor = ({ kanan, nyala }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(PROFIL_REFLEKTOR.map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  return (
    <group rotation={[0, kanan ? 0 : Math.PI, 0]}>
      <group position={[0.0055, Y_POROS, 0]} rotation={[0, 0, -Math.PI / 2]}>
        {/* cermin krom parabola (dua sisi) */}
        <mesh geometry={geo} userData={TETAP}>
          <meshStandardMaterial color={KROM[0]} metalness={1} roughness={0.12} side={THREE.DoubleSide}
            emissive={nyala ? '#a0181c' : '#000000'} emissiveIntensity={nyala ? 0.55 : 0} />
        </mesh>
        {/* bibir reflektor */}
        <To p={[0, PROFIL_REFLEKTOR[13][1], 0]} R={0.0405} t={0.0011} c={KROM[1]} m={0.9} rr={0.25} seg={48} tipis />
        {/* modul LED di titik fokus */}
        <S p={[0, 0.0045, 0]} r={0.0045} h={0.008} c={BAJA[1]} m={0.7} rr={0.4} seg={16} />
        {Array.from({ length: 6 }, (_, i) => (
          <Radial key={i} a={(i / 6) * Math.PI * 2} r={0.0048} y={0.004}>
            <K s={[0.002, 0.006, 0.0007]} c={BAJA[0]} r={0.4} m={0.7} tipis />
          </Radial>
        ))}
        <K p={[0, 0.0092, 0]} s={[0.008, 0.0012, 0.008]} c="#f4f1ea" r={0.5} tipis />
        <mesh position={[0, F, 0]} visible={nyala}>
          <sphereGeometry args={[0.0032, 16, 12]} />
          <meshStandardMaterial color="#fff2f2" emissive="#ff3b40" emissiveIntensity={3} />
        </mesh>
        <mesh position={[0, F, 0]} visible={!nyala}>
          <sphereGeometry args={[0.0032, 16, 12]} />
          <meshStandardMaterial color="#e9d6d6" roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

/* sinar kerucut: ujung di reflektor, melebar ke +X */
const Sinar = ({ kuat, malam }) => {
  const lapis = malam
    ? [{ R: 0.07, L: 0.9, op: 0.3 }, { R: 0.13, L: 0.9, op: 0.15 }, { R: 0.2, L: 0.9, op: 0.07 }]
    : [{ R: 0.05, L: 0.42, op: 0.22 }, { R: 0.085, L: 0.42, op: 0.1 }];
  const P = malam ? 1.2 : 1;
  return (
    <group>
      {/* tiap lapis dipecah 4 ruas yang makin pudar supaya ujung sinar lembut */}
      {lapis.map((l, i) => [0, 1, 2, 3].map((k) => {
        const n = 4, ls = l.L / n;
        const r0 = 0.018 + (l.R - 0.018) * (k / n), r1 = 0.018 + (l.R - 0.018) * ((k + 1) / n);
        return (
          <mesh key={i + '_' + k} position={[0.045 + ls * (k + 0.5), Y_POROS, 0]} rotation={[0, 0, Math.PI / 2]} userData={TETAP}>
            <cylinderGeometry args={[r0, r1, ls, 32, 1, true]} />
            <meshBasicMaterial color={SINAR} transparent opacity={l.op * kuat * P * [1, 0.7, 0.4, 0.15][k]} depthWrite={false}
              blending={malam ? THREE.AdditiveBlending : THREE.NormalBlending} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        );
      }))}
      {/* inti sinar terang di dekat kubah */}
      <mesh position={[0.045 + 0.09, Y_POROS, 0]} rotation={[0, 0, Math.PI / 2]} userData={TETAP}>
        <cylinderGeometry args={[0.02, 0.045, 0.18, 32, 1, true]} />
        <meshBasicMaterial color="#ff7478" transparent opacity={0.3 * kuat * P} depthWrite={false}
          blending={malam ? THREE.AdditiveBlending : THREE.NormalBlending} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* titik panas di kubah tempat sinar keluar (ikut berputar) */
const TitikPanas = ({ kuat }) => (
  <group>
    {[0, Math.PI].map((rotY, i) => (
      <group key={i} rotation={[0, rotY, 0]}>
        <mesh position={[0, Y_POROS, 0]} userData={TETAP}>
          <cylinderGeometry args={[KUBAH_R + 0.0012, KUBAH_R + 0.0012, 0.085, 32, 1, true, Math.PI / 2 - 0.55, 1.1]} />
          <meshBasicMaterial color="#ff8a8d" transparent opacity={0.6 * kuat} depthWrite={false}
            blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <mesh position={[0, Y_POROS, 0]} userData={TETAP}>
          <cylinderGeometry args={[KUBAH_R + 0.0014, KUBAH_R + 0.0014, 0.04, 24, 1, true, Math.PI / 2 - 0.25, 0.5]} />
          <meshBasicMaterial color="#ffe3e3" transparent opacity={0.55 * kuat} depthWrite={false}
            blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    ))}
  </group>
);

const UnitPutar = ({ sudut, nyala, kuat, malam }) => (
  <group rotation={[0, sudut, 0]}>
    {/* poros & dudukan */}
    <S p={[0, 0.17, 0]} r={0.0038} h={0.088} c={KROM[1]} m={0.9} rr={0.25} seg={16} />
    <S p={[0, 0.131, 0]} r={0.012} h={0.004} c={HITAM[4]} rr={0.4} seg={24} />
    <K p={[0, Y_POROS, 0]} s={[0.009, 0.075, 0.03]} c={HITAM[3]} r={0.5} />
    <K p={[0, Y_POROS, 0.016]} s={[0.012, 0.07, 0.002]} c={BAJA[1]} r={0.4} m={0.7} tipis />
    <K p={[0, Y_POROS, -0.016]} s={[0.012, 0.07, 0.002]} c={BAJA[1]} r={0.4} m={0.7} tipis />
    {[-0.025, 0.025].map((dy) => [-1, 1].map((sz) => (
      <B key={dy + '_' + sz} p={[0, Y_POROS + dy, sz * 0.0172]} r={0.0013} c={BAJA[2]} m={0.85} rr={0.3} seg={10} tipis />
    )))}
    {/* tutup poros atas */}
    <S p={[0, 0.2155, 0]} r={0.006} h={0.004} c={HITAM[4]} rr={0.4} seg={20} />
    <Reflektor kanan nyala={nyala} />
    <Reflektor kanan={false} nyala={nyala} />
    {nyala ? (
      <>
        <Sinar kuat={kuat} malam={malam} />
        <group rotation={[0, Math.PI, 0]}><Sinar kuat={kuat} malam={malam} /></group>
        <TitikPanas kuat={kuat} />
        {/* cahaya menyapu sekitar */}
        <pointLight position={[0.35, Y_POROS, 0]} color={MERAH} intensity={(malam ? 2.6 : 0.5) * kuat} distance={malam ? 4 : 1.2} decay={1.8} />
        <pointLight position={[-0.35, Y_POROS, 0]} color={MERAH} intensity={(malam ? 2.6 : 0.5) * kuat} distance={malam ? 4 : 1.2} decay={1.8} />
      </>
    ) : null}
  </group>
);

/* ---------- kubah transparan ---------- */
const Kubah = ({ nyala, denyut }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(PROFIL_KUBAH.map(([x, y]) => new THREE.Vector2(x, y)), 72), []);
  const geoDalam = useMemo(() => new THREE.LatheGeometry(PROFIL_KUBAH.map(([x, y]) => new THREE.Vector2(Math.max(0, x - 0.0025), y - 0.0015)), 72), []);
  const usuk = 44;
  return (
    <group>
      {/* cangkang luar */}
      <mesh geometry={geo} userData={TETAP} renderOrder={2}>
        <meshStandardMaterial color={MERAH} transparent opacity={0.66} roughness={0.12} metalness={0.05}
          emissive="#b8242a" emissiveIntensity={nyala ? 0.2 + 0.4 * denyut : 0.05} depthWrite={false} side={THREE.FrontSide} />
      </mesh>
      {/* dinding dalam (lebih gelap, memberi tebal kaca) */}
      <mesh geometry={geoDalam} userData={TETAP} renderOrder={1}>
        <meshStandardMaterial color="#a8262b" transparent opacity={0.28} roughness={0.2}
          emissive={MERAH} emissiveIntensity={nyala ? 0.15 + 0.2 * denyut : 0} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      {/* usuk fresnel vertikal */}
      {Array.from({ length: usuk }, (_, i) => (
        <Radial key={i} a={(i / usuk) * Math.PI * 2} r={KUBAH_R + 0.0006} y={0.158}>
          <mesh userData={TETAP} renderOrder={3}>
            <boxGeometry args={[0.0016, 0.092, 0.0026]} />
            <meshStandardMaterial color={i % 2 ? '#f06a6e' : '#c93a3f'} transparent opacity={0.45} roughness={0.1}
              emissive={MERAH} emissiveIntensity={nyala ? 0.2 + 0.3 * denyut : 0} depthWrite={false} />
          </mesh>
        </Radial>
      ))}
      {/* sabuk fresnel horizontal atas & bawah */}
      {[0.108, 0.207, 0.232].map((y, i) => (
        <mesh key={'h' + i} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={TETAP} renderOrder={3}>
          <torusGeometry args={[[KUBAH_R + 0.0004, KUBAH_R - 0.0004, 0.0698][i], 0.0013, 8, 72]} />
          <meshStandardMaterial color="#d43c41" transparent opacity={0.55} roughness={0.1}
            emissive={MERAH} emissiveIntensity={nyala ? 0.3 * denyut : 0} depthWrite={false} />
        </mesh>
      ))}
      {/* puncak: tonjolan cetak + garis belahan cetakan */}
      <mesh position={[0, 0.2995, 0]} scale={[1, 0.35, 1]} userData={TETAP} renderOrder={3}>
        <sphereGeometry args={[0.009, 20, 12]} />
        <meshStandardMaterial color="#c4343a" transparent opacity={0.7} roughness={0.15} depthWrite={false} />
      </mesh>
      {[Math.PI / 2, -Math.PI / 2].map((a, i) => (
        <mesh key={'pl' + i} position={[0, 0.158, 0]} rotation={[0, a, 0]} userData={TETAP} renderOrder={3}>
          <cylinderGeometry args={[KUBAH_R + 0.0008, KUBAH_R + 0.0008, 0.094, 4, 1, true, -0.004, 0.008]} />
          <meshBasicMaterial color="#8f1f24" transparent opacity={0.5} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* kilau pantulan studio (garis putih tipis) */}
      <mesh position={[0, 0.17, 0]} userData={TETAP} renderOrder={4}>
        <cylinderGeometry args={[KUBAH_R + 0.0018, KUBAH_R + 0.0018, 0.1, 24, 1, true, 0.55, 0.12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.262, 0]} rotation={[0.55, 0.0, -0.2]} scale={[1, 0.4, 1]} userData={TETAP} renderOrder={4}>
        <sphereGeometry args={[0.012, 16, 10]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      {/* tetesan / bintik air & debu di kubah */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = acak(i + 900) * Math.PI * 2, y = 0.115 + acak(i + 910) * 0.1;
        return (
          <Radial key={'t' + i} a={a} r={KUBAH_R + 0.0012} y={y}>
            <mesh scale={[0.4, 1, 1]} userData={TETAP} renderOrder={4}>
              <sphereGeometry args={[0.0012 + acak(i + 920) * 0.0012, 10, 8]} />
              <meshStandardMaterial color="#ffd6d8" transparent opacity={0.55} roughness={0.05} depthWrite={false} />
            </mesh>
          </Radial>
        );
      })}
    </group>
  );
};

/* ===================================================================== */
export default function LampuSirene(props) {
  const { frame = 0, fps = 30, malam } = props;
  const nyala = props.nyala !== false;
  const periode = props.periode || 1.5;
  const t = frame / (fps || 30);
  const sudut = nyala ? (t / periode) * Math.PI * 2 : 0.6;
  // denyut terang kubah: tiap reflektor lewat (2x per putaran), ditambah getar halus
  const denyut = 0.5 + 0.5 * Math.cos(sudut * 2);
  const kuat = 0.85 + 0.15 * Math.sin(frame * 0.7);
  return (
    <group>
      <Flange />
      <Badan />
      <PlatNama />
      <StikerPeringatan />
      <Gland />
      <Kerah />
      <MekanismeStatis />
      <UnitPutar sudut={sudut} nyala={nyala} kuat={kuat} malam={malam} />
      <Kubah nyala={nyala} denyut={denyut} />
      {/* pendar merah lembut di tengah kubah */}
      {nyala ? <pointLight position={[0, 0.2, 0]} color={MERAH} intensity={(malam ? 1.2 : 0.25) * (0.6 + 0.4 * denyut)} distance={0.6} decay={2} /> : null}
    </group>
  );
}
