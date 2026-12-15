import { describe, it, expect } from 'vitest';
import { BeatDetector, minGap } from '../src/beat-detector.js';
import { MIN_GAP, MAX_GAP } from '../src/constants.js';

const FPS = 60;

/** Signal de basses simulé : bruit de fond à -45 dB, un pic de +25 dB à chaque grosse caisse. */
function simulate(seconds, kicks, sensitivity, base = -45) {
  const d = new BeatDetector();
  const hits = [];
  for (let f = 0; f < seconds * FPS; f++) {
    const t = f / FPS;
    let e = base + Math.sin(f * 1.7) * 0.3;
    for (const k of kicks) {
      const dt = Math.round((t - k) * FPS);
      if (dt >= 0 && dt < 5) e = Math.max(e, base + 25 * Math.exp(-dt * 0.8));
    }
    if (d.push(e, t, sensitivity)) hits.push(t);
  }
  return hits;
}

describe('minGap', () => {
  it('reste entre le minimum et le maximum', () => {
    for (const s of [-50, 0, 25, 50, 75, 100, 300]) {
      const g = minGap(s);
      expect(g).toBeGreaterThanOrEqual(MIN_GAP);
      expect(g).toBeLessThanOrEqual(MAX_GAP);
    }
  });

  it("diminue quand la sensibilité augmente", () => {
    expect(minGap(100)).toBe(MIN_GAP);
    expect(minGap(0)).toBeGreaterThan(minGap(50));
    expect(minGap(50)).toBeGreaterThan(minGap(100));
  });
});

describe('BeatDetector', () => {
  it('ne détecte rien dans le silence', () => {
    expect(simulate(5, [], 100, -100)).toHaveLength(0);
  });

  it('ne détecte rien sur un signal constant et fort', () => {
    expect(simulate(5, [], 100, -20)).toHaveLength(0);
  });

  it('ne détecte rien pendant la première demi-seconde (historique trop court)', () => {
    const hits = simulate(0.4, [0.2], 100);
    expect(hits).toHaveLength(0);
  });

  it('détecte chaque grosse caisse régulière, au moment du coup', () => {
    const kicks = [1, 2, 3, 4, 5];
    const hits = simulate(6, kicks, 100);
    expect(hits).toHaveLength(kicks.length);
    hits.forEach((h, i) => {
      expect(h - kicks[i]).toBeGreaterThanOrEqual(0);
      expect(h - kicks[i]).toBeLessThan(0.1);
    });
  });

  it('valide un extrait de 3 secondes avec trois coups', () => {
    const hits = simulate(3, [0.8, 1.7, 2.6], 70);
    expect(hits).toHaveLength(3);
  });

  it("respecte l'écart minimum quand les coups sont trop rapprochés", () => {
    const kicks = [];
    for (let t = 1; t < 8; t += 0.25) kicks.push(t);
    const hits = simulate(9, kicks, 100);
    expect(hits.length).toBeGreaterThan(3);
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i] - hits[i - 1]).toBeGreaterThan(MIN_GAP - 1e-9);
    }
  });

  it('crée moins d\'obstacles quand la sensibilité baisse', () => {
    const kicks = [];
    for (let t = 1; t < 12; t += 0.55) kicks.push(t);
    const many = simulate(13, kicks, 100).length;
    const few = simulate(13, kicks, 0).length;
    expect(few).toBeLessThan(many);
  });

  it('reset() efface la mémoire', () => {
    const d = new BeatDetector();
    for (let f = 0; f < 100; f++) d.push(-45, f / FPS, 100);
    d.reset();
    expect(d.history).toHaveLength(0);
    expect(d.push(-5, 10, 100)).toBe(false);
  });
});
