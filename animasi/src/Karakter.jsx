import React from 'react';

/*
 * Karakter proporsi realistis (gaya kartun 3D), tinggi ±1,75.
 * Sendi: bahu + siku, pinggul + lutut, leher.
 * cfg (dari storyboard "karakter"):
 *   baju_jenis: kaos | kemeja | jaket | hoodie | seragam   (default kaos)
 *   baju, celana, kulit, rambut, sepatu, dalam (kaos dalam jaket), dasi, topi (warna), kacamata (true)
 */

const halus = (p) => p * p * (3 - 2 * p);
const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const BERGERAK = ['jalan', 'lari'];

/** Posisi x/z karakter pada frame tertentu (dipakai juga oleh kamera). */
export function posisiKarakter(d, frame, durasi) {
  const x0 = d.x ?? 0;
  const z = d.z ?? 0;
  if (BERGERAK.includes(d.aksi) && d.ke_x != null) {
    const lama = d.aksi === 'lari' ? 0.7 : 0.95;
    const p = halus(klem(frame / Math.max(1, durasi * lama), 0, 1));
    return { x: x0 + (d.ke_x - x0) * p, z, bergerak: p > 0 && p < 1 };
  }
  return { x: x0, z, bergerak: BERGERAK.includes(d.aksi) && d.ke_x == null };
}

const Mat = ({ c, e }) => <meshLambertMaterial color={c} emissive={e || '#000000'} />;

const gelap = (hex, f = 0.75) => {
  const n = parseInt(String(hex).replace('#', ''), 16);
  if (Number.isNaN(n)) return hex;
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

// ---------- wajah ----------
const Wajah = ({ ekspresi, bicara, t, kulit, stick }) => {
  const kedip = (t % 3.4) < 0.11 ? 0.15 : 1;
  const besar = ekspresi === 'kaget' ? 1.3 : 1;
  const buka = bicara ? 0.3 + 0.7 * Math.abs(Math.sin(t * 13)) : 0;
  const hitam = '#3a1d1d';
  let mulut;
  if (ekspresi === 'kaget') {
    mulut = (
      <mesh position={[0, 1.565, 0.118]} scale={[1, 1.25 + buka * 0.3, 0.5]} userData={{ tetapWarna: true }}>
        <sphereGeometry args={[0.022, 12, 10]} /><Mat c={hitam} />
      </mesh>
    );
  } else if (ekspresi === 'senang' && !bicara) {
    mulut = (
      <mesh position={[0, 1.572, 0.116]} rotation={[0, 0, Math.PI]} userData={{ tetapWarna: true }}>
        <torusGeometry args={[0.03, 0.007, 6, 14, Math.PI]} /><Mat c={hitam} />
      </mesh>
    );
  } else if ((ekspresi === 'sedih' || ekspresi === 'marah') && !bicara) {
    mulut = (
      <mesh position={[0, 1.552, 0.116]} userData={{ tetapWarna: true }}>
        <torusGeometry args={[0.026, 0.007, 6, 14, Math.PI]} /><Mat c={hitam} />
      </mesh>
    );
  } else {
    mulut = (
      <mesh position={[0, 1.563, 0.119]} scale={[1, 0.3 + buka * 1.8, 1]} userData={{ tetapWarna: true }}>
        <boxGeometry args={[0.05, 0.012, 0.01]} /><Mat c={hitam} />
      </mesh>
    );
  }
  const alis = ekspresi === 'sedih' ? 0.35 : ekspresi === 'marah' ? -0.4 : ekspresi === 'kaget' ? 0 : 0.05;
  const alisY = ekspresi === 'kaget' ? 1.692 : 1.682;
  return (
    <group>
      {[-0.045, 0.045].map((x) => (
        <group key={x} position={[x, 1.642, 0.108]} scale={[besar, besar * kedip, besar]}>
          {stick ? null : <mesh scale={[1, 0.85, 0.6]}><sphereGeometry args={[0.024, 14, 10]} /><Mat c="#ffffff" /></mesh>}
          <mesh position={[0, -0.001, 0.012]} userData={{ tetapWarna: true }}><sphereGeometry args={[0.013, 10, 8]} /><Mat c="#1a1410" /></mesh>
        </group>
      ))}
      {[-0.047, 0.047].map((x) => (
        <mesh key={'a' + x} position={[x, alisY, 0.114]} rotation={[0, 0, (x < 0 ? -1 : 1) * alis]} userData={{ tetapWarna: true }}>
          <boxGeometry args={[0.042, 0.009, 0.008]} /><Mat c="#2a1d14" />
        </mesh>
      ))}
      {stick ? null : <mesh position={[0, 1.605, 0.127]} scale={[0.8, 1, 1]}><sphereGeometry args={[0.016, 10, 8]} /><Mat c={gelap(kulit, 0.9)} /></mesh>}
      {(stick ? [] : [-1, 1]).map((s) => (
        <mesh key={'t' + s} position={[s * 0.118, 1.62, 0]} scale={[0.5, 1, 0.8]}>
          <sphereGeometry args={[0.03, 10, 8]} /><Mat c={kulit} />
        </mesh>
      ))}
      {mulut}
    </group>
  );
};

// ---------- anggota badan ----------
const HITAM = '#1a1a1a';
const Garis = ({ y, panjang, r = 0.022 }) => (
  <mesh position={[0, y, 0]} userData={{ tetapWarna: true }}>
    <cylinderGeometry args={[r, r, panjang, 8]} /><Mat c={HITAM} />
  </mesh>
);

const Lengan = ({ sisi, bahu, siku, baju, kulit, lenganPanjang, ujung, stick }) => stick ? (
  <group position={[sisi * 0.04, 1.4, 0]} rotation={[bahu.x, 0, bahu.z]}>
    <Garis y={-0.15} panjang={0.3} />
    <group position={[0, -0.3, 0]} rotation={[-siku, 0, 0]}>
      <Garis y={-0.14} panjang={0.28} />
    </group>
  </group>
) : (
  <group position={[sisi * 0.215, 1.385, 0]} rotation={[bahu.x, 0, bahu.z]}>
    <mesh><sphereGeometry args={[0.068, 12, 10]} /><Mat c={baju} /></mesh>
    <mesh position={[0, -0.145, 0]}>
      <cylinderGeometry args={[0.058, 0.05, 0.29, 10]} /><Mat c={baju} />
    </mesh>
    <group position={[0, -0.29, 0]} rotation={[-siku, 0, 0]}>
      <mesh><sphereGeometry args={[0.05, 10, 8]} /><Mat c={lenganPanjang ? baju : kulit} /></mesh>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.05, 0.043, 0.26, 10]} /><Mat c={lenganPanjang ? baju : kulit} />
      </mesh>
      {lenganPanjang ? (
        <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.052, 0.052, 0.035, 10]} /><Mat c={ujung} /></mesh>
      ) : null}
      <mesh position={[0, -0.3, 0.01]} scale={[0.85, 1.1, 0.6]}>
        <sphereGeometry args={[0.052, 10, 8]} /><Mat c={kulit} />
      </mesh>
    </group>
  </group>
);

