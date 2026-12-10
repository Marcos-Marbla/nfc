"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { MEDIA_BUCKET } from "@/lib/env";
import { ALLERGENS, DIETARY_TAGS, NUTRIENTS, parsePriceToCents, savedMessage, type DishStatus } from "@/lib/menu";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX = /^#[0-9a-fA-F]{6}$/;

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
const MAX_IMAGE = 8 * 1024 * 1024;
const MAX_VIDEO = 100 * 1024 * 1024;

function revalidateRestaurant(rid: string, slug?: string) {
  revalidatePath(`/admin/${rid}`, "layout");
  if (slug) revalidatePath(`/carta/${slug}`);
}

// ------------------------------------------------------------------ Medios

export async function createUploadUrl(
  rid: string,
  kind: "image" | "video",
  mime: string,
  size: number,
): Promise<ActionResult<{ path: string; signedUrl: string; token: string }>> {
  const { supabase } = await requireMember(rid);
  const table = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES;
  const ext = table[mime];
  if (!ext) {
    return { ok: false, error: kind === "image" ? "Formato no admitido. Usa JPG, PNG o WebP." : "Formato no admitido. Usa MP4, WebM o MOV." };
  }
  const max = kind === "image" ? MAX_IMAGE : MAX_VIDEO;
  if (!Number.isFinite(size) || size <= 0 || size > max) {
    return { ok: false, error: `El archivo supera el máximo de ${max / 1024 / 1024} MB.` };
  }
  const path = `${rid}/${randomUUID()}.${ext}`;
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "No se pudo preparar la subida. Inténtalo de nuevo." };
  return { ok: true, data: { path, signedUrl: data.signedUrl, token: data.token } };
}

export async function registerMedia(
  rid: string,
  path: string,
  kind: "image" | "video",
  mime: string,
): Promise<ActionResult<{ id: string; url: string }>> {
  const { supabase } = await requireMember(rid);
  if (!path.startsWith(`${rid}/`) || path.includes("..")) return { ok: false, error: "Ruta de archivo no válida." };
  const allowed = kind === "image" ? IMAGE_TYPES : kind === "video" ? VIDEO_TYPES : null;
  if (!allowed?.[mime] || !path.endsWith(`.${allowed[mime]}`)) return { ok: false, error: "Tipo de archivo no válido." };
  const name = path.slice(rid.length + 1);
  const { data: listed, error: listErr } = await supabase.storage.from(MEDIA_BUCKET).list(rid, { search: name, limit: 1 });
  const obj = listed?.find((o) => o.name === name);
  if (listErr || !obj) return { ok: false, error: "El archivo no se ha subido correctamente." };
  const size = Number((obj.metadata as { size?: number } | null)?.size ?? 0) || 1;
  const { data, error } = await supabase
    .from("media")
    .insert({ restaurant_id: rid, kind, storage_path: path, mime_type: mime, size_bytes: size })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "No se pudo registrar el archivo." };
  const { data: signed } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 3600);
  return { ok: true, data: { id: data.id, url: signed?.signedUrl ?? "" } };
}

// ------------------------------------------------------------- Restaurante

export async function updateRestaurant(rid: string, form: FormData): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  const name = String(form.get("name") ?? "").trim();
  const tagline = String(form.get("tagline") ?? "").trim();
  const color_primary = String(form.get("color_primary") ?? "");
  const color_accent = String(form.get("color_accent") ?? "");
  const color_background = String(form.get("color_background") ?? "");
  const layout = String(form.get("layout") ?? "");
  const logo = String(form.get("logo_media_id") ?? "");
  const fieldErrors: Record<string, string> = {};
  if (!name || name.length > 120) fieldErrors.name = "El nombre es obligatorio (máx. 120 caracteres).";
  if (tagline.length > 160) fieldErrors.tagline = "Máximo 160 caracteres.";
  for (const [k, v] of Object.entries({ color_primary, color_accent, color_background })) {
    if (!HEX.test(v)) fieldErrors[k] = "Color no válido.";
  }
  if (layout !== "grid" && layout !== "strips") fieldErrors.layout = "Elige un formato.";
  if (logo && !UUID.test(logo)) fieldErrors.logo = "Logotipo no válido.";
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Revisa los campos marcados.", fieldErrors };
  const { data, error } = await supabase
    .from("restaurants")
    .update({ name, tagline: tagline || null, color_primary, color_accent, color_background, layout, logo_media_id: logo || null })
    .eq("id", rid)
    .select("id");
  if (error || !data?.length) return { ok: false, error: "No se pudieron guardar los cambios." };
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true, message: "Cambios guardados." };
}

