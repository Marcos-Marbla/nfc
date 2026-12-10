import { test, expect } from "@playwright/test";
import { OWNER, anon, asUser, login, service, uniq } from "./helpers";
import { readFileSync } from "node:fs";

test("7. El administrador general crea un restaurante, asigna admin y desactiva la carta", async ({ page, browser, request }) => {
  const s = service();
  const slug = uniq("prueba");
  const name = `Prueba ${slug}`;

  // Sin rol de propietario no se entra en /superadmin
  await login(page, "admin-brasa@gusto.local", "Brasa-admin-2026");
  expect((await page.goto("/superadmin"))?.status()).toBe(404);
  await page.context().clearCookies();

  await login(page, OWNER.email, OWNER.password, "/superadmin");
  await page.goto("/superadmin");
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Slug de la URL").fill(slug);
  await page.getByRole("button", { name: "Crear restaurante" }).click();
  await page.waitForURL(/\/superadmin\/[0-9a-f-]{36}$/);
  const rid = page.url().split("/").pop()!;

  // Invitar a un administrador nuevo
  const email = `${uniq("nuevo-admin")}@gusto.local`;
  await page.getByLabel("Email del administrador").fill(email);
  await page.getByRole("button", { name: "Invitar y asignar" }).click();
  const link = await page.getByTestId("invite-link").inputValue();
  expect(link).toContain("/auth/confirm?token_hash=");
  await expect(page.getByTestId("member-row").filter({ hasText: email })).toBeVisible();

  // La persona invitada acepta, crea su contraseña y ve solo su restaurante
  const ctx = await browser.newContext();
  const inv = await ctx.newPage();
  await inv.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  await expect(inv).toHaveURL(/\/admin\/cuenta$/);
  await inv.getByLabel("Nueva contraseña").fill("Invitado-2026!");
  await inv.getByLabel("Repite la contraseña").fill("Invitado-2026!");
  await inv.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(inv.getByText("Contraseña guardada.")).toBeVisible();
  await inv.goto("/admin");
  await expect(inv).toHaveURL(new RegExp(`/admin/${rid}$`));

  // El nuevo admin crea categoría y publica un plato con foto
  await inv.getByLabel("Nueva categoría").fill("Entrantes");
  await inv.getByRole("button", { name: "Añadir" }).click();
  await expect(inv.getByText("Categoría creada.")).toBeVisible();
  await inv.getByRole("link", { name: "Nuevo plato" }).click();
  await inv.waitForURL(/\/platos\/nuevo$/);
  await inv.getByLabel("Nombre", { exact: true }).fill("Plato visible");
  await inv.getByLabel("Precio (€)").fill("9");
  await inv.getByTestId("photo-upload").locator('input[type="file"]').setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: readFileSync("demo-assets/tomate.jpg") });
  await expect(inv.getByTestId("photo-upload").getByText("Archivo subido")).toBeVisible();
  await inv.getByLabel("Estado").selectOption("published");
  await inv.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(inv.getByTestId("dish-form-msg")).toHaveText("Plato guardado y publicado en la carta.");

  const guest = await browser.newContext();
  const carta = await guest.newPage();
  expect((await carta.goto(`/carta/${slug}`))?.status()).toBe(200);
  await expect(carta.getByText("Plato visible")).toBeVisible();
  const { data: media } = await s.from("media").select("storage_path").eq("restaurant_id", rid);
  const photoPath = media![0].storage_path;
  expect((await anon().storage.from("menu-media").createSignedUrl(photoPath, 60)).error).toBeNull();

  // Desactivar la carta desde el panel general
  await page.reload();
  await page.getByRole("switch", { name: `Carta de ${name} activa` }).click();
  await expect(page.getByRole("switch", { name: `Carta de ${name} desactivada` })).toBeVisible();

  expect((await carta.goto(`/carta/${slug}`))?.status()).toBe(404);
  await expect(carta.getByRole("heading", { name: "Esta carta no está disponible" })).toBeVisible();
  expect((await request.get(`/api/public/carta/${slug}`)).status()).toBe(404);
  expect((await anon().rpc("public_menu", { p_slug: slug })).data).toBeNull();
  expect((await anon().storage.from("menu-media").createSignedUrl(photoPath, 60)).error).not.toBeNull();

  // El admin del restaurante no puede reactivarla
  const u = await asUser(email, "Invitado-2026!");
  expect((await u.from("restaurants").update({ is_active: true }).eq("id", rid)).error).not.toBeNull();

  // Reactivar devuelve la carta en la misma URL
  await page.getByRole("switch", { name: `Carta de ${name} desactivada` }).click();
  await expect(page.getByRole("switch", { name: `Carta de ${name} activa` })).toBeVisible();
  expect((await carta.goto(`/carta/${slug}`))?.status()).toBe(200);

  // Revocar al administrador le quita el acceso
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: `Revocar acceso de ${email}` }).click();
  await expect(page.getByTestId("member-row").filter({ hasText: email })).toHaveCount(0);
  expect((await inv.goto(`/admin/${rid}`))?.status()).toBe(404);

  await ctx.close();
  await guest.close();
  await s.from("restaurants").delete().eq("id", rid);
});
