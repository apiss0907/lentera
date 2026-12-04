/*
 * Tokoh identitas channel: Raka, Pijar, dan NPC (Sekar, Bimo, Bu Ratna, Pak Darto, Oyen).
 * Dipindahkan dari paket "raka-pijar" (raka_dan_pijar_interaktif.html & npc_interaktif.html),
 * desain asli dipertahankan. Perubahan: acak → deterministik, kaki disimpan untuk animasi jalan,
 * tanpa bayangan/kamera/halaman. Satuan "rig" (kepala radius 1); skala ke meter diatur di Tokoh.jsx.
 */
import * as THREE from 'three';

// ---------- helpers ----------
const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0 }, o || {}));
function sph(r, mat, s, p, seg = 32) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat);
  if (s) m.scale.set(s[0], s[1], s[2]);
  if (p) m.position.set(p[0], p[1], p[2]);
  return m;
}
function faceOut(m) { m.lookAt(m.position.clone().multiplyScalar(2)); }
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const up = new THREE.Vector3(0, 1, 0);
const acak = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// bahan yang tidak boleh diganti sistem gaya (transparan/aditif)
const tetap = (o) => { o.userData.tetapMaterial = true; return o; };

// ============================================================
// RAKA
// ============================================================
export function buatRaka({ tudung = false } = {}) {
  const rnd = acak(7);
  const teal = std(0xf58a3a, { roughness: 0.8 });
  const scale = std(0x1f9e78, { roughness: 0.45 });
  const tealDark = std(0xd9702a, { roughness: 0.85 });
  const gold = std(0xffcf5a, { roughness: 0.5 });
  const horn = std(0xfff1cf, { roughness: 0.45 });
  const skin = std(0xf5bf98, { roughness: 0.7 });
  const hair = std(0x26284f, { roughness: 0.5 });
  const pants = std(0x2b3350, { roughness: 0.8 });
  const white = std(0xffffff, { roughness: 0.3 });
  const shoeRed = std(0xff6a4d, { roughness: 0.5 });
  const pink = std(0xff9f9f, { roughness: 0.9 });

  const root = new THREE.Group();
  const bodyG = new THREE.Group(); root.add(bodyG);
  const headPivot = new THREE.Group(); headPivot.position.y = -0.85; root.add(headPivot);
  const head = new THREE.Group(); head.position.y = 0.85; headPivot.add(head);

  const torso = new THREE.Group(); bodyG.add(torso);
  torso.add(sph(0.62, teal, [1, 1, 0.85], [0, -1.45, 0]));
  const pocket = sph(0.36, tealDark, [1.15, 0.55, 0.3], [0, -1.68, 0.44]); pocket.rotation.x = 0.2; torso.add(pocket);
  torso.add(sph(0.6, tealDark, [1.02, 0.18, 0.86], [0, -1.98, 0]));
  [-1, 1].forEach((s) => {
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), white);
    str.position.set(0.13 * s, -1.12, 0.52); str.rotation.x = -0.25; torso.add(str);
    torso.add(sph(0.035, white, null, [0.13 * s, -1.28, 0.57], 12));
  });

  // kaki (pivot di pinggul supaya bisa melangkah)
  const legs = [-1, 1].map((s) => {
    const piv = new THREE.Group(); piv.position.set(0.24 * s, -1.87, 0); bodyG.add(piv);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.34, 16), pants); leg.position.set(0, -0.17, 0); piv.add(leg);
    piv.add(sph(0.18, shoeRed, [1, 0.6, 1.4], [0, -0.33, 0.08]));
    piv.add(sph(0.18, white, [1.04, 0.22, 1.44], [0, -0.4, 0.08]));
    return piv;
  });

  const arms = [-1, 1].map((s) => {
    const piv = new THREE.Group(); piv.position.set(0.55 * s, -1.05, 0.02);
    piv.add(sph(0.17, teal, [1, 1.7, 1], [0, -0.27, 0]));
    piv.add(sph(0.12, horn, [1.15, 0.45, 1.15], [0, -0.53, 0]));
    piv.add(sph(0.12, skin, null, [0, -0.63, 0]));
    bodyG.add(piv); return piv;
  });

  // ekor naga
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, -1.8, -0.42); bodyG.add(tailRoot);
  const tail = []; let parent = tailRoot;
  [0.2, 0.18, 0.16, 0.14, 0.12, 0.1].forEach((r, i) => {
    const g = new THREE.Group(); g.position.set(0, 0, i ? -0.24 : 0); parent.add(g);
    g.add(sph(r, scale, [1, 1, 1.25], null, 20));
    g.add(sph(r * 0.75, gold, [0.9, 0.5, 1.1], [0, -r * 0.55, 0], 16));
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, r * 0.95, 10), gold); sp.position.y = r * 0.98; g.add(sp);
    tail.push(g); parent = g;
  });
  const spade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), gold);
  spade.rotation.x = -Math.PI / 2; spade.scale.set(1, 1, 0.35); spade.position.z = -0.26; parent.add(spade);
  const hoodDown = sph(0.52, teal, [1.35, 0.55, 0.75], [0, -0.92, -0.48]); bodyG.add(hoodDown);

  // kepala
  head.add(sph(1, skin, null, null, 40));
  const hairMat = hair.clone(); hairMat.side = THREE.DoubleSide;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 40, 20, 0, Math.PI * 2, 0, 1.5), hairMat);
  cap.rotation.x = -0.4; head.add(cap);
  [-1, 1].forEach((s) => head.add(sph(0.17, skin, [0.55, 1, 0.6], [0.99 * s, -0.12, -0.02], 16)));
  const locks = [];
  const DOWN = new THREE.Vector3(0, -1, 0);
  function addLock(anchor, dir, r, len, cone, flex) {
    const piv = new THREE.Group(); piv.position.copy(anchor); piv.quaternion.setFromUnitVectors(up, dir.normalize()); head.add(piv);
    const sw = new THREE.Group(); piv.add(sw);
    let m;
    if (cone) { m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 12), hair); m.position.y = len * 0.42; m.scale.z = 0.75; }
    else { m = sph(r, hair, [1, len, 0.62], [0, r * len * 0.82, 0]); }
    sw.add(m);
    locks.push({ sw, ph: rnd() * 6, flex: flex || 1 });
  }
  const onHead = (x, y, z, rad) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(rad);
  function hangDir(n, out, side) {
    const nn = n.clone().normalize(); const d = DOWN.clone().addScaledVector(nn, -nn.dot(DOWN));
    return d.normalize().addScaledVector(nn, out).add(new THREE.Vector3(side || 0, 0, 0));
  }
  [[-0.62, 0.34], [-0.4, 0.42], [-0.16, 0.38], [0.08, 0.46], [0.32, 0.4], [0.56, 0.36]].forEach(([x, len]) => {
    const a = onHead(x, 0.6, Math.sqrt(Math.max(0.05, 1 - x * x - 0.36)), 1.07);
    addLock(a, hangDir(a, 0.12, x * 0.25), 0.13, len, true, 1);
  });
  [-0.52, -0.28, -0.04, 0.2, 0.44, 0.68].forEach((x, i) => {
    const a = onHead(x, 0.68, Math.sqrt(Math.max(0.05, 1 - x * x - 0.46)), 1.1);
    addLock(a, hangDir(a, 0.18, x * 0.3), 0.16, i % 2 ? 0.34 : 0.4, true, 0.8);
  });
  [-1, 1].forEach((s) => { const a = onHead(0.86 * s, 0.35, 0.36, 1.02); addLock(a, hangDir(a, 0.1, 0.05 * s), 0.11, 0.55, true, 1.2); });
  [-0.6, -0.3, 0, 0.3, 0.6].forEach((x, i) => {
    const a = onHead(x, -0.05, -Math.sqrt(Math.max(0.05, 1 - x * x)), 1.08);
    addLock(a, hangDir(a, 0.2, x * 0.3), 0.17, i % 2 ? 0.42 : 0.52, true, 0.9);
  });
  [[0.3, 0.9, -0.25, 0.15, 0.42], [-0.35, 0.85, -0.3, 0.14, 0.38], [0.05, 0.7, -0.7, 0.15, 0.4], [-0.15, 0.95, 0.1, 0.13, 0.36]].forEach(([x, y, z, r, h]) => {
    const n = new THREE.Vector3(x, y, z).normalize(); addLock(n.clone().multiplyScalar(1.02), n.clone().add(new THREE.Vector3(0, 0, -0.35)), r, h, true, 0.6);
  });
  addLock(onHead(0.12, 1, 0.25, 1.05), new THREE.Vector3(0.25, 1, 0.55), 0.06, 0.55, true, 1.8);

  // tudung dipakai
  const hoodUp = new THREE.Group(); head.add(hoodUp);
  const hoodMat = teal.clone(); hoodMat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.16, 40, 28, 0, Math.PI * 2, 1.0, Math.PI - 1.0), hoodMat);
  shell.rotation.x = 1.42; hoodUp.add(shell);
  const hAxis = new THREE.Vector3(0, Math.cos(1.42), Math.sin(1.42));
  const hRim = new THREE.Mesh(new THREE.TorusGeometry(1.16 * Math.sin(1.0), 0.07, 12, 56), tealDark);
  hRim.position.copy(hAxis.clone().multiplyScalar(1.16 * Math.cos(1.0))); hRim.lookAt(hRim.position.clone().add(hAxis)); hoodUp.add(hRim);
  hoodUp.visible = tudung; hoodDown.visible = !tudung;
  locks.slice(12).forEach((L) => { L.sw.parent.visible = !tudung; });
  locks.slice(0, 12).forEach((L, i) => {
    const piv = L.sw.parent, ang = piv.position.clone().normalize().angleTo(hAxis);
    piv.visible = !tudung || (i < 6 && ang < 0.8);
    L.sw.scale.setScalar(tudung ? 0.8 : 1);
  });
  cap.scale.setScalar(tudung ? 0.97 : 1);

  // mata kuning amber
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const iris = std(0xf2a43a, { roughness: 0.3 });
  const pupilM = std(0x1d1630, { roughness: 0.2 });
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [], pupils = [];
  [-1, 1].forEach((s) => {
    const eg = new THREE.Group(); eg.position.set(0.36 * s, -0.05, 0.86); eg.rotation.y = 0.35 * s; eg.rotation.x = 0.05;
    eg.add(sph(0.22, eyeWhite, [0.92, 1.15, 0.5]));
    const pg = new THREE.Group();
    pg.add(sph(0.155, iris, [1, 1.12, 0.35], [0, -0.01, 0.07]));
    pg.add(sph(0.085, pupilM, [1, 1.1, 0.3], [0, -0.01, 0.105]));
    pg.add(sph(0.04, shine, null, [0.06, 0.07, 0.14], 12));
    pg.add(sph(0.02, shine, null, [-0.05, -0.07, 0.14], 10));
    eg.add(pg); head.add(eg); eyes.push(eg); pupils.push(pg);
  });
  const brows = [-1, 1].map((s) => { const b = sph(0.11, hair, [1.35, 0.28, 0.35], [0.36 * s, 0.25, 0.9], 16); head.add(b); return b; });
  [-1, 1].forEach((s) => { const c = sph(0.12, pink, [1.1, 0.55, 0.2], [0.6 * s, -0.33, 0.73], 16); faceOut(c); head.add(c); });
  const plaster = new THREE.Group(); plaster.position.set(-0.62, -0.17, 0.78); faceOut(plaster); plaster.rotateZ(0.55); head.add(plaster);
  plaster.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.02), std(0xf6dcb5)));
  plaster.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.025), std(0xe7b98a)));

  const mouthG = new THREE.Group(); mouthG.position.set(0, -0.43, 0.9); faceOut(mouthG); head.add(mouthG);
  const inner = sph(0.12, std(0x5a1d2a, { roughness: 0.6 }), [1.25, 0.2, 0.35], null, 20); mouthG.add(inner);
  const tongue = sph(0.07, std(0xff7b8a), [1.2, 0.55, 0.4], [0, -0.045, 0.012], 16); mouthG.add(tongue);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 10, 26, Math.PI), std(0x3a1d2a, { roughness: 0.4 }));
  smile.rotation.z = Math.PI; smile.position.set(0, 0.03, 0.02); mouthG.add(smile);
  const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 8), white); fang.rotation.z = Math.PI; mouthG.add(fang);

  return {
    jenis: 'raka', root, body: bodyG, headPivot, head, arms, legs, tail, locks, eyes, pupils, brows,
    mouth: { g: mouthG, inner, tongue, smile, fang }, neckY: -0.85, kakiY: -2.32, restArm: 0.18,
  };
}

