import { describe, it, expect } from 'vitest';
import { TRACKS, renderTrack, encodeWav, trackDuration, kickTimes } from '../src/tracks.js';
import { MIN_GAP } from '../src/constants.js';

describe.each(Object.entries(TRACKS))('morceau « %s »', (_key, cfg) => {
  it('a la durée annoncée', () => {
    const { samples, sampleRate } = renderTrack(cfg);
    expect(samples.length / sampleRate).toBeCloseTo(trackDuration(cfg), 1);
  });

  it('reste dans la plage audio (jamais au-dessus de 0,9) et n\'est pas muet', () => {
    const { samples } = renderTrack(cfg);
    let peak = 0;
    for (const s of samples) peak = Math.max(peak, Math.abs(s));
    expect(peak).toBeLessThanOrEqual(0.9 + 1e-6);
    expect(peak).toBeGreaterThan(0.5);
  });

  it('est déterministe (même résultat à chaque génération)', () => {
    const a = renderTrack(cfg).samples;
    const b = renderTrack(cfg).samples;
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i += 997) expect(a[i]).toBe(b[i]);
  });

  it('espace les grosses caisses d\'au moins MIN_GAP (le morceau reste jouable)', () => {
    const times = kickTimes(cfg).sort((x, y) => x - y);
    for (let i = 1; i < times.length; i++) {
      expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(MIN_GAP - 1e-9);
    }
  });

  it('fait ressortir chaque grosse caisse par rapport à ce qui la précède', () => {
    const { samples, sampleRate } = renderTrack(cfg);
    const rms = (from, to) => {
      let s = 0;
      for (let i = from; i < to; i++) s += samples[i] * samples[i];
      return Math.sqrt(s / Math.max(1, to - from));
    };
    for (const t of kickTimes(cfg).slice(2, 8)) {
      const i = Math.floor(t * sampleRate);
      const after = rms(i, i + Math.floor(0.05 * sampleRate));
      const before = rms(i - Math.floor(0.1 * sampleRate), i - Math.floor(0.05 * sampleRate));
      expect(after).toBeGreaterThan(before * 1.5);
    }
  });
});

describe('encodeWav', () => {
  it('produit un en-tête WAV valide', () => {
    const buf = encodeWav(new Float32Array([0, 0.5, -0.5, 1, -1]), 22050);
    const v = new DataView(buf);
    const str = (o, n) => String.fromCharCode(...Array.from({ length: n }, (_, i) => v.getUint8(o + i)));
    expect(str(0, 4)).toBe('RIFF');
    expect(str(8, 4)).toBe('WAVE');
    expect(str(36, 4)).toBe('data');
    expect(v.getUint32(24, true)).toBe(22050);
    expect(v.getUint32(40, true)).toBe(10);
    expect(buf.byteLength).toBe(44 + 10);
  });

  it('écrête les valeurs hors plage', () => {
    const v = new DataView(encodeWav(new Float32Array([2, -2]), 8000));
    expect(v.getInt16(44, true)).toBe(32767);
    expect(v.getInt16(46, true)).toBe(-32767);
  });
});