// --------------------------------------------------------------- Categorías

export async function createCategory(rid: string, name: string): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  const clean = name.trim();
  if (!clean || clean.length > 80) return { ok: false, error: "Escribe un nombre (máx. 80 caracteres)." };
  const { data: last } = await supabase.from("categories").select("position").eq("restaurant_id", rid).order("position", { ascending: false }).limit(1);
  const position = (last?.[0]?.position ?? -1) + 1;
  const { error } = await supabase.from("categories").insert({ restaurant_id: rid, name: clean, position });
  if (error) return { ok: false, error: "No se pudo crear la categoría." };
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true, message: "Categoría creada." };
}

export async function renameCategory(rid: string, id: string, name: string): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  const clean = name.trim();
  if (!UUID.test(id)) return { ok: false, error: "Categoría no válida." };
  if (!clean || clean.length > 80) return { ok: false, error: "Escribe un nombre (máx. 80 caracteres)." };
  const { data, error } = await supabase.from("categories").update({ name: clean }).eq("id", id).eq("restaurant_id", rid).select("id");
  if (error || !data?.length) return { ok: false, error: "No se pudo renombrar." };
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true, message: "Categoría guardada." };
}

export async function deleteCategory(rid: string, id: string): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  if (!UUID.test(id)) return { ok: false, error: "Categoría no válida." };
  const { count } = await supabase.from("dishes").select("id", { count: "exact", head: true }).eq("category_id", id).eq("restaurant_id", rid);
  if ((count ?? 0) > 0) return { ok: false, error: "Mueve o elimina antes los platos de esta categoría." };
  const { data, error } = await supabase.from("categories").delete().eq("id", id).eq("restaurant_id", rid).select("id");
  if (error || !data?.length) return { ok: false, error: "No se pudo eliminar." };
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true, message: "Categoría eliminada." };
}

/** Guarda un orden completo. Todos los ids deben pertenecer al restaurante. */
export async function reorder(rid: string, table: "categories" | "dishes", ids: string[]): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  if (table !== "categories" && table !== "dishes") return { ok: false, error: "Orden no válido." };
  if (!ids.length || ids.some((i) => !UUID.test(i)) || new Set(ids).size !== ids.length) return { ok: false, error: "Orden no válido." };
  const { data: own } = await supabase.from(table).select("id").eq("restaurant_id", rid).in("id", ids);
  if ((own?.length ?? 0) !== ids.length) return { ok: false, error: "Orden no válido." };
  for (let i = 0; i < ids.length; i++) {
    const { error } = await supabase.from(table).update({ position: i }).eq("id", ids[i]).eq("restaurant_id", rid);
    if (error) return { ok: false, error: "No se pudo guardar el orden." };
  }
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true };
}

// -------------------------------------------------------------------- Platos

export type DishInput = {
  id?: string;
  name: string;
  description: string;
  price: string;
  category_id: string;
  status: DishStatus;
  media_type: "photo" | "video";
  photo_media_id: string | null;
  video_media_id: string | null;
  poster_media_id: string | null;
  allergens_declared: boolean;
  allergens: string[];
  dietary_tags: string[];
  nutrition_basis: "per_serving" | "per_100g" | "";
  nutrition: Record<string, string>;
};

