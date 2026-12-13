# Personnages RPG

Application locale de fiches de personnage pour Linux (Electron) et Android (Capacitor). Les noms du personnage et du joueur sont obligatoires à la création et s'affichent en lecture seule dans l'en-tête de la fiche. Les autres champs sont définis par le fichier.

## Linux

Prérequis : Node.js et npm.

```sh
npm ci
npm run desktop
```

## Android

Prérequis : Android SDK, Java 17 et Node.js.

```sh
npm ci
npm run android:build
```

L'APK de test est créé dans `android/app/build/outputs/apk/debug/app-debug.apk`. Il est signé avec une clé de développement : il n'est pas destiné à une publication en production. L'installer sur un appareil Android avec `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`, ou transférer l'APK sur l'appareil.

## Utilisation

Les commandes **Nouveau fichier**, **Ouvrir**, **Enregistrer** et **Enregistrer sous** se trouvent dans le menu **Fichier** : dans la barre de menu sur ordinateur, ou dans la barre inférieure sur Android. Le bouton `+` ajoute un personnage et la corbeille de sa carte le supprime après confirmation. La création du premier personnage nécessite un enregistrement immédiat ; si celui-ci est annulé ou échoue, le personnage n'est pas ajouté.

Sur ordinateur, les fiches sont affichées côte à côte : six fiches tiennent simultanément en largeur à 1920 × 1080. La zone des fiches défile verticalement et horizontalement, tandis que la liste des personnages reste fixe en haut. Sur Android, une seule fiche est affichée : balayez-la vers la gauche ou la droite, ou utilisez les flèches dans la barre supérieure. La navigation boucle du dernier personnage au premier et inversement.

À la création du premier personnage d'un nouveau fichier, choisissez **COF V2**, **Cats! La Mascarade**, ou importez une définition **.rpg_character_def**. Un seul jeu est utilisé par fichier ; les personnages suivants reprennent automatiquement ses champs. Le nom du jeu, le schéma et la disposition sont enregistrés dans le `.rpg_characters` : la définition originale n'est plus nécessaire. Annuler l'enregistrement initial laisse le fichier précédent intact. Les anciens fichiers conservent leurs champs ; pour un ancien fichier vide personnalisé, le choix **Schéma du fichier actuel** est proposé.

Sur Linux et Android, les modifications sont ensuite enregistrées dans le fichier automatiquement, 5 secondes après la dernière modification valide. **Fichier → Enregistrement automatique** permet de désactiver ou réactiver cette fonction ; le choix est conservé sur l'appareil. La réactivation programme les modifications en attente. **Enregistrer** écrit immédiatement ; **Enregistrer sous** permet de choisir un autre fichier. L'enregistrement du premier personnage reste obligatoire même si l'automatisme est désactivé. Une icône de sauvegarde apparaît pendant l'écriture, au minimum une seconde. Android utilise son sélecteur de documents système ; les fournisseurs de fichiers doivent autoriser l'écriture.

Le menu **Affichage → Mode sombre** active ou désactive le thème sombre. Sans choix enregistré, l'application suit le thème du système ; le choix manuel est conservé sur l'appareil.

Chaque section d'une fiche, y compris **Expérience**, peut être repliée ou dépliée via son titre. Les sections sont ouvertes par défaut, sauf la grille **Compétences**. Chaque personnage conserve son propre état tant que le fichier reste ouvert, sans modifier les valeurs saisies.

Chaque personnage possède une section **Expérience**, avec son niveau (si le schéma contient `niveau`), son total d'XP et le total de la séance en cours. Saisissez une action dans la ligne vide : une nouvelle ligne vide apparaît au-dessous. La valeur d'XP est facultative et peut être renseignée plus tard. Le total général additionne la séance en cours et l'historique. **Nouvelle session** archive la liste du seul personnage sélectionné, même si certaines valeurs sont encore vides, puis ouvre une nouvelle liste. La ligne vide n'est pas enregistrée dans l'historique. Les entrées archivées restent consultables et modifiables ; leurs changements actualisent les totaux. Le niveau reste modifiable manuellement.

Une copie locale est mise à jour immédiatement pendant l'édition, même si l'enregistrement automatique est désactivé. Elle ne remplace pas l'enregistrement dans un fichier et peut disparaître si les données de l'application sont effacées ou l'application désinstallée. Si l'application est fermée avant les 5 secondes ou si une écriture échoue, les dernières modifications valides restent dans cette copie, mais pas nécessairement dans le fichier. Après un redémarrage, la copie locale est restaurée, mais il faut choisir de nouveau une destination avec **Enregistrer** ou **Enregistrer sous**. Pour éviter de perdre une copie locale modifiée, ne pas rouvrir l'ancien fichier avant de l'avoir enregistrée.

