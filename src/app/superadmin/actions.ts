"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/env";

export type OwnerResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

const UUID = /^[0-9a-f-]{36}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function createRestaurant(form: FormData): Promise<OwnerResult<{ id: string }>> {
  const { supabase } = await requireOwner();
  const name = String(form.get("name") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const layout = String(form.get("layout") ?? "grid");
  if (!name || name.length > 120) return { ok: false, error: "Escribe el nombre del restaurante." };
  if (!SLUG.test(slug) || slug.length < 3 || slug.length > 60) {
    return { ok: false, error: "El slug solo admite minúsculas, números y guiones (3–60 caracteres). Ej.: casa-pepe" };
  }
  if (layout !== "grid" && layout !== "strips") return { ok: false, error: "Formato no válido." };
  const { data, error } = await supabase.from("restaurants").insert({ name, slug, layout }).select("id").single();
  if (error) return { ok: false, error: error.code === "23505" ? "Ese slug ya está en uso." : "No se pudo crear el restaurante." };
  revalidatePath("/superadmin");
  return { ok: true, data: { id: data.id }, message: "Restaurante creado." };
}

export async function updateRestaurantBasics(rid: string, form: FormData): Promise<OwnerResult> {
  const { supabase } = await requireOwner();
  if (!UUID.test(rid)) return { ok: false, error: "Restaurante no válido." };
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 120) return { ok: false, error: "Escribe el nombre del restaurante." };
  const { data, error } = await supabase.from("restaurants").update({ name }).eq("id", rid).select("slug");
  if (error || !data?.length) return { ok: false, error: "No se pudo guardar." };
  revalidatePath(`/superadmin/${rid}`);
  revalidatePath(`/carta/${data[0].slug}`);
  return { ok: true, message: "Datos guardados." };
}

export async function setRestaurantActive(rid: string, active: boolean): Promise<OwnerResult> {
  const { supabase } = await requireOwner();
  if (!UUID.test(rid)) return { ok: false, error: "Restaurante no válido." };
  const { data, error } = await supabase.from("restaurants").update({ is_active: active }).eq("id", rid).select("slug");
  if (error || !data?.length) return { ok: false, error: "No se pudo cambiar el estado." };
  revalidatePath("/superadmin");
  revalidatePath(`/superadmin/${rid}`);
  revalidatePath(`/carta/${data[0].slug}`);
  return { ok: true, message: active ? "Carta activada." : "Carta desactivada." };
}

/**
 * Asigna un administrador. Si el email no tiene cuenta, se crea una invitación
 * y se devuelve el enlace para que el propietario se lo envíe (no se envía
 * ningún email desde aquí).
 */
export async function inviteAdmin(rid: string, emailRaw: string): Promise<OwnerResult<{ link?: string; existing: boolean }>> {
  const { supabase } = await requireOwner();
  const email = emailRaw.trim().toLowerCase();
  if (!UUID.test(rid)) return { ok: false, error: "Restaurante no válido." };
  if (!EMAIL.test(email)) return { ok: false, error: "Escribe un email válido." };
  const admin = createAdminClient();
  const { data: found } = await admin.rpc("find_user_id_by_email", { p_email: email });
  let userId = (found as string | null) ?? null;
  let link: string | undefined;
  if (!userId) {
    const { data, error } = await admin.auth.admin.generateLink({ type: "invite", email });
    if (error || !data?.user) return { ok: false, error: `No se pudo crear la invitación: ${error?.message ?? ""}` };
    userId = data.user.id;
    link = `${siteUrl()}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=invite&next=/admin/cuenta`;
  }
  const { error } = await supabase.from("restaurant_members").insert({ restaurant_id: rid, user_id: userId });
  if (error && error.code !== "23505") return { ok: false, error: "No se pudo asignar el administrador." };
  revalidatePath(`/superadmin/${rid}`);
  return {
    ok: true,
    data: { link, existing: !link },
    message: link ? "Invitación creada. Envía este enlace a la persona invitada:" : "Administrador asignado. Ya puede entrar con su cuenta.",
  };
}

export async function revokeAdmin(rid: string, userId: string): Promise<OwnerResult> {
  const { supabase } = await requireOwner();
  if (!UUID.test(rid) || !UUID.test(userId)) return { ok: false, error: "Datos no válidos." };
  const { data, error } = await supabase.from("restaurant_members").delete().eq("restaurant_id", rid).eq("user_id", userId).select("user_id");
  if (error || !data?.length) return { ok: false, error: "No se pudo revocar." };
  revalidatePath(`/superadmin/${rid}`);
  return { ok: true, message: "Acceso revocado." };
}
