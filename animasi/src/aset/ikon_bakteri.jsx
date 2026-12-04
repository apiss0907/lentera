import React from 'react';
import * as THREE from 'three';

/*
 * Ikon "bakteri berkembang biak": koloni bakteri batang (basil, seperti E. coli) di atas cawan petri berisi agar.
 *
 * Acuan benda nyata (diperbesar sebagai ikon):
 *  - basil = sel berbentuk kapsul/batang dengan ujung membulat, panjang ±2-3x lebarnya; dinding sel berlapis
 *    (garis sambungan di pangkal ujung), permukaan berbintik protein (porin), rambut pendek (pili/fimbria) dan
 *    beberapa flagela panjang bergelombang di salah satu ujung. Membelah diri (pembelahan biner): sel memanjang,
 *    terbentuk alur sekat (septum) di tengah, lalu sel anak bergeser ke samping. Koloni tumbuh berbaris rapi.
 *  - cawan petri kaca Ø ±90 mm (di sini ±1,5 m sebagai ikon): dasar + dinding tipis, bibir membulat, berdiri di atas
 *    tutupnya yang dibalik (kebiasaan di lab), media agar kuning-amber dengan meniskus di tepi, bekas goresan ose,
 *    gelembung kecil, koloni titik di tepi, selotip label tulisan spidol (merek fiktif "LENTERA LAB").
 *  - ose (inoculation loop) dengan gagang plastik biru tergeletak di samping cawan.
 * Bakteri bergaris merah #E5484D digambar rapi & kering (tidak berlendir): tubuh merah, garis-garis krem melingkar.
 * Gerak (dari props.frame/durasi): jumlah bakteri bertambah pelan-pelan lewat pembelahan (sekat menjepit, sel anak
 * keluar & bergeser ke tempatnya), flagela berombak, tubuh bergoyang pelan, koloni titik di tepi agar ikut bertambah.
 * props.warna (opsional) mengganti merah utama. Alas y = 0, pusat x = z = 0.
 */
export const meta = {
  nama: 'ikon_bakteri',
  jenis: 'properti',
  keterangan: 'koloni bakteri batang bergaris merah #E5484D di cawan petri berisi agar, jumlahnya bertambah pelan-pelan lewat pembelahan, flagela berombak',
  ukuran: 1.6,
};

/* ---------- utilitas deterministik ---------- */
const acak = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const rentang = (n) => Array.from({ length: n }, (_, i) => i);
const jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const halus = (p) => p * p * (3 - 2 * p);
const lewatSedikit = (p) => { const c = 1.6; const q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };

/* ---------- warna ---------- */
const MERAH0 = '#E5484D';
const NAMA_WARNA = { merah: '#E5484D', red: '#E5484D', hijau: '#1F9E78', biru: '#1f6fd1', ungu: '#8e44ad', kuning: '#f2b400', oranye: '#f07a2a' };
const rapikan = (w) => (w ? NAMA_WARNA[String(w).toLowerCase()] || w : null);
const geser = (hex, k) => {
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, jepit(hsl.s * (k < 0 ? 1 : 0.9)), jepit(hsl.l + k));
  return '#' + c.getHexString();
};
const KREM = ['#FBE9DF', '#F7DCCF', '#FFF2EA', '#F3D3C4'];
const AGAR = ['#E9C46A', '#E2B85A', '#EDCD7F', '#D9AE52', '#F0D58E'];
const KACA = ['#dcecf2', '#cfe3ea', '#e8f4f7'];
const TINTA = '#23324a';

/* ---------- material ---------- */
const M = ({ c, r = 0.6, m = 0, e, ei = 1, op, ds }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0}
    transparent={op != null} opacity={op ?? 1} side={ds ? THREE.DoubleSide : THREE.FrontSide} depthWrite={op == null || op > 0.6} />
);

/* ---------- ukuran (meter) ---------- */
const LID_R = 0.765;      // tutup dibalik (alas)
const LID_H = 0.045;
const DISH_R = 0.73;      // cawan
const DISH_Y0 = 0.007;    // dasar cawan bertumpu di pelat tutup
const DISH_H = 0.105;
const AGAR_TOP = 0.07;
const BL = 0.34;          // panjang bagian lurus bakteri
const BR = 0.075;         // jari-jari bakteri