// ============================================================
// PIJAR (roh lentera, melayang)
// ============================================================
export function buatPijar() {
  const root = new THREE.Group();
  const dRig = new THREE.Group(); root.add(dRig);
  const pOrange = std(0xff7a3d, { roughness: 0.55 }), pCream = std(0xffd9b0, { roughness: 0.7 });
  const pNavy = std(0x24305e, { roughness: 0.4 }), pPink = std(0xff9fb0, { roughness: 0.8 });
  dRig.add(sph(1, pOrange, [1, 1.15, 0.95], null, 40));
  const pBelly = sph(0.6, pCream, [1, 0.95, 0.3], [0, -0.55, 0.74]); faceOut(pBelly); dRig.add(pBelly);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0),
    new THREE.MeshStandardMaterial({ color: 0xffc94d, emissive: 0xffc94d, emissiveIntensity: 1.1, roughness: 0.2, flatShading: true }));
  core.position.set(0, -0.52, 0.98); dRig.add(core);
  const glow = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffc94d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  halo.position.set(0, -0.52, 1.03); halo.scale.set(0.6, 0.6, 1); dRig.add(halo);
  function starShape(r1, r2) { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 2, r = i % 2 ? r2 : r1; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return sh; }
  const pWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const pPupilM = new THREE.MeshStandardMaterial({ color: 0x1b2138, roughness: 0.2 });
  const pShine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [], pupils = [];
  [-1, 1].forEach((s) => {
    const eg = new THREE.Group(); eg.position.set(0.34 * s, 0.36, 0.8); eg.rotation.y = 0.3 * s;
    eg.add(sph(0.22, pWhite, [1, 1.15, 0.55]));
    const pg = new THREE.Group();
    pg.add(sph(0.135, pPupilM, [1, 1.1, 0.4], [0, 0, 0.1]));
    const st = new THREE.Mesh(new THREE.ShapeGeometry(starShape(0.06, 0.018)), pShine); st.position.set(0.045, 0.06, 0.158); pg.add(st);
    pg.add(sph(0.018, pShine, null, [-0.05, -0.05, 0.156], 10));
    eg.add(pg); dRig.add(eg); eyes.push(eg); pupils.push(pg);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 28, Math.PI), pNavy);
  smile.rotation.z = Math.PI; smile.position.set(0, 0.12, 0.94); smile.rotation.x = -0.12; dRig.add(smile);
  const mulutO = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 10, 24), pNavy); mulutO.position.set(0, 0.08, 0.94); mulutO.visible = false; dRig.add(mulutO);
  [-1, 1].forEach((s) => { const c = sph(0.13, pPink, [1, 0.6, 0.25], [0.6 * s, 0.12, 0.72], 16); faceOut(c); dRig.add(c); });
  const ears = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(0.5 * s, 0.92, 0); p.add(sph(0.22, pOrange, [0.6, 1.5, 0.5], [0, 0.3, 0]), sph(0.15, pPink, [0.55, 1.3, 0.3], [0, 0.3, 0.07])); dRig.add(p); return p; });
  const sprout = new THREE.Group(); sprout.position.set(0.02, 1.1, 0); dRig.add(sprout);
  const leafMat = std(0x47c08a, { roughness: 0.5 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.36, 10), leafMat); stem.position.y = 0.18; sprout.add(stem);
  [-1, 1].forEach((s) => { const l = sph(0.14, leafMat, [1, 0.22, 0.55], [0.13 * s, 0.3, 0], 14); l.rotation.z = 0.5 * s; sprout.add(l); });
  sprout.add(sph(0.07, new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc94d, emissiveIntensity: 1 }), null, [0, 0.4, 0], 12));
  const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(0.86 * s, -0.4, 0.12); p.add(sph(0.16, pOrange, [0.8, 1.45, 0.8], [0, -0.2, 0])); dRig.add(p); return p; });
  const stripe = canvasTex(256, 16, (g) => { const cols = ['#24305e', '#24305e', '#ffc94d', '#fff4e3']; for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % 4]; g.fillRect(i * 16, 0, 16, 16); } });
  stripe.wrapS = THREE.RepeatWrapping; stripe.repeat.set(3, 1);
  const scarfMat = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.8 });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.11, 16, 56), scarfMat);
  scarf.rotation.x = Math.PI / 2; scarf.position.y = -0.13; scarf.scale.set(1, 0.97, 1); dRig.add(scarf);
  const scarfTail = new THREE.Group(); scarfTail.position.set(0.78, -0.17, 0.55); dRig.add(scarfTail);
  const stm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.06), scarfMat); stm.position.y = -0.25; scarfTail.add(stm);
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.07), std(0xffc94d)); fringe.position.y = -0.52; scarfTail.add(fringe);
  const rings = [];
  [[0.5, -1.42], [0.32, -1.62]].forEach(([r, y]) => {
    const m = new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = tetap(new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 56), m)); ring.rotation.x = Math.PI / 2; ring.position.y = y; dRig.add(ring); rings.push(ring);
  });
  return { jenis: 'pijar', kakiY: 0, root, rig: dRig, eyes, pupils, smile, mulutO, ears, sprout, arms, scarfTail, rings, core, halo };
}

