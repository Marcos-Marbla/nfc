import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MEDIA_BUCKET } from "@/lib/env";

export type AdminDish = {
  id: string; category_id: string; name: string; description: string; price_cents: number;
  status: "draft" | "published" | "hidden"; position: number;
  photo_media_id: string | null; video_media_id: string | null; poster_media_id: string | null;
  allergens: string[] | null; dietary_tags: string[]; nutrition_basis: "per_serving" | "per_100g" | null;
  nutrition: Record<string, number>;
};

/** Firma URLs de medios (solo funciona si el usuario gestiona el restaurante: RLS). */
export async function signMedia(supabase: SupabaseClient, ids: (string | null | undefined)[]) {
  const clean = [...new Set(ids.filter(Boolean) as string[])];
  const out = new Map<string, string>();
  if (!clean.length) return out;
  const { data: media } = await supabase.from("media").select("id, storage_path").in("id", clean);
  if (!media?.length) return out;
  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(media.map((m) => m.storage_path), 3600);
  const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  for (const m of media) {
    const u = byPath.get(m.storage_path);
    if (u) out.set(m.id, u);
  }
  return out;
}
