# Modèles de fiches et sauvegardes

L’application lit deux formats JSON UTF-8 : `.rpg_character_def` définit un modèle de fiche ; `.rpg_characters` contient les personnages d’une table et une copie de leur modèle. Les fichiers contiennent des données déclaratives, jamais du code. Ils sont validés avec Zod à l’ouverture.

## Créer un modèle `.rpg_character_def`

Partez de l’exemple ci-dessous ou d’une fiche intégrée : [COF V2](../cof-v2.rpg_character_def) et [Cats! La Mascarade](../cats-la-mascarade.rpg_character_def).

```json
{
  "version": "1.0.0",
  "name": "Les Veilleurs du pont",
  "schema": [
    { "id": "serment", "label": "Serment", "type": "text" },
    { "id": "vigilance", "label": "Vigilance", "type": "number" },
    { "id": "poste", "label": "Poste", "type": "select", "options": ["Porte", "Rempart"] }
  ],
  "layout": [
    { "label": "Patrouille", "direction": "grid", "fields": ["serment", "vigilance", "poste"] }
  ]
}
```

- `name` est le nom non vide du jeu. Le modèle ne contient ni `personnages` ni valeurs de personnage.
- `schema` déclare au plus 200 champs. Chaque champ a un `id` unique (lettre ASCII initiale, puis lettres ASCII, chiffres ou `_`), un `label` non vide et un `type` : `text`, `number` ou `select`. Seul `select` reçoit `options`, une liste non vide de chaînes non vides et distinctes.
- `nom`, `joueur`, `constructor` et `prototype` sont réservés. Le champ `niveau`, s’il existe, apparaît dans **Expérience** et doit quand même figurer dans `layout` si la disposition est déclarée.
- `layout` est facultatif. Il contient au plus 200 sections avec un `label` non vide, une `direction` (`vertical`, `horizontal` ou `grid`) et de 1 à 200 `fields`. Chaque champ déclaré doit y apparaître exactement une fois. Sans disposition, le jeu de champs numériques COF reçoit la disposition COF ; les autres schémas non vides utilisent une grille.

Enregistrez le fichier avec l’extension `.rpg_character_def`. Dans un nouveau fichier de table, cliquez sur **`+` → Importer un .rpg_character_def** avant de créer le premier personnage. L’application ne modifie pas le modèle importé, et éditer ce dernier ne met pas à jour les personnages déjà créés.

### Versions et migrations

| Composante | Quand la changer |
|---|---|
| `X` | Rupture de compatibilité dans le format partagé. Livrer dans le même changement une migration testée depuis chaque format précédemment pris en charge. |
| `Y` | Modification substantielle d’une fiche sans rupture du format : nouveau champ ou réorganisation, par exemple. Remettre `Z` à zéro. |
| `Z` | Correction propre à la fiche, par exemple un libellé. |

Le format actuel accepte les versions `1.Y.Z` valides. Une ancienne version numérique `1` est convertie en `"1.0.0"` en mémoire à l’import. Les versions mal formées ou de majeure non prise en charge sont refusées. Ces versions ne suivent pas celles de l’application ni celles des sauvegardes.

## Structure d’une sauvegarde `.rpg_characters`

Voir la [table d’exemple du Pont des Brumes](demo-pont-des-brumes.rpg_characters).

- `version` vaut `1` (nombre). `rpg` est le nom facultatif du jeu, copié du `name` du modèle s’il a été choisi.
- `schema` et `layout` suivent les mêmes règles que dans le modèle.
- `personnages` contient des objets avec `nom`, `joueur` et `valeurs`. Les deux noms sont obligatoires. `valeurs` doit contenir exactement une valeur du type attendu par champ, issue des options pour un `select`.
- Chaque personnage peut avoir un objet `experience` : `courant` est une liste d’entrées `{ "description": "...", "xp": null }` ; `historique` contient des séances `{ "date": "2026-12-13T10:00:00.000Z", "entrees": [...] }`. `xp` est un nombre ou `null`. Les totaux sont calculés, et les lignes de brouillon vides ne sont pas sauvegardées.

Faites une copie avant d’éditer une sauvegarde à la main. Après une modification du `schema`, adaptez aussi `layout` et les `valeurs` de chaque personnage. Les sauvegardes sans `layout` ou `experience` restent compatibles. Un fichier invalide est refusé sans remplacer la table en cours.
