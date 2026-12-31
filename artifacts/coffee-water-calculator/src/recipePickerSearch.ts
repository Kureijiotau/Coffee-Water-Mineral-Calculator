/** Folds case and accents away, so "cafe" finds "Café". */
const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();

/**
 * Narrows a grouped recipe list to the search typed in its picker: an entry stays when its name, together with
 * its group's name, holds every typed word in any order ("espresso" keeps a whole Espresso group). Groups left
 * empty drop out; an empty search keeps everything as it was.
 */
export function filterPickerGroups<O extends { label: string }, G extends { label: string; options: O[] }>(
  groups: G[],
  query: string,
): G[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return groups;
  return groups
    .map(group => ({
      ...group,
      options: group.options.filter(option => {
        const text = fold(`${group.label} ${option.label}`);
        return words.every(word => text.includes(word));
      }),
    }))
    .filter(group => group.options.length > 0);
}
