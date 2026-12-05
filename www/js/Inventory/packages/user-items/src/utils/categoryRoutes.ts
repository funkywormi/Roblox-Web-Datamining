import type { Category, Subcategory } from "../constants/types";
import { makeUrlFriendly, type HashRoute } from "./hashRoute";

const englishCategoryNames: Record<string, readonly string[] | undefined> = {
  Accessories: ["Accessories"],
  Animation: ["Animations"],
  Audio: ["Audio"],
  AvatarAnimations: ["Avatar Animations"],
  AvatarBackground: ["Backgrounds"],
  Avatars: ["Avatars"],
  Badge: ["Badges"],
  Bottoms: ["Bottoms"],
  Bundle: ["Bundles"],
  ClassicClothing: ["Classic Clothing"],
  Decal: ["Decals"],
  DynamicHead: ["Dynamic Heads"],
  EmoteAnimation: ["Emote Animations", "Emotes"],
  Face: ["Faces"],
  GamePass: ["Game Passes", "Passes"],
  HairAccessory: ["Hair Accessories", "Hair"],
  Head: ["Heads", "Classic Heads"],
  Makeup: ["Makeup"],
  MeshPart: ["MeshParts", "Meshes"],
  Model: ["Models", "Models & Packages"],
  Place: ["Places"],
  Plugin: ["Plugins"],
  PrivateServers: ["Private Servers"],
  Shoes: ["Shoes"],
  Tops: ["Tops"],
  Video: ["Video"],
};

const englishSubcategoryNames: Record<string, readonly string[] | undefined> = {
  "Bundle:1:": ["Body Parts"],
  "Bundle:2:": ["Avatar Animations"],
  "Bundle:4:": ["Heads"],
  "AssetType:8:": ["Head"],
  "AssetType:42:": ["Face"],
  "AssetType:43:": ["Neck"],
  "AssetType:44:": ["Shoulder"],
  "AssetType:45:": ["Front"],
  "AssetType:46:": ["Back"],
  "AssetType:47:": ["Waist"],
  "AssetType:19:": ["Gear"],
  "AssetType:2:": ["Classic T-shirts"],
  "AssetType:11:": ["Classic Shirts"],
  "AssetType:12:": ["Classic Pants"],
  "AssetType:64:": ["T-shirts"],
  "AssetType:65:": ["Shirts"],
  "AssetType:68:": ["Sweaters"],
  "AssetType:67:": ["Jackets"],
  "AssetType:66:": ["Pants"],
  "AssetType:69:": ["Shorts"],
  "AssetType:72:": ["Skirts"],
  "AssetType:70:": ["Left Shoe"],
  "AssetType:71:": ["Right Shoe"],
  "AssetType:90:": ["Eyes"],
  "AssetType:89:": ["Lips"],
  "AssetType:88:": ["Faces"],
  "AssetType:77:": ["Eyelash Accessory", "Eyelashes"],
  "AssetType:76:": ["Eyebrow Accessory", "Eyebrows"],
  "AssetType:9:Created": ["Created by Me", "Created Places"],
  "AssetType:9:Purchased": ["Purchased"],
  "AssetType:9:MyGames": ["My Experiences", "My Games"],
  "AssetType:9:OtherGames": ["Other Experiences", "Other Games"],
  "AssetType:9:MyPrivateServers": ["My Private Servers"],
  "AssetType:9:OtherPrivateServers": ["Other Private Servers"],
  "AssetType:17:": ["Classic Heads"],
  "AssetType:18:": ["Faces"],
  "AssetType:13:": ["Decals"],
  "AssetType:10:": ["Models & Packages", "Models"],
  "AssetType:38:": ["Plugins"],
  "AssetType:24:": ["Animations"],
  "AssetType:3:": ["Audio"],
  "AssetType:40:": ["Meshes"],
  "AssetType:62:": ["Video"],
  "AssetType:16:": ["Avatars"],
  "AssetType:41:": ["Hair"],
  "AssetType:61:": ["Emotes"],
  "AssetType:92:": ["Backgrounds"],
  "AssetType:9:": ["Places"],
  "AssetType:21:": ["Badges"],
  "AssetType:34:": ["Passes"],
  "AssetType:48:": ["Climb"],
  "AssetType:50:": ["Fall"],
  "AssetType:51:": ["Idle"],
  "AssetType:52:": ["Jump"],
  "AssetType:53:": ["Run"],
  "AssetType:54:": ["Swim"],
  "AssetType:55:": ["Walk"],
};

const subcategoryKey = ({ type, id, filter }: Subcategory): string =>
  `${type}:${String(id)}:${filter ?? ""}`;

const toRouteNames = (names: readonly string[] | undefined): string[] =>
  (names ?? []).map(makeUrlFriendly);

export const categoryRouteNames = (category: Category): string[] =>
  toRouteNames(englishCategoryNames[category.categoryType]);

export const subcategoryRouteNames = (subcategory: Subcategory): string[] =>
  toRouteNames(englishSubcategoryNames[subcategoryKey(subcategory)]);

export const categoryRouteName = (category: Category): string =>
  categoryRouteNames(category)[0] ?? makeUrlFriendly(category.name);

export const subcategoryRouteName = (subcategory: Subcategory): string =>
  subcategoryRouteNames(subcategory)[0] ?? makeUrlFriendly(subcategory.name);

export const DEFAULT_CATEGORY_ROUTE_NAME = makeUrlFriendly("Accessories");

export const categoryRoute = (category: Category): HashRoute => ({
  categoryName: categoryRouteName(category),
});

export const subcategoryRoute = (category: Category, subcategory: Subcategory): HashRoute => ({
  categoryName: categoryRouteName(category),
  subcategoryName: subcategoryRouteName(subcategory),
});

const findByRouteName = <T extends { name: string }>(
  items: readonly T[],
  routeNames: (item: T) => string[],
  routeName: string,
): T | undefined => {
  const wanted = makeUrlFriendly(routeName);
  return (
    items.find(item => routeNames(item).includes(wanted)) ??
    items.find(item => makeUrlFriendly(item.name) === wanted)
  );
};

export const findCategory = (
  categories: readonly Category[],
  routeName: string,
): Category | undefined => findByRouteName(categories, categoryRouteNames, routeName);

export const findSubcategory = (category: Category, routeName: string): Subcategory | undefined =>
  findByRouteName(category.items, subcategoryRouteNames, routeName);
