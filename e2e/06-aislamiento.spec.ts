import { test, expect } from "@playwright/test";
import { asUser, ensureUser, login, service, uniq } from "./helpers";

test("6. Un administrador no puede leer ni modificar otro restaurante", async ({ page, request }) => {
  const s = service();
  const slugA = uniq("rest-a"), slugB = uniq("rest-b");
  const { data: A } = await s.from("restaurants").insert({ slug: slugA, name: "Restaurante A" }).select("id").single();
  const { data: B } = await s.from("restaurants").insert({ slug: slugB, name: "Restaurante B" }).select("id").single();
  const { data: catA } = await s.from("categories").insert({ restaurant_id: A!.id, name: "Cat A" }).select("id").single();
  const { data: catB } = await s.from("categories").insert({ restaurant_id: B!.id, name: "Cat B" }).select("id").single();
  const { data: dishB } = await s.from("dishes").insert({ restaurant_id: B!.id, category_id: catB!.id, name: "Secreto de B", price_cents: 1000, status: "draft" }).select("id").single();
  // medio privado de B (borrador)
  const pathB = `${B!.id}/privado.jpg`;
  await s.storage.from("menu-media").upload(pathB, Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { contentType: "image/jpeg" });

  const emailA = `${uniq("admin-a")}@gusto.local`;
  const uidA = await ensureUser(emailA, "Admin-A-2026!");
  await s.from("restaurant_members").insert({ restaurant_id: A!.id, user_id: uidA });

  // --- Interfaz: el panel de B no existe para A ---
  await login(page, emailA, "Admin-A-2026!");
  await expect(page).toHaveURL(new RegExp(`/admin/${A!.id}$`));
  const r1 = await page.goto(`/admin/${B!.id}`);
  expect(r1?.status()).toBe(404);
  const r2 = await page.goto(`/admin/${B!.id}/platos/${dishB!.id}`);
  expect(r2?.status()).toBe(404);
  // Plato de B usando la ruta de A
  const r3 = await page.goto(`/admin/${A!.id}/platos/${dishB!.id}`);
  expect(r3?.status()).toBe(404);
  expect((await page.request.get(`/api/qr/${slugB}`)).status()).toBe(404);

  // --- Peticiones directas a la API con la sesión de A ---
  const a = await asUser(emailA, "Admin-A-2026!");
  expect((await a.from("restaurants").select("id").eq("id", B!.id)).data).toEqual([]);
  expect((await a.from("dishes").select("id").eq("restaurant_id", B!.id)).data).toEqual([]);
  expect((await a.from("categories").select("id").eq("restaurant_id", B!.id)).data).toEqual([]);
  expect((await a.from("restaurant_members").select("*").eq("restaurant_id", B!.id)).data).toEqual([]);
  // Modificar B: 0 filas afectadas
  expect((await a.from("restaurants").update({ name: "Hackeado" }).eq("id", B!.id).select("id")).data).toEqual([]);
  expect((await a.from("dishes").update({ status: "published", name: "Hackeado" }).eq("id", dishB!.id).select("id")).data).toEqual([]);
  expect((await a.from("dishes").delete().eq("id", dishB!.id).select("id")).data).toEqual([]);
  // Insertar en B o mover un plato propio a una categoría de B: rechazado
  expect((await a.from("dishes").insert({ restaurant_id: B!.id, category_id: catB!.id, name: "x", price_cents: 1 })).error).not.toBeNull();
  expect((await a.from("dishes").insert({ restaurant_id: A!.id, category_id: catB!.id, name: "x", price_cents: 1 })).error).not.toBeNull();
  // Auto-asignarse a B: rechazado
  expect((await a.from("restaurant_members").insert({ restaurant_id: B!.id, user_id: uidA })).error).not.toBeNull();
  // Storage de B: ni leer ni escribir
  expect((await a.storage.from("menu-media").createSignedUrl(pathB, 60)).error).not.toBeNull();
  expect((await a.storage.from("menu-media").upload(`${B!.id}/intruso.jpg`, Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { contentType: "image/jpeg" })).error).not.toBeNull();
  expect((await a.storage.from("menu-media").list(B!.id)).data ?? []).toEqual([]);
  // Activarse a sí mismo una carta: solo el propietario
  expect((await a.from("restaurants").update({ is_active: false }).eq("id", A!.id)).error).not.toBeNull();
  // Ni la API pública muestra borradores de B
  const pub = await request.get(`/api/public/carta/${slugB}`);
  expect(JSON.stringify(await pub.json())).not.toContain("Secreto de B");

  // Lo de B sigue intacto
  const { data: still } = await s.from("dishes").select("name, status").eq("id", dishB!.id).single();
  expect(still).toEqual({ name: "Secreto de B", status: "draft" });
  expect((await s.from("restaurants").select("name").eq("id", B!.id).single()).data!.name).toBe("Restaurante B");

  // A sí puede trabajar con lo suyo
  expect((await a.from("dishes").insert({ restaurant_id: A!.id, category_id: catA!.id, name: "Propio", price_cents: 100 }).select("id")).data).toHaveLength(1);

  await s.storage.from("menu-media").remove([pathB]);
  await s.from("restaurants").delete().in("id", [A!.id, B!.id]);
});
