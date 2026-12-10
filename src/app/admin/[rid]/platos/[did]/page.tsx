import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { signMedia, type AdminDish } from "@/lib/admin-data";
import { DishForm } from "@/components/admin/DishForm";
import { centsToInput, savedMessage, type DishStatus } from "@/lib/menu";

export const metadata = { title: "Editar plato" };

export default async function EditDish({ params, searchParams }: { params: Promise<{ rid: string; did: string }>; searchParams: Promise<{ guardado?: string }> }) {
  const { rid, did } = await params;
  const { guardado } = await searchParams;
  const { supabase, restaurant } = await requireMember(rid);
  if (!/^[0-9a-f-]{36}$/i.test(did)) notFound();
  const [{ data: categories }, { data: dish }] = await Promise.all([
    supabase.from("categories").select("id, name").eq("restaurant_id", rid).order("position"),
    supabase.from("dishes").select("*").eq("id", did).eq("restaurant_id", rid).maybeSingle(),
  ]);
  if (!dish) notFound();
  const d = dish as AdminDish;
  const urls = await signMedia(supabase, [d.photo_media_id, d.video_media_id, d.poster_media_id]);
  const m = (id: string | null) => (id ? { id, url: urls.get(id) ?? "" } : null);
  return (
    <div className="admin-narrow">
      <p className="crumbs"><Link href={`/admin/${rid}`}>{restaurant.name}</Link> / {d.name}</p>
      <h1>Editar plato</h1>
      <DishForm
        restaurantId={rid}
        categories={categories ?? []}
        notice={guardado && ["draft", "published", "hidden"].includes(guardado) ? savedMessage(guardado as DishStatus) : undefined}
        initial={{
          id: d.id,
          name: d.name,
          description: d.description,
          price: centsToInput(d.price_cents),
          category_id: d.category_id,
          status: d.status,
          media_type: d.video_media_id ? "video" : "photo",
          photo: m(d.photo_media_id),
          video: m(d.video_media_id),
          poster: m(d.poster_media_id),
          allergens_declared: d.allergens !== null,
          allergens: d.allergens ?? [],
          dietary_tags: d.dietary_tags ?? [],
          nutrition_basis: d.nutrition_basis ?? "",
          nutrition: Object.fromEntries(Object.entries(d.nutrition ?? {}).map(([k, v]) => [k, String(v).replace(".", ",")])),
        }}
      />
    </div>
  );
}
