# Spécification : Guitar Runner

Statut : implémentée (v1.0). Dernière mise à jour : 15/12/2026.

## 1. Objectif

Un jeu de rythme dans le navigateur. Un personnage court sur le manche d'une guitare qui défile. Il saute par-dessus des obstacles qui apparaissent au rythme de la musique. S'il rate le timing, il tombe (Game Over).

## 2. Utilisateurs

- **Joueur** : ouvre l'URL sur ordinateur ou téléphone, choisit un morceau, joue.
- **Formateur / relecteur** : ouvre l'URL pour tester, lit les specs et voit le pipeline CI/CD.

## 3. Scénarios utilisateur et critères d'acceptation

### US-1 : Jouer avec un morceau intégré
*En tant que joueur, je veux lancer un morceau sans rien importer, pour tester tout de suite.*

- **Étant donné** la page ouverte, **quand** j'appuie sur « Rap/pop », « Électro », « Rock » ou « Démo simple », **alors** le morceau est prêt et le titre s'affiche.
- **Quand** j'appuie sur Espace ou que je touche l'écran, **alors** la partie démarre.
- Les morceaux sont générés par le code (aucun fichier audio dans le dépôt).

### US-2 : Importer mon morceau
*En tant que joueur, je veux importer un fichier audio de mon appareil.*

- **Quand** je clique sur « Importer un morceau » ou que je glisse un fichier sur la page, **alors** le fichier est chargé (MP3, WAV, OGG).
- Le fichier n'est envoyé à aucun serveur.
- Si le fichier est illisible, un message d'erreur s'affiche et le jeu reste utilisable.

### US-3 : Obstacles au rythme des basses
*En tant que joueur, je veux que les obstacles suivent la grosse caisse.*

- Les basses (60–150 Hz) sont analysées en temps réel.
- Un pic net de basse crée un obstacle.
- Deux obstacles sont séparés d'au moins 0,5 s (le saut dure 0,5 s).
- Le curseur « Sensibilité » règle l'écart minimum entre obstacles (de 0,5 s à 1,4 s).
- L'obstacle atteint le personnage au moment où le coup est **entendu** (retard audio de 1,5 s).

### US-4 : Sauter
- Espace, ↑, W, Entrée ou toucher l'écran déclenchent un saut.
- Un saut dure 0,5 s et monte à 125 px.
- Un appui pendant un saut est mémorisé 0,15 s et déclenché à l'atterrissage.

### US-5 : Perdre et rejouer
- Toucher un obstacle (personnage trop bas) déclenche la chute et le Game Over.
- Le score (obstacles franchis) et le meilleur score s'affichent.
- Espace ou toucher relance la partie depuis le début du morceau.
- À la fin du morceau, un écran « Bravo » s'affiche.

### US-6 : Mettre en ligne automatiquement
- À chaque `git push` sur `main`, la CI lance ESLint, les tests et la construction de l'image Docker.
- Si la CI est verte, le jeu est publié sur GitHub Pages (URL publique).
- L'image est envoyée sur GitHub Container Registry, puis déployée automatiquement sur une VM Azure (`guitar-runner-er`, région `westeurope`) où Nginx sert le jeu sur le port 80.
- Le déploiement sur la VM n'a lieu que si la variable `DEPLOY_VM` vaut `true` ; sinon seul GitHub Pages est mis à jour.
- Le pipeline se connecte à la VM avec une clé SSH dédiée, stockée dans les secrets GitHub.

## 4. Exigences non fonctionnelles

| Id | Exigence |
|---|---|
| NF-1 | 60 images par seconde sur un téléphone récent. |
| NF-2 | Chargement instantané : application statique de quelques dizaines de Ko. |
| NF-3 | Fonctionne sur Chrome, Firefox, Safari (ordinateur et mobile). |
| NF-4 | Aucune dépendance exécutée dans le navigateur. |
| NF-5 | Couverture des tests sur la logique pure (détecteur, physique, génération de morceaux). |

## 5. Hors périmètre (v1)

Comptes utilisateurs, classement en ligne, éditeur de niveaux, fichier de rythme JSON (option B de la synthèse), monitoring (Sentry, Grafana).

## 6. Questions ouvertes

- Ajouter un fichier de rythme JSON pour caler des morceaux préparés (option B) ?
- Ajouter du monitoring d'erreurs côté client ?
