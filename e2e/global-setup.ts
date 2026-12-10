import { execSync } from "node:child_process";
import { BRASA_ADMIN, HUERTA_ADMIN, ensureUser, restaurantBySlug, service } from "./helpers";

/** Deja la base en un estado conocido: cartas demo + cuentas de prueba. */
export default async function globalSetup() {
  execSync("npm run seed:demo", { stdio: "inherit" });
  execSync("npm run owner:create", { stdio: "inherit" });
  const s = service();
  const brasa = await restaurantBySlug("brasa-y-sal");
  const huerta = await restaurantBySlug("huerta-viva");
  const a = await ensureUser(BRASA_ADMIN.email, BRASA_ADMIN.password);
  const b = await ensureUser(HUERTA_ADMIN.email, HUERTA_ADMIN.password);
  await s.from("restaurant_members").delete().in("user_id", [a, b]);
  const { error } = await s.from("restaurant_members").insert([
    { restaurant_id: brasa.id, user_id: a },
    { restaurant_id: huerta.id, user_id: b },
  ]);
  if (error) throw error;
}