/* ---------- tata letak koloni (deterministik) ----------
 * Lapis 0: dua kolom sel berjajar di atas agar. Lapis 1: sel menumpang di alur antara dua baris.
 * Lapis 2: satu sel di puncak tumpukan. Sel di sisi +X diputar 180° supaya flagela mengarah keluar.
 */
const NAIK = Math.sqrt((2 * BR) ** 2 - 0.095 ** 2); // tinggi pusat sel yang menumpang di alur
const SLOT = (() => {
  const c = [];
  for (let j = -2; j <= 2; j++) {
    for (let k = 0; k < 2; k++) {
      const x = (k - 0.5) * 0.54 + (acak(j * 31 + k * 7) - 0.5) * 0.02;
      const z = j * 0.19 + (acak(j * 13 + k * 17 + 5) - 0.5) * 0.01;
      c.push({ x, y: 0, z, lapis: 0, d: Math.hypot(x, z), rot: (acak(j * 5 + k * 11 + 2) - 0.5) * 0.14 + (x > 0 ? Math.PI : 0), seed: j * 10 + k + 40 });
    }
  }
  for (let j = -2; j < 2; j++) {
    const z = (j + 0.5) * 0.19;
    c.push({ x: (acak(j + 90) - 0.5) * 0.03, y: NAIK, z, lapis: 1, d: 1 + Math.abs(z), rot: (acak(j * 7 + 91) - 0.5) * 0.06 + (j % 2 ? Math.PI : 0), seed: j * 10 + 77 });
  }
  c.push({ x: 0.01, y: NAIK * 2, z: 0, lapis: 2, d: 3, rot: 0.03, seed: 123 });
  c.sort((a, b) => a.d - b.d);
  // induk = slot terdekat yang sudah ada lebih dulu
  c.forEach((s, i) => {
    if (i === 0) { s.induk = -1; return; }
    let best = 0; let bd = 1e9;
    for (let t = 0; t < i; t++) { const dd = Math.hypot(c[t].x - s.x, c[t].y - s.y, c[t].z - s.z); if (dd < bd) { bd = dd; best = t; } }
    s.induk = best;
  });
  return c;
})();
const AWAL = 3;          // jumlah bakteri di awal
const LAMA_BELAH = 22;   // frame per pembelahan

/* ---------- flagela bergelombang (heliks) ---------- */
const Flagela = ({ x0, y0, z0, arah, pjg, fase, frame, warna }) => {
  const kurva = React.useMemo(() => {
    const titik = rentang(26).map((i) => {
      const t = i / 25;
      const a = 0.003 + 0.009 * t;           // amplitudo membesar ke ujung
      const w = t * 11 - frame * 0.32 + fase;
      return new THREE.Vector3(
        x0 + arah * t * pjg,
        y0 + Math.sin(w) * a + t * 0.012,
        z0 + Math.cos(w) * a + Math.sin(fase) * t * 0.04,
      );
    });
    return new THREE.CatmullRomCurve3(titik);
  }, [x0, y0, z0, arah, pjg, fase, frame]);
  return (
    <mesh>
      <tubeGeometry args={[kurva, 40, 0.004, 6, false]} />
      <M c={warna} r={0.5} />
    </mesh>
  );
};

