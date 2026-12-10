import { test, expect } from "@playwright/test";

test.describe("1. Carta pública sin sesión", () => {
  test("abre la carta por su URL y salta entre categorías", async ({ page, context }) => {
    expect(await context.cookies()).toHaveLength(0);
    const res = await page.goto("/carta/brasa-y-sal");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Brasa & Sal" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Logotipo de Brasa & Sal" })).toBeVisible();

    const nav = page.getByRole("navigation", { name: "Categorías de la carta" });
    await expect(nav.getByRole("link")).toHaveText(["Para picar", "Arroces", "De la brasa", "Postres", "Bebidas"]);
    // Ocultos, borradores y categorías sin publicados no aparecen
    await expect(page.getByText("Fuera de carta")).toHaveCount(0);
    await expect(page.getByText("Arroz de verduras")).toHaveCount(0);
    await expect(page.getByText("Ensalada de brasas")).toHaveCount(0);

    // Tocar una categoría desplaza a su sección y la marca
    await nav.getByRole("link", { name: "Postres" }).click();
    const postres = page.getByRole("heading", { level: 2, name: "Postres" });
    await expect(postres).toBeInViewport();
    await expect(nav.getByRole("link", { name: "Postres" })).toHaveAttribute("aria-current", "true");
    await expect.poll(() => postres.evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(200);
    expect(await postres.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);

    // Desplazamiento manual: la navegación sigue a la sección visible
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const h = [...document.querySelectorAll("h2")].find((x) => x.textContent === "Arroces")!;
      window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - 80, behavior: "instant" as ScrollBehavior });
    });
    await expect(nav.getByRole("link", { name: "Arroces" })).toHaveAttribute("aria-current", "true");
    await expect(nav.getByRole("link", { name: "Postres" })).not.toHaveAttribute("aria-current", "true");
  });

  test("la API pública solo devuelve platos publicados", async ({ request }) => {
    const res = await request.get("/api/public/carta/brasa-y-sal");
    expect(res.status()).toBe(200);
    const body = await res.json();
    const names = body.dishes.map((d: { name: string }) => d.name);
    expect(names).toContain("Croquetas de jamón");
    expect(names).not.toContain("Arroz de verduras");
    expect(names).not.toContain("Ensalada de brasas");
    expect(names).not.toContain("Plato secreto del chef");
    expect((await request.get("/api/public/carta/no-existe")).status()).toBe(404);
  });
});
