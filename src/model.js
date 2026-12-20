import { z } from "zod";

const fieldId = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/)
  .refine((id) => !["nom", "joueur", "constructor", "prototype"].includes(id), "Identifiant réservé");

const fieldSchema = z.discriminatedUnion("type", [
  z.object({ id: fieldId, label: z.string().min(1), type: z.literal("text") }).strict(),
  z.object({ id: fieldId, label: z.string().min(1), type: z.literal("number") }).strict(),
  z.object({
    id: fieldId, label: z.string().min(1), type: z.literal("select"),
    options: z.array(z.string().min(1)).min(1).refine((items) => new Set(items).size === items.length, "Options dupliquées")
  }).strict()
]);

const layoutSectionSchema = z.object({
  label: z.string().min(1),
  direction: z.enum(["vertical", "horizontal", "grid"]),
  fields: z.array(z.string()).min(1).max(200)
}).strict();

const experienceEntrySchema = z.object({
  description: z.string(),
  xp: z.number().finite().nullable()
}).strict();

const experienceSchema = z.object({
  courant: z.array(experienceEntrySchema),
  historique: z.array(z.object({
    date: z.iso.datetime(),
    entrees: z.array(experienceEntrySchema)
  }).strict())
}).strict();

const cofLayout = [
  { label: "Caractéristiques", direction: "vertical", fields: ["force", "agilite", "constitution", "intelligence", "perception", "volonte", "charisme"] },
  { label: "Attaques", direction: "horizontal", fields: ["contact", "distance", "magique"] },
  { label: "Autres", direction: "vertical", fields: ["chance", "initiative", "defense", "recuperation"] },
  { label: "Expérience", direction: "horizontal", fields: ["niveau"] }
];
const legacyCofLayout = [
  { ...cofLayout[0], fields: ["force", "dexterite", "constitution", "intelligence", "sagesse", "charisme"] },
  ...cofLayout.slice(1)
];

const characterFileVersion = 1;
const fileSchema = z.object({
  version: z.literal(characterFileVersion),
  rpg: z.string().trim().min(1).optional(),
  schema: z.array(fieldSchema).max(200).refine(
    (fields) => new Set(fields.map((field) => field.id)).size === fields.length,
    "Identifiants de champ dupliqués"
  ),
  layout: z.array(layoutSectionSchema).max(200).optional(),
  personnages: z.array(z.object({
    nom: z.string().trim().min(1),
    joueur: z.string().trim().min(1),
    valeurs: z.record(z.string(), z.union([z.string(), z.number().finite()])),
    experience: experienceSchema.optional()
  }).strict()).max(1000)
}).strict().superRefine((data, ctx) => {
  const allowed = new Set(data.schema.map((field) => field.id));
  if (data.layout) {
    const seen = new Set();
    for (const [sectionIndex, section] of data.layout.entries()) {
      for (const [fieldIndex, id] of section.fields.entries()) {
        const path = ["layout", sectionIndex, "fields", fieldIndex];
        if (!allowed.has(id)) ctx.addIssue({ code: "custom", path, message: "Champ inconnu" });
        else if (seen.has(id)) ctx.addIssue({ code: "custom", path, message: "Champ répété dans la disposition" });
        seen.add(id);
      }
    }
    for (const field of data.schema) {
      if (!seen.has(field.id)) ctx.addIssue({ code: "custom", path: ["layout"], message: `Champ absent de la disposition : ${field.id}` });
    }
  }
  for (const [index, character] of data.personnages.entries()) {
    for (const key of Object.keys(character.valeurs)) {
      if (!allowed.has(key)) ctx.addIssue({ code: "custom", path: ["personnages", index, "valeurs", key], message: "Champ inconnu" });
    }
    for (const field of data.schema) {
      const value = character.valeurs[field.id];
      let valid = field.type === "number" ? typeof value === "number" && Number.isFinite(value) : typeof value === "string";
      if (field.type === "select") valid = valid && field.options.includes(value);
      if (!valid) ctx.addIssue({ code: "custom", path: ["personnages", index, "valeurs", field.id], message: "Valeur absente ou invalide" });
    }
  }
});

