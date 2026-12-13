# Développement et tests

Les étapes pour [lancer et compiler l’application](../README.md#lancer-et-compiler) sont dans le guide principal. Pour contribuer, commencez par lire [AGENTS.md](../AGENTS.md) et les documents obligatoires qu’il indique.

## Lancer les tests

Depuis le dossier du projet :

```sh
npm ci
npm test
```

Le projet utilise le lanceur de tests intégré à Node.js. Pour cibler, par exemple, les tests de formats, de migration et de calcul d’XP :

```sh
node --test test/model.test.js
```

## Vérifier une modification

- Pour une modification de l’interface ou du modèle, lancez `npm run build`. Pour les changements partagés avec Android, lancez ensuite `npm run android:build`. Ne les lancez pas en parallèle : les deux écrivent dans `dist/`.
- Vérifiez les comportements interactifs dans Chromium ou Electron avec un profil temporaire et des données fictives. Un APK compilé ne remplace pas un essai sur appareil.
- Pour les définitions de jeu, consultez le [guide des formats](FORMATS.md) et la [compétence du projet](../.github/skills/rpg-character-def/SKILL.md) ; toute rupture de compatibilité exige une migration testée.

Voir aussi : [Architecture](ARCHITECTURE.md) · [Sécurité](CYBERSECURITY.md) · [Règles UX/UI](UX_UI_RULES.md) · [Règles de validation](HARNESS_RULES.md).
