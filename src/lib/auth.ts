import "server-only";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getSessionUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
}

export async function requireUser(next = "/admin") {
  const { supabase, user } = await getSessionUser();
  if (!user) redirect(`/acceso?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}

export async function isOwner(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.rpc("is_owner");
  if (error) return false;
  return data === true;
}

/** Comprueba en el servidor que el usuario es el administrador general. */
export async function requireOwner() {
  const ctx = await requireUser("/superadmin");
  if (!(await isOwner(ctx.supabase))) notFound();
  return ctx;
}

/**
 * Comprueba que el usuario gestiona el restaurante. La comprobación la hace la
 * base de datos (función is_member + RLS), no el cliente.
 */
export async function requireMember(restaurantId: string) {
  const ctx = await requireUser(`/admin/${restaurantId}`);
  if (!/^[0-9a-f-]{36}$/i.test(restaurantId)) notFound();
  const { data, error } = await ctx.supabase.rpc("is_member", { rid: restaurantId });
  if (error || data !== true) notFound();
  const { data: restaurant } = await ctx.supabase
    .from("restaurants")
    .select("*")
    .eq("id", restaurantId)
    .single();
  if (!restaurant) notFound();
  return { ...ctx, restaurant };
}
