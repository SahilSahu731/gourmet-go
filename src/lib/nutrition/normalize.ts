/**
 * Turns free-text ingredient names ("2 Chopped Red Onions", "Gruyère")
 * into a canonical ingredient key we have nutrition data for.
 */

/** Words that describe preparation, not the food itself. */
const DESCRIPTORS = new Set([
  "fresh",
  "freshly",
  "chopped",
  "finely",
  "roughly",
  "sliced",
  "thinly",
  "diced",
  "cubed",
  "grated",
  "crushed",
  "peeled",
  "large",
  "medium",
  "small",
  "frozen",
  "organic",
  "ripe",
  "raw",
  "boneless",
  "skinless",
  "trimmed",
  "shredded",
  "softened",
  "cooked",
  "uncooked",
  "beaten",
  "toasted",
  "halved",
  "baby",
  "tinned",
  "canned",
  "cold",
  "hot",
  "warm",
]);

export function basicNormalize(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents: gruyère → gruyere
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Words ending in -is that are already singular (most "-is" food words are plurals: idlis, biryanis). */
const SINGULAR_IS = new Set(["clafoutis", "pastis", "anis", "basis", "iris", "chassis"]);

/** Very small English singulariser, good enough for ingredient names. */
export function singular(word: string): string {
  if (word.length <= 3) return word;
  if (/(ss|us)$/.test(word) || SINGULAR_IS.has(word)) return word;
  if (word.endsWith("llies")) return word.slice(0, -2); // chillies → chilli
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(tomato|potato|mango)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("leaves")) return `${word.slice(0, -6)}leaf`;
  if (/(ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

function singularLast(phrase: string): string {
  const words = phrase.split(" ");
  words[words.length - 1] = singular(words[words.length - 1]);
  return words.join(" ");
}

/**
 * Resolve a recipe ingredient name to a canonical key, or null if unknown.
 * Tries, in order: exact, singular, without descriptors, then dropping
 * leading words one at a time ("raw king prawns" → "king prawns" → "prawns").
 */
export function resolveIngredientKey(
  name: string,
  foods: Record<string, unknown>,
  aliases: Record<string, string>,
): string | null {
  const lookup = (candidate: string): string | null => {
    if (!candidate) return null;
    if (candidate in aliases) return aliases[candidate];
    if (candidate in foods) return candidate;
    const s = singularLast(candidate);
    if (s in aliases) return aliases[s];
    if (s in foods) return s;
    return null;
  };

  const base = basicNormalize(name);
  const direct = lookup(base);
  if (direct) return direct;

  const stripped = base
    .split(" ")
    .filter((w) => !DESCRIPTORS.has(w))
    .join(" ");
  const fromStripped = lookup(stripped);
  if (fromStripped) return fromStripped;

  const words = stripped.split(" ").filter(Boolean);
  for (let i = 1; i < words.length; i++) {
    const hit = lookup(words.slice(i).join(" "));
    if (hit) return hit;
  }
  return null;
}
