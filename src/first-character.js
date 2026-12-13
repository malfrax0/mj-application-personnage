export async function saveFirstCharacter(characters, character, saver) {
  const previouslyDirty = saver.dirty;
  characters.push(character);
  saver.markChanged();
  const result = await saver.save();
  if (result?.name) return true;
  characters.pop();
  if (previouslyDirty) saver.markChanged();
  else saver.markClean();
  return false;
}
