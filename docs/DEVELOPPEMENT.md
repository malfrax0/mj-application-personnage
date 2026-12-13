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

- Pour une modification de l’interface ou du modèle, lancez `npm run build`. Pour les changements partagés avec Android, lancez ensuite `npm run android:build`. N’exécutez pas ces commandes ni `npm run desktop:build` en parallèle dans un même dossier : elles écrivent dans `dist/`.
- Vérifiez les comportements interactifs dans Chromium ou Electron avec un profil temporaire et des données fictives. Un APK compilé ne remplace pas un essai sur appareil.
- Pour les définitions de jeu, consultez le [guide des formats](FORMATS.md) et la [compétence du projet](../.github/skills/rpg-character-def/SKILL.md) ; toute rupture de compatibilité exige une migration testée.

## Construire et publier avec GitHub Actions

Le [workflow APK et AppImage](../.github/workflows/packages.yml) lance les tests, puis construit l’APK de débogage et l’AppImage Linux x86‑64 dans deux jobs isolés. Il se lance sur les pushes vers `main`, les pull requests ciblant `main`, les tags de version et manuellement depuis **Actions → APK et AppImage → Run workflow**. Les deux fichiers sont téléchargeables séparément dans les artefacts du run.

Pour publier les deux fichiers sur [GitHub Releases](https://github.com/malfrax0/mj-application-personnage/releases), mettez à jour les versions de l’application si nécessaire, puis poussez un tag `vX.Y.Z` sur le commit à publier (par exemple `v1.0.0`). Le workflow crée la release seulement si les tests et les deux builds réussissent. Une release existante n’est pas écrasée.

L’APK n’est pas destiné au Play Store. GitHub Actions utilise une clé de débogage du runner, qui peut différer d’un build à l’autre ; Android peut donc refuser une mise à jour sur place. Aucune clé de distribution ni aucun secret supplémentaire ne sont nécessaires.

Voir aussi : [Architecture](ARCHITECTURE.md) · [Sécurité](CYBERSECURITY.md) · [Règles UX/UI](UX_UI_RULES.md) · [Règles de validation](HARNESS_RULES.md).
