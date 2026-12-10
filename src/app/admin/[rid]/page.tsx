import Link from "next/link";
import { requireMember, isOwner } from "@/lib/auth";
import { signMedia, type AdminDish } from "@/lib/admin-data";
import { siteUrl } from "@/lib/env";
import { ShareBox } from "@/components/admin/ShareBox";
import { DesignForm } from "@/components/admin/DesignForm";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { DishBoard } from "@/components/admin/DishBoard";

export const metadata = { title: "Gestionar carta" };

export default async function RestaurantAdmin({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant } = await requireMember(rid);
  const owner = await isOwner(supabase);
  const [{ data: categories }, { data: dishes }] = await Promise.all([
    supabase.from("categories").select("id, name, position").eq("restaurant_id", rid).order("position").order("created_at"),
    supabase.from("dishes").select("*").eq("restaurant_id", rid).order("position").order("created_at"),
  ]);
  const ds = (dishes ?? []) as AdminDish[];
  const urls = await signMedia(supabase, [restaurant.logo_media_id, ...ds.flatMap((d) => [d.photo_media_id, d.poster_media_id])]);
  const publicUrl = `${siteUrl()}/carta/${restaurant.slug}`;
  return (
    <div className="rest-admin">
      <div className="page-head">
        <div>
          <p className="crumbs"><Link href={owner ? "/superadmin" : "/admin"}>{owner ? "Administración general" : "Mis restaurantes"}</Link> / {restaurant.name}</p>
          <h1>{restaurant.name}</h1>
          {!restaurant.is_active && (
            <p className="badge badge--off" role="status">Carta desactivada: no es visible para el público.</p>
          )}
        </div>
        <Link className="btn btn--primary" href={`/admin/${rid}/platos/nuevo`}>Nuevo plato</Link>
      </div>

      <div className="rest-admin__grid">
        <div className="stack-lg">
          <section className="panel" aria-labelledby="h-platos">
            <h2 id="h-platos">Platos</h2>
            <DishBoard
              restaurantId={rid}
              currency={restaurant.currency}
              categories={categories ?? []}
              dishes={ds.map((d) => ({
                id: d.id, category_id: d.category_id, name: d.name, price_cents: d.price_cents, status: d.status,
                thumb: urls.get(d.poster_media_id ?? d.photo_media_id ?? "") ?? null,
                isVideo: !!d.video_media_id,
              }))}
            />
          </section>
          <section className="panel" aria-labelledby="h-cats">
            <h2 id="h-cats">Categorías</h2>
            <CategoryManager
              restaurantId={rid}
              categories={(categories ?? []).map((c) => ({ ...c, count: ds.filter((d) => d.category_id === c.id).length }))}
            />
          </section>
        </div>
        <div className="stack-lg">
          <section className="panel" aria-labelledby="h-share">
            <h2 id="h-share">Enlace y QR</h2>
            <ShareBox url={publicUrl} slug={restaurant.slug} />
          </section>
          <section className="panel" aria-labelledby="h-design">
            <h2 id="h-design">Diseño de la carta</h2>
            <DesignForm
              restaurantId={rid}
              initial={{
                name: restaurant.name,
                tagline: restaurant.tagline ?? "",
                color_primary: restaurant.color_primary,
                color_accent: restaurant.color_accent,
                color_background: restaurant.color_background,
                layout: restaurant.layout,
                logo: restaurant.logo_media_id ? { id: restaurant.logo_media_id, url: urls.get(restaurant.logo_media_id) ?? "" } : null,
              }}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
