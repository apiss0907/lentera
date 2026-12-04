import React, { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { ASET } from './AsetBuatan.jsx';

const Kamera = ({ pos, ty }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(0, ty, 0);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Pratinjau satu aset buatan: diputar pelan di panggung netral (dipakai worker & Claude Code untuk cek hasil). */
export const Pratinjau = ({ nama }) => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const a = ASET[nama];
  if (!a) {
    return <AbsoluteFill style={{ background: '#400', color: '#fff', fontSize: 60, alignItems: 'center', justifyContent: 'center' }}>
      Aset "{nama}" tidak ditemukan / error</AbsoluteFill>;
  }
  const { Komp, meta } = a;
  const u = Math.max(0.3, meta.ukuran || 2);
  const latar = meta.jenis === 'latar';
  const jarak = latar ? 14 : u * 2.1 + 1;
  const sudut = latar ? 0 : (frame / durationInFrames) * Math.PI * 2 * 0.5 + 0.5;
  const ty = latar ? 1.5 : u * 0.3;
  return (
    <AbsoluteFill style={{ background: latar ? '#9fd4ff' : 'linear-gradient(#f4efe6, #d9d2c3)' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 300 }}>
        <Kamera pos={[0, ty + jarak * 0.35, jarak]} ty={ty} />
        <hemisphereLight args={['#ffffff', '#8a7a66', 1.1]} />
        <directionalLight position={[4, 8, 6]} intensity={1.6} />
        {latar ? null : (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
            <circleGeometry args={[u * 1.6, 48]} /><meshLambertMaterial color="#cfc6b4" />
          </mesh>
        )}
        <group rotation={[0, sudut, 0]}>
          {latar
            ? <Komp malam={false} waktu="siang" frame={frame} />
            : meta.jenis === 'karakter'
              ? <Komp aksi={frame < durationInFrames / 2 ? 'diam' : 'jalan'} bergerak={frame >= durationInFrames / 2} frame={frame} fps={fps} durasi={durationInFrames} />
              : <Komp frame={frame} fps={fps} durasi={durationInFrames} malam={false} />}
        </group>
      </ThreeCanvas>
      <div style={{ position: 'absolute', left: 30, top: 24, fontFamily: 'Arial', fontSize: 34, color: '#333' }}>
        {nama} · {meta.jenis} · ±{u} m
      </div>
    </AbsoluteFill>
  );
};
