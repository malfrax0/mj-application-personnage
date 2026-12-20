# 🎲 Personnages RPG

**L’écran du MJ pour les fiches et les XP de toute la table.**

Brune tient le pont. Ortie déchiffre les runes. Miette négocie avec le troll alors que personne n’avait prévu de négociation. Gardez leurs fiches sous les yeux et notez leurs exploits sans interrompre la partie.

Personnages RPG est une application pour **Linux, Windows, macOS et Android**, sans compte ni serveur. Choisissez **Chroniques Oubliées Fantasy V2 (COF V2)**, **Cats! La Mascarade** ou votre propre modèle de fiche.

[Préparer la table](#préparer-la-table) · [Jouer une séance](#jouer-une-séance) · [Lancer et compiler](#lancer-et-compiler)

[![Six fiches COF V2 côte à côte, avec leurs caractéristiques et les XP de la séance](docs/screenshots/table-cof.png)](docs/screenshots/table-cof.png)

*La table du Pont des Brumes : six fiches COF V2 en parallèle, en thème parchemin. Cliquez sur l’image pour l’agrandir.*

Les nouveaux fichiers COF V2 affichent sept caractéristiques : Force, Agilité, Constitution, Intelligence, Perception, Volonté et Charisme. Les fichiers existants conservent leurs caractéristiques d’origine.

## Préparer la table

1. **Ouvrez une table existante** avec **Fichier → Ouvrir**, ou partez de zéro avec **Fichier → Nouveau fichier**. Pour essayer les six fiches de la capture, téléchargez une copie du [Pont des Brumes](docs/demo-pont-des-brumes.rpg_characters) et ouvrez-la.
2. **Ajoutez votre premier personnage** avec **`+`**. Choisissez COF V2 ou Cats! La Mascarade, ou cliquez sur **Importer un .rpg_character_def** pour utiliser un modèle maison. Un seul jeu par fichier : les personnages suivants reprennent le même modèle.
3. **Donnez un nom au personnage et à son joueur**, puis enregistrez le fichier de la table. Sans ce premier enregistrement, le personnage n’est pas créé. Les deux noms restent visibles dans l’en-tête de la fiche, en lecture seule.
4. **Rassemblez le groupe** avec **`+`**. La corbeille dans la barre des personnages permet de retirer une fiche après confirmation.

## Jouer une séance

### Gardez les bonnes fiches sous les yeux

- **Sur ordinateur**, les fiches s’alignent côte à côte : jusqu’à six tiennent en largeur à 1920 × 1080. Cliquez sur un personnage dans la barre du haut pour retrouver sa fiche.
- **Sur Android**, une fiche s’affiche à la fois. Balayez vers la gauche ou la droite, ou utilisez les flèches. Après le dernier personnage, on revient au premier.
- **Cliquez sur le titre d’une section** pour la replier. Les longues grilles **Compétences** démarrent fermées. Quand les bougies s’allument, passez par **Affichage → Mode sombre**.

### Distribuez les XP, même après la partie

Dans **Expérience**, notez un exploit dans la ligne vide. Une nouvelle ligne apparaît aussitôt. Pas encore décidé si négocier avec le troll vaut 20 ou 50 XP ? Laissez le montant vide et revenez-y plus tard.

La fiche affiche le total de la séance et le total cumulé. **Nouvelle session** archive la séance de ce personnage, pas celle de toute la table. Vous pouvez rouvrir les séances passées, corriger une entrée et voir les totaux se recalculer.

<a href="docs/screenshots/cats-mobile.png"><img src="docs/screenshots/cats-mobile.png" alt="Fiche de Minuit en thème sombre, avec son identité, ses XP et les menus mobiles" width="360"></a>

*Minuit enquête sur les toits du port. Capture en vue mobile dans Chromium, en thème sombre.*

### Sauvegardez avant de plier l’écran du MJ

Dans l’application de bureau et sur Android, l’enregistrement automatique écrit dans le fichier **5 secondes après la dernière modification valide**, si une destination est disponible. Vous pouvez le désactiver dans **Fichier**. Pour enregistrer sans attendre, choisissez **Enregistrer** ; pour garder un état avant l’arrivée du dragon, choisissez **Enregistrer sous**.

> **Astuce de MJ :** après un redémarrage, l’application peut restaurer une copie locale. Si elle contient des changements récents, enregistrez-la avant de rouvrir une ancienne sauvegarde. La copie locale ne remplace pas votre fichier de campagne.

## Lancer et compiler

Au démarrage, l’application de bureau installée consulte la dernière version stable sur GitHub, sans envoyer vos fiches. Elle fonctionne aussi hors ligne. **Plus tard** reporte la proposition au prochain démarrage. Après votre accord, l’application télécharge le paquet et vérifie son empreinte SHA-256 publiée par GitHub.

- **Linux** : l’AppImage est remplacée sur place si vous en êtes propriétaire et pouvez écrire dans son dossier. Relancez-la pour utiliser la mise à jour.
- **Windows** : enregistrez votre travail avant de choisir **Quitter et installer**.
- **macOS** : dans l’image disque qui s’ouvre, faites glisser l’application dans Applications après avoir quitté la version précédente.

Pour installer sans Node.js, téléchargez le paquet de votre système depuis [GitHub Releases](https://github.com/malfrax0/mj-application-personnage/releases).

- **Linux :** rendez l’AppImage exécutable (`chmod +x personnages-rpg-*-linux-x86_64.AppImage`), puis ouvrez-la.
- **Windows x64 :** ouvrez l’installateur `-windows-x64-setup.exe`. Windows SmartScreen peut afficher un avertissement, car l’installateur n’est pas signé.
- **macOS :** ouvrez le `.dmg` `-macos-arm64` pour un Mac Apple Silicon, ou `-macos-x64` pour un Mac Intel. Faites glisser l’application dans **Applications**. Le paquet n’est pas notarié : macOS peut bloquer son premier lancement.
- **Android :** transférez l’APK sur l’appareil et ouvrez-le. Si Android refuse une mise à jour à cause d’une signature différente, exportez vos sauvegardes avant de désinstaller la version précédente : la désinstallation peut effacer la copie locale.

Exécutez les commandes depuis le dossier du projet. Installez **Node.js 22.12+** et npm.

### Linux, Windows et macOS · ouvrir l’application de bureau

```sh
npm ci
npm run desktop
```

Cette commande compile l’interface et lance Electron.

Pour construire un paquet dans `release/`, utilisez `npm run desktop:build` sur Linux, `npm run desktop:build:win` sur Windows, ou `npm run desktop:build:mac` sur un Mac (architecture de la machine).

### Android · compiler et installer l’APK

Installez également un **JDK 17** et le **SDK Android API 34**.

```sh
npm ci
npm run android:build
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Le résultat est un APK de débogage. Avec un appareil connecté et le débogage USB activé, utilisez `adb` ; sinon, transférez l’APK sur l’appareil pour l’installer.

### Navigateur · essayer ou compiler l’interface

```sh
npm ci
npm run dev
```

Ouvrez l’adresse affichée dans le terminal. Dans le navigateur, **Enregistrer** télécharge une copie : il ne réécrit pas le fichier d’origine. Pour compiler l’interface sans la lancer, utilisez `npm run build` ; le résultat se trouve dans `dist/`.

## Dans les coulisses

- [Créer une fiche personnalisée : formats, exemples et migrations](docs/FORMATS.md)
- [Développer et lancer les tests](docs/DEVELOPPEMENT.md)
