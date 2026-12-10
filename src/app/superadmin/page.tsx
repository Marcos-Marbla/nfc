import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { CreateRestaurantForm, ActiveToggle } from "@/components/admin/OwnerWidgets";

export default async function SuperHome() {
  const { supabase } = await requireOwner();
  const [{ data: restaurants }, { data: demos }, { data: members }] = await Promise.all([
    supabase.from("restaurants").select("id, name, slug, is_active, layout").order("created_at", { ascending: false }),
    supabase.from("demo_requests").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("restaurant_members").select("restaurant_id"),
  ]);
  const count = new Map<string, number>();
  for (const m of members ?? []) count.set(m.restaurant_id, (count.get(m.restaurant_id) ?? 0) + 1);
  return (
    <div className="stack-lg">
      <h1>Administración general</h1>
      <section className="panel">
        <h2>Nuevo restaurante</h2>
        <CreateRestaurantForm />
      </section>
      <section className="panel">
        <h2>Restaurantes ({restaurants?.length ?? 0})</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th scope="col">Restaurante</th><th scope="col">URL pública</th><th scope="col">Admins</th><th scope="col">Carta</th><th scope="col"><span className="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              {(restaurants ?? []).map((r) => (
                <tr key={r.id} data-testid="restaurant-row" data-slug={r.slug}>
                  <td><strong>{r.name}</strong></td>
                  <td><a href={`${siteUrl()}/carta/${r.slug}`} target="_blank" rel="noreferrer">/carta/{r.slug}</a></td>
                  <td>{count.get(r.id) ?? 0}</td>
                  <td><ActiveToggle rid={r.id} active={r.is_active} name={r.name} /></td>
                  <td className="row-btns">
                    <Link className="btn btn--small btn--ghost" href={`/superadmin/${r.id}`}>Ficha</Link>
                    <Link className="btn btn--small btn--dark" href={`/admin/${r.id}`}>Gestionar carta</Link>
                    <a className="btn btn--small btn--ghost" href={`/api/qr/${r.slug}`} download={`qr-carta-${r.slug}.png`}>QR</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Solicitudes de demo</h2>
        {!demos?.length ? (
          <p className="muted">Todavía no hay solicitudes.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Fecha</th><th scope="col">Contacto</th><th scope="col">Restaurante</th><th scope="col">Email</th><th scope="col">Teléfono</th><th scope="col">Mensaje</th></tr></thead>
              <tbody>
                {demos.map((d) => (
                  <tr key={d.id}>
                    <td>{new Date(d.created_at).toLocaleString("es-ES", { timeZone: "Europe/Madrid" })}</td>
                    <td>{d.contact_name}</td>
                    <td>{d.restaurant_name}{d.city ? ` (${d.city})` : ""}</td>
                    <td><a href={`mailto:${d.email}`}>{d.email}</a></td>
                    <td>{d.phone ?? "—"}</td>
                    <td>{d.message ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
