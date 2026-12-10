#!/usr/bin/env node
/**
 * Instalación local en un solo paso:  npm run setup
 *  1. Comprueba Node y Docker.
 *  2. Arranca Supabase local (Postgres + Auth + Storage) en Docker.
 *  3. Escribe .env.local con las claves locales.
 *  4. Reinicia la base de datos local, carga las cartas demo y crea la cuenta de propietario.
 * Funciona en macOS, Linux y Windows. ATENCIÓN: borra los datos de la base LOCAL.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const isWin = process.platform === "win32";
const ok = (m) => console.log(`\x1b[32m✔\x1b[0m ${m}`);
const step = (m) => console.log(`\n\x1b[1m→ ${m}\x1b[0m`);
function fail(msg) {
  console.error(`\n\x1b[31m✖ ${msg}\x1b[0m\n`);
  process.exit(1);
}
function run(cmd, args, { capture = false, allowFail = false } = {}) {
  const r = spawnSync(cmd, args, { stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit", shell: isWin, encoding: "utf8" });
  if (r.status !== 0 && !allowFail) return { ok: false, out: (r.stdout || "") + (r.stderr || "") };
  return { ok: r.status === 0, out: (r.stdout || "") + (r.stderr || "") };
}

// 1. Requisitos
step("Comprobando requisitos");
const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 20 || (maj === 20 && min < 9)) fail(`Necesitas Node.js 20.9 o superior (tienes ${process.versions.node}). Descárgalo en https://nodejs.org (versión LTS).`);
ok(`Node.js ${process.versions.node}`);
const docker = run("docker", ["info"], { capture: true, allowFail: true });
if (!docker.ok) fail("Docker no responde. Instala Docker Desktop (https://www.docker.com/products/docker-desktop/), ábrelo y espera a que diga «Engine running». Después vuelve a ejecutar: npm run setup");
ok("Docker en marcha");
if (!existsSync("node_modules")) fail("Faltan las dependencias. Ejecuta primero: npm install");

// 2. Supabase local
step("Arrancando Supabase local (la primera vez descarga imágenes de Docker: puede tardar varios minutos)");
const start = run("npx", ["supabase", "start", "-x", "studio,edge-runtime,realtime,logflare,vector,supavisor,postgres-meta,imgproxy"]);
if (!start.ok) fail("Supabase no pudo arrancar. Si dice «port is already allocated» o «address already in use», cierra otros proyectos de Supabase (npx supabase stop --all) o libera los puertos 55320-55329 y repite.");
const status = run("npx", ["supabase", "status", "-o", "json"], { capture: true });
const json = status.out.slice(status.out.indexOf("{"), status.out.lastIndexOf("}") + 1);
let s;
try {
  s = JSON.parse(json);
} catch {
  fail("No pude leer `supabase status`. Ejecuta `npx supabase status` y comprueba que Supabase está arrancado.");
}
if (!s.API_URL || !s.ANON_KEY || !s.SERVICE_ROLE_KEY) fail("`supabase status` no devolvió las claves esperadas.");
ok(`Supabase en ${s.API_URL}`);

// 3. .env.local
step("Escribiendo .env.local");
const prev = existsSync(".env.local") ? Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]])) : {};
const env = {
  NEXT_PUBLIC_SUPABASE_URL: s.API_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: s.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: s.SERVICE_ROLE_KEY,
  NEXT_PUBLIC_SITE_URL: prev.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  NEXT_PUBLIC_EXAMPLE_SLUG: prev.NEXT_PUBLIC_EXAMPLE_SLUG || "brasa-y-sal",
  OWNER_EMAIL: prev.OWNER_EMAIL || "propietario@gusto.local",
  OWNER_PASSWORD: prev.OWNER_PASSWORD || "Propietario-2026!",
};
writeFileSync(".env.local", Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
ok(".env.local listo (solo para uso local; no lo subas al repositorio)");

// 4. Base de datos, demo y propietario
step("Reiniciando la base de datos local y aplicando migraciones");
if (!run("npx", ["supabase", "db", "reset"]).ok) fail("Falló `supabase db reset`.");
// Espera a que Storage vuelva tras el reinicio
for (let i = 0; i < 40; i++) {
  try {
    const r = await fetch(`${s.API_URL}/storage/v1/bucket/menu-media`, { headers: { apikey: s.SERVICE_ROLE_KEY, Authorization: `Bearer ${s.SERVICE_ROLE_KEY}` } });
    if (r.ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 1500));
}
step("Cargando las cartas de demostración");
if (!run("node", ["--env-file=.env.local", "--import", "tsx", "scripts/seed-demo.ts"]).ok) fail("Falló la carga de las cartas demo.");
step("Creando la cuenta de propietario (administrador general)");
if (!run("node", ["--env-file=.env.local", "--import", "tsx", "scripts/owner-create.ts"]).ok) fail("Falló la creación del propietario.");

console.log(`
\x1b[32m\x1b[1mTodo listo.\x1b[0m Ahora ejecuta:

    npm run dev

y abre en el navegador (con «npm run dev» en marcha):
  • Landing:            http://localhost:3000
  • Carta de ejemplo:   http://localhost:3000/carta/brasa-y-sal   (cuadrícula)
                        http://localhost:3000/carta/huerta-viva   (franjas)
  • Panel:              http://localhost:3000/acceso
      email:      ${env.OWNER_EMAIL}
      contraseña: ${env.OWNER_PASSWORD}
`);