export function parseFile(text) {
  let value;
  try { value = JSON.parse(text); } catch { throw new Error("Le fichier ne contient pas de JSON valide."); }
  const result = fileSchema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(`${issue.path.join(".") || "Fichier"} : ${issue.message}`);
  }
  return result.data;
}

export function serialize(data) {
  return JSON.stringify(fileSchema.parse(data), null, 2) + "\n";
}

const definitionFormatMajor = "1";
const definitionVersionSchema = z.union([
  z.literal(1).transform(() => "1.0.0"),
  z.string().regex(/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/, "Version attendue au format X.Y.Z.")
], { error: "Version attendue au format X.Y.Z." })
  .refine((version) => version.split(".")[0] === definitionFormatMajor,
    "Version majeure de définition non prise en charge. Utilisez une version compatible de l'application.");

const definitionSchema = z.object({
  version: definitionVersionSchema,
  name: z.string().trim().min(1),
  schema: z.array(fieldSchema).max(200),
  layout: z.array(layoutSectionSchema).max(200).optional()
}).strict();

function validateDefinition(value) {
  const result = definitionSchema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(`${issue.path.join(".") || "Définition"} : ${issue.message}`);
  }
  return result.data;
}

function definitionToFile({ name, schema, layout }) {
  return parseFile(JSON.stringify({ version: characterFileVersion, rpg: name, schema, layout, personnages: [] }));
}

export function parseDefinition(text) {
  let value;
  try { value = JSON.parse(text); } catch { throw new Error("Le fichier ne contient pas de JSON valide."); }
  const definition = validateDefinition(value);
  definitionToFile(definition);
  return definition;
}

export function fileFromDefinition(definition) {
  return definitionToFile(validateDefinition(definition));
}

export function cofDefinition() {
  const { schema, layout } = defaultFile();
  return { version: "1.1.0", name: "COF V2", schema, layout };
}

export function catsDefinition() {
  const schema = [
    { id: "race", label: "Race", type: "text" },
    { id: "lignee", label: "Lignée", type: "text" },
    { id: "reputation", label: "Réputation", type: "text" },
    { id: "faction", label: "Faction", type: "text" },
    ...[1, 2, 3, 4].map((number) => ({ id: `qualite_${number}`, label: `Qualité ${number}`, type: "text" })),
    ...[1, 2, 3, 4].map((number) => ({ id: `defaut_${number}`, label: `Défaut ${number}`, type: "text" })),
    ...[1, 2, 3, 4, 5].map((number) => ({ id: `blessure_${number}`, label: `Blessure ${number}`, type: "number" })),
    { id: "inconscience", label: "Inconscience", type: "number" },
    { id: "coma", label: "Coma", type: "number" },
    { id: "mort", label: "Mort", type: "number" },
    ...[
      ["poil", "Poil"], ["oeil", "Œil"], ["griffe", "Griffe"], ["queue", "Queue"], ["physique", "Physique"],
      ["ronronnement", "Ronronnement"], ["coussinet", "Coussinet"], ["caresse", "Caresse"], ["vipere", "Vipère"], ["mental", "Mental"], ["chance", "Chance"]
    ].map(([id, label]) => ({ id, label, type: "number" })),
    ...[
      ["armes_a_feu", "Armes à feu"], ["armes_blanches", "Armes blanches"], ["art_martial", "Art martial"],
      ["acrobatique", "Acrobatique"], ["brouillage", "Brouillage"], ["chasse", "Chasse"],
      ["culture_generale", "Culture générale"], ["combat_mains_nues", "Combat à mains nues"], ["combat_griffu", "Combat griffu"],
      ["conduite", "Conduite de véhicule"], ["connaissance_rue", "Connaissance de la rue"], ["deguisement", "Déguisement"],
      ["droit_usage", "Droit / usages"], ["electronique", "Électronique"], ["escalade", "Escalade"],
      ["langage_humain", "Langage humain"], ["langue_etrangere", "Langue étrangère"], ["leadership", "Leadership"],
      ["medecine", "Médecine"], ["orientation", "Orientation"], ["psychologie", "Psychologie"], ["recherche", "Recherche"],
      ["survie", "Survie"], ["furtivite", "Furtivité"], ["serrurerie", "Serrurerie"], ["niveau", "Niveau"]
    ].map(([id, label]) => ({ id, label, type: "number" }))
  ];
  const layout = [
    { label: "Identité", direction: "grid", fields: ["race", "lignee", "reputation", "faction"] },
    { label: "Qualités", direction: "vertical", fields: ["qualite_1", "qualite_2", "qualite_3", "qualite_4"] },
    { label: "Défauts", direction: "vertical", fields: ["defaut_1", "defaut_2", "defaut_3", "defaut_4"] },
    { label: "Niveaux de blessure", direction: "grid", fields: ["blessure_1", "blessure_2", "blessure_3", "blessure_4", "blessure_5", "inconscience", "coma", "mort"] },
    { label: "Attributs physiques", direction: "grid", fields: ["poil", "oeil", "griffe", "queue", "physique"] },
    { label: "Attributs sociaux et mentaux", direction: "grid", fields: ["ronronnement", "coussinet", "caresse", "vipere", "mental", "chance"] },
    { label: "Compétences", direction: "grid", fields: ["armes_a_feu", "armes_blanches", "art_martial", "acrobatique", "brouillage", "chasse", "culture_generale", "combat_mains_nues", "combat_griffu", "conduite", "connaissance_rue", "deguisement", "droit_usage", "electronique", "escalade", "langage_humain", "langue_etrangere", "leadership", "medecine", "orientation", "psychologie", "recherche", "survie", "furtivite", "serrurerie"] },
    { label: "Expérience", direction: "horizontal", fields: ["niveau"] }
  ];
  return { version: "1.0.0", name: "Cats! La Mascarade", schema, layout };
}

