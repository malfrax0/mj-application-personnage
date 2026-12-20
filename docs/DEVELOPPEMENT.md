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

- Pour une modification de l’interface ou du modèle, lancez `npm run build`. Pour les changements partagés avec Android, lancez ensuite `npm run android:build`. N’exécutez pas ces commandes ni les commandes de packaging de bureau en parallèle dans un même dossier : elles écrivent dans `dist/`.
- Vérifiez les comportements interactifs dans Chromium ou Electron avec un profil temporaire et des données fictives. Un APK compilé ne remplace pas un essai sur appareil.
- Pour les définitions de jeu, consultez le [guide des formats](FORMATS.md) et la [compétence du projet](../.github/skills/rpg-character-def/SKILL.md) ; toute rupture de compatibilité exige une migration testée.

## Construire et publier avec GitHub Actions

Le [workflow Paquets multiplateformes](../.github/workflows/packages.yml) lance les tests, puis produit cinq artefacts séparés : l’APK Android de débogage, l’AppImage Linux x86‑64, l’installateur Windows x64 et deux images disque macOS (Apple Silicon et Intel). Chaque paquet de bureau est compilé sur un runner de son système et de son architecture. Le workflow se lance sur les pushes vers `main`, les pull requests ciblant `main`, les tags de version et manuellement depuis **Actions → Paquets multiplateformes → Run workflow**.

Le job Android installe explicitement les outils en ligne de commande et le SDK 34 : `sdkmanager` n’a pas besoin d’être préinstallé sur le runner.

Si Maven Central répond `HTTP 429` pendant la compilation Android, le job réessaie Gradle après 30 secondes, puis après 60 secondes si nécessaire. Si la limite persiste, relancez le job plus tard. Les autres erreurs de compilation ne déclenchent pas de nouvel essai automatique.

Pour publier les fichiers sur [GitHub Releases](https://github.com/malfrax0/mj-application-personnage/releases), préparez une nouvelle version avec `npm version X.Y.Z --no-git-tag-version`, puis poussez un tag `vX.Y.Z` sur le commit correspondant. La CI vérifie la correspondance avec `package.json`. Le workflow crée la release seulement si les tests et tous les builds réussissent. Une release existante n’est pas écrasée.

Seuls les paquets de bureau installés interrogent GitHub au lancement, pas `npm run desktop`. Conservez les noms de paquets définis dans `electron-builder.yml` en phase avec `electron/updates.cjs`. Pour vérifier une publication, lancez une version antérieure équipée du mécanisme, refusez une fois, relancez et acceptez, puis vérifiez la version après installation.


L’APK n’est pas destiné au Play Store. GitHub Actions utilise une clé de débogage du runner, qui peut différer d’un build à l’autre ; Android peut donc refuser une mise à jour sur place. L’installateur Windows n’est pas signé ; les apps macOS ont une signature ad hoc, sans certificat Developer ID ni notarisation. Aucune clé de distribution ni aucun secret supplémentaire ne sont nécessaires.

Voir aussi : [Architecture](ARCHITECTURE.md) · [Sécurité](CYBERSECURITY.md) · [Règles UX/UI](UX_UI_RULES.md) · [Règles de validation](HARNESS_RULES.md).
