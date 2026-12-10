/**
 * Crea (o promueve) la cuenta del administrador general.
 *   OWNER_EMAIL=tu@email.com OWNER_PASSWORD='...' npm run owner:create
 * Solo se ejecuta en el servidor con la clave de servicio: no existe ningún
 * registro público que conceda este rol.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
const password = process.env.OWNER_PASSWORD ?? "";
if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
if (!email) throw new Error("Falta OWNER_EMAIL");

const admin = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  const { data: existing } = await admin.rpc("find_user_id_by_email", { p_email: email });
  let id = existing as string | null;
  if (!id) {
    if (password.length < 8) throw new Error("La cuenta no existe: define OWNER_PASSWORD (mín. 8 caracteres) para crearla.");
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    id = data.user.id;
    console.log(`Cuenta creada: ${email}`);
  } else if (password) {
    const { error } = await admin.auth.admin.updateUserById(id, { password });
    if (error) throw error;
    console.log(`Contraseña actualizada: ${email}`);
  }
  const { error } = await admin.from("platform_owners").upsert({ user_id: id });
  if (error) throw error;
  console.log(`✔ ${email} es administrador general.`);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
