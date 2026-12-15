# Plan technique

Répond à `01-spec.md` en respectant `00-constitution.md`.

## 1. Architecture

```
Navigateur
├── index.html + css/style.css        interface (boutons, curseur)
└── src/
    ├── main.js            boucle de jeu, rendu canvas, branchement audio et entrées
    ├── beat-detector.js   détection de pic de basse (fonction pure)
    ├── physics.js         saut, collision, score (fonctions pures)
    ├── tracks.js          génération de morceaux WAV (fonctions pures)
    └── constants.js       valeurs partagées (vitesse, durée de saut, retard audio)
```

Voir les schémas dans `docs/architecture.md`.

## 2. Décisions

| Sujet | Décision | Raison |
|---|---|---|
| Rendu | Canvas 2D + `requestAnimationFrame` | Pas de moteur de jeu, très léger (constitution 1). |
| Synchronisation | `AnalyserNode` sur le son brut, `DelayNode` de 1,5 s vers les haut-parleurs | L'obstacle naît à la détection et arrive 1,5 s plus tard, quand le coup est entendu. |
| Détection | Énergie moyenne en dB sur 60–150 Hz, pic si > moyenne + écart-type sur 1,5 s | Les morceaux modernes saturent les basses : un seuil sur la valeur brute ne fonctionne pas. |
| Écart minimum | 0,5 s à 1,4 s selon la sensibilité | Le saut dure 0,5 s, un obstacle plus proche serait infranchissable. |
| Morceaux intégrés | Synthèse WAV 16 bits mono 22 050 Hz en JavaScript | Pas de droits d'auteur, aucun fichier audio à héberger. |
| Modules | ES modules natifs (`type="module"`) | Pas d'outil de build, testable avec Vitest. |
| Tests | Vitest sur les modules purs | Rapide, sans navigateur. |
| Lint | ESLint (config plate) | Demandé par la synthèse. |
| Conteneur | Image `nginx:alpine` servant les fichiers statiques | Image de quelques Mo. |
| CI/CD | GitHub Actions | Intégré au dépôt, rien à installer. |
| Hébergement | GitHub Pages (URL de secours) et VM Azure + Docker (`guitar-runner-er`, `westeurope`) | Une URL sans coût, et un déploiement conteneur réel pour la démonstration DevOps. |
| Accès de la CI à la VM | Clé SSH dédiée (ed25519) dans les secrets GitHub | Ne jamais exposer la clé personnelle. |

## 3. Détection de basse (contrat)

Entrée : `eDb` (énergie moyenne en dB, 60–150 Hz), `now` (secondes), `sensibilité` (0 à 100).
Sortie : `true` si un obstacle doit apparaître.

Un obstacle est créé si **toutes** ces conditions sont vraies :
1. Au moins 30 mesures d'historique (~0,5 s).
2. `eDb > moyenne + max(écart-type, 1 dB)` sur les 90 dernières mesures.
3. `eDb` dépasse de 0,5 dB la moyenne des 4 mesures précédentes (front montant).
4. `eDb > -80 dB` (pas de silence).
5. Écart depuis le dernier obstacle ≥ `max(0,5 ; 0,45 + (100 - sensibilité) / 100 × 0,9)` secondes, plafonné à 1,4 s.

## 4. Pipeline CI/CD

```
git push → CI (lint, tests, build Docker)
                 └─ si main : Pages (URL publique)
                 └─ si main : image → GHCR → VM Azure (si secrets présents)
```

Détails dans `docs/deploiement.md`.

## 5. Risques

| Risque | Parade |
|---|---|
| Latence audio différente selon l'appareil | On ajoute `outputLatency` au retard quand le navigateur l'expose. |
| Morceau sans basses marquées | Le curseur de sensibilité, et les morceaux intégrés pour la démonstration. |
| Lecture audio bloquée avant un geste utilisateur | L'audio est créé au clic sur un bouton ou au premier appui. |
| Droits d'auteur | Aucun morceau dans le dépôt (constitution 5). |
