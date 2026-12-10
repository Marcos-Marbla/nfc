import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, type Page, type APIRequestContext } from "@playwright/test";
import jsQR from "jsqr";
import { PNG } from "pngjs";

// Carga .env.local para los tests (mismas claves que la app).
for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL!;
export const OWNER = { email: process.env.OWNER_EMAIL!, password: process.env.OWNER_PASSWORD! };
export const BRASA_ADMIN = { email: "admin-brasa@gusto.local", password: "Brasa-admin-2026" };
export const HUERTA_ADMIN = { email: "admin-huerta@gusto.local", password: "Huerta-admin-2026" };

export function service(): SupabaseClient {
  return createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}
export function anon(): SupabaseClient {
  return createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
}
/** Cliente con la sesión real de un usuario (para peticiones directas a la API). */
export async function asUser(email: string, password: string): Promise<SupabaseClient> {
  const c = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}

export async function ensureUser(email: string, password: string): Promise<string> {
  const s = service();
  const { data: found } = await s.rpc("find_user_id_by_email", { p_email: email });
  if (found) {
    await s.auth.admin.updateUserById(found as string, { password });
    return found as string;
  }
  const { data, error } = await s.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  return data.user.id;
}

export async function restaurantBySlug(slug: string) {
  const { data, error } = await service().from("restaurants").select("*").eq("slug", slug).single();
  if (error) throw error;
  return data as { id: string; slug: string; layout: string; is_active: boolean };
}

export async function login(page: Page, email: string, password: string, next = "/admin") {
  await page.goto(`/acceso?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/acceso"));
}

export async function decodeQr(request: APIRequestContext, slug: string): Promise<string> {
  const res = await request.get(`/api/qr/${slug}`);
  expect(res.status()).toBe(200);
  const png = PNG.sync.read(Buffer.from(await res.body()));
  const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  if (!code) throw new Error("QR ilegible");
  return code.data;
}

export const uniq = (p: string) => `${p}-${Date.now().toString(36)}`;