// ============================================================
// NPC
// ============================================================
const white = () => std(0xffffff, { roughness: 0.3 });

function face(head, o) {
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const iris = std(o.iris, { roughness: 0.3 }), pupilM = std(0x1d1630, { roughness: 0.2 }), shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const es = o.eyeScale || 1, eyes = [], pupils = [];
  [-1, 1].forEach((s) => {
    const eg = new THREE.Group(); eg.position.set(0.36 * s, -0.05, 0.86); eg.rotation.y = 0.35 * s; eg.scale.setScalar(es);
    eg.add(sph(0.22, eyeWhite, [0.92, 1.15, 0.5]));
    const pg = new THREE.Group();
    pg.add(sph(0.155, iris, [1, 1.12, 0.35], [0, -0.01, 0.07]));
    pg.add(sph(0.085, pupilM, o.slit ? [0.55, 1.5, 0.3] : [1, 1.1, 0.3], [0, -0.01, 0.105]));
    pg.add(sph(0.04, shine, null, [0.06, 0.07, 0.14], 12)); pg.add(sph(0.02, shine, null, [-0.05, -0.07, 0.14], 10));
    eg.add(pg); head.add(eg); eyes.push(eg); pupils.push(pg);
  });
  const brows = [-1, 1].map((s) => { const b = sph(0.11, std(o.brow), [1.35, 0.28, 0.35], [0.36 * s, 0.25 * (es > 0.9 ? 1 : 0.85) + (es < 0.9 ? 0.02 : 0), 0.9], 16); b.rotation.z = (o.browTilt || 0.1) * s; b.userData.dasarZ = b.rotation.z; head.add(b); return b; });
  if (o.cheeks !== false) [-1, 1].forEach((s) => { const c = sph(0.12, std(o.blush || 0xff9f9f, { roughness: 0.9 }), [1.1, 0.55, 0.2], [0.6 * s, -0.33, 0.73], 16); faceOut(c); head.add(c); });
  const mouthG = new THREE.Group(); mouthG.position.set(0, o.mouthY || -0.43, 0.9); faceOut(mouthG); head.add(mouthG);
  const inner = sph(0.12, std(0x5a1d2a), [1.25, 0.2, 0.35], null, 20); mouthG.add(inner);
  const tongue = sph(0.07, std(0xff7b8a), [1.2, 0.55, 0.4], [0, -0.045, 0.012], 16); mouthG.add(tongue);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(o.smileR || 0.1, 0.022, 10, 26, Math.PI), std(0x3a1d2a, { roughness: 0.4 }));
  smile.rotation.z = Math.PI; smile.position.set(0, 0.03, 0.02); mouthG.add(smile);
  return { eyes, pupils, brows, mouth: { g: mouthG, inner, tongue, smile } };
}
function ears(head, skin) { [-1, 1].forEach((s) => head.add(sph(0.17, skin, [0.55, 1, 0.6], [0.99 * s, -0.12, -0.02], 16))); }

