import React from 'react';
import { Composition } from 'remotion';
import { Video } from './Video.jsx';
import contoh from './contoh.json';
import { Pratinjau } from './Pratinjau.jsx';
import { Sampul } from './Sampul.jsx';
import { Pratinjau2D } from './Pratinjau2D.jsx';
import { Profil, Banner, Intro, Outro, KartuEpisode, KartuSeri, KARTU_FRAME } from './Branding.jsx';

export const FPS = 30;

// props.json (dibuat worker.py) berisi storyboard + durasi tiap adegan dalam frame.
export const Root = () => (
  <>
  <Composition
    id="Main"
    component={Video}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={contoh}
    calculateMetadata={({ props }) => {
      const total = (props.adegan || []).reduce((n, a) => n + Math.max(1, Math.round(a.durasi_frame || FPS * 3)), 0);
      return { durationInFrames: Math.max(FPS, total) };
    }}
  />
  {/* Pratinjau aset buatan Claude Code: --props='{"nama":"kapal_laut"}' */}
  {/* Sampul/thumbnail dari storyboard + paket upload: props = storyboard + {"sampul": {...}} */}
  <Composition id="Sampul" component={Sampul} fps={FPS} width={1080} height={1920} durationInFrames={30} defaultProps={{ ...contoh, sampul: { teks: 'Truk datang lagi', adegan: 0, ekspresi: 'kaget' } }} />
  {/* Paket branding channel */}
  <Composition id="Profil" component={Profil} fps={FPS} width={1024} height={1024} durationInFrames={1} />
  <Composition id="Banner" component={Banner} fps={FPS} width={2560} height={1440} durationInFrames={1} />
  <Composition id="KartuEpisodeV" component={KartuEpisode} fps={FPS} width={1080} height={1920} durationInFrames={75}
    defaultProps={{ seri: 'Misteri Kapal Hantu', judul: 'Kapal tanpa awak', label: 'Episode 1 dari 3', jenis: 'nyata', film: false }} />
  <Composition id="KartuEpisodeH" component={KartuEpisode} fps={FPS} width={1920} height={1080} durationInFrames={75}
    defaultProps={{ seri: 'Misteri Kapal Hantu', judul: 'Kapal tanpa awak', label: 'Episode 1 dari 3', jenis: 'nyata', film: false }} />
  {[['KartuSeriV', 1080, 1920], ['KartuSeriH', 1920, 1080]].map(([id, w, h]) => (
    <Composition key={id} id={id} component={KartuSeri} fps={FPS} width={w} height={h} durationInFrames={KARTU_FRAME * 3}
      defaultProps={{ seri: 'Misteri Kapal Hantu', jenis: 'nyata', episode: [{ judul: 'Kapal tanpa awak', label: 'Episode 1 dari 2' }, { judul: 'Jejak terakhir', label: 'Episode 2 dari 2' }] }}
      calculateMetadata={({ props }) => ({ durationInFrames: KARTU_FRAME * (1 + (props.episode || []).length) })} />
  ))}
  <Composition id="Intro" component={Intro} fps={FPS} width={1080} height={1920} durationInFrames={36} />
  <Composition id="Outro" component={Outro} fps={FPS} width={1080} height={1920} durationInFrames={105}
    defaultProps={{ vo: false, voDetik: 0 }}
    calculateMetadata={({ props }) => ({ durationInFrames: props.vo ? Math.max(105, Math.ceil((props.voDetik + 1.2) * FPS)) : 105 })} />
  <Composition id="Pratinjau2D" component={Pratinjau2D} fps={FPS} width={1080} height={1920} durationInFrames={30} defaultProps={{ nama: 'gunung_berapi' }} />
  <Composition id="Pratinjau" component={Pratinjau} fps={FPS} width={1080} height={1080} durationInFrames={60} defaultProps={{ nama: '' }} />
  </>
);