const Kaki = ({ sisi, paha, lutut, celana, sepatu, stick }) => stick ? (
  <group position={[sisi * 0.04, 0.93, 0]} rotation={[paha, 0, 0]}>
    <Garis y={-0.22} panjang={0.44} />
    <group position={[0, -0.44, 0]} rotation={[lutut, 0, 0]}>
      <Garis y={-0.22} panjang={0.44} />
    </group>
  </group>
) : (
  <group position={[sisi * 0.09, 0.93, 0]} rotation={[paha, 0, 0]}>
    <mesh position={[0, -0.22, 0]}>
      <cylinderGeometry args={[0.078, 0.064, 0.44, 10]} /><Mat c={celana} />
    </mesh>
    <group position={[0, -0.44, 0]} rotation={[lutut, 0, 0]}>
      <mesh><sphereGeometry args={[0.064, 10, 8]} /><Mat c={celana} /></mesh>
      <mesh position={[0, -0.21, 0]}>
        <cylinderGeometry args={[0.062, 0.052, 0.42, 10]} /><Mat c={celana} />
      </mesh>
      <mesh position={[0, -0.455, 0.05]}>
        <boxGeometry args={[0.105, 0.075, 0.25]} /><Mat c={sepatu} />
      </mesh>
      <mesh position={[0, -0.488, 0.05]}>
        <boxGeometry args={[0.11, 0.02, 0.26]} /><Mat c="#f2f2f2" />
      </mesh>
    </group>
  </group>
);