function human(c) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sx = c.sx || 1, sy = c.sy || 1, legL = c.legL || 0.34, armS = c.armS || 1, hr = c.headR || 1;
  const skin = std(c.skin, { roughness: 0.7 }), top = std(c.top, { roughness: 0.8 }), topD = std(c.topDark || c.top, { roughness: 0.85 });
  const legTop = 0.18 + legL;
  const legs = [-1, 1].map((s) => {
    const piv = new THREE.Group(); piv.position.set(0.24 * s * Math.min(sx, 1.1), legTop, 0); body.add(piv);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, legL + 0.06, 14), std(c.legs || c.bottom)); leg.position.set(0, -legL / 2, 0); piv.add(leg);
    piv.add(sph(0.18, std(c.shoe, { roughness: 0.5 }), [1, 0.6, 1.4], [0, 0.12 - legTop, 0.08]));
    if (c.sole !== false) piv.add(sph(0.18, white(), [1.04, 0.22, 1.44], [0, 0.05 - legTop, 0.08]));
    return piv;
  });
  const torsoC = legTop + 0.5 * sy;
  const torso = sph(0.62, top, [sx, sy, 0.85], [0, torsoC, 0]); body.add(torso);
  if (c.hem !== false) body.add(sph(0.6, topD, [sx * 1.02, 0.18, 0.86], [0, torsoC - 0.53 * sy, 0]));
  const shoulderY = torsoC + 0.37 * sy;
  const arms = [-1, 1].map((s) => {
    const piv = new THREE.Group(); piv.position.set(0.55 * s * sx, shoulderY, 0.02);
    piv.add(sph(0.17, top, [1, 1.7 * armS, 1], [0, -0.27 * armS, 0]));
    if (c.cuff) piv.add(sph(0.12, std(c.cuff), [1.15, 0.45, 1.15], [0, -0.53 * armS, 0]));
    piv.add(sph(0.12, skin, null, [0, -0.63 * armS, 0]));
    body.add(piv); return piv;
  });
  const neckY = torsoC + 0.6 * sy;
  const headPivot = new THREE.Group(); headPivot.position.y = neckY; root.add(headPivot);
  const head = new THREE.Group(); head.position.y = 0.85 * hr; head.scale.setScalar(hr); headPivot.add(head);
  head.add(sph(1, skin, null, null, 40)); if (c.ears !== false) ears(head, skin);
  const f = face(head, c.face);
  return Object.assign({ root, body, torso, arms, legs, headPivot, head, skin, top, topD, torsoC, shoulderY, neckY, sx, sy, legTop, armS, restArm: c.restArm || 0.18, kakiY: 0 }, f);
}
function hairCap(head, mat, r, len, tilt) { const m = mat.clone(); m.side = THREE.DoubleSide; const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 20, 0, Math.PI * 2, 0, len), m); cap.rotation.x = tilt; head.add(cap); return cap; }