La version navigateur (`npm run dev`) est utile pour développer, mais ne peut pas réécrire directement un fichier : l'enregistrement automatique y est désactivé et **Enregistrer** télécharge une copie.

## Format

Le fichier est du JSON UTF-8 : le schéma déclaratif précède les personnages. L'application construit sa validation avec Zod ; le fichier ne contient pas de code exécutable. Voir `exemple.rpg_characters`.

- `version` vaut `1`.
- `rpg` est le nom facultatif du jeu choisi ; les fichiers anciens sans ce champ restent compatibles.
- `schema` est une liste de champs. Chaque champ a un `id` unique (lettres, chiffres et `_`, commençant par une lettre), un `label` et un `type` : `text`, `number`, ou `select`.
- Un champ `select` a aussi une liste non vide d'`options` textuelles distinctes.
- `layout` est une liste facultative de sections, dans leur ordre d'affichage. Chaque section possède un `label`, une `direction` (`vertical`, `horizontal` ou `grid`) et une liste `fields` d'identifiants de champs. Tous les champs du schéma doivent apparaître exactement une fois. Les sections horizontales et les grilles s'adaptent à la largeur de l'écran.
- `personnages` contient des objets avec `nom`, `joueur` et `valeurs`. Ces deux noms sont obligatoires. `valeurs` doit contenir exactement une valeur du bon type pour chaque identifiant du schéma ; pour `select`, elle doit appartenir aux options.
- Chaque personnage peut aussi avoir un objet `experience` : `courant` est une liste d'entrées `{ "description": "...", "xp": null }` ; `historique` contient des objets `{ "date": "2026-12-13T10:00:00.000Z", "entrees": [...] }`. Une valeur `xp` est un nombre ou `null` si elle n'a pas encore été attribuée. Le total est calculé à partir de ces entrées et n'est pas stocké séparément.

Le schéma et la disposition sont modifiés dans le fichier avec un éditeur de texte, pas depuis l'interface. Modifier le schéma exige de mettre à jour les valeurs de tous les personnages et, le cas échéant, la disposition. L'ouverture d'un fichier invalide est refusée sans remplacer la fiche en cours.

Les anciens fichiers sans `layout` ou sans `experience` restent compatibles. Le schéma COF par défaut présente les caractéristiques verticalement, les attaques horizontalement, les autres valeurs verticalement et le niveau dans la section expérience. Pour les autres schémas, les champs sont affichés selon la disposition choisie, sauf `niveau`, qui apparaît toujours dans la section expérience.

### Définitions de jeu

Un `.rpg_character_def` est du JSON UTF-8 contenant `version` (une chaîne comme `"1.0.0"`), `name` (nom du jeu), `schema` et éventuellement `layout`, avec les mêmes règles que ci-dessus. Il ne contient ni `personnages` ni valeurs de personnage.

Dans `X.Y.Z`, `X` identifie le format et change uniquement lors d'une rupture de compatibilité, avec une migration obligatoire. `Y` évolue lors d'une modification de la fiche dans le même format (par exemple l'ajout d'un champ ou la réorganisation de sections) et remet `Z` à zéro ; `Z` évolue pour les corrections de la fiche (par exemple un libellé).

L'application accepte les versions `1.Y.Z` valides et convertit l'ancienne version numérique `1` en `"1.0.0"` à l'import, sans réécrire le fichier source. Les définitions invalides ou de version majeure non prise en charge sont refusées. Les sauvegardes `.rpg_characters` gardent leur propre version numérique `1` et ne sont pas mises à jour lorsqu'une définition est modifiée.

**COF V2** et **Cats! La Mascarade** sont intégrés à l'application et ne nécessitent aucun import. Leurs définitions sont aussi disponibles dans [cof-v2.rpg_character_def](./cof-v2.rpg_character_def) et [cats-la-mascarade.rpg_character_def](./cats-la-mascarade.rpg_character_def). Pour importer une définition, utilisez le bouton d'import dans le choix du jeu lors de la création du premier personnage. Pour créer votre propre définition, voir [exemple.rpg_character_def](./exemple.rpg_character_def).

```sh
npm test
```

## Développement

Avant toute modification, lire `AGENTS.md` et les documents obligatoires de `docs/`. Leurs journaux de décision doivent être mis à jour lorsqu'un changement les concerne.