// ---------- badan + pakaian ----------
const Badan = ({ jenis, baju, celana, dalam, dasi, napas }) => {
  const tebal = jenis === 'jaket' || jenis === 'hoodie' ? 1.07 : 1;
  const tua = gelap(baju, 0.72);
  return (
    <group>
      {/* pinggul */}
      <mesh position={[0, 0.96, 0]} scale={[1, 1, 0.72]}>
        <cylinderGeometry args={[0.165, 0.17, 0.14, 16]} /><Mat c={celana} />
      </mesh>
      <mesh position={[0, 1.03, 0]} scale={[1, 1, 0.72]}>
        <cylinderGeometry args={[0.168, 0.168, 0.025, 16]} /><Mat c="#2b2b2b" />
      </mesh>
      {/* dada */}
      <mesh position={[0, 1.215 + napas, 0]} scale={[tebal, 1, 0.68 * tebal]}>
        <cylinderGeometry args={[0.2, 0.165, 0.38, 18]} /><Mat c={baju} />
      </mesh>
      <mesh position={[0, 1.4 + napas, 0]} scale={[tebal, 0.45, 0.68 * tebal]}>
        <sphereGeometry args={[0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c={baju} />
      </mesh>
      {jenis === 'kemeja' || jenis === 'seragam' ? (
        <group>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.04, 1.44, 0.07]} rotation={[0.5, 0, s * -0.6]}>
              <boxGeometry args={[0.07, 0.045, 0.012]} /><Mat c={jenis === 'seragam' ? '#ffffff' : tua} />
            </mesh>
          ))}
          <mesh position={[0, 1.22, 0.117]}><boxGeometry args={[0.012, 0.34, 0.006]} /><Mat c={tua} /></mesh>
          {[1.33, 1.24, 1.15, 1.07].map((y) => (
            <mesh key={y} position={[0.014, y, 0.121]}><sphereGeometry args={[0.008, 6, 6]} /><Mat c="#eeeeee" /></mesh>
          ))}
        </group>
      ) : null}
      {jenis === 'seragam' ? (
        <group position={[0, 1.33, 0.122]}>
          <mesh position={[0, 0.07, 0]}><boxGeometry args={[0.035, 0.03, 0.01]} /><Mat c={dasi || '#8b1e1e'} /></mesh>
          <mesh position={[0, -0.04, 0]}><boxGeometry args={[0.032, 0.17, 0.008]} /><Mat c={dasi || '#8b1e1e'} /></mesh>
        </group>
      ) : null}
      {jenis === 'jaket' ? (
        <group>
          <mesh position={[0, 1.22, 0.125]}><boxGeometry args={[0.07, 0.36, 0.01]} /><Mat c={dalam || '#f5f5f5'} /></mesh>
          <mesh position={[0.04, 1.22, 0.128]}><boxGeometry args={[0.008, 0.36, 0.008]} /><Mat c="#bdbdbd" /></mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.06, 1.41, 0.08]} rotation={[0.4, 0, s * -0.5]}>
              <boxGeometry args={[0.06, 0.09, 0.015]} /><Mat c={tua} />
            </mesh>
          ))}
        </group>
      ) : null}
      {jenis === 'hoodie' ? (
        <group>
          <mesh position={[0, 1.47, -0.085]} rotation={[-0.35, 0, 0]} scale={[1.1, 0.75, 0.9]}>
            <torusGeometry args={[0.12, 0.05, 10, 18]} /><Mat c={baju} />
          </mesh>
          <mesh position={[0, 1.08, 0.118]}><boxGeometry args={[0.2, 0.09, 0.012]} /><Mat c={tua} /></mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.035, 1.34, 0.125]}><cylinderGeometry args={[0.005, 0.005, 0.12, 6]} /><Mat c="#eeeeee" /></mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
};

const Rambut = ({ warna, topi }) => (
  <group>
    <mesh position={[0, 1.655, -0.008]} scale={[0.97, 1.0, 1.02]}>
      <sphereGeometry args={[0.135, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2.05]} /><Mat c={warna} />
    </mesh>
    <mesh position={[0, 1.6, -0.05]} scale={[0.95, 0.9, 0.85]}>
      <sphereGeometry args={[0.13, 18, 12, 0, Math.PI * 2, Math.PI / 2.4, Math.PI / 3]} /><Mat c={warna} />
    </mesh>
    <mesh position={[0.02, 1.735, 0.085]} rotation={[0.9, 0, -0.25]} scale={[1.4, 0.5, 0.6]}>
      <sphereGeometry args={[0.05, 10, 8]} /><Mat c={warna} />
    </mesh>
    {topi ? (
      <group position={[0, 1.755, 0]}>
        <mesh><cylinderGeometry args={[0.125, 0.14, 0.07, 18]} /><Mat c={topi} /></mesh>
        <mesh position={[0, -0.025, 0.11]}><boxGeometry args={[0.2, 0.012, 0.13]} /><Mat c={topi} /></mesh>
      </group>
    ) : null}
  </group>
);