export function buatSekar() {
  const h = human({ skin: 0xf7c9a3, top: 0x7fd1b9, topDark: 0x5fb79e, bottom: 0x2b3350, legs: 0xf7c9a3, shoe: 0x7a4b2a, cuff: 0xffffff, hem: false,
    face: { iris: 0x8a5a33, brow: 0x3b2a26, browTilt: -0.08 } });
  const hair = std(0x3b2a26, { roughness: 0.5 }), ribbon = std(0xffcf5a, { roughness: 0.45 }), navy = std(0x24305e, { roughness: 0.35, metalness: 0.2 });
  hairCap(h.head, hair, 1.07, 1.55, -0.35);
  const bangs = sph(0.8, hair, [1.15, 0.38, 0.42], [0, 0.66, 0.6]); bangs.rotation.x = 0.55; h.head.add(bangs);
  [-1, 1].forEach((s) => {
    h.head.add(sph(0.2, hair, [0.55, 1.6, 0.6], [0.93 * s, -0.12, 0.25]));
    h.head.add(sph(0.36, hair, null, [0.68 * s, 0.85, -0.15]));
    const bow = new THREE.Group(); bow.position.set(0.6 * s, 0.62, 0.12); bow.lookAt(bow.position.clone().multiplyScalar(2)); h.head.add(bow);
    bow.add(sph(0.12, ribbon, [1.3, 0.8, 0.5], [-0.12, 0, 0], 14), sph(0.12, ribbon, [1.3, 0.8, 0.5], [0.12, 0, 0], 14), sph(0.05, ribbon, null, [0, 0, 0.03], 10));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 10, 32), navy); rim.position.set(0.36 * s, -0.05, 0.99); rim.rotation.y = 0.3 * s; h.head.add(rim);
  });
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), navy); bridge.rotation.z = Math.PI / 2; bridge.position.set(0, 0.02, 1.08); h.head.add(bridge);
  [-1, 1].forEach((s) => { const c = sph(0.2, white(), [1.2, 0.35, 0.8], [0.18 * s, h.neckY - 0.05, 0.38], 16); c.rotation.z = -0.4 * s; h.body.add(c); });
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.74, 0.42, 16, 1, true), std(0x2b3350, { side: THREE.DoubleSide, flatShading: true }));
  skirt.position.y = h.legTop + 0.02; h.body.add(skirt);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.32), std(0xff6a4d)); book.position.set(0.05, -0.55, 0.12); h.arms[1].add(book);
  return Object.assign(h, { jenis: 'sekar' });
}