export function newCharacter(schema, nom, joueur) {
  return {
    nom, joueur,
    valeurs: Object.fromEntries(schema.map((field) => [field.id, field.type === "number" ? 0 : field.type === "select" ? field.options[0] : ""])),
    experience: newExperience()
  };
}

export function newExperience() {
  return { courant: [], historique: [] };
}

export function entriesTotal(entries) {
  return entries.reduce((total, entry) => total + (entry.xp ?? 0), 0);
}

export function experienceTotal(experience) {
  return entriesTotal(experience.courant) + experience.historique.reduce((total, session) => total + entriesTotal(session.entrees), 0);
}

export function archiveSession(experience, date = new Date()) {
  const entries = experience.courant.filter((entry) => entry.description.trim() || entry.xp !== null);
  experience.historique.push({ date: date.toISOString(), entrees: entries });
  experience.courant = [];
}

export function getLayout(data) {
  if (data.layout) return data.layout;
  for (const layout of [cofLayout, legacyCofLayout]) {
    const cofFields = layout.flatMap((section) => section.fields);
    if (data.schema.length === cofFields.length &&
        data.schema.every((field) => field.type === "number" && cofFields.includes(field.id))) {
      return layout;
    }
  }
  return data.schema.length ? [{ label: "Caractéristiques", direction: "grid", fields: data.schema.map((field) => field.id) }] : [];
}

export function defaultFile() {
  const numbers = [
    ["force", "Force"], ["agilite", "Agilité"], ["constitution", "Constitution"],
    ["intelligence", "Intelligence"], ["perception", "Perception"], ["volonte", "Volonté"], ["charisme", "Charisme"],
    ["chance", "Points de chance"], ["initiative", "Initiative"], ["defense", "Défense"],
    ["recuperation", "Dés de récupération"], ["niveau", "Niveau"],
    ["contact", "Attaque au contact"], ["distance", "Attaque à distance"], ["magique", "Attaque magique"]
  ];
  return {
    version: characterFileVersion,
    schema: numbers.map(([id, label]) => ({ id, label, type: "number" })),
    layout: cofLayout.map((section) => ({ ...section, fields: [...section.fields] })),
    personnages: []
  };
}
