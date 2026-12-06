import type { DietType } from "@/db/schema";

const MEAT =
  /\b(chicken|beef|steak|pork|lamb|mutton|goat|veal|bacon|ham|sausage|chorizo|salami|pepperoni|prosciutto|pancetta|jamon|turkey|duck|goose|venison|rabbit|mince|meat|brisket|oxtail|liver|kidney|black pudding|morcilla|lard|suet|gelatin|gelatine|beef stock|chicken stock|lamb stock|stock cube|bone|ribs?|veal|meatball|spam|hot dog|frankfurter)\b/;
const FISH =
  /\b(fish|salmon|cod|haddock|tuna|sardine|anchov\w*|prawns?|shrimps?|squid|calamari|mussels?|clams?|oysters?|scallops?|crab|lobster|mackerel|trout|tilapia|herring|kipper|seafood|fish sauce|oyster sauce|bonito|conch\w*|monkfish|sea bass|halibut|pollock|eel)\b/;
const ANIMAL =
  /\b(egg|eggs|yolks?|milk|butter|cream|cheese|cheddar|parmesan|mozzarella|feta|ricotta|mascarpone|paneer|gruyere|brie|pecorino|yogh?urt|ghee|honey|custard|creme fraiche|buttermilk|condensed|evaporated|whey|mayonnaise|meringue|dulce de leche|ice cream)\b/;
const PLANT_EXCEPTIONS =
  /\b(coconut (milk|cream)|almond milk|oat milk|soy milk|vegetable milk|vegan|peanut butter|cocoa butter|butter beans?|butternut|cream of tartar|plant)\b/;

/** Classify a recipe by its ingredients (and TheMealDB's own category). */
export function classifyDiet(
  ingredientNames: string[],
  category: string | null,
): DietType {
  if (category === "Vegan") return "vegan";
  const text = ingredientNames
    .map((n) => n.toLowerCase().replace(PLANT_EXCEPTIONS, " "))
    .join(" | ");
  if (MEAT.test(text)) return category === "Vegetarian" ? "vegetarian" : "any";
  if (FISH.test(text)) return category === "Vegetarian" ? "vegetarian" : "pescatarian";
  if (ANIMAL.test(text)) return "vegetarian";
  return "vegan";
}

/** Which recipes may a person with this diet eat? */
export function allowedDiets(diet: DietType): DietType[] {
  switch (diet) {
    case "vegan":
      return ["vegan"];
    case "vegetarian":
      return ["vegan", "vegetarian"];
    case "pescatarian":
      return ["vegan", "vegetarian", "pescatarian"];
    default:
      return ["vegan", "vegetarian", "pescatarian", "any"];
  }
}
