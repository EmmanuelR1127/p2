// Logique pure du saut et des collisions. Aucun accès au DOM.

import { AIR, JUMP_H, OB_W, OB_H, CHARX, SPEED, HERO_HALF } from './constants.js';

/**
 * Hauteur du personnage au-dessus du manche (px).
 * @param {number} now temps courant (s)
 * @param {number} jumpStart instant du début du saut, ou une valeur négative si au sol
 */
export function heightAt(now, jumpStart) {
  if (jumpStart < 0) return 0;
  const u = (now - jumpStart) / AIR;
  if (u < 0 || u > 1) return 0;
  return JUMP_H * 4 * u * (1 - u);
}

/** Position horizontale d'un obstacle qui touchera le personnage à l'instant hitTime. */
export function obstacleX(hitTime, now) {
  return CHARX + (hitTime - now) * SPEED;
}

/** Vrai si l'obstacle touche le personnage (alignés et personnage trop bas). */
export function isHit(x, height) {
  return Math.abs(x - CHARX) < OB_W / 2 + HERO_HALF && height < OB_H - 6;
}

/** Vrai si l'obstacle est passé derrière le personnage sans le toucher. */
export function hasPassed(x) {
  return x < CHARX - OB_W / 2 - 12;
}
