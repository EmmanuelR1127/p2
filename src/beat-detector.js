// Détection de pics de basse. Fonction pure : aucune dépendance au navigateur.
// Contrat décrit dans specs/02-plan.md, section 3.

import { MIN_GAP, MAX_GAP } from './constants.js';

const HISTORY = 90; // ~1,5 s à 60 images par seconde
const MIN_HISTORY = 30; // ~0,5 s avant de pouvoir détecter
const SILENCE_DB = -80;
const RISE_DB = 0.5;
const PREV_COUNT = 4;

/**
 * Écart minimum entre deux obstacles selon la sensibilité (0 à 100).
 * Plus la sensibilité est haute, plus l'écart est court.
 */
export function minGap(sensitivity) {
  const s = Math.min(100, Math.max(0, sensitivity));
  return Math.min(MAX_GAP, Math.max(MIN_GAP, 0.45 + ((100 - s) / 100) * 0.9));
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

export class BeatDetector {
  constructor() {
    this.reset();
  }

  reset() {
    this.history = [];
    this.last = -Infinity;
  }

  /**
   * À appeler à chaque image avec l'énergie moyenne des basses (dB).
   * @param {number} eDb énergie moyenne sur 60–150 Hz, en dB
   * @param {number} now temps courant (s)
   * @param {number} sensitivity curseur de 0 à 100
   * @returns {boolean} vrai si un obstacle doit apparaître
   */
  push(eDb, now, sensitivity) {
    const e = Math.max(-100, eDb);
    this.history.push(e);
    if (this.history.length > HISTORY) this.history.shift();
    const n = this.history.length;
    if (n < MIN_HISTORY) return false;

    const m = mean(this.history);
    const sd = Math.sqrt(mean(this.history.map((v) => (v - m) * (v - m))));
    const prev = mean(this.history.slice(-(PREV_COUNT + 1), -1));

    const isPeak = e > m + Math.max(sd, 1);
    const isRising = e > prev + RISE_DB;
    const isAudible = e > SILENCE_DB;
    const isSpaced = now - this.last > minGap(sensitivity);

    if (isPeak && isRising && isAudible && isSpaced) {
      this.last = now;
      return true;
    }
    return false;
  }
}
