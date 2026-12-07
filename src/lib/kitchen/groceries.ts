/**
 * Turns a week of planned recipes into one shopping list: every ingredient scaled to the
 * planned portions, summed across recipes, and sorted into supermarket aisles.
 */

export const AISLES = [
  "Produce",
  "Meat & fish",
  "Dairy & eggs",
  "Grains & bakery",
  "Tins, jars & sauces",
  "Pantry & baking",
  "Herbs & spices",
  "Other",
] as const;
export type Aisle = (typeof AISLES)[number];

const AISLE_WORDS: [Aisle, RegExp][] = [
  [
    "Herbs & spices",
    /^(salt|black pepper|white pepper|cayenne|paprika|cumin|coriander|cinnamon|nutmeg|allspice|bay leaf|cardamom|turmeric|ground ginger|clove|marjoram|sage|saffron|parsley|basil|thyme|rosemary|dill|mint|chive|lemongrass)$|(?<!cocoa |baking )powder$|seed$|^dried (oregano|thyme|basil|rosemary|parsley|mint)$/,
  ],
  [
    "Meat & fish",
    /^(chicken(?! stock)|beef(?! stock)|minced|steak|pork|lamb|bacon|ham|sausage|chorizo|turkey|duck|salmon|cod|salt cod|white fish|smoked haddock|tuna|prawn|squid|mussel|clam|anchovy|sardine)/,
  ],
  [
    "Dairy & eggs",
    /^(egg(?! noodle)|milk|skimmed milk|condensed milk|evaporated milk|buttermilk|heavy cream|single cream|sour cream|creme fraiche|yogurt|greek yogurt|cream cheese|cheddar|mozzarella|parmesan|feta|ricotta|mascarpone|gruyere|goat cheese|paneer|butter|unsalted butter|ghee|brie)$/,
  ],
  [
    "Produce",
    /^(onion|red onion|spring onion|shallot|garlic|ginger|potato|sweet potato|carrot|celery|tomato|cherry tomato|red pepper|green pepper|yellow pepper|red chilli|green chilli|jalapeno|cucumber|cabbage|red cabbage|lettuce|spinach|kale|rocket|broccoli|cauliflower|mushroom|shiitake mushroom|aubergine|courgette|leek|pea|green bean|broad bean|sweetcorn|pumpkin|butternut squash|beetroot|asparagus|fennel|celeriac|swede|parsnip|turnip|bean sprout|okra|avocado|bok choy|lemon|lemon juice|lemon zest|lime|lime juice|orange|apple|banana|mango|pineapple|pear|peach|plantain|radish|fig|apricot|cassava|coconut)$|berry$/,
  ],
  [
    "Grains & bakery",
    /^(rice|brown rice|arborio rice|glutinous rice|oat|pasta|egg noodle|rice noodle|couscous|bulgur|quinoa|bread|breadcrumb|pita bread|tortilla|puff pastry|shortcrust pastry|filo pastry|digestive biscuit|burger bun|semolina|buckwheat|cornmeal|tapioca)$/,
  ],
  [
    "Tins, jars & sauces",
    /^(canned tomato|tomato puree|tomato paste|passata|tomato sauce|black olive|green olive|sauerkraut|caper|pickle|coconut milk|coconut cream|hummus|tahini|jam|harissa|ketchup|mayonnaise|curry paste|tamarind paste)$|bean$|chickpea|lentil|stock|stock cube|sauce$|mustard$|vinegar$|wine$|^(beer|sake|sherry|brandy)$/,
  ],
  [
    "Pantry & baking",
    /flour$|sugar$|oil$|^(honey|maple syrup|golden syrup|molasses|dark chocolate|milk chocolate|cocoa powder|yeast|baking powder|baking soda|cornstarch|vanilla extract|almond extract|almond|ground almond|walnut|peanut|peanut butter|cashew|pistachio|pine nut|pecan|hazelnut|raisin|currant|date|prune|dried apricot|dried fruit|desiccated coconut|custard|dulce de leche|rose water|tofu|lard|shortening|suet|chicken liver)$/,
  ],
];

export function aisleFor(key: string): Aisle {
  for (const [aisle, re] of AISLE_WORDS) if (re.test(key)) return aisle;
  return "Other";
}

export interface GroceryLine {
  /** Canonical ingredient key, or null when unknown. */
  key: string | null;
  /** Ingredient name as written in the recipe. */
  name: string;
  /** Grams for the whole recipe, when we could work it out. */
  grams: number | null;
  measure: string;
  /** How much of the recipe is planned: portion ÷ servings. */
  factor: number;
  recipeId: number;
}

export interface GroceryItem {
  label: string;
  /** Total grams across the week, or null if no line had a weight. */
  grams: number | null;
  /** Measures we couldn't turn into grams ("to taste", "1 bunch"…). */
  extras: string[];
  recipes: number;
}

const SKIP = new Set(["water"]);

/** Round a gram amount the way you'd shop for it. */
export function formatGrams(g: number): string {
  if (g >= 1000) return `${(Math.round(g / 100) / 10).toLocaleString("en-US")} kg`;
  if (g >= 100) return `${Math.round(g / 10) * 10} g`;
  if (g >= 10) return `${Math.round(g / 5) * 5} g`;
  return `${Math.max(1, Math.round(g))} g`;
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function aggregateGroceries(lines: GroceryLine[]): { aisle: Aisle; items: GroceryItem[] }[] {
  const byId = new Map<string, GroceryItem & { aisle: Aisle; recipeIds: Set<number> }>();
  for (const l of lines) {
    const id = (l.key ?? l.name).trim().toLowerCase();
    if (!id || SKIP.has(id)) continue;
    let item = byId.get(id);
    if (!item) {
      item = {
        label: titleCase(l.key ?? l.name.trim()),
        grams: null,
        extras: [],
        recipes: 0,
        aisle: l.key ? aisleFor(l.key) : aisleFor(id),
        recipeIds: new Set(),
      };
      byId.set(id, item);
    }
    item.recipeIds.add(l.recipeId);
    if (l.grams !== null && l.grams > 0) {
      item.grams = (item.grams ?? 0) + l.grams * l.factor;
    } else if (l.measure.trim() && !item.extras.includes(l.measure.trim().toLowerCase())) {
      item.extras.push(l.measure.trim().toLowerCase());
    }
  }

  const groups = new Map<Aisle, GroceryItem[]>();
  for (const { aisle, recipeIds, ...item } of byId.values()) {
    item.recipes = recipeIds.size;
    if (!groups.has(aisle)) groups.set(aisle, []);
    groups.get(aisle)!.push(item);
  }
  return AISLES.filter((a) => groups.has(a)).map((aisle) => ({
    aisle,
    items: groups.get(aisle)!.sort((a, b) => (b.grams ?? 0) - (a.grams ?? 0) || a.label.localeCompare(b.label)),
  }));
}
