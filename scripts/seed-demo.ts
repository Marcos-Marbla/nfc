/**
 * Carga las cartas de demostración (idempotente: borra y recrea los restaurantes
 * demo). Usa la clave de servicio y los medios propios de /demo-assets.
 *   npm run seed:demo
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
const db = createClient(url, key, { auth: { persistSession: false } });
const BUCKET = "menu-media";
const ASSETS = join(process.cwd(), "demo-assets");

type Dish = {
  name: string; description: string; price: number; status?: "published" | "hidden" | "draft";
  photo?: string; video?: string; allergens: string[] | null; tags?: string[];
  basis?: "per_serving" | "per_100g"; nutrition?: Record<string, number>;
};
type Menu = {
  slug: string; name: string; tagline: string; layout: "grid" | "strips"; logo: string;
  colors: [string, string, string]; categories: { name: string; dishes: Dish[] }[];
};

const MENUS: Menu[] = [
  {
    slug: "brasa-y-sal", name: "Brasa & Sal", tagline: "Cocina de brasa y arroces · Valencia", layout: "grid", logo: "logo-brasa.png",
    colors: ["#1f3d2b", "#e8a33d", "#fbf7f0"],
    categories: [
      { name: "Para picar", dishes: [
        { name: "Croquetas de jamón", description: "Bechamel cremosa de jamón ibérico, rebozado crujiente. 6 unidades.", price: 950, video: "croquetas", allergens: ["gluten", "lacteos", "huevos"], basis: "per_serving", nutrition: { energy_kcal: 420, fat_g: 24, saturated_g: 9, carbs_g: 34, sugars_g: 3, protein_g: 16, salt_g: 2.1 } },
        { name: "Patatas bravas", description: "Patata confitada, salsa brava de la casa y alioli suave.", price: 650, photo: "patatas", allergens: null, tags: ["vegetariano"] },
        { name: "Tomate de temporada", description: "Tomate de huerta, aceite de arbequina, sal en escamas y orégano.", price: 780, photo: "tomate", allergens: [], tags: ["vegano", "sin_gluten"] },
      ]},
      { name: "Arroces", dishes: [
        { name: "Arroz de la casa", description: "Arroz meloso de marisco con sofrito de ñora. Mínimo 2 personas, precio por persona.", price: 1850, video: "paella", allergens: ["crustaceos", "moluscos", "pescado"], tags: ["sin_gluten"] },
        { name: "Arroz negro", description: "Con tinta de calamar, sepia y alioli de ajo asado.", price: 1950, video: "negro", allergens: ["moluscos", "crustaceos", "huevos"] },
        { name: "Arroz de verduras", description: "Verduras de temporada a la brasa.", price: 1600, photo: "ensalada", allergens: [], tags: ["vegano"], status: "hidden" },
      ]},
      { name: "De la brasa", dishes: [
        { name: "Chuletón madurado", description: "Vaca rubia gallega, 45 días de maduración. Precio por kilo.", price: 6200, video: "chuleton", allergens: [], tags: ["sin_gluten", "sin_lactosa"], basis: "per_100g", nutrition: { energy_kcal: 250, fat_g: 17, saturated_g: 7, carbs_g: 0, sugars_g: 0, protein_g: 24, salt_g: 0.4 } },
        { name: "Lubina a la sal", description: "Lubina salvaje horneada en costra de sal con verduras asadas.", price: 2250, video: "lubina", allergens: ["pescado"], tags: ["sin_gluten"] },
        { name: "Pulpo a la brasa", description: "Sobre parmentier de patata y pimentón de la Vera.", price: 2100, video: "pulpo", allergens: ["moluscos", "lacteos"] },
        { name: "Ensalada de brasas", description: "Escalivada con ventresca.", price: 1400, photo: "ensalada", allergens: ["pescado"], status: "draft" },
      ]},
      { name: "Postres", dishes: [
        { name: "Tarta de queso", description: "Al horno, centro cremoso, con frutos rojos.", price: 650, video: "tarta", allergens: ["lacteos", "huevos", "gluten"], tags: ["vegetariano"] },
        { name: "Torrija caramelizada", description: "Brioche empapado en leche especiada con helado de vainilla.", price: 600, photo: "torrija", allergens: ["gluten", "lacteos", "huevos"], tags: ["vegetariano"] },
      ]},
      { name: "Bebidas", dishes: [
        { name: "Limonada de la casa", description: "Limón, hierbabuena y un toque de jengibre.", price: 400, photo: "limonada", allergens: [], tags: ["vegano", "sin_gluten"] },
        { name: "Vermut de grifo", description: "Con naranja y aceituna.", price: 450, video: "vermut", allergens: ["sulfitos"], tags: ["vegano"] },
      ]},
      { name: "Fuera de carta", dishes: [
        { name: "Plato secreto del chef", description: "Solo bajo petición.", price: 2800, photo: "chuleton", allergens: null, status: "hidden" },
      ]},
    ],
  },
  {
    slug: "huerta-viva", name: "Huerta Viva", tagline: "Cocina de mercado", layout: "strips", logo: "logo-huerta.png",
    colors: ["#5b7f2c", "#d8492b", "#f6f2e6"],
    categories: [
      { name: "Entrantes", dishes: [
        { name: "Ensalada de la huerta", description: "Brotes, tomate cherry, maíz y vinagreta de miel.", price: 950, photo: "ensalada", allergens: ["mostaza"], tags: ["vegetariano", "sin_gluten"], basis: "per_serving", nutrition: { energy_kcal: 210, fat_g: 14, carbs_g: 15, sugars_g: 9, protein_g: 4, salt_g: 0.6 } },
        { name: "Tomate aliñado", description: "Tomate rosa, cebolleta y aceite de oliva virgen extra.", price: 800, photo: "tomate", allergens: [], tags: ["vegano", "sin_gluten"] },
        { name: "Croquetas de setas", description: "Boletus y trufa negra.", price: 1000, video: "croquetas", allergens: null },
      ]},
      { name: "Principales", dishes: [
        { name: "Lubina a la brasa", description: "Con pisto de verduras de temporada.", price: 2100, video: "lubina", allergens: ["pescado"], tags: ["sin_gluten"] },
        { name: "Arroz negro", description: "Sepia, calamar y alioli.", price: 1800, video: "negro", allergens: ["moluscos", "huevos"] },
      ]},
      { name: "Postres", dishes: [
        { name: "Tarta de queso", description: "Con mermelada de higos.", price: 600, video: "tarta", allergens: ["lacteos", "huevos", "gluten"], tags: ["vegetariano"] },
      ]},
    ],
  },
];

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", mp4: "video/mp4" };

async function upload(rid: string, file: string, kind: "image" | "video"): Promise<string> {
  const ext = file.split(".").pop()!;
  const path = `${rid}/${randomUUID()}.${ext}`;
  const buf = readFileSync(join(ASSETS, file));
  const { error } = await db.storage.from(BUCKET).upload(path, buf, { contentType: MIME[ext], upsert: false });
  if (error) throw new Error(`Subida ${file}: ${error.message}`);
  const { data, error: e2 } = await db.from("media").insert({ restaurant_id: rid, kind, storage_path: path, mime_type: MIME[ext], size_bytes: buf.length }).select("id").single();
  if (e2) throw e2;
  return data.id;
}

async function seedMenu(m: Menu) {
  const { data: old } = await db.from("restaurants").select("id").eq("slug", m.slug).maybeSingle();
  if (old) {
    const { data: files } = await db.storage.from(BUCKET).list(old.id, { limit: 1000 });
    if (files?.length) await db.storage.from(BUCKET).remove(files.map((f) => `${old.id}/${f.name}`));
    await db.from("restaurants").delete().eq("id", old.id);
  }
  const { data: r, error } = await db.from("restaurants").insert({
    slug: m.slug, name: m.name, tagline: m.tagline, layout: m.layout,
    color_primary: m.colors[0], color_accent: m.colors[1], color_background: m.colors[2],
  }).select("id").single();
  if (error) throw error;
  const rid = r.id as string;
  const logo = await upload(rid, m.logo, "image");
  await db.from("restaurants").update({ logo_media_id: logo }).eq("id", rid);
  const cache = new Map<string, string>();
  const media = async (file: string, kind: "image" | "video") => {
    if (!cache.has(file)) cache.set(file, await upload(rid, file, kind));
    return cache.get(file)!;
  };
  for (const [ci, c] of m.categories.entries()) {
    const { data: cat, error: ce } = await db.from("categories").insert({ restaurant_id: rid, name: c.name, position: ci }).select("id").single();
    if (ce) throw ce;
    for (const [di, d] of c.dishes.entries()) {
      const row: Record<string, unknown> = {
        restaurant_id: rid, category_id: cat.id, name: d.name, description: d.description, price_cents: d.price,
        status: d.status ?? "published", position: di, allergens: d.allergens, dietary_tags: d.tags ?? [],
        nutrition_basis: d.nutrition ? d.basis : null, nutrition: d.nutrition ?? {},
      };
      if (d.video) {
        row.video_media_id = await media(`${d.video}.mp4`, "video");
        row.poster_media_id = await media(`${d.video}-poster.jpg`, "image");
      } else if (d.photo) {
        row.photo_media_id = await media(`${d.photo}.jpg`, "image");
      }
      const { error: de } = await db.from("dishes").insert(row);
      if (de) throw new Error(`${d.name}: ${de.message}`);
    }
  }
  console.log(`✔ ${m.name} → /carta/${m.slug}`);
}

async function main() {
  for (const m of MENUS) await seedMenu(m);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
