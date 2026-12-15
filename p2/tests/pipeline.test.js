// Test de bout en bout : morceau généré, analyse des basses, détecteur.
// Reproduit en JavaScript ce que fait l'AnalyserNode du navigateur (énergie en dB sur 60–150 Hz).

import { describe, it, expect } from 'vitest';
import { TRACKS, renderTrack, kickTimes } from '../src/tracks.js';
import { BeatDetector } from '../src/beat-detector.js';

const FPS = 60;
const N = 1024;
const BAND = [64, 86, 107, 129, 150];

function bassDb(samples, sr, end) {
  const start = end - N;
  if (start < 0) return -100;
  let acc = 0;
  for (const f of BAND) {
    const w = (2 * Math.PI * f) / sr;
    const coeff = 2 * Math.cos(w);
    let s1 = 0;
    let s2 = 0;
    for (let n = 0; n < N; n++) {
      const win = 0.42 - 0.5 * Math.cos((2 * Math.PI * n) / (N - 1)) + 0.08 * Math.cos((4 * Math.PI * n) / (N - 1));
      const s0 = samples[start + n] * win + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
    acc += 20 * Math.log10(Math.max(Math.sqrt(Math.max(0, power)) / N, 1e-5));
  }
  return acc / BAND.length;
}

function detect(cfg, sensitivity) {
  const { samples, sampleRate } = renderTrack(cfg);
  const d = new BeatDetector();
  const hits = [];
  for (let f = 0; f < (samples.length / sampleRate) * FPS; f++) {
    const t = f / FPS;
    const e = bassDb(samples, sampleRate, Math.floor(t * sampleRate));
    if (d.push(e, t, sensitivity)) hits.push(t);
  }
  return hits;
}

describe.each(['pop', 'elec', 'rock', 'demo'])('morceau « %s » de bout en bout', (key) => {
  const cfg = TRACKS[key];
  const kicks = kickTimes(cfg).filter((t) => t > 1);
  const hits = detect(cfg, 100);

  it('crée un obstacle pour presque chaque grosse caisse', () => {
    const found = kicks.filter((k) => hits.some((h) => h >= k - 0.03 && h <= k + 0.25));
    expect(found.length / kicks.length).toBeGreaterThanOrEqual(0.85);
  });

  it("ne crée presque aucun obstacle en dehors des grosses caisses", () => {
    const real = hits.filter((h) => h > 1);
    const onKick = real.filter((h) => kicks.some((k) => h >= k - 0.03 && h <= k + 0.25));
    expect(onKick.length / real.length).toBeGreaterThanOrEqual(0.85);
  });
});
