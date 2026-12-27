export type CategoryKey =
  | "all_food"
  | "restaurant"
  | "fast_food"
  | "snack"
  | "cafe"
  | "bakery"
  | "pizza"
  | "bar"
  | "ice_cream"
  | "pharmacy"
  | "hospital"
  | "supermarket"
  | "fuel"
  | "school"
  | "bank";

export type OsmFilter = { key: string; value: string; extra?: { key: string; regex: string } };

export type CategoryDef = {
  key: CategoryKey;
  label: string;
  icon: string;
  /** OSM tag filters. A place matches if it matches any of these. */
  osm: OsmFilter[];
  group: "food" | "services";
};

// Extensible mapping: add new categories here without touching query/UI logic.
export const CATEGORY_DEFS: CategoryDef[] = [
  {
    key: "all_food",
    label: "Comer & beber",
    icon: "🍽️",
    group: "food",
    osm: [
      { key: "amenity", value: "restaurant" },
      { key: "amenity", value: "fast_food" },
      { key: "amenity", value: "cafe" },
      { key: "amenity", value: "bar" },
      { key: "amenity", value: "pub" },
      { key: "amenity", value: "ice_cream" },
      { key: "amenity", value: "food_court" },
      { key: "amenity", value: "biergarten" },
      { key: "shop", value: "bakery" },
      { key: "shop", value: "pastry" },
      { key: "shop", value: "confectionery" },
      { key: "shop", value: "deli" },
      { key: "shop", value: "coffee" },
    ],
  },
  { key: "restaurant", label: "Restaurantes", icon: "🍲", group: "food", osm: [{ key: "amenity", value: "restaurant" }] },
  { key: "fast_food", label: "Fast-food", icon: "🍟", group: "food", osm: [{ key: "amenity", value: "fast_food" }] },
  { key: "snack", label: "Lanchonetes", icon: "🥪", group: "food", osm: [{ key: "amenity", value: "fast_food" }, { key: "amenity", value: "food_court" }, { key: "shop", value: "deli" }, { key: "shop", value: "confectionery" }] },
  { key: "cafe", label: "Cafeterias", icon: "☕", group: "food", osm: [{ key: "amenity", value: "cafe" }, { key: "shop", value: "coffee" }] },
  { key: "bakery", label: "Padarias", icon: "🥐", group: "food", osm: [{ key: "shop", value: "bakery" }, { key: "shop", value: "pastry" }, { key: "shop", value: "confectionery" }] },
  { key: "pizza", label: "Pizzarias", icon: "🍕", group: "food", osm: [
    { key: "amenity", value: "restaurant", extra: { key: "cuisine", regex: "pizza" } },
    { key: "amenity", value: "fast_food", extra: { key: "cuisine", regex: "pizza" } },
    { key: "cuisine", value: "pizza" },
  ] },
  { key: "bar", label: "Bares", icon: "🍻", group: "food", osm: [{ key: "amenity", value: "bar" }, { key: "amenity", value: "pub" }, { key: "amenity", value: "biergarten" }] },
  { key: "ice_cream", label: "Sorveterias", icon: "🍨", group: "food", osm: [{ key: "amenity", value: "ice_cream" }] },
  { key: "pharmacy", label: "Farmácias", icon: "💊", group: "services", osm: [{ key: "amenity", value: "pharmacy" }] },
  { key: "hospital", label: "Hospitais", icon: "🏥", group: "services", osm: [{ key: "amenity", value: "hospital" }, { key: "amenity", value: "clinic" }] },
  { key: "supermarket", label: "Supermercados", icon: "🛒", group: "services", osm: [{ key: "shop", value: "supermarket" }, { key: "shop", value: "convenience" }] },
  { key: "fuel", label: "Postos", icon: "⛽", group: "services", osm: [{ key: "amenity", value: "fuel" }] },
  { key: "school", label: "Escolas", icon: "🏫", group: "services", osm: [{ key: "amenity", value: "school" }] },
  { key: "bank", label: "Bancos", icon: "🏦", group: "services", osm: [{ key: "amenity", value: "bank" }, { key: "amenity", value: "atm" }] },
];

export function getCategoryDef(key: string): CategoryDef {
  return CATEGORY_DEFS.find((c) => c.key === key) ?? CATEGORY_DEFS[0];
}

export function matchesOsmFilter(tags: Record<string, string>, filter: OsmFilter): boolean {
  const v = tags[filter.key];
  if (v !== filter.value) return false;
  if (!filter.extra) return true;
  const extraVal = (tags[filter.extra.key] || "").toLowerCase();
  return new RegExp(filter.extra.regex, "i").test(extraVal);
}

export function matchesCategory(tags: Record<string, string>, categoryKey: string): boolean {
  const def = getCategoryDef(categoryKey);
  if (def.key === "all_food") {
    return CATEGORY_DEFS.filter((c) => c.group === "food" && c.key !== "all_food").some((c) =>
      c.osm.some((f) => matchesOsmFilter(tags, f))
    );
  }
  return def.osm.some((f) => matchesOsmFilter(tags, f));
}

export function osmTagsToLabel(tags: Record<string, string>): { label: string; icon: string } {
  const amenity = tags.amenity;
  const shop = tags.shop;
  const cuisine = (tags.cuisine || "").toLowerCase();
  if (cuisine.includes("pizza")) return { label: "Pizzaria", icon: "🍕" };
  if (amenity === "restaurant") return { label: "Restaurante", icon: "🍲" };
  if (amenity === "fast_food") return { label: "Fast-food", icon: "🍟" };
  if (amenity === "cafe" || shop === "coffee") return { label: "Cafeteria", icon: "☕" };
  if (amenity === "bar" || amenity === "pub" || amenity === "biergarten") return { label: "Bar", icon: "🍻" };
  if (amenity === "ice_cream") return { label: "Sorveteria", icon: "🍨" };
  if (amenity === "food_court") return { label: "Praça de alimentação", icon: "🥪" };
  if (shop === "bakery" || shop === "pastry") return { label: "Padaria", icon: "🥐" };
  if (shop === "confectionery") return { label: "Confeitaria", icon: "🍰" };
  if (shop === "deli") return { label: "Lanchonete/Delicatéssen", icon: "🥪" };
  if (amenity === "pharmacy") return { label: "Farmácia", icon: "💊" };
  if (amenity === "hospital" || amenity === "clinic") return { label: "Hospital", icon: "🏥" };
  if (shop === "supermarket" || shop === "convenience") return { label: "Supermercado", icon: "🛒" };
  if (amenity === "fuel") return { label: "Posto de combustível", icon: "⛽" };
  if (amenity === "school") return { label: "Escola", icon: "🏫" };
  if (amenity === "bank" || amenity === "atm") return { label: "Banco", icon: "🏦" };
  return { label: "Local", icon: "📍" };
}
