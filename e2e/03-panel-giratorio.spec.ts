import { test, expect } from "@playwright/test";

test.describe("3. Franjas: panel giratorio independiente del medio", () => {
  test("gira y restaura el panel sin abrir el reel; el medio funciona aparte", async ({ page }) => {
    await page.goto("/carta/huerta-viva");
    const strip = page.getByTestId("dish-strip").filter({ hasText: "Ensalada de la huerta" });
    const panel = strip.getByTestId("strip-panel");
    await expect(panel).toHaveAttribute("data-flipped", "false");
    const scrollBefore = await page.evaluate(() => window.scrollY);
    const mediaBox = await strip.getByRole("button", { name: /Ampliar foto de Ensalada/ }).boundingBox();

    await strip.getByRole("button", { name: /^Ensalada de la huerta/ }).click();
    await expect(panel).toHaveAttribute("data-flipped", "true");
    await expect(page.getByTestId("reel-viewer")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // reverso: alérgenos, etiquetas y nutrición separados
    const back = strip.getByRole("region", { name: "Información de Ensalada de la huerta" });
    await expect(back.getByText("Mostaza")).toBeVisible();
    await expect(back.getByText("Vegetariano")).toBeVisible();
    await expect(back.getByText("(por ración)")).toBeVisible();
    await expect(back.getByText("210 kcal")).toBeVisible();
    await expect(back.getByRole("button", { name: "Volver" })).toBeFocused();
    // el medio y la posición se mantienen
    expect(await strip.getByRole("button", { name: /Ampliar foto de Ensalada/ }).boundingBox()).toEqual(mediaBox);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

    await back.getByRole("button", { name: "Volver" }).click();
    await expect(panel).toHaveAttribute("data-flipped", "false");

    // Tocar el medio (foto) abre la ampliación, no gira el panel
    await strip.getByRole("button", { name: /Ampliar foto de Ensalada/ }).click();
    const dlg = page.getByRole("dialog", { name: "Ensalada de la huerta" });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole("img", { name: "Foto de Ensalada de la huerta" })).toBeVisible();
    await expect(panel).toHaveAttribute("data-flipped", "false");
    await dlg.getByRole("button", { name: "Cerrar" }).click();
    await expect(dlg).toBeHidden();

    // Tocar el medio (vídeo) abre el reel de ese plato
    const vstrip = page.getByTestId("dish-strip").filter({ hasText: "Croquetas de setas" });
    await vstrip.getByRole("button", { name: "Reproducir vídeo de Croquetas de setas" }).click();
    const viewer = page.getByTestId("reel-viewer");
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('.reel[data-active="true"]').getByTestId("reel-name")).toHaveText("Croquetas de setas");
    await expect(vstrip.getByTestId("strip-panel")).toHaveAttribute("data-flipped", "false");
    await viewer.getByRole("button", { name: "Cerrar vídeos" }).click();

    // Sin datos de alérgenos → aviso
    await vstrip.getByRole("button", { name: /^Croquetas de setas/ }).click();
    await expect(vstrip.getByTestId("allergens-unknown")).toHaveText("Consulta al personal del restaurante");
  });

  test.describe("con movimiento reducido", () => {
    test.use({ reducedMotion: "reduce" });
    test("cambia de panel sin rotación", async ({ page }) => {
      await page.goto("/carta/huerta-viva");
      const strip = page.getByTestId("dish-strip").filter({ hasText: "Tomate aliñado" });
      await strip.getByRole("button", { name: /^Tomate aliñado/ }).click();
      const flip = strip.locator(".flip");
      await expect(strip.getByTestId("strip-panel")).toHaveAttribute("data-flipped", "true");
      expect(await flip.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
      await expect(strip.getByRole("region", { name: /Información de Tomate/ })).toBeVisible();
      await expect(strip.locator(".flip__front")).toBeHidden();
    });
  });
});