/* ---------- satu bakteri batang ---------- */
const Bakteri = ({ seed, frame, merah, jepitan = 0, bayangan = true }) => {
  const gelap = geser(merah, -0.14);
  const terang = geser(merah, 0.08);
  const tua = geser(merah, -0.24);
  const regang = 1 + 0.22 * jepitan;               // sel memanjang saat membelah
  const nGaris = 5;
  const totalL = BL;
  const garis = rentang(nGaris).map((k) => -totalL / 2 + (totalL * (k + 0.5)) / nGaris);
  // bintik porin di sisi atas
  const porin = rentang(22).map((i) => {
    const th = (acak(seed * 7 + i) - 0.5) * Math.PI * 1.2;     // dari puncak (+Y)
    const x = (acak(seed * 3 + i * 5 + 1) - 0.5) * (totalL + BR * 0.6);
    return { x, th, s: 0.004 + acak(seed + i * 9) * 0.004, c: i % 3 === 0 ? terang : gelap };
  });
  // pili / fimbria pendek
  const pili = rentang(14).map((i) => {
    const th = (acak(seed * 11 + i * 3) - 0.5) * Math.PI * 1.3;
    const x = (acak(seed * 13 + i * 7 + 2) - 0.5) * totalL;
    return { x, th, l: 0.018 + acak(seed * 17 + i) * 0.02 };
  });
  const nFlag = 2;
  return (
    <group>
      {/* bayangan kontak di agar */}
      {bayangan ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -BR + 0.001, 0]} scale={[(totalL / 2 + BR) * regang * 1.05, BR * 1.15, 1]}>
          <circleGeometry args={[1, 32]} />
          <M c="#8a6a2a" op={0.35} />
        </mesh>
      ) : null}

      <group scale={[regang, 1, 1]}>
        {/* bentuk utama: kapsul */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[BR, totalL, 12, 36]} />
          <M c={merah} r={0.55} />
        </mesh>
        {/* ujung (kutub) sedikit lebih tua */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * totalL / 2, 0, 0]} rotation={[0, 0, -s * Math.PI / 2]}>
            <sphereGeometry args={[BR * 1.006, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.32]} />
            <M c={s > 0 ? gelap : tua} r={0.55} />
          </mesh>
        ))}
        {/* garis melingkar krem (pita) */}
        {garis.map((x, k) => (
          <mesh key={k} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[BR * 1.012, BR * 1.012, 0.016, 36, 1, true]} />
            <M c={KREM[(k + seed) % KREM.length]} r={0.6} ds />
          </mesh>
        ))}
        {/* tepi pita: garis tipis merah tua */}
        {garis.flatMap((x, k) => [-1, 1].map((s) => (
          <mesh key={`${k}${s}`} position={[x + s * 0.0085, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[BR * 1.012, 0.0016, 6, 36]} />
            <M c={tua} r={0.6} />
          </mesh>
        )))}
        {/* sambungan dinding sel di pangkal kedua ujung */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * totalL / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[BR * 1.008, 0.0028, 8, 40]} />
            <M c={tua} r={0.5} />
          </mesh>
        ))}
        {/* garis kilau memanjang di punggung */}
        <mesh position={[0, BR * 0.93, BR * 0.32]} rotation={[0.33, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.006, totalL * 0.75, 4, 8]} />
          <M c={terang} r={0.35} />
        </mesh>
        {/* bintik porin */}
        {porin.map((p, i) => (
          <mesh key={i} position={[p.x, Math.cos(p.th) * BR * 1.01, Math.sin(p.th) * BR * 1.01]}>
            <sphereGeometry args={[p.s, 10, 8]} />
            <M c={p.c} r={0.6} />
          </mesh>
        ))}
        {/* pili */}
        {pili.map((p, i) => (
          <mesh key={i} position={[p.x, Math.cos(p.th) * (BR + p.l / 2), Math.sin(p.th) * (BR + p.l / 2)]} rotation={[p.th, 0, 0]}>
            <cylinderGeometry args={[0.0014, 0.002, p.l, 5]} />
            <M c={KREM[i % 4]} r={0.7} />
          </mesh>
        ))}
        {/* septum (alur sekat) saat membelah */}
        {jepitan > 0.02 ? (
          <group>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[BR * (1.0 - 0.12 * jepitan), 0.004 + 0.012 * jepitan, 10, 40]} />
              <M c={tua} r={0.5} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[BR * 1.01, 0.002, 6, 36]} />
                <M c={KREM[0]} r={0.6} />
              </mesh>
            ))}
          </group>
        ) : null}
      </group>

      {/* flagela dari ujung belakang (-X) */}
      {rentang(nFlag).map((i) => {
        const sud = (i / nFlag) * Math.PI * 2 + seed;
        return (
          <Flagela key={i} x0={-(totalL / 2) * regang - BR * 0.85} y0={0.012 + Math.cos(sud) * 0.012} z0={Math.sin(sud) * 0.02}
            arah={-1} pjg={0.085 + acak(seed * 3 + i) * 0.04} fase={seed * 1.7 + i * 2.1} frame={frame} warna={tua} />
        );
      })}
      {/* kait pangkal flagela */}
      {rentang(nFlag).map((i) => {
        const sud = (i / nFlag) * Math.PI * 2 + seed;
        return (
          <mesh key={i} position={[-(totalL / 2) * regang - BR * 0.86, 0.012 + Math.cos(sud) * 0.012, Math.sin(sud) * 0.02]}>
            <sphereGeometry args={[0.006, 10, 8]} />
            <M c={tua} r={0.5} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- cawan petri ---------- */
const CawanPetri = ({ frame, merah, progres }) => {
  const sudutLabel = rentang(9).map((i) => -0.55 + i * 0.12);
  return (
    <group>
      {/* === tutup dibalik sebagai alas === */}
      <mesh position={[0, 0.0035, 0]}>
        <cylinderGeometry args={[LID_R, LID_R, 0.007, 64]} />
        <M c={KACA[0]} r={0.08} op={0.55} />
      </mesh>
      <mesh position={[0, LID_H / 2, 0]}>
        <cylinderGeometry args={[LID_R, LID_R, LID_H, 72, 1, true]} />
        <M c={KACA[1]} r={0.08} op={0.35} ds />
      </mesh>
      <mesh position={[0, LID_H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[LID_R, 0.004, 8, 96]} />
        <M c={KACA[2]} r={0.06} op={0.75} />
      </mesh>
      {/* cincin tumpu (ventilasi) di pelat tutup */}
      {rentang(3).map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.745, 0.009, Math.sin(a) * 0.745]}>
            <boxGeometry args={[0.02, 0.004, 0.02]} />
            <M c={KACA[1]} r={0.1} op={0.7} />
          </mesh>
        );
      })}

      {/* === cawan === */}
      <mesh position={[0, DISH_Y0 + 0.004, 0]}>
        <cylinderGeometry args={[DISH_R, DISH_R, 0.008, 64]} />
        <M c={KACA[0]} r={0.08} op={0.6} />
      </mesh>
      <mesh position={[0, DISH_Y0 + DISH_H / 2, 0]}>
        <cylinderGeometry args={[DISH_R, DISH_R, DISH_H, 72, 1, true]} />
        <M c={KACA[2]} r={0.06} op={0.28} ds />
      </mesh>
      <mesh position={[0, DISH_Y0 + DISH_H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[DISH_R, 0.0045, 8, 96]} />
        <M c="#f4fbfd" r={0.05} op={0.85} />
      </mesh>
      {/* pantulan kaca vertikal */}
      {[0.9, 1.05, 2.4].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * (DISH_R + 0.002), DISH_Y0 + DISH_H * 0.55, Math.sin(a) * (DISH_R + 0.002)]} rotation={[0, -a + Math.PI / 2, 0]}>
          <boxGeometry args={[0.012 + i * 0.006, DISH_H * 0.7, 0.002]} />
          <M c="#ffffff" r={0.05} op={0.6} />
        </mesh>
      ))}

      {/* === media agar === */}
      <mesh position={[0, (DISH_Y0 + 0.008 + AGAR_TOP) / 2, 0]}>
        <cylinderGeometry args={[DISH_R - 0.004, DISH_R - 0.004, AGAR_TOP - DISH_Y0 - 0.008, 72]} />
        <M c={AGAR[0]} r={0.45} />
      </mesh>
      {/* cincin nada agar (variasi warna konsentris) */}
      {[0.66, 0.55, 0.3].map((rr, i) => (
        <mesh key={i} position={[0, AGAR_TOP + 0.0006 + i * 0.0003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[rr - 0.04, rr, 72]} />
          <M c={AGAR[i + 1]} r={0.45} />
        </mesh>
      ))}
      {/* meniskus di tepi */}
      <mesh position={[0, AGAR_TOP + 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[DISH_R - 0.01, 0.01, 8, 96]} />
        <M c={AGAR[4]} r={0.4} />
      </mesh>
      {/* bekas goresan ose (zig-zag) di tepi agar */}
      {rentang(16).map((i) => {
        const a = 2.6 + i * 0.09;
        const rr = 0.625 + (i % 2 ? 0.035 : -0.0);
        return (
          <mesh key={i} position={[Math.cos(a) * rr, AGAR_TOP + 0.0015, Math.sin(a) * rr]} rotation={[0, -a + (i % 2 ? 0.7 : -0.7), 0]}>
            <boxGeometry args={[0.006, 0.0015, 0.06]} />
            <M c={AGAR[3]} r={0.5} />
          </mesh>
        );
      })}
      {/* gelembung kecil di agar */}
      {rentang(14).map((i) => {
        const a = acak(i * 3 + 400) * Math.PI * 2;
        const rr = 0.6 + acak(i * 5 + 401) * 0.09;
        return (
          <mesh key={i} position={[Math.cos(a) * rr, AGAR_TOP, Math.sin(a) * rr]}>
            <sphereGeometry args={[0.004 + acak(i + 402) * 0.004, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <M c="#fff6dc" r={0.15} />
          </mesh>
        );
      })}
      {/* koloni titik di tepi agar, ikut bertambah */}
      {rentang(40).map((i) => {
        const muncul = acak(i * 7 + 500) * 0.9;
        const s = halus(jepit((progres - muncul) / 0.12));
        if (s <= 0.01) return null;
        const a = acak(i * 11 + 501) * Math.PI * 2;
        const rr = 0.63 + acak(i * 13 + 502) * 0.06;
        const ukuran = (0.007 + acak(i + 503) * 0.008) * s;
        return (
          <group key={i} position={[Math.cos(a) * rr, AGAR_TOP, Math.sin(a) * rr]}>
            <mesh scale={[1, 0.55, 1]}>
              <sphereGeometry args={[ukuran, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <M c={i % 3 ? merah : geser(merah, 0.1)} r={0.5} />
            </mesh>
            <mesh position={[0, 0.0003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[ukuran, ukuran * 1.35, 16]} />
              <M c={geser(merah, 0.25)} r={0.6} />
            </mesh>
          </group>
        );
      })}

      {/* === selotip label (merek fiktif) di dinding luar === */}
      {sudutLabel.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * (DISH_R + 0.003), 0.08, Math.sin(a) * (DISH_R + 0.003)]} rotation={[0, -a + Math.PI / 2, 0]}>
          <boxGeometry args={[0.089, 0.042, 0.002]} />
          <M c={i % 2 ? '#f6f1e2' : '#f2ecd9'} r={0.9} />
        </mesh>
      ))}
      {/* tulisan spidol: dua baris coretan */}
      {rentang(26).map((i) => {
        const baris = i < 14 ? 0 : 1;
        const k = baris ? i - 14 : i;
        const a = -0.5 + k * (baris ? 0.07 : 0.062) + acak(i + 600) * 0.01;
        const tinggi = 0.008 + acak(i + 601) * 0.007;
        if (acak(i + 602) < 0.15) return null; // spasi
        return (
          <mesh key={i} position={[Math.cos(a) * (DISH_R + 0.0045), 0.09 - baris * 0.019, Math.sin(a) * (DISH_R + 0.0045)]}
            rotation={[0, -a + Math.PI / 2, (acak(i + 603) - 0.5) * 0.5]}>
            <boxGeometry args={[0.016 + acak(i + 604) * 0.018, tinggi * 0.35, 0.0015]} />
            <M c={baris ? '#b3262c' : TINTA} r={0.8} />
          </mesh>
        );
      })}
      {/* garis bawah tanggal */}
      <mesh position={[Math.cos(-0.1) * (DISH_R + 0.0045), 0.064, Math.sin(-0.1) * (DISH_R + 0.0045)]} rotation={[0, 0.1 + Math.PI / 2, 0]}>
        <boxGeometry args={[0.5, 0.002, 0.0015]} />
        <M c={TINTA} r={0.8} />
      </mesh>
      {/* tanda spidol titik di tutup */}
      {rentang(4).map((i) => {
        const a = 3.6 + i * 0.05;
        return (
          <mesh key={i} position={[Math.cos(a) * (LID_R + 0.003), 0.024, Math.sin(a) * (LID_R + 0.003)]} rotation={[0, -a + Math.PI / 2, 0]}>
            <boxGeometry args={[0.02, 0.006, 0.0015]} />
            <M c="#1f5fa8" r={0.8} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- ose (inoculation loop) di samping ---------- */
const Ose = () => (
  <group position={[0.15, 0, 0.98]} rotation={[0, 0.35, 0]}>
    {/* gagang plastik biru beralur */}
    <mesh position={[-0.12, 0.014, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.013, 0.014, 0.24, 20]} />
      <M c="#2d6fbf" r={0.5} />
    </mesh>
    {rentang(8).map((i) => (
      <mesh key={i} position={[-0.2 + i * 0.018, 0.014, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0145, 0.0145, 0.005, 20]} />
        <M c={i % 2 ? '#245ea6' : '#3a7cc9'} r={0.55} />
      </mesh>
    ))}
    <mesh position={[-0.245, 0.014, 0]} rotation={[0, 0, Math.PI / 2]}>
      <sphereGeometry args={[0.013, 16, 10]} />
      <M c="#245ea6" r={0.5} />
    </mesh>
    {/* ferrule logam */}
    <mesh position={[0.025, 0.014, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.008, 0.012, 0.05, 16]} />
      <M c="#b9c0c6" r={0.3} m={0.8} />
    </mesh>
    {/* kawat nikrom */}
    <mesh position={[0.135, 0.014, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.0022, 0.0022, 0.17, 8]} />
      <M c="#8d8f93" r={0.35} m={0.85} />
    </mesh>
    {/* lingkaran ujung ose */}
    <mesh position={[0.235, 0.014, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.016, 0.0024, 8, 28]} />
      <M c="#a35a3a" r={0.35} m={0.7} />
    </mesh>
    {/* bayangan */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} scale={[0.26, 0.018, 1]}>
      <circleGeometry args={[1, 24]} />
      <M c="#5c5040" op={0.25} />
    </mesh>
  </group>
);

/* ---------- komponen utama ---------- */
export default function IkonBakteri(props) {
  const frame = props.frame || 0;
  const durasi = Math.max(30, props.durasi || 150);
  const merah = rapikan(props.warna) || MERAH0;
  const N = SLOT.length;

  // jadwal munculnya tiap sel (pembelahan bertahap sepanjang durasi)
  const mulai = 3;
  const rentangWaktu = Math.max(LAMA_BELAH, durasi * 0.82 - LAMA_BELAH);
  const tMuncul = SLOT.map((_, i) => (i < AWAL ? -999 : mulai + ((i - AWAL) / Math.max(1, N - AWAL - 1)) * rentangWaktu));
  const progres = jepit(frame / durasi);

  // status tiap sel
  const status = SLOT.map((s, i) => {
    const u = jepit((frame - tMuncul[i]) / LAMA_BELAH);
    return { u, ada: frame >= tMuncul[i] };
  });
  // jepitan induk
  const jepitInduk = SLOT.map(() => 0);
  SLOT.forEach((s, i) => {
    if (i >= AWAL && status[i].ada && status[i].u < 1 && s.induk >= 0) {
      jepitInduk[s.induk] = Math.max(jepitInduk[s.induk], Math.sin(Math.PI * Math.min(1, status[i].u * 1.4)));
    }
  });

  return (
    <group>
      <CawanPetri frame={frame} merah={merah} progres={progres} />
      <Ose />

      {/* === koloni bakteri di atas agar === */}
      <group position={[0, AGAR_TOP + BR + 0.002, 0]}>
        {SLOT.map((s, i) => {
          if (!status[i].ada) return null;
          const u = status[i].u;
          let x = s.x; let y = s.y; let z = s.z; let sk = 1;
          if (i >= AWAL && u < 1) {
            const p = SLOT[s.induk];
            const e = halus(u);
            x = p.x + (s.x - p.x) * e;
            y = p.y + (s.y - p.y) * e;
            z = p.z + (s.z - p.z) * e;
            sk = 0.35 + 0.65 * lewatSedikit(u);
          }
          const goyang = Math.sin(frame / 19 + s.seed * 1.3) * 0.035;
          return (
            <group key={i} position={[x, y + (sk - 1) * BR, z]} rotation={[0, s.rot + goyang * (s.lapis ? 0.4 : 1), 0]} scale={sk}>
              <Bakteri seed={Math.abs(s.seed) + 1} frame={frame} merah={merah} jepitan={jepitInduk[i]} bayangan={s.lapis === 0} />
            </group>
          );
        })}
      </group>
    </group>
  );
}
