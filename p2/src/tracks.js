// Génération de morceaux originaux (aucun droit d'auteur, aucun fichier audio).
// Fonctions pures : elles produisent des échantillons, le navigateur les joue.

const SR = 22050;
const TWO_PI = Math.PI * 2;

const BASS = [110, 87.3, 130.8, 98];
const CHORDS = [
  [220, 329.6],
  [174.6, 261.6],
  [261.6, 392],
  [196, 293.7],
];

/** Préréglages. Les clés correspondent à l'attribut data-track des boutons. */
export const TRACKS = {
  demo: {
    name: 'Démo simple (100 BPM)',
    bpm: 100,
    beats: 56,
    kicks: [0, 1.5, 3, 4, 5.5, 7],
    snares: [],
    hatStep: 1,
    hatOff: 0.5,
    bass: BASS,
    seed: 7,
    lead: { step: 0.5, rest: 0.3, scale: [220, 261.6, 293.7, 329.6, 392, 440], wave: 'tri', amp: 0.16, decay: 9 },
  },
  pop: {
    name: 'Rap/pop (original, 92 BPM)',
    bpm: 92,
    beats: 56,
    kicks: [0, 1.5, 2.5, 4, 5.5, 6.5],
    snares: [1, 3, 5, 7],
    hatStep: 0.5,
    hatOff: 0.25,
    bass: BASS,
    seed: 7,
    lead: { step: 0.5, rest: 0.35, scale: [440, 523.3, 587.3, 659.3, 784], wave: 'tri', amp: 0.14, decay: 6 },
  },
  elec: {
    name: 'Électro (original, 108 BPM)',
    bpm: 108,
    beats: 56,
    kicks: [0, 1, 2, 3, 4, 5, 6, 7],
    snares: [1, 3, 5, 7],
    hatStep: 1,
    hatOff: 0.5,
    bass: BASS,
    seed: 11,
    stab: { pos: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5], chords: CHORDS, drive: 1.2, amp: 0.1, decay: 12 },
    lead: { step: 0.25, rest: 0.5, scale: [523.3, 659.3, 784, 880, 1046.5], wave: 'sine', amp: 0.08, decay: 10 },
  },
  rock: {
    name: 'Rock (original, 100 BPM)',
    bpm: 100,
    beats: 56,
    kicks: [0, 2, 4, 6, 7],
    snares: [1, 3, 5, 7],
    hatStep: 0.5,
    hatOff: 0,
    bass: BASS,
    seed: 5,
    stab: { pos: [0, 0.5, 1, 2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7], chords: CHORDS, drive: 3, amp: 0.16, decay: 7 },
  },
};

/** Durée d'un morceau en secondes. */
export function trackDuration(c) {
  return (c.beats * 60) / c.bpm;
}

/** Instants (s) des grosses caisses d'un morceau, utile pour les tests. */
export function kickTimes(c) {
  const beat = 60 / c.bpm;
  const out = [];
  for (let r = 0; r < c.beats / 8; r++) {
    for (const kb of c.kicks) out.push((r * 8 + kb) * beat);
  }
  return out;
}

/**
 * Synthétise le morceau.
 * @returns {{samples: Float32Array, sampleRate: number}} échantillons mono normalisés à 0,9 au maximum
 */
export function renderTrack(c) {
  const beat = 60 / c.bpm;
  const total = Math.floor(SR * beat * c.beats);
  const out = new Float32Array(total);

  let seed = c.seed || 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const at = (b) => Math.floor(b * beat * SR);
  const add = (s, i, v) => {
    const k = s + i;
    if (k >= 0 && k < total) out[k] += v;
  };
  const saw = (p) => 2 * (p - Math.floor(p + 0.5));

  for (let r = 0; r < c.beats / 8; r++) {
    for (const kb of c.kicks) {
      const s = at(r * 8 + kb);
      const len = Math.floor(SR * 0.35);
      let ph = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        ph += (TWO_PI * (48 + 110 * Math.exp(-t * 28))) / SR;
        add(s, i, Math.sin(ph) * Math.exp(-t * 8) * 0.9);
      }
      const root = c.bass[Math.floor((r * 8 + kb) / 4) % c.bass.length];
      const bl = Math.floor(SR * 0.4);
      for (let i = 0; i < bl; i++) {
        const t = i / SR;
        const e = Math.min(1, t * 60) * Math.exp(-t * 4.5);
        add(s, i, (Math.sin(TWO_PI * root * t) * 0.35 + Math.sin(TWO_PI * 2 * root * t) * 0.1) * e);
      }
    }
    for (const sb of c.snares) {
      const s = at(r * 8 + sb);
      const len = Math.floor(SR * 0.18);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        const nz = rnd() * 2 - 1;
        add(s, i, ((nz - prev) * 0.3 + Math.sin(TWO_PI * 190 * t) * 0.25) * Math.exp(-t * 22));
        prev = nz;
      }
    }
    if (c.stab) {
      for (const p of c.stab.pos) {
        const chord = c.stab.chords[Math.floor((r * 8 + p) / 4) % c.stab.chords.length];
        const s = at(r * 8 + p);
        const len = Math.floor(SR * 0.3);
        for (let i = 0; i < len; i++) {
          const t = i / SR;
          let v = 0;
          for (const f of chord) v += saw(f * t);
          add(s, i, Math.tanh(v * c.stab.drive) * c.stab.amp * Math.min(1, t * 200) * Math.exp(-t * c.stab.decay));
        }
      }
    }
  }

  for (let b = c.hatOff; b < c.beats; b += c.hatStep) {
    const s = at(b);
    const len = Math.floor(SR * 0.05);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const nz = rnd() * 2 - 1;
      add(s, i, (nz - prev) * 0.1 * Math.exp(-t * 70));
      prev = nz;
    }
  }

  if (c.lead) {
    for (let b = 0; b < c.beats; b += c.lead.step) {
      if (rnd() < c.lead.rest) continue;
      const f = c.lead.scale[Math.floor(rnd() * c.lead.scale.length)];
      const s = at(b);
      const len = Math.floor(SR * 0.28);
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        const p = f * t;
        const w = c.lead.wave === 'sine' ? Math.sin(TWO_PI * p) : 2 * Math.abs(saw(p)) - 1;
        add(s, i, w * c.lead.amp * Math.exp(-t * c.lead.decay));
      }
    }
  }

  let peak = 0;
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) {
    const k = 0.9 / peak;
    for (let i = 0; i < total; i++) out[i] *= k;
  }
  return { samples: out, sampleRate: SR };
}

/** Encode des échantillons en fichier WAV 16 bits mono. */
export function encodeWav(samples, sampleRate) {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, 'RIFF');
  v.setUint32(4, 36 + n * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  }
  return buf;
}
