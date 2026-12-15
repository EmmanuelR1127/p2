import { describe, it, expect } from 'vitest';
import { heightAt, isHit, hasPassed, obstacleX } from '../src/physics.js';
import { AIR, JUMP_H, CHARX, SPEED, LEAD, OB_H } from '../src/constants.js';

describe('heightAt (saut)', () => {
  it('reste au sol sans saut', () => {
    expect(heightAt(5, -1)).toBe(0);
  });

  it('atteint la hauteur maximale au milieu du saut', () => {
    expect(heightAt(10 + AIR / 2, 10)).toBeCloseTo(JUMP_H, 5);
  });

  it('retombe à zéro au début et à la fin du saut', () => {
    expect(heightAt(10, 10)).toBeCloseTo(0, 5);
    expect(heightAt(10 + AIR, 10)).toBeCloseTo(0, 5);
    expect(heightAt(10 + AIR + 1, 10)).toBe(0);
  });
});

describe('obstacleX', () => {
  it("place l'obstacle sur le personnage à l'instant d'impact", () => {
    expect(obstacleX(12, 12)).toBe(CHARX);
  });

  it('un obstacle qui naît avec LEAD secondes de marge apparaît hors écran à droite', () => {
    expect(obstacleX(LEAD, 0)).toBeGreaterThan(950);
  });

  it('avance vers la gauche à la vitesse du jeu', () => {
    expect(obstacleX(10, 9) - obstacleX(10, 9.1)).toBeCloseTo(SPEED * 0.1, 5);
  });
});

describe('collision', () => {
  it('touche si le personnage est au sol sous un obstacle', () => {
    expect(isHit(CHARX, 0)).toBe(true);
  });

  it('ne touche pas si le personnage est assez haut', () => {
    expect(isHit(CHARX, OB_H)).toBe(false);
  });

  it("ne touche pas si l'obstacle est loin", () => {
    expect(isHit(CHARX + 100, 0)).toBe(false);
    expect(isHit(CHARX - 100, 0)).toBe(false);
  });

  it('détecte le passage derrière le personnage', () => {
    expect(hasPassed(CHARX - 60)).toBe(true);
    expect(hasPassed(CHARX)).toBe(false);
  });
});

describe('scénario complet : sauter au bon moment', () => {
  // On simule 60 images par seconde autour d'un obstacle qui doit toucher le personnage à t = 5 s.
  const hitTime = 5;
  const run = (jumpStart) => {
    for (let t = hitTime - 0.5; t < hitTime + 0.5; t += 1 / 60) {
      if (isHit(obstacleX(hitTime, t), heightAt(t, jumpStart))) return 'touché';
    }
    return 'franchi';
  };

  it('franchit avec un saut bien calé', () => {
    expect(run(hitTime - AIR / 2)).toBe('franchi');
  });

  it('tolère un petit décalage (0,12 s trop tôt ou trop tard)', () => {
    expect(run(hitTime - AIR / 2 - 0.12)).toBe('franchi');
    expect(run(hitTime - AIR / 2 + 0.12)).toBe('franchi');
  });

  it('est touché sans saut', () => {
    expect(run(-1)).toBe('touché');
  });

  it('est touché si le saut est beaucoup trop tard', () => {
    expect(run(hitTime + 0.2)).toBe('touché');
  });
});