// ---------- karakter ----------
export const Karakter = ({ data, cfg, frame, durasi, fps, stick = false }) => {
  const t = frame / fps;
  const aksi = data.aksi || 'diam';
  const ekspresi = data.ekspresi || (aksi === 'kaget' ? 'kaget' : aksi === 'sedih' ? 'sedih' : aksi === 'tertawa' ? 'senang' : 'biasa');
  const jenis = cfg.baju_jenis || 'kaos';
  const kulit = cfg.kulit || '#e8b98a';
  const baju = cfg.baju || (jenis === 'seragam' ? '#f7f7f7' : '#ff7a59');
  const celana = cfg.celana || (jenis === 'seragam' ? '#4a5a7a' : '#3a4a6b');
  const rambut = cfg.rambut || '#1e140d';
  const sepatu = cfg.sepatu || '#2b2b2b';
  const lenganPanjang = jenis === 'kemeja' || jenis === 'jaket' || jenis === 'hoodie';
  const skala = (cfg.tinggi || 1) * (data.skala || 1);

  const pos = posisiKarakter(data, frame, durasi);
  const arahGerak = data.ke_x != null ? Math.sign(data.ke_x - (data.x ?? 0)) : 0;
  const hadap = data.hadap || (pos.bergerak && arahGerak ? (arahGerak > 0 ? 'kanan' : 'kiri') : 'depan');
  const rotY = { depan: 0, kanan: Math.PI / 2, kiri: -Math.PI / 2, belakang: Math.PI, serong_kanan: 0.6, serong_kiri: -0.6 }[hadap] ?? 0;

  const napas = Math.sin(t * 2.2) * 0.004;
  let y = 0, condong = 0, badanY = 0, kepalaX = 0, kepalaZ = 0, kepalaY = 0;
  let bahuKi = { x: 0.05, z: -0.1 }, bahuKa = { x: 0.05, z: 0.1 };
  let sikuKi = 0.15, sikuKa = 0.15;
  let pahaKi = 0, pahaKa = 0, lututKi = 0, lututKa = 0;

  if (pos.bergerak) {
    const lari = aksi === 'lari';
    const w = lari ? 14 : 8.5;
    const s = Math.sin(t * w);
    const amp = lari ? 0.75 : 0.42;
    pahaKi = -s * amp; pahaKa = s * amp;
    lututKi = Math.max(0, s) * (lari ? 1.3 : 0.55) + 0.05;
    lututKa = Math.max(0, -s) * (lari ? 1.3 : 0.55) + 0.05;
    bahuKi = { x: s * amp * 0.9, z: -0.1 }; bahuKa = { x: -s * amp * 0.9, z: 0.1 };
    sikuKi = sikuKa = lari ? 1.4 : 0.35;
    y = Math.abs(Math.cos(t * w)) * (lari ? 0.06 : 0.025);
    condong = lari ? 0.18 : 0.03;
  }

  switch (aksi) {
    case 'bicara':
      kepalaX = Math.sin(t * 5) * 0.05; kepalaY = Math.sin(t * 2.1) * 0.08;
      bahuKa = { x: -0.35 + Math.sin(t * 3.5) * 0.15, z: 0.15 }; sikuKa = 1.2 + Math.sin(t * 4) * 0.25;
      break;
    case 'kaget': {
      y = Math.max(0, Math.sin(klem(t / 0.45, 0, 1) * Math.PI)) * 0.18;
      bahuKi = { x: -0.2, z: -2.3 }; bahuKa = { x: -0.2, z: 2.3 };
      sikuKi = sikuKa = 0.6 + Math.sin(t * 22) * 0.05;
      kepalaX = -0.12;
      break;
    }
    case 'lompat':
      y = Math.abs(Math.sin(t * 5)) * 0.35;
      lututKi = lututKa = Math.abs(Math.cos(t * 5)) * 0.5;
      pahaKi = pahaKa = -Math.abs(Math.cos(t * 5)) * 0.25;
      bahuKi = { x: 0, z: -2.6 }; bahuKa = { x: 0, z: 2.6 }; sikuKi = sikuKa = 0.2;
      break;
    case 'sedih':
      kepalaX = 0.38; condong = 0.1;
      bahuKi = { x: 0.1, z: -0.03 }; bahuKa = { x: 0.1, z: 0.03 }; sikuKi = sikuKa = 0.05;
      break;
    case 'menunjuk':
      bahuKa = { x: -1.5, z: 0.08 }; sikuKa = 0.05;
      break;
    case 'melambai':
      bahuKa = { x: -0.1, z: 2.5 }; sikuKa = 0.35 + Math.sin(t * 9) * 0.45;
      kepalaZ = -0.06;
      break;
    case 'berpikir':
      bahuKa = { x: -0.55, z: -0.25 }; sikuKa = 2.35;
      bahuKi = { x: -0.35, z: 0.35 }; sikuKi = 1.5;
      kepalaZ = 0.1; kepalaX = -0.06;
      break;
    case 'tertawa':
      kepalaX = -0.18 + Math.sin(t * 14) * 0.04;
      y = Math.abs(Math.sin(t * 14)) * 0.015;
      bahuKi = { x: -0.25, z: 0.3 }; bahuKa = { x: -0.25, z: -0.3 }; sikuKi = sikuKa = 1.5;
      break;
    case 'bawa':
      bahuKi = { x: -0.45, z: 0.12 }; bahuKa = { x: -0.45, z: -0.12 }; sikuKi = sikuKa = 1.25;
      break;
    case 'duduk':
      badanY = -0.44; pahaKi = pahaKa = -1.5; lututKi = lututKa = 1.5;
      bahuKi = { x: -0.25, z: -0.05 }; bahuKa = { x: -0.25, z: 0.05 }; sikuKi = sikuKa = 0.9;
      break;
    default:
      break;
  }

  const bicara = aksi === 'bicara' || data.bicara === true;
  const tuaBaju = gelap(baju, 0.72);

  return (
    <group position={[pos.x, y, pos.z]} rotation={[0, rotY, 0]} scale={skala}>
      <group position={[0, badanY, 0]}>
        <Kaki sisi={-1} paha={pahaKi} lutut={lututKi} celana={celana} sepatu={sepatu} stick={stick} />
        <Kaki sisi={1} paha={pahaKa} lutut={lututKa} celana={celana} sepatu={sepatu} stick={stick} />
        <group position={[0, 0.93, 0]} rotation={[condong, 0, 0]}>
          <group position={[0, -0.93, 0]}>
            {stick ? <Garis y={1.2} panjang={0.56} r={0.024} /> : (
              <Badan jenis={jenis} baju={baju} celana={celana} dalam={cfg.dalam} dasi={cfg.dasi} napas={napas} />
            )}
            <Lengan sisi={-1} bahu={bahuKi} siku={sikuKi} baju={baju} kulit={kulit} lenganPanjang={lenganPanjang} ujung={tuaBaju} stick={stick} />
            <Lengan sisi={1} bahu={bahuKa} siku={sikuKa} baju={baju} kulit={kulit} lenganPanjang={lenganPanjang} ujung={tuaBaju} stick={stick} />
            {/* leher + kepala */}
            {stick ? null : <mesh position={[0, 1.48, 0]}><cylinderGeometry args={[0.048, 0.055, 0.1, 10]} /><Mat c={kulit} /></mesh>}
            <group position={[0, 1.5, 0]} rotation={[kepalaX, kepalaY, kepalaZ]}>
              <group position={[0, stick ? 0.07 : 0, 0]} scale={stick ? 1.45 : 1}>
              <group position={[0, -1.5, 0]}>
                <mesh position={[0, 1.625, 0]} scale={stick ? [1, 1, 1] : [0.93, 1.1, 1]}>
                  <sphereGeometry args={[0.13, 24, 18]} /><Mat c={stick ? '#ffffff' : kulit} />
                </mesh>
                {cfg.botak || stick ? null : <Rambut warna={rambut} topi={cfg.topi} />}
                {cfg.kacamata ? (
                  <group position={[0, 1.643, 0.122]}>
                    {[-0.046, 0.046].map((x) => (
                      <mesh key={x} position={[x, 0, 0]}><torusGeometry args={[0.03, 0.005, 6, 16]} /><Mat c="#111" /></mesh>
                    ))}
                    <mesh><boxGeometry args={[0.03, 0.005, 0.005]} /><Mat c="#111" /></mesh>
                  </group>
                ) : null}
                <Wajah ekspresi={ekspresi} bicara={bicara} t={t + (data.x || 0)} kulit={kulit} stick={stick} />
              </group>
              </group>
            </group>
            {data.tanda === '!' ? (
              <group position={[0, 2.02 + Math.sin(t * 8) * 0.03, 0]}>
                <mesh position={[0, 0.11, 0]}><boxGeometry args={[0.06, 0.2, 0.06]} /><Mat c="#ff3b3b" /></mesh>
                <mesh position={[0, -0.05, 0]}><sphereGeometry args={[0.04, 10, 8]} /><Mat c="#ff3b3b" /></mesh>
              </group>
            ) : null}
          </group>
        </group>
      </group>
    </group>
  );
};
