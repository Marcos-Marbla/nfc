import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { DishForm } from "@/components/admin/DishForm";

export const metadata = { title: "Nuevo plato" };

export default async function NewDish({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { supabase, restaurant } = await requireMember(rid);
  const { data: categories } = await supabase.from("categories").select("id, name").eq("restaurant_id", rid).order("position");
  return (
    <div className="admin-narrow">
      <p className="crumbs"><Link href={`/admin/${rid}`}>{restaurant.name}</Link> / Nuevo plato</p>
      <h1>Nuevo plato</h1>
      {!categories?.length ? (
        <p>Antes de crear platos, <Link href={`/admin/${rid}`}>crea una categoría</Link>.</p>
      ) : (
        <DishForm restaurantId={rid} categories={categories} />
      )}
    </div>
  );
}
