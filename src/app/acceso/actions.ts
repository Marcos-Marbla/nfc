"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";

export type LoginState = { error?: string; info?: string } | null;

function safeNext(next: string) {
  return next.startsWith("/admin") || next.startsWith("/superadmin") ? next : "/admin";
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = safeNext(String(form.get("next") ?? "/admin"));
  if (!email || !password) return { error: "Escribe tu email y tu contraseña." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email o contraseña incorrectos." };
  redirect(next);
}

export async function sendReset(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  if (!email) return { error: "Escribe tu email." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/admin/cuenta`,
  });
  if (error) return { error: "No se pudo enviar el email. Comprueba que el envío de correo esté configurado." };
  return { info: "Si el email existe, recibirás un enlace para cambiar la contraseña." };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/acceso");
}
