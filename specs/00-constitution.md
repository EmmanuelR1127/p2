# Constitution du projet

Règles qui s'appliquent à toutes les décisions techniques. Chaque spec, plan et tâche doit les respecter.

## Principes

1. **Application légère, sans moteur de jeu.** HTML, CSS et JavaScript pur. Rendu avec un `<canvas>` et `requestAnimationFrame`. Aucune dépendance à l'exécution (zéro librairie dans le navigateur).
2. **Logique testable séparée du rendu.** Tout ce qui décide (détection des basses, saut, collision, génération de morceaux) vit dans des fonctions pures, sans accès au DOM ni à l'audio du navigateur. Le rendu et l'audio ne servent qu'à les brancher.
3. **Synchronisation audio d'abord.** Un obstacle doit arriver sur le personnage au moment où le coup de basse est entendu. On analyse le son en avance et on le joue avec un retard fixe.
4. **Vie privée.** Le morceau importé reste dans le navigateur. Rien n'est envoyé à un serveur, rien n'est stocké.
5. **Droits d'auteur.** Aucun morceau protégé dans le dépôt. Les morceaux fournis sont générés par le code. Tout morceau externe est importé par l'utilisateur.
6. **La CI doit être verte avant tout déploiement.** Lint, tests et build Docker passent avant que la version ne soit publiée.
7. **Aucun secret dans le code.** Clés, mots de passe et adresses privées sont dans les *secrets* GitHub.
8. **Simplicité.** Si une fonctionnalité demande plus d'une page de spec, elle est découpée ou repoussée.

## Méthode

Spec-Driven Development : on écrit la spec (`01-spec.md`), puis le plan (`02-plan.md`), puis les tâches (`03-tasks.md`), et seulement ensuite le code. Un changement de comportement commence par une modification de la spec.
