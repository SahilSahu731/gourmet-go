/** TheMealDB picture URLs, guessed from names (pair with <FoodThumb>, which handles misses). */
export const ingredientImage = (name: string) =>
  `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name.trim())}-Small.png`;
export const categoryImage = (name: string) =>
  `https://www.themealdb.com/images/category/${encodeURIComponent(name.trim())}.png`;