export async function saveDish(rid: string, input: DishInput): Promise<ActionResult<{ id: string }>> {
  const { supabase, restaurant } = await requireMember(rid);
  const fe: Record<string, string> = {};
  const name = input.name?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  if (!name || name.length > 120) fe.name = "El nombre es obligatorio (máx. 120 caracteres).";
  if (description.length > 600) fe.description = "Máximo 600 caracteres.";
  const price_cents = parsePriceToCents(input.price ?? "");
  if (price_cents === null) fe.price = "Precio no válido. Ejemplo: 12,50";
  if (!UUID.test(input.category_id ?? "")) fe.category_id = "Elige una categoría.";
  if (!["draft", "published", "hidden"].includes(input.status)) fe.status = "Estado no válido.";
  const ids = [input.photo_media_id, input.video_media_id, input.poster_media_id];
  if (ids.some((x) => x && !UUID.test(x))) fe.media = "Medio no válido.";
  const isVideo = input.media_type === "video";
  const photo = isVideo ? null : input.photo_media_id;
  const video = isVideo ? input.video_media_id : null;
  const poster = isVideo ? input.poster_media_id : null;
  if (input.status === "published") {
    if (!isVideo && !photo) fe.media = "Para publicar el plato, sube una foto.";
    if (isVideo && !video) fe.media = "Para publicar el plato, sube un vídeo.";
    if (isVideo && !poster) fe.poster = "Para publicar un vídeo, sube también su imagen de portada.";
  }
  const allergenCodes: string[] = ALLERGENS.map((a) => a.code);
  const dietCodes: string[] = DIETARY_TAGS.map((t) => t.code);
  if (input.allergens?.some((a) => !allergenCodes.includes(a))) fe.allergens = "Alérgeno no válido.";
  if (input.dietary_tags?.some((t) => !dietCodes.includes(t))) fe.dietary_tags = "Etiqueta no válida.";
  const nutrition: Record<string, number> = {};
  for (const n of NUTRIENTS) {
    const raw = (input.nutrition?.[n.key] ?? "").trim().replace(",", ".");
    if (!raw) continue;
    const v = Number(raw);
    if (!Number.isFinite(v) || v < 0 || v > 100000) fe[`nutrition.${n.key}`] = "Número no válido.";
    else nutrition[n.key] = Math.round(v * 100) / 100;
  }
  const hasNutrition = Object.keys(nutrition).length > 0;
  if (hasNutrition && !input.nutrition_basis) fe.nutrition_basis = "Indica si las cifras son por ración o por 100 g.";
  if (Object.keys(fe).length) return { ok: false, error: "Revisa los campos marcados.", fieldErrors: fe };

  // La categoría y los medios deben ser de este restaurante (también lo exige la BD).
  const { data: cat } = await supabase.from("categories").select("id").eq("id", input.category_id).eq("restaurant_id", rid).maybeSingle();
  if (!cat) return { ok: false, error: "La categoría no pertenece a este restaurante.", fieldErrors: { category_id: "Categoría no válida." } };
  const mediaIds = [photo, video, poster].filter(Boolean) as string[];
  if (mediaIds.length) {
    const { data: media } = await supabase.from("media").select("id, kind").eq("restaurant_id", rid).in("id", mediaIds);
    const kinds = new Map((media ?? []).map((m) => [m.id, m.kind]));
    if ((photo && kinds.get(photo) !== "image") || (poster && kinds.get(poster) !== "image") || (video && kinds.get(video) !== "video")) {
      return { ok: false, error: "Alguno de los archivos no es válido para este plato." };
    }
  }

  const row = {
    restaurant_id: rid,
    category_id: input.category_id,
    name,
    description,
    price_cents: price_cents!,
    status: input.status,
    photo_media_id: photo,
    video_media_id: video,
    poster_media_id: poster,
    allergens: input.allergens_declared ? input.allergens : null,
    dietary_tags: input.dietary_tags ?? [],
    nutrition_basis: hasNutrition ? input.nutrition_basis || null : null,
    nutrition,
  };

  let id = input.id;
  if (id) {
    if (!UUID.test(id)) return { ok: false, error: "Plato no válido." };
    const { data, error } = await supabase.from("dishes").update(row).eq("id", id).eq("restaurant_id", rid).select("id");
    if (error) return { ok: false, error: `No se pudo guardar: ${error.message}` };
    if (!data?.length) return { ok: false, error: "Plato no encontrado." };
  } else {
    const { data: last } = await supabase.from("dishes").select("position").eq("category_id", input.category_id).order("position", { ascending: false }).limit(1);
    const { data, error } = await supabase.from("dishes").insert({ ...row, position: (last?.[0]?.position ?? -1) + 1 }).select("id").single();
    if (error || !data) return { ok: false, error: `No se pudo crear el plato: ${error?.message ?? ""}` };
    id = data.id;
  }
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true, data: { id: id! }, message: savedMessage(input.status) };
}

export async function setDishStatus(rid: string, id: string, status: DishStatus): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  if (!UUID.test(id) || !["draft", "published", "hidden"].includes(status)) return { ok: false, error: "Datos no válidos." };
  const { data, error } = await supabase.from("dishes").update({ status }).eq("id", id).eq("restaurant_id", rid).select("id");
  if (error) {
    return { ok: false, error: error.code === "23514" ? "Para publicar, el plato necesita una foto o un vídeo con portada." : "No se pudo cambiar el estado." };
  }
  if (!data?.length) return { ok: false, error: "Plato no encontrado." };
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true };
}

export async function deleteDish(rid: string, id: string): Promise<ActionResult> {
  const { supabase, restaurant } = await requireMember(rid);
  if (!UUID.test(id)) return { ok: false, error: "Plato no válido." };
  const { data, error } = await supabase.from("dishes").delete().eq("id", id).eq("restaurant_id", rid).select("id");
  if (error || !data?.length) return { ok: false, error: "No se pudo eliminar." };
  revalidateRestaurant(rid, restaurant.slug);
  return { ok: true, message: "Plato eliminado." };
}
