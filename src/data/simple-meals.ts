/**
 * Everyday breakfasts and snacks that TheMealDB lacks. Ingredients are in
 * grams and run through the same USDA nutrition engine as every recipe.
 * Each entry is one serving.
 */
export interface SimpleMeal {
  slug: string;
  name: string;
  category: "Breakfast" | "Snack";
  minutes: number;
  ingredients: { name: string; measure: string }[];
  steps: string[];
}

export const SIMPLE_MEALS: SimpleMeal[] = [
  {
    slug: "overnight-oats-banana-pb",
    name: "Overnight oats with banana & peanut butter",
    category: "Breakfast",
    minutes: 5,
    ingredients: [
      { name: "Oats", measure: "60g" },
      { name: "Milk", measure: "200ml" },
      { name: "Banana", measure: "1 medium" },
      { name: "Peanut Butter", measure: "15g" },
      { name: "Honey", measure: "1 tsp" },
    ],
    steps: [
      "Stir the oats and milk together in a jar.",
      "Slice in half the banana, cover and leave in the fridge overnight.",
      "In the morning, top with the rest of the banana, peanut butter and honey.",
    ],
  },
  {
    slug: "vegan-overnight-oats",
    name: "Vegan overnight oats with berries",
    category: "Breakfast",
    minutes: 5,
    ingredients: [
      { name: "Oats", measure: "60g" },
      { name: "Coconut Milk", measure: "50ml" },
      { name: "Water", measure: "150ml" },
      { name: "Blueberries", measure: "80g" },
      { name: "Almonds", measure: "15g" },
      { name: "Maple Syrup", measure: "1 tsp" },
    ],
    steps: [
      "Mix the oats, coconut milk and water in a jar and refrigerate overnight.",
      "Top with blueberries, chopped almonds and maple syrup.",
    ],
  },
  {
    slug: "scrambled-eggs-on-toast",
    name: "Scrambled eggs on toast",
    category: "Breakfast",
    minutes: 10,
    ingredients: [
      { name: "Eggs", measure: "3 large" },
      { name: "Butter", measure: "5g" },
      { name: "Bread", measure: "2 slices" },
      { name: "Tomato", measure: "1 medium" },
      { name: "Salt", measure: "pinch" },
      { name: "Black Pepper", measure: "pinch" },
    ],
    steps: [
      "Whisk the eggs with salt and pepper.",
      "Melt the butter in a pan over low heat, add the eggs and stir gently until just set.",
      "Serve on toasted bread with sliced tomato.",
    ],
  },
  {
    slug: "masala-omelette",
    name: "Masala omelette with toast",
    category: "Breakfast",
    minutes: 10,
    ingredients: [
      { name: "Eggs", measure: "3 large" },
      { name: "Onion", measure: "40g" },
      { name: "Tomato", measure: "50g" },
      { name: "Green Chilli", measure: "1" },
      { name: "Coriander", measure: "5g" },
      { name: "Vegetable Oil", measure: "1 tsp" },
      { name: "Turmeric", measure: "pinch" },
      { name: "Bread", measure: "1 slice" },
    ],
    steps: [
      "Finely chop the onion, tomato, chilli and coriander.",
      "Whisk the eggs with the vegetables, turmeric and a pinch of salt.",
      "Cook in the oiled pan on medium heat, fold and serve with toast.",
    ],
  },
  {
    slug: "tofu-scramble",
    name: "Tofu scramble with spinach",
    category: "Breakfast",
    minutes: 15,
    ingredients: [
      { name: "Tofu", measure: "200g" },
      { name: "Spinach", measure: "60g" },
      { name: "Onion", measure: "40g" },
      { name: "Olive Oil", measure: "1 tsp" },
      { name: "Turmeric", measure: "1/2 tsp" },
      { name: "Bread", measure: "1 slice" },
    ],
    steps: [
      "Soften the chopped onion in the oil.",
      "Crumble in the tofu with the turmeric and a pinch of salt; cook for 5 minutes.",
      "Stir through the spinach until wilted. Serve with toast.",
    ],
  },
  {
    slug: "greek-yogurt-bowl",
    name: "Greek yogurt bowl with berries & nuts",
    category: "Breakfast",
    minutes: 3,
    ingredients: [
      { name: "Greek Yogurt", measure: "200g" },
      { name: "Strawberries", measure: "100g" },
      { name: "Walnuts", measure: "15g" },
      { name: "Honey", measure: "1 tsp" },
    ],
    steps: ["Spoon the yogurt into a bowl and top with berries, walnuts and honey."],
  },
  {
    slug: "peanut-butter-banana-toast",
    name: "Peanut butter & banana toast",
    category: "Breakfast",
    minutes: 5,
    ingredients: [
      { name: "Bread", measure: "2 slices" },
      { name: "Peanut Butter", measure: "30g" },
      { name: "Banana", measure: "1 medium" },
    ],
    steps: ["Toast the bread, spread with peanut butter and top with sliced banana."],
  },
  {
    slug: "protein-smoothie",
    name: "Banana oat protein smoothie",
    category: "Breakfast",
    minutes: 5,
    ingredients: [
      { name: "Milk", measure: "300ml" },
      { name: "Banana", measure: "1 medium" },
      { name: "Oats", measure: "30g" },
      { name: "Peanut Butter", measure: "15g" },
      { name: "Greek Yogurt", measure: "100g" },
    ],
    steps: ["Blend everything until smooth."],
  },
  {
    slug: "hummus-veg-pita",
    name: "Hummus & veggie pita",
    category: "Snack",
    minutes: 5,
    ingredients: [
      { name: "Pita Bread", measure: "1" },
      { name: "Hummus", measure: "60g" },
      { name: "Cucumber", measure: "80g" },
      { name: "Carrots", measure: "60g" },
    ],
    steps: ["Warm the pita and serve with hummus and sliced cucumber and carrot."],
  },
  {
    slug: "apple-peanut-butter",
    name: "Apple with peanut butter",
    category: "Snack",
    minutes: 2,
    ingredients: [
      { name: "Apple", measure: "1 medium" },
      { name: "Peanut Butter", measure: "20g" },
    ],
    steps: ["Slice the apple and dip in peanut butter."],
  },
  {
    slug: "yogurt-honey-cup",
    name: "Greek yogurt with honey",
    category: "Snack",
    minutes: 1,
    ingredients: [
      { name: "Greek Yogurt", measure: "170g" },
      { name: "Honey", measure: "1 tsp" },
    ],
    steps: ["Drizzle the yogurt with honey."],
  },
  {
    slug: "roasted-chickpeas",
    name: "Crispy roasted chickpeas",
    category: "Snack",
    minutes: 30,
    ingredients: [
      { name: "Chickpeas", measure: "120g" },
      { name: "Olive Oil", measure: "1 tsp" },
      { name: "Smoked Paprika", measure: "1/2 tsp" },
      { name: "Salt", measure: "pinch" },
    ],
    steps: [
      "Pat the chickpeas dry and toss with oil, paprika and salt.",
      "Roast at 200°C for 25–30 minutes, shaking halfway, until crisp.",
    ],
  },
  {
    slug: "boiled-eggs-fruit",
    name: "Two boiled eggs & an orange",
    category: "Snack",
    minutes: 10,
    ingredients: [
      { name: "Eggs", measure: "2 large" },
      { name: "Orange", measure: "1" },
    ],
    steps: ["Boil the eggs for 8–9 minutes, cool in cold water and peel. Serve with the orange."],
  },
  {
    slug: "trail-mix",
    name: "Nuts & raisins trail mix",
    category: "Snack",
    minutes: 1,
    ingredients: [
      { name: "Almonds", measure: "15g" },
      { name: "Cashew Nuts", measure: "15g" },
      { name: "Raisins", measure: "20g" },
    ],
    steps: ["Mix and portion into a small pot."],
  },
];
