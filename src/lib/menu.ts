// Tipos y catálogos compartidos por la carta pública y el panel.

export type Layout = "grid" | "strips";
export type DishStatus = "draft" | "published" | "hidden";
export type NutritionBasis = "per_serving" | "per_100g";

export const ALLERGENS = [
  { code: "gluten", label: "Gluten", symbol: "🌾" },
  { code: "crustaceos", label: "Crustáceos", symbol: "🦐" },
  { code: "huevos", label: "Huevos", symbol: "🥚" },
  { code: "pescado", label: "Pescado", symbol: "🐟" },
  { code: "cacahuetes", label: "Cacahuetes", symbol: "🥜" },
  { code: "soja", label: "Soja", symbol: "🫘" },
  { code: "lacteos", label: "Lácteos", symbol: "🥛" },
  { code: "frutos_cascara", label: "Frutos de cáscara", symbol: "🌰" },
  { code: "apio", label: "Apio", symbol: "🥬" },
  { code: "mostaza", label: "Mostaza", symbol: "🟡" },
  { code: "sesamo", label: "Sésamo", symbol: "⚪" },
  { code: "sulfitos", label: "Sulfitos", symbol: "🍷" },
  { code: "altramuces", label: "Altramuces", symbol: "🌼" },
  { code: "moluscos", label: "Moluscos", symbol: "🦪" },
] as const;

export const DIETARY_TAGS = [
  { code: "vegetariano", label: "Vegetariano", symbol: "🥕" },
  { code: "vegano", label: "Vegano", symbol: "🌱" },
  { code: "sin_gluten", label: "Sin gluten", symbol: "🚫🌾" },
  { code: "sin_lactosa", label: "Sin lactosa", symbol: "🚫🥛" },
  { code: "picante", label: "Picante", symbol: "🌶️" },
  { code: "halal", label: "Halal", symbol: "☪️" },
] as const;

export const NUTRIENTS = [
  { key: "energy_kcal", label: "Energía", unit: "kcal" },
  { key: "fat_g", label: "Grasas", unit: "g" },
  { key: "saturated_g", label: "de las cuales saturadas", unit: "g" },
  { key: "carbs_g", label: "Hidratos de carbono", unit: "g" },
  { key: "sugars_g", label: "de los cuales azúcares", unit: "g" },
  { key: "protein_g", label: "Proteínas", unit: "g" },
  { key: "salt_g", label: "Sal", unit: "g" },
] as const;

export type NutrientKey = (typeof NUTRIENTS)[number]["key"];
export type Nutrition = Partial<Record<NutrientKey, number>>;

export const BASIS_LABEL: Record<NutritionBasis, string> = {
  per_serving: "por ración",
  per_100g: "por 100 g",
};

export const STATUS_LABEL: Record<DishStatus, string> = {
  draft: "Borrador",
  published: "Publicado",
  hidden: "Oculto",
};

export function savedMessage(status: DishStatus): string {
  return status === "published"
    ? "Plato guardado y publicado en la carta."
    : status === "draft"
      ? "Guardado como borrador."
      : "Plato guardado (oculto en la carta).";
}

export const LAYOUT_LABEL: Record<Layout, string> = {
  grid: "Cuadrícula 2×2",
  strips: "Franjas de ancho completo",
};

export function formatPrice(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(cents / 100);
}

/** «12,50» o «12.50» → 1250. Devuelve null si no es un precio válido. */
export function parsePriceToCents(input: string): number | null {
  const clean = input.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(parseFloat(clean) * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

// ---- Carta pública ----

export type PublicDish = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price_cents: number;
  photo_url: string | null;
  video_url: string | null;
  poster_url: string | null;
  allergens: string[] | null;
  dietary_tags: string[];
  nutrition_basis: NutritionBasis | null;
  nutrition: Nutrition;
};

export type PublicMenu = {
  restaurant: {
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    logo_url: string | null;
    color_primary: string;
    color_accent: string;
    color_background: string;
    layout: Layout;
    currency: string;
  };
  categories: { id: string; name: string }[];
  dishes: PublicDish[];
};
