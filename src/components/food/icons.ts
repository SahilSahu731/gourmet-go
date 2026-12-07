import { createElement } from "react";
import {
  Beef,
  Beer,
  CakeSlice,
  Coffee,
  Cookie,
  Croissant,
  Drumstick,
  Fish,
  IceCreamCone,
  Moon,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Sun,
  Sunrise,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export const SLOT_ICON: Record<string, LucideIcon> = {
  breakfast: Sunrise,
  lunch: Sun,
  snack: Cookie,
  dinner: Moon,
};

const CUISINE_ICONS: [RegExp, LucideIcon][] = [
  [/pizza|ital/i, Pizza],
  [/burger|sandwich|american|kebab|shawarma|wrap|fast/i, Sandwich],
  [/coffee|caf|tea/i, Coffee],
  [/ice.?cream|gelato|dessert|frozen/i, IceCreamCone],
  [/cake|pastry|bak|donut|sweet/i, CakeSlice],
  [/croissant|french|breakfast/i, Croissant],
  [/sushi|seafood|fish|japan/i, Fish],
  [/chicken|bbq|grill|tandoor|wings/i, Drumstick],
  [/steak|beef|meat/i, Beef],
  [/salad|vegan|vegetarian|healthy|juice/i, Salad],
  [/beer|pub|bar/i, Beer],
  [/indian|curry|chinese|thai|noodle|ramen|asian|soup|viet|biryani|momo/i, Soup],
];

/** Picks an icon for a place from its cuisines and kind. */
export function foodIcon(...hints: (string | null | undefined)[]): LucideIcon {
  const text = hints.filter(Boolean).join(" ");
  for (const [re, Icon] of CUISINE_ICONS) if (re.test(text)) return Icon;
  return UtensilsCrossed;
}

type IconProps = { className?: string; strokeWidth?: number };

/** Renders the icon for a place or dish (see foodIcon). */
export function FoodIcon({ hints, ...props }: IconProps & { hints: (string | null | undefined)[] }) {
  return createElement(foodIcon(...hints), props);
}

/** Renders the icon for a meal slot. */
export function SlotIcon({ slot, ...props }: IconProps & { slot: string }) {
  return createElement(SLOT_ICON[slot] ?? UtensilsCrossed, props);
}
