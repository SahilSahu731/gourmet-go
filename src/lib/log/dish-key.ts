import { basicNormalize, singular } from "@/lib/nutrition/normalize";

/** "Chicken Biryanis!" and "chicken biryani" are the same dish. */
export function dishKey(name: string): string {
  const words = basicNormalize(name).replace(/['-]/g, " ").split(" ").filter(Boolean);
  if (words.length) words[words.length - 1] = singular(words[words.length - 1]);
  return words.join(" ");
}
