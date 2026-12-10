import { test, expect } from "@playwright/test";
import { BRASA_ADMIN, SITE_URL, decodeQr, login, restaurantBySlug } from "./helpers";

test("2. Cambiar cuadrícula ↔ franjas en el panel conserva URL y QR", async ({ page, browser }) => {
  const r = await restaurantBySlug("brasa-y-sal");
  await login(page, BRASA_ADMIN.email, BRASA_ADMIN.password);
  await expect(page).toHaveURL(new RegExp(`/admin/${r.id}$`));

  const expected = `${SITE_URL}/carta/brasa-y-sal`;
  await expect(page.getByTestId("public-url")).toHaveValue(expected);
  const qrBefore = await decodeQr(page.request, "brasa-y-sal");
  expect(qrBefore).toBe(expected);

  const guest = await browser.newContext();
  const carta = await guest.newPage();
  await carta.goto("/carta/brasa-y-sal");
  await expect(carta.getByTestId("dish-card").first()).toBeVisible();
  await expect(carta.getByTestId("dish-strip")).toHaveCount(0);

  // A franjas
  await page.getByRole("radio", { name: /Franjas de ancho completo/ }).check();
  await page.getByRole("button", { name: "Guardar diseño" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar diseño" })).toBeEnabled();
  await carta.reload();
  await expect(carta.getByTestId("dish-strip").first()).toBeVisible();
  await expect(carta.getByTestId("dish-card")).toHaveCount(0);
  expect(carta.url()).toBe(expected.replace(SITE_URL, new URL(carta.url()).origin));
  expect(await decodeQr(page.request, "brasa-y-sal")).toBe(expected);

  // Y de vuelta a cuadrícula
  await page.getByRole("radio", { name: /Cuadrícula/ }).check();
  await page.getByRole("button", { name: "Guardar diseño" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar diseño" })).toBeEnabled();
  await carta.reload();
  await expect(carta.getByTestId("dish-card").first()).toBeVisible();
  await expect(carta.getByTestId("dish-strip")).toHaveCount(0);
  expect(await decodeQr(page.request, "brasa-y-sal")).toBe(expected);
  await guest.close();
});
