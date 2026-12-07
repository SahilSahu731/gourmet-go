/**
 * Parses free-text recipe measures such as "1 1/2 cups (360 ml)",
 * "150g/6oz", "3 400g cans", "Juice of 2" or "pinch" into a quantity and unit.
 */

export type MassUnit = "g";
export type VolumeUnit = "ml" | "cup" | "tbsp" | "tsp";
export type CountUnit =
  | "each"
  | "large"
  | "medium"
  | "small"
  | "clove"
  | "slice"
  | "stick"
  | "stalk"
  | "head"
  | "leaf"
  | "sprig"
  | "fillet"
  | "piece"
  | "cm";
export type LooseUnit =
  | "can"
  | "pack"
  | "handful"
  | "bunch"
  | "knob"
  | "pinch"
  | "dash"
  | "splash"
  | "sprinkle"
  | "juice"
  | "zest"
  | "frying";

export type Unit = MassUnit | VolumeUnit | CountUnit | LooseUnit;

export interface ParsedMeasure {
  /** Quantity; null when the text has no number ("to taste", "garnish"). */
  qty: number | null;
  unit: Unit | null;
  /** True for "to taste", "garnish", "for serving" and similar. */
  optional: boolean;
}

const UNICODE_FRACTIONS: Record<string, string> = {
  "½": " 1/2",
  "¼": " 1/4",
  "¾": " 3/4",
  "⅓": " 1/3",
  "⅔": " 2/3",
  "⅛": " 1/8",
  "⅜": " 3/8",
};

/** Unit words → [unit, multiplier into that unit]. Longest words first. */
const UNIT_WORDS: [RegExp, Unit, number][] = [
  [/^(kilograms?|kgs?)$/, "g", 1000],
  [/^(milligrams?|mg)$/, "g", 0.001],
  [/^(grams?|grammes?|gr|g)$/, "g", 1],
  [/^(pounds?|lbs?)$/, "g", 453.6],
  [/^(ounces?|oz)$/, "g", 28.35],
  [/^(millilit(er|re)s?|mls?)$/, "ml", 1],
  [/^(centilit(er|re)s?|cl)$/, "ml", 10],
  [/^(lit(er|re)s?|l)$/, "ml", 1000],
  [/^(pints?|pt)$/, "ml", 500],
  [/^(quarts?|qt)$/, "ml", 946],
  [/^(fl|floz)$/, "ml", 29.6],
  [/^(cups?|c)$/, "cup", 1],
  [/^(tablespoons?|tbsps?|tbs|tbls|tblsp|tbl|tbsp)$/, "tbsp", 1],
  [/^(teaspoons?|tsps?|tsp)$/, "tsp", 1],
  [/^(cloves?)$/, "clove", 1],
  [/^(slices?)$/, "slice", 1],
  [/^(sticks?)$/, "stick", 1],
  [/^(stalks?|stems?)$/, "stalk", 1],
  [/^(heads?|bulbs?)$/, "head", 1],
  [/^(leaf|leaves)$/, "leaf", 1],
  [/^(sprigs?)$/, "sprig", 1],
  [/^(fillets?|filets?|breasts?|thighs?|legs?|shanks?|chops?|steaks?)$/, "fillet", 1],
  [/^(pieces?|chunks?|wedges?|florets?)$/, "piece", 1],
  [/^(cm)$/, "cm", 1],
  [/^(cans?|tins?)$/, "can", 1],
  [/^(packets?|packs?|bags?|tubs?|pots?|jars?|boxes?|cartons?|packages?)$/, "pack", 1],
  [/^(handfuls?|handfull)$/, "handful", 1],
  [/^(bunch(es)?)$/, "bunch", 1],
  [/^(knobs?)$/, "knob", 1],
  [/^(pinch(es)?)$/, "pinch", 1],
  [/^(dash(es)?)$/, "dash", 1],
  [/^(splash(es)?|drizzles?|glugs?)$/, "splash", 1],
  [/^(sprinkl\w*|spinkl\w*|sprinking|dusting)$/, "sprinkle", 1],
  [/^(large|big|extra|jumbo)$/, "large", 1],
  [/^(medium)$/, "medium", 1],
  [/^(small)$/, "small", 1],
  [/^(whole)$/, "each", 1],
];

const OPTIONAL_HINTS =
  /\b(to taste|taste|garnish|for (serving|greasing|brushing|dusting|decoration|topping)|as (required|needed)|optional|topping|to serve|serve|to glaze|glaze|steamed|boiled)\b/;

export function matchUnit(word: string): [Unit, number] | null {
  for (const [re, unit, mult] of UNIT_WORDS) {
    if (re.test(word)) return [unit, mult];
  }
  return null;
}

