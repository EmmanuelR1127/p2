# Guitar Runner

![CI/CD](https://github.com/EmmanuelR1127/p2/actions/workflows/ci-cd.yml/badge.svg)

Jeu de rythme dans le navigateur. Un bonhomme court sur un manche de guitare et saute par-dessus les obstacles qui apparaissent au rythme des basses de la musique. S'il rate le timing, il tombe.

**Jouer :**
- GitHub Pages : `https://emmanuelr1127.github.io/p2/`
- VM Azure (conteneur Docker + Nginx) : `http://guitar-runner-er.westeurope.cloudapp.azure.com/` (disponible quand la VM est allumée)

Détails de la mise en ligne : `docs/deploiement.md`.

- HTML, CSS et JavaScript pur : pas de moteur de jeu, pas de dépendance dans le navigateur.
- Importe n'importe quel MP3, WAV ou OGG : le fichier reste dans ton navigateur.
- Quatre morceaux originaux intégrés (générés par le code, sans droits d'auteur).
- Développé en **Spec-Driven Development**, testé, conteneurisé et déployé automatiquement.

## Lancer en local

```bash
npm install
npm start          # http://localhost:8080
npm run lint       # ESLint
npm test           # tests unitaires et de bout en bout (Vitest)
npm run build      # copie dans dist/
```

Avec Docker :

```bash
docker compose up --build    # http://localhost:8080
```

## Contrôles

| Action | Clavier | Mobile |
|---|---|---|
| Sauter | Espace, ↑, W ou Entrée | toucher l'écran |
| Démarrer, rejouer | Espace | toucher l'écran |
| Régler la difficulté | curseur « Sensibilité » | curseur « Sensibilité » |

## Méthode : Spec-Driven Development

Le code est la dernière étape. Dans l'ordre :

1. [`specs/00-constitution.md`](specs/00-constitution.md) : les principes du projet
2. [`specs/01-spec.md`](specs/01-spec.md) : ce que fait le jeu, avec les critères d'acceptation
3. [`specs/02-plan.md`](specs/02-plan.md) : l'architecture et les choix techniques
4. [`specs/03-tasks.md`](specs/03-tasks.md) : les tâches dans l'ordre

## Architecture et DevOps

Schémas : [`docs/architecture.md`](docs/architecture.md). Guide de mise en ligne : [`docs/deploiement.md`](docs/deploiement.md).

```
git push → lint + tests + build → image Docker (testée) → GitHub Pages (URL)
                                                       └→ GHCR → VM Azure (optionnel)
```

| Outil | Rôle |
|---|---|
| Git et GitHub | versionnage du code |
| GitHub Actions | CI/CD (`.github/workflows/ci-cd.yml`) |
| ESLint, Vitest | qualité et tests |
| Docker, Nginx | conteneur léger du site statique |
| GitHub Pages | URL publique sans serveur |
| GHCR | registre d'images |
| VM Azure | hébergement du conteneur (optionnel) |

## Structure

```
index.html, css/        interface
src/                    constants, physics, beat-detector, tracks, main
tests/                  tests unitaires et de bout en bout
specs/                  méthode SDD
docs/                   architecture et déploiement
Dockerfile, nginx.conf  conteneur
.github/workflows/      pipeline CI/CD
```

## Droits d'auteur

Aucun morceau protégé n'est dans ce dépôt. Les morceaux intégrés sont synthétisés par `src/tracks.js`. Les morceaux importés par l'utilisateur ne quittent pas son navigateur.
