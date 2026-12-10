import { test, expect } from "@playwright/test";
import { BRASA_ADMIN, anon, login, restaurantBySlug, service, uniq } from "./helpers";

test.beforeEach(async () => {
  // limpia restos de ejecuciones anteriores interrumpidas
  await service().from("dishes").delete().like("name", "Gilda de anchoa-%");
});

test("5. Crear plato con vídeo, publicarlo y ocultarlo", async ({ page, browser, request }) => {
  const r = await restaurantBySlug("brasa-y-sal");
  const name = uniq("Gilda de anchoa");
  await login(page, BRASA_ADMIN.email, BRASA_ADMIN.password);
  await page.getByRole("link", { name: "Nuevo plato" }).click();
  await page.waitForURL(/\/platos\/nuevo$/);

  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Descripción").fill("Anchoa, guindilla y aceituna.");
  await page.getByLabel("Precio (€)").fill("3,90");
  await page.getByLabel("Categoría").selectOption({ label: "Para picar" });

  // Validación: publicar sin medio da un error claro
  await page.getByLabel("Estado").selectOption("published");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByTestId("dish-form-msg")).toHaveText("Revisa los campos marcados.");
  await expect(page.getByText("Para publicar el plato, sube una foto.")).toBeVisible();

  await page.getByRole("radio", { name: "Vídeo" }).check();
  // Validación de formato en cliente
  await page.getByTestId("video-upload").locator('input[type="file"]').setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hola") });
  await expect(page.getByTestId("video-upload").getByRole("alert")).toContainText("Formato no admitido");

  await page.getByTestId("video-upload").locator('input[type="file"]').setInputFiles("demo-assets/vermut.mp4");
  await expect(page.getByTestId("video-upload").getByText("Archivo subido")).toBeVisible();
  await page.getByTestId("poster-upload").locator('input[type="file"]').setInputFiles("demo-assets/vermut-poster.jpg");
  await expect(page.getByTestId("poster-upload").getByText("Archivo subido")).toBeVisible();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByTestId("dish-form-msg")).toHaveText("Plato guardado y publicado en la carta.");
  await page.waitForURL(/\/platos\/[0-9a-f-]{36}/);

  const { data: dish } = await service().from("dishes").select("id, video_media_id").eq("name", name).single();
  const { data: vm } = await service().from("media").select("storage_path").eq("id", dish!.video_media_id).single();
  const videoPath = vm!.storage_path as string;

  // Publicado: aparece en carta, visor y API
  const guest = await browser.newContext();
  const carta = await guest.newPage();
  await carta.goto("/carta/brasa-y-sal");
  await carta.getByRole("button", { name: `Reproducir vídeo de ${name}` }).click();
  const viewer = carta.getByTestId("reel-viewer");
  await expect(viewer.locator('.reel[data-active="true"]').getByTestId("reel-name")).toHaveText(name);
  await expect(viewer.locator('.reel[data-active="true"]').getByTestId("reel-category")).toHaveText("Para picar");
  await viewer.getByRole("button", { name: "Cerrar vídeos" }).click();
  expect((await (await request.get("/api/public/carta/brasa-y-sal")).json()).dishes.map((d: { name: string }) => d.name)).toContain(name);
  expect((await anon().storage.from("menu-media").createSignedUrl(videoPath, 60)).error).toBeNull();

  // Ocultar
  await page.getByLabel("Estado").selectOption("hidden");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByTestId("dish-form-msg")).toHaveText("Plato guardado (oculto en la carta).");

  await carta.reload();
  await expect(carta.getByText(name)).toHaveCount(0);
  await carta.getByRole("button", { name: "Reproducir vídeo de Croquetas de jamón" }).click();
  await expect(carta.getByTestId("reel-viewer").locator(".reel").getByTestId("reel-name")).not.toContainText([name]);
  expect(await carta.getByTestId("reel-viewer").locator(".reel").getByTestId("reel-name").allTextContents()).not.toContain(name);
  expect((await (await request.get("/api/public/carta/brasa-y-sal")).json()).dishes.map((d: { name: string }) => d.name)).not.toContain(name);
  // El medio de un plato oculto ya no se puede firmar públicamente
  expect((await anon().storage.from("menu-media").createSignedUrl(videoPath, 60)).error).not.toBeNull();
  const rpc = await anon().rpc("public_menu", { p_slug: "brasa-y-sal" });
  expect(JSON.stringify(rpc.data)).not.toContain(name);
  await guest.close();

  // Volver a publicar desde la lista del panel
  await page.goto(`/admin/${r.id}`);
  await page.getByTestId("dish-row").filter({ hasText: name }).getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText(`«${name}» publicado.`)).toBeVisible();
  expect((await (await request.get("/api/public/carta/brasa-y-sal")).json()).dishes.map((d: { name: string }) => d.name)).toContain(name);
  await service().from("dishes").delete().eq("id", dish!.id);
});