export function buatBimo() {
  const stripes = canvasTex(16, 128, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 16, 128); g.fillStyle = '#e5484d'; for (let y = 0; y < 128; y += 26) g.fillRect(0, y, 16, 13); });
  const h = human({ skin: 0xd9a07a, top: 0xffffff, bottom: 0xc9a56b, shoe: 0x3d7be0, sx: 1.22, headR: 1.04, hem: false,
    face: { iris: 0x5a3a24, brow: 0x1f1b1a, browTilt: 0.18, smileR: 0.13 } });
  h.torso.material = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8 });
  h.arms.forEach((a) => { a.children[0].material = h.torso.material; });
  h.body.add(sph(0.6, std(0xc9a56b), [1.26, 0.32, 0.88], [0, h.legTop + 0.05, 0]));
  const red = std(0xe5484d, { roughness: 0.55 }), hair = std(0x1f1b1a, { roughness: 0.5 });
  hairCap(h.head, red, 1.08, 1.25, -0.25);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 28, 1, false, 0, Math.PI), red);
  brim.position.set(0, 0.58, -0.78); brim.rotation.set(0.35, Math.PI / 2, 0); brim.scale.set(1, 1, 1.2); h.head.add(brim);
  h.head.add(sph(0.08, std(0xffffff), null, [0, 1.08, 0.1], 12));
  [-1, 1].forEach((s) => h.head.add(sph(0.18, hair, [0.45, 1.1, 0.6], [0.9 * s, 0.12, 0.3], 16)));
  const fr = sph(0.6, hair, [1.2, 0.28, 0.4], [0, 0.6, 0.72]); fr.rotation.x = 0.7; h.head.add(fr);
  [[-0.52, -0.22], [-0.6, -0.28], [-0.45, -0.3], [0.52, -0.22], [0.6, -0.28], [0.45, -0.3]].forEach(([x, y]) => { h.head.add(sph(0.02, std(0x9c6440), null, [x, y, Math.sqrt(1 - x * x - y * y) + 0.005], 8)); });
  [-1, 1].forEach((s) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), white()); t.position.set(0.035 * s, -0.065, 0.03); h.mouth.g.add(t); });
  return Object.assign(h, { jenis: 'bimo' });
}

