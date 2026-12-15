# Architecture

GitHub affiche automatiquement les schémas Mermaid ci-dessous.

## Le jeu dans le navigateur

```mermaid
flowchart LR
    F[Fichier audio<br/>MP3, WAV, OGG] --> A[Analyse audio<br/>Web Audio, 60-150 Hz]
    A --> D[Détecteur de basses<br/>un pic = un obstacle]
    A --> L[Délai audio 1,5 s]
    L --> H[Haut-parleurs]
    D --> O[Obstacles<br/>arrivent en 1,5 s]
    E[Entrées<br/>Espace ou toucher] --> S[Saut et collisions]
    O --> S
    S --> R[Rendu canvas]
```

Le son est analysé tout de suite, mais joué 1,5 s plus tard. L'obstacle créé à la détection met 1,5 s à traverser l'écran : il arrive sur le personnage au moment où le coup de basse est entendu.

## Les modules

| Fichier | Rôle | Testé |
|---|---|---|
| `src/constants.js` | Valeurs partagées (vitesse, saut, retard audio) | indirectement |
| `src/physics.js` | Hauteur du saut, collisions | `tests/physics.test.js` |
| `src/beat-detector.js` | Détection de pic de basse | `tests/beat-detector.test.js` |
| `src/tracks.js` | Génération des morceaux WAV | `tests/tracks.test.js`, `tests/pipeline.test.js` |
| `src/main.js` | Boucle de jeu, rendu, audio, entrées | rendu et audio : test manuel |

## La chaîne CI/CD

```mermaid
flowchart TB
    P[git push sur main] --> T[Lint, tests, build]
    T --> D[Image Docker + test du conteneur]
    D --> G[GitHub Pages<br/>URL publique]
    D --> R[Image sur GHCR]
    R -. optionnel .-> V[VM Azure<br/>Docker, port 80]
    G --> U[Utilisateur / formateur]
    V --> U
```

Les tâches de qualité (lint, tests) bloquent tout le reste : si elles échouent, rien n'est publié.
