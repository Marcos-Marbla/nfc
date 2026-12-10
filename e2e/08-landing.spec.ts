import { test, expect } from "@playwright/test";
import { service, uniq } from "./helpers";

test("Landing: enlaces y solicitud de demo guardada de verdad", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tu carta, en vídeo.");
  await expect(page.getByRole("link", { name: "Acceso restaurantes" })).toHaveAttribute("href", "/acceso");
  const email = `${uniq("demo")}@ejemplo.com`;
  await page.getByLabel("Tu nombre").fill("Lucía");
  await page.getByLabel("Restaurante").fill("Casa Lucía");
  await page.getByLabel("Email").fill("no-es-email");
  await page.getByRole("button", { name: "Solicitar demo" }).last().click();
  await expect(page.getByText("Escribe un email válido.")).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Solicitar demo" }).last().click();
  await expect(page.getByTestId("demo-ok")).toBeVisible();
  const { data } = await service().from("demo_requests").select("restaurant_name").eq("email", email);
  expect(data).toEqual([{ restaurant_name: "Casa Lucía" }]);
  await page.goto("/");
  await page.getByRole("link", { name: "Ver carta de ejemplo" }).click();
  await expect(page).toHaveURL(/\/carta\/brasa-y-sal$/);
});
