import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPublicMenu } from "@/lib/public-menu";
import { MenuView } from "@/components/carta/MenuView";
import "@/styles/carta.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const menu = await loadPublicMenu(slug);
  if (!menu) return { title: "Carta no disponible", robots: { index: false } };
  return {
    title: `Carta de ${menu.restaurant.name}`,
    description: menu.restaurant.tagline ?? `Carta digital de ${menu.restaurant.name}`,
  };
}

export default async function CartaPage({ params }: Props) {
  const { slug } = await params;
  const menu = await loadPublicMenu(slug);
  if (!menu) notFound();
  return <MenuView menu={menu} />;
}
