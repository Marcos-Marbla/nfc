import { test, expect } from "@playwright/test";

test("4. Reel: abre en el vídeo pulsado, cruza de categoría y vuelve al origen", async ({ page }) => {
  await page.goto("/carta/brasa-y-sal");
  const origin = page.getByRole("button", { name: "Reproducir vídeo de Pulpo a la brasa" });
  await origin.scrollIntoViewIfNeeded();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await origin.click();

  const viewer = page.getByTestId("reel-viewer");
  await expect(viewer).toBeVisible();
  const active = viewer.locator('.reel[data-active="true"]');
  await expect(active.getByTestId("reel-name")).toHaveText("Pulpo a la brasa");
  await expect(active.getByTestId("reel-category")).toHaveText("De la brasa");
  // nombre, categoría y precio visibles dentro de la pantalla
  await expect(active.getByTestId("reel-info")).toBeInViewport({ ratio: 1 });
  await expect(active.locator(".reel__price")).toHaveText(/21,00\s€/);
  // Solo platos publicados con vídeo, en orden de carta
  await expect(viewer.locator(".reel").getByTestId("reel-name")).toHaveText([
    "Croquetas de jamón", "Arroz de la casa", "Arroz negro", "Chuletón madurado", "Lubina a la sal",
    "Pulpo a la brasa", "Tarta de queso", "Vermut de grifo",
  ]);
  // Precarga limitada al activo y al siguiente
  expect(await viewer.locator("video").count()).toBeLessThanOrEqual(2);
  // Solo suena/reproduce el activo, silenciado por defecto
  await expect
    .poll(async () => active.locator("video").evaluate((v: HTMLVideoElement) => ({ muted: v.muted, playing: !v.paused })), { timeout: 8000 })
    .toEqual({ muted: true, playing: true });
  await expect(viewer.getByRole("button", { name: "Activar sonido" })).toBeVisible();

  await viewer.getByRole("button", { name: "Vídeo siguiente" }).click();
  await expect(active.getByTestId("reel-name")).toHaveText("Tarta de queso");
  await expect(active.getByTestId("reel-category")).toHaveText("Postres");
  // El vídeo anterior queda en pausa
  const pulpo = viewer.locator('.reel[data-dish-id]').filter({ hasText: "Pulpo a la brasa" }).locator("video");
  if (await pulpo.count()) expect(await pulpo.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);

  await page.keyboard.press("ArrowUp");
  await expect(active.getByTestId("reel-name")).toHaveText("Pulpo a la brasa");
  await viewer.getByRole("button", { name: "Vídeo siguiente" }).click();
  await expect(active.getByTestId("reel-category")).toHaveText("Postres");

  await viewer.getByRole("button", { name: "Cerrar vídeos" }).click();
  await expect(viewer).toHaveCount(0);
  await expect(origin).toBeFocused();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore)).toBeLessThanOrEqual(2);
});