export function buatRatna() {
  const h = human({ skin: 0xeab48c, top: 0x2e7d7a, topDark: 0x24605e, bottom: 0x34405e, legs: 0x34405e, shoe: 0x5a3a2a, sy: 1.35, legL: 0.72, armS: 1.25, headR: 0.86, ears: false, cuff: 0xfff1dc, hem: false, restArm: 0.12,
    face: { iris: 0x5a3a24, brow: 0x3b2a26, eyeScale: 0.84, browTilt: -0.05, blush: 0xf0a090 } });
  const hijabM = std(0xd98c9f, { roughness: 0.85 }); const hm = hijabM.clone(); hm.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.1, 40, 26, 0, Math.PI * 2, 0.95, Math.PI - 0.95), hm); shell.rotation.x = 1.5; h.head.add(shell);
  const ax = new THREE.Vector3(0, Math.cos(1.5), Math.sin(1.5));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.1 * Math.sin(0.95), 0.05, 10, 48), std(0xc4768a)); rim.position.copy(ax.clone().multiplyScalar(1.1 * Math.cos(0.95))); rim.lookAt(rim.position.clone().add(ax)); h.head.add(rim);
  h.body.add(sph(0.86, hijabM, [1.02, 0.55, 0.88], [0, h.neckY - 0.1, -0.02]));
  h.body.add(sph(0.62, std(0xfff1dc), [0.55, 0.9, 0.3], [0, h.torsoC, 0.42]));
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.66, h.legTop - 0.1, 20, 1, true), std(0x34405e, { side: THREE.DoubleSide })); skirt.position.y = 0.1 + (h.legTop - 0.1) / 2; h.body.add(skirt);
  const gl = std(0xb48a3c, { roughness: 0.3, metalness: 0.6 });
  [-1, 1].forEach((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 28, Math.PI), gl); r.position.set(0.31 * s, -0.08, 0.96); r.rotation.set(0, 0.3 * s, Math.PI); h.head.add(r); });
  const book = new THREE.Group(); book.position.set(0.05, -0.78, 0.18); book.rotation.set(0.3, 0, -0.2); h.arms[0].add(book);
  book.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.09), std(0x0f8a68)));
  const pg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.1), std(0xfff8ea)); pg.position.x = 0.03; book.add(pg);
  // kaki tertutup rok: sembunyikan langkah lebar
  return Object.assign(h, { jenis: 'ratna', langkahKecil: true });
}

export function buatDarto() {
  const h = human({ skin: 0xb97d57, top: 0x8a5a3b, topDark: 0x6e4630, bottom: 0x4a4f5a, legs: 0x4a4f5a, shoe: 0x6b4a32, sx: 1.18, sy: 1.3, legL: 0.66, armS: 1.22, headR: 0.9, sole: false, restArm: 0.22,
    face: { iris: 0x3d2a1e, brow: 0x2a2626, eyeScale: 0.8, browTilt: 0.2, smileR: 0.12, mouthY: -0.5, blush: 0xc9785a } });
  h.body.add(sph(0.62, std(0xf6f2ea), [0.45 * 1.18, 0.95, 0.3], [0, h.torsoC + 0.05, 0.43]));
  const peci = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.42, 32), std(0x1d1d22, { roughness: 0.35 }));
  peci.scale.z = 0.86; peci.position.set(0, 0.88, -0.05); peci.rotation.x = -0.12; h.head.add(peci);
  h.head.add(sph(0.11, std(0xa36c4a), [1, 0.8, 0.8], [0, -0.22, 1.0], 14));
  const must = std(0x2a2626, { roughness: 0.5 });
  const kumis = [-1, 1].map((s) => { const m = sph(0.16, must, [1.25, 0.42, 0.45], [0.13 * s, -0.36, 0.95], 16); m.rotation.z = -0.35 * s; h.head.add(m); return m; });
  [-1, 1].forEach((s) => h.head.add(sph(0.16, std(0x8d8a86), [0.4, 0.9, 0.5], [0.9 * s, 0.15, 0.28], 14)));
  const towel = new THREE.Group(); towel.position.set(-0.5, h.shoulderY + 0.16, 0); h.body.add(towel);
  const tTex = canvasTex(64, 16, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#3d7be0'; g.fillRect(0, 2, 64, 3); g.fillRect(0, 11, 64, 3); });
  const towelM = new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.9 });
  towel.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.9), towelM));
  [-1, 1].forEach((s) => { const hang = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.06), towelM); hang.position.set(-0.05, -0.25, 0.45 * s); towel.add(hang); });
  return Object.assign(h, { jenis: 'darto', kumis });
}

