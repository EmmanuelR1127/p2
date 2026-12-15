# Tâches

Ordre d'exécution. `[x]` = fait.

## Phase 1 : fondations
- [x] T1 Initialiser le dépôt, `.gitignore`, `package.json`
- [x] T2 Configurer ESLint (config plate)
- [x] T3 Configurer Vitest

## Phase 2 : logique pure (avec tests d'abord)
- [x] T4 `constants.js` : vitesse, durée et hauteur de saut, retard audio
- [x] T5 `physics.js` : hauteur du saut, collision, passage d'obstacle
- [x] T6 Tests `physics.test.js` (US-4, US-5)
- [x] T7 `beat-detector.js` : détection de pic, écart minimum, sensibilité
- [x] T8 Tests `beat-detector.test.js` (US-3)
- [x] T9 `tracks.js` : génération de morceaux WAV et préréglages
- [x] T10 Tests `tracks.test.js` (US-1)

## Phase 3 : jeu
- [x] T11 `index.html` et `css/style.css`
- [x] T12 `main.js` : graphe audio (analyse + retard), import de fichier, glisser-déposer
- [x] T13 `main.js` : boucle de jeu, entrées clavier et tactile, états (prêt, jeu, perdu, gagné)
- [x] T14 `main.js` : rendu (manche, cordes, bonhomme, obstacles, particules, spectre)

## Phase 4 : DevOps
- [x] T15 `Dockerfile` et `nginx.conf`
- [x] T16 Workflow CI (lint, tests, build Docker)
- [x] T17 Workflow CD : GitHub Pages
- [x] T18 Workflow CD : image GHCR et déploiement VM Azure (optionnel)

## Phase 5 : documentation
- [x] T19 `README.md`
- [x] T20 `docs/architecture.md` (schémas Mermaid)
- [x] T21 `docs/deploiement.md` (guide pas à pas)

## Suite possible
- [ ] T22 Fichier de rythme JSON (option B)
- [ ] T23 Monitoring d'erreurs (Sentry) et métriques
- [ ] T24 HTTPS sur la VM (Caddy)