/** Parse "1", "1.5", "1/2", "1 1/2" at the start of `s`. */
function readNumber(s: string): { value: number; rest: string } | null {
  const m = s.match(/^(\d+(?:\.\d+)?)(?:\s+(\d+)\/(\d+))?(?:\/(\d+))?/);
  if (!m) return null;
  let value: number;
  if (m[4]) {
    value = Number(m[1]) / Number(m[4]); // "1/2"
  } else {
    value = Number(m[1]);
    if (m[2] && m[3]) value += Number(m[2]) / Number(m[3]); // "1 1/2"
  }
  if (!Number.isFinite(value)) return null;
  return { value, rest: s.slice(m[0].length) };
}

function preprocess(raw: string): string {
  let s = raw.toLowerCase();
  for (const [k, v] of Object.entries(UNICODE_FRACTIONS)) s = s.split(k).join(v);
  s = s
    .replace(/(\d)\s+and\s+(\d+\/\d+)/g, "$1 $2") // "1 and 1/8"
    .replace(/(\d)-\s*(\d+\/\d+)/g, "$1 $2") // "1-1/2", "1- 1/2"
    .replace(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)(?!\/)/g, (_, a, b) =>
      String((Number(a) + Number(b)) / 2),
    ) // ranges "6-8" → 7
    .replace(/(\d)\s*(?=[a-z])/g, "$1 ") // "250g" → "250 g"
    .replace(/([a-z.])\s*\/\s*\d.*$/, "$1") // "150g/6oz" → "150 g"
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

/** Look inside parentheses for an explicit amount like "(360 ml)" or "(85 grams)". */
function parentheticalAmount(s: string): ParsedMeasure | null {
  const m = s.match(/\(([^)]*)\)/);
  if (!m) return null;
  const inner = preprocess(m[1]);
  const num = readNumber(inner);
  if (!num) return null;
  const word = num.rest.trim().split(/[\s.,]/)[0];
  const unit = matchUnit(word);
  if (!unit || (unit[0] !== "g" && unit[0] !== "ml")) return null;
  return { qty: num.value * unit[1], unit: unit[0], optional: false };
}

export function parseMeasure(raw: string | null | undefined): ParsedMeasure {
  const text = (raw ?? "").trim();
  if (!text) return { qty: null, unit: null, optional: false };

  const lower = text.toLowerCase();
  const optional = OPTIONAL_HINTS.test(lower);

  // "Juice of 2", "Zest and juice of 1"
  const of = lower.match(/\b(juice|zest)\b.*?\bof\s+(\d+(?:\.\d+)?)/);
  if (of) {
    return { qty: Number(of[2]), unit: of[1] as "juice" | "zest", optional };
  }

  const paren = parentheticalAmount(lower);

  let s = preprocess(text.replace(/\(.*?\)/g, " "));
  if (/\bhalf\b/.test(s) && !/\d/.test(s)) s = s.replace(/\bhalf\b/, "0.5");
  if (/\bfor frying\b|\bfrying\b/.test(s) && !/\d/.test(s)) {
    return { qty: 1, unit: "frying", optional };
  }

  const first = readNumber(s);
  if (!first) {
    // No number: "pinch", "handful", "bunch", "to taste"...
    for (const word of s.split(/[\s,]+/)) {
      const u = matchUnit(word);
      if (u && !["large", "medium", "small", "each"].includes(u[0])) {
        return { qty: u[1], unit: u[0], optional };
      }
    }
    return { qty: null, unit: null, optional: true };
  }

  if (paren) return { ...paren, optional };

  let qty = first.value;
  let rest = first.rest.trim();

  // "2 x 400g", "3 400g cans": count × size
  const multiplier = rest.replace(/^x\s*/, "");
  const second = readNumber(multiplier);
  if (second) {
    const unitWord = second.rest.trim().split(/[\s.,]/)[0];
    const u = matchUnit(unitWord);
    if (u && (u[0] === "g" || u[0] === "ml")) {
      return { qty: qty * second.value * u[1], unit: u[0], optional };
    }
  }

  const words = rest.split(/[\s.,;]+/).filter(Boolean);
  for (let i = 0; i < Math.min(words.length, 3); i++) {
    // allow one leading descriptor: "1 large clove", "2 thick slices"
    const u = matchUnit(words[i]);
    if (u) {
      // "1 large clove" → clove beats size
      const next = words[i + 1] ? matchUnit(words[i + 1]) : null;
      if (
        next &&
        ["large", "medium", "small"].includes(u[0]) &&
        !["large", "medium", "small", "each"].includes(next[0])
      ) {
        return { qty: qty * next[1], unit: next[0], optional };
      }
      if (u[0] === "ml" && /^fl/.test(words[i]) && words[i + 1]?.startsWith("oz")) {
        return { qty: qty * 29.6, unit: "ml", optional };
      }
      qty *= u[1];
      return { qty, unit: u[0], optional };
    }
  }
  rest = rest.trim();
  return { qty, unit: "each", optional };
}