export function buatOyen() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = std(0xf39a3d, { roughness: 0.8 }), dark = std(0xd9732a, { roughness: 0.8 }), cream = std(0xfff1dc, { roughness: 0.8 }), pink = std(0xff9fb0);
  const torso = sph(0.72, fur, [1, 1.05, 0.95], [0, 0.72, 0]); body.add(torso);
  body.add(sph(0.45, cream, [1, 1.1, 0.5], [0, 0.66, 0.5]));
  const kakiKucing = [-1, 1].map((s) => {
    const g = new THREE.Group(); body.add(g);
    g.add(sph(0.36, fur, [1, 0.85, 1.2], [0.48 * s, 0.32, -0.05]));
    g.add(sph(0.16, cream, [1, 0.65, 1.3], [0.24 * s, 0.1, 0.55], 14));
    return g;
  });
  [[0, 1.2, -0.45, 0.6], [0, 0.95, -0.66, 0.5]].forEach(([x, y, z, w]) => { const st = sph(0.2, dark, [w * 3, 0.35, 0.4], [x, y, z], 14); faceOut(st); body.add(st); });
  const tail = []; let parent = new THREE.Group(); parent.position.set(0, 0.3, -0.62); body.add(parent);
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(0, 0, i ? -0.15 : 0); parent.add(g); g.add(sph(0.11 - i * 0.004, i % 2 ? dark : fur, [1, 1, 1.4], null, 14)); tail.push(g); parent = g; }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 36), std(0xe5484d)); collar.rotation.x = Math.PI / 2 - 0.25; collar.position.set(0, 1.32, 0.06); body.add(collar);
  body.add(sph(0.09, std(0xffcf5a, { roughness: 0.25, metalness: 0.6 }), null, [0, 1.2, 0.47], 14));
  const headPivot = new THREE.Group(); headPivot.position.y = 1.35; root.add(headPivot);
  const head = new THREE.Group(); head.position.y = 0.55; head.scale.setScalar(0.78); headPivot.add(head);
  head.add(sph(1, fur, [1.12, 0.95, 1], null, 40));
  head.add(sph(0.42, cream, [1.25, 0.8, 0.6], [0, -0.38, 0.72]));
  [[0, 0.78, 0.55], [-0.22, 0.72, 0.62], [0.22, 0.72, 0.62]].forEach(([x, y, z]) => { const st = sph(0.08, dark, [0.7, 2.2, 0.4], [x, y, z], 12); faceOut(st); head.add(st); });
  const catEars = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(0.55 * s, 0.7, 0); p.rotation.z = -0.35 * s; head.add(p);
    const luar = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.6, 4), fur); luar.position.y = 0.2; p.add(luar);
    const inr = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 4), pink); inr.position.set(0, 0.16, 0.12); p.add(inr);
    p.userData.dasarZ = p.rotation.z; return p;
  });
  const f = face(head, { iris: 0x7bc96f, brow: 0xd9732a, slit: true, mouthY: -0.48, cheeks: true, smileR: 0.08 });
  f.brows.forEach((b) => { b.visible = false; });
  head.add(sph(0.07, pink, [1.2, 0.8, 0.6], [0, -0.3, 1.0], 12));
  const wh = std(0xffffff, { roughness: 0.3 });
  [-1, 1].forEach((s) => [0.05, -0.08].forEach((dy) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), wh); w.rotation.z = Math.PI / 2 + dy * s * 2; w.position.set(0.62 * s, -0.38 + dy, 0.75); head.add(w); }));
  return Object.assign({ jenis: 'oyen', kucing: true, root, body, headPivot, head, tail, catEars, kakiKucing, arms: [], legs: [], torso, neckY: 1.35, kakiY: 0, restArm: 0 }, f);
}

// Tinggi rig (satuan rig, telapak → ujung rambut) dipakai untuk skala ke meter
export const TOKOH = {
  raka: { buat: () => buatRaka(), tinggiRig: 3.75, tinggi: 1.45, nama: 'Raka', ket: 'remaja 15 tahun berekor naga kecil, hoodie oranye, rambut navy berduri, plester di pipi; tokoh utama/narator' },
  raka_tudung: { buat: () => buatRaka({ tudung: true }), tinggiRig: 3.65, tinggi: 1.42, nama: 'Raka (tudung)', ket: 'Raka dengan tudung hoodie dipakai (misterius/serius)' },
  pijar: { buat: () => buatPijar(), tinggiRig: 3.0, tinggi: 0.42, melayang: 1.25, nama: 'Pijar', ket: 'roh lentera oranye seukuran drone, mata bintang, syal bergaris, melayang menemani Raka; asisten pintar yang suka menjelaskan fakta' },
  sekar: { buat: () => buatSekar(), tinggiRig: 3.45, tinggi: 1.38, nama: 'Sekar', ket: 'teman sekelas, cepol dua berpita, kacamata bulat, kardigan mint, bawa buku sketsa; cerewet, cepat panik' },
  bimo: { buat: () => buatBimo(), tinggiRig: 3.5, tinggi: 1.4, nama: 'Bimo', ket: 'sahabat Raka, gempal, topi terbalik merah, kaus garis merah, gigi renggang; selalu lapar, tertawa paling keras' },
  ratna: { buat: () => buatRatna(), tinggiRig: 4.25, tinggi: 1.65, nama: 'Bu Ratna', ket: 'wali kelas, hijab merah muda, kacamata setengah bingkai, bawa buku; tenang dan susah dibohongi' },
  darto: { buat: () => buatDarto(), tinggiRig: 4.15, tinggi: 1.68, nama: 'Pak Darto', ket: 'penjual cilok depan sekolah, peci hitam, kumis tebal, rompi cokelat, handuk di bahu; ramah, hafal nama murid' },
  oyen: { buat: () => buatOyen(), tinggiRig: 2.55, tinggi: 0.45, nama: 'Oyen', ket: 'kucing kampung oren belang, kalung merah berlonceng, mata hijau; merasa penguasa gang' },
};
