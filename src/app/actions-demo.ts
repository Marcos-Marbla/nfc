"use server";

import { createAnonClient } from "@/lib/supabase/server";

export type DemoState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function requestDemo(_prev: DemoState, form: FormData): Promise<DemoState> {
  const get = (k: string) => String(form.get(k) ?? "").trim();
  // Campo trampa para bots: los humanos no lo ven.
  if (get("website")) return { ok: false, message: "No se pudo enviar la solicitud." };
  const data = {
    contact_name: get("contact_name"),
    restaurant_name: get("restaurant_name"),
    email: get("email"),
    phone: get("phone") || null,
    city: get("city") || null,
    message: get("message") || null,
  };
  const errors: Record<string, string> = {};
  if (data.contact_name.length < 2) errors.contact_name = "Escribe tu nombre.";
  if (data.restaurant_name.length < 2) errors.restaurant_name = "Escribe el nombre del restaurante.";
  if (!EMAIL.test(data.email)) errors.email = "Escribe un email válido.";
  if (data.message && data.message.length > 1000) errors.message = "Máximo 1000 caracteres.";
  if (Object.keys(errors).length) return { ok: false, message: "Revisa los campos marcados.", errors };

  const supabase = createAnonClient();
  const { error } = await supabase.from("demo_requests").insert(data);
  if (error) {
    console.error("demo_requests insert", error);
    return { ok: false, message: "No hemos podido guardar tu solicitud. Inténtalo de nuevo en unos minutos." };
  }
  return { ok: true, message: "Solicitud recibida. Te escribiremos para agendar la demo." };
}
