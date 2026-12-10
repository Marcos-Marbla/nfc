import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser, isOwner } from "@/lib/auth";

export const metadata = { title: "Mis restaurantes" };

export default async function AdminHome() {
  const { supabase } = await requireUser("/admin");
  const owner = await isOwner(supabase);
  const { data: restaurants } = await supabase.from("restaurants").select("id, name, slug, is_active").order("name");
  if (!owner && restaurants?.length === 1) redirect(`/admin/${restaurants[0].id}`);
  return (
    <div>
      <h1>Mis restaurantes</h1>
      {!restaurants?.length ? (
        <p className="muted">Todavía no tienes ningún restaurante asignado. Pide acceso a Gusto.</p>
      ) : (
        <ul className="rest-list">
          {restaurants.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/${r.id}`} className="rest-list__item">
                <strong>{r.name}</strong>
                <span className="muted">/carta/{r.slug}</span>
                {!r.is_active && <span className="badge badge--off">Carta desactivada</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
