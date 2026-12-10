import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/env";
import { ShareBox } from "@/components/admin/ShareBox";
import { ActiveToggle, BasicsForm, InviteForm, RevokeButton } from "@/components/admin/OwnerWidgets";

export default async function SuperRestaurant({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase } = await requireOwner();
  if (!/^[0-9a-f-]{36}$/i.test(rid)) notFound();
  const { data: r } = await supabase.from("restaurants").select("*").eq("id", rid).maybeSingle();
  if (!r) notFound();
  const { data: members } = await supabase.from("restaurant_members").select("user_id, created_at").eq("restaurant_id", rid);
  const admin = createAdminClient();
  const people = await Promise.all(
    (members ?? []).map(async (m) => {
      const { data } = await admin.auth.admin.getUserById(m.user_id);
      return { id: m.user_id, email: data.user?.email ?? "(sin email)", confirmed: !!data.user?.last_sign_in_at };
    }),
  );
  return (
    <div className="stack-lg">
      <p className="crumbs"><Link href="/superadmin">Administración general</Link> / {r.name}</p>
      <div className="page-head">
        <h1>{r.name}</h1>
        <Link className="btn btn--dark" href={`/admin/${rid}`}>Gestionar carta</Link>
      </div>
      <div className="rest-admin__grid">
        <div className="stack-lg">
          <section className="panel stack">
            <h2>Datos</h2>
            <BasicsForm rid={rid} name={r.name} />
            <p className="muted small">Slug: <code>{r.slug}</code> (fijo para no romper los QR impresos).</p>
            <div className="row-wrap"><span>Carta pública:</span> <ActiveToggle rid={rid} active={r.is_active} name={r.name} /></div>
          </section>
          <section className="panel stack">
            <h2>Administradores del restaurante</h2>
            {people.length === 0 ? <p className="muted">Sin administradores asignados.</p> : (
              <ul className="people">
                {people.map((p) => (
                  <li key={p.id} data-testid="member-row">
                    <span>{p.email}</span>
                    {!p.confirmed && <span className="badge badge--draft">Invitación pendiente</span>}
                    <RevokeButton rid={rid} userId={p.id} email={p.email} />
                  </li>
                ))}
              </ul>
            )}
            <InviteForm rid={rid} />
          </section>
        </div>
        <section className="panel">
          <h2>Enlace y QR</h2>
          <ShareBox url={`${siteUrl()}/carta/${r.slug}`} slug={r.slug} />
        </section>
      </div>
    </div>
  );
}
