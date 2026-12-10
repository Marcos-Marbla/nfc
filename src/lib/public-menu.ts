import "server-only";
import { createAnonClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/env";
import type { PublicMenu, Nutrition, NutritionBasis, Layout } from "@/lib/menu";

type RawDish = {
  id: string; category_id: string; name: string; description: string; price_cents: number;
  photo_path: string | null; video_path: string | null; poster_path: string | null;
  allergens: string[] | null; dietary_tags: string[]; nutrition_basis: NutritionBasis | null; nutrition: Nutrition;
};
type Raw = {
  restaurant: {
    id: string; slug: string; name: string; tagline: string | null; logo_path: string | null;
    color_primary: string; color_accent: string; color_background: string; layout: Layout; currency: string;
  };
  categories: { id: string; name: string }[];
  dishes: RawDish[];
};

const SIGNED_TTL = 60 * 60; // 1 h: una URL ya firmada caduca como mucho 1 h después de ocultar el plato

/**
 * Carga la carta pública con el rol anónimo. La base de datos solo devuelve
 * restaurantes activos y platos publicados, y Storage solo firma URLs de
 * medios de esos platos (ver RLS en la migración).
 */
export async function loadPublicMenu(slug: string): Promise<PublicMenu | null> {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const supabase = createAnonClient();
  const { data, error } = await supabase.rpc("public_menu", { p_slug: slug });
  if (error) throw new Error(`No se pudo cargar la carta: ${error.message}`);
  if (!data) return null;
  const raw = data as Raw;

  const paths = new Set<string>();
  if (raw.restaurant.logo_path) paths.add(raw.restaurant.logo_path);
  for (const d of raw.dishes) {
    for (const p of [d.photo_path, d.video_path, d.poster_path]) if (p) paths.add(p);
  }
  const urls = new Map<string, string>();
  if (paths.size) {
    const { data: signed, error: signErr } = await supabase.storage
      .from(MEDIA_BUCKET)
      .createSignedUrls([...paths], SIGNED_TTL);
    if (signErr) throw new Error(`No se pudieron firmar los medios: ${signErr.message}`);
    for (const s of signed ?? []) if (s.path && s.signedUrl && !s.error) urls.set(s.path, s.signedUrl);
  }
  const u = (p: string | null) => (p ? urls.get(p) ?? null : null);

  return {
    restaurant: {
      id: raw.restaurant.id,
      slug: raw.restaurant.slug,
      name: raw.restaurant.name,
      tagline: raw.restaurant.tagline,
      logo_url: u(raw.restaurant.logo_path),
      color_primary: raw.restaurant.color_primary,
      color_accent: raw.restaurant.color_accent,
      color_background: raw.restaurant.color_background,
      layout: raw.restaurant.layout,
      currency: raw.restaurant.currency,
    },
    categories: raw.categories,
    dishes: raw.dishes.map((d) => ({
      id: d.id,
      category_id: d.category_id,
      name: d.name,
      description: d.description,
      price_cents: d.price_cents,
      photo_url: u(d.photo_path),
      video_url: u(d.video_path),
      poster_url: u(d.poster_path),
      allergens: d.allergens,
      dietary_tags: d.dietary_tags ?? [],
      nutrition_basis: d.nutrition_basis,
      nutrition: d.nutrition ?? {},
    })),
  };
}
