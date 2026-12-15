// Valeurs partagées par la logique et le rendu (voir specs/02-plan.md)

export const W = 960;
export const H = 540;
export const GROUND = 350; // ligne du dessus du manche
export const NECK_H = 120;
export const CHARX = 190; // position horizontale fixe du personnage
export const SPEED = 520; // pixels par seconde

// Un obstacle naît à droite de l'écran et met LEAD secondes pour atteindre le personnage.
// Le son est joué avec ce même retard : on entend le coup quand l'obstacle arrive.
export const LEAD = (W + 30 - CHARX) / SPEED;

export const AIR = 0.5; // durée d'un saut (s)
export const JUMP_H = 125; // hauteur maximale du saut (px)
export const JUMP_BUFFER = 0.15; // un appui juste avant l'atterrissage est mémorisé (s)

export const OB_W = 26;
export const OB_H = 54;
export const HERO_HALF = 11; // demi-largeur de collision du personnage

export const MIN_GAP = 0.5; // écart minimum entre deux obstacles (s)
export const MAX_GAP = 1.4; // écart maximum imposé par le curseur de sensibilité (s)
