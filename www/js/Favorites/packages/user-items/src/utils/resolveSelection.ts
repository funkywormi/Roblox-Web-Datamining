import type { Category, Subcategory } from "../constants/types";
import { DEFAULT_CATEGORY_ROUTE_NAME, findCategory, findSubcategory } from "./categoryRoutes";
import type { HashRoute } from "./hashRoute";

export const resolveSelection = (
  categories: readonly Category[],
  route: HashRoute,
  defaultCategoryName = DEFAULT_CATEGORY_ROUTE_NAME,
): { category: Category; subcategory: Subcategory } | null => {
  const category =
    findCategory(categories, route.categoryName) ??
    findCategory(categories, defaultCategoryName) ??
    categories[0];
  if (!category) {
    return null;
  }
  const subcategory =
    (route.subcategoryName ? findSubcategory(category, route.subcategoryName) : undefined) ??
    category.items[0];
  if (!subcategory) {
    return null;
  }
  return { category, subcategory };
};
