import { NextResponse } from "next/server";
import { loadPublicMenu } from "@/lib/public-menu";

export const dynamic = "force-dynamic";

/** API pública de solo lectura: restaurantes activos y platos publicados. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const menu = await loadPublicMenu(slug);
  if (!menu) return NextResponse.json({ error: "Carta no disponible" }, { status: 404 });
  return NextResponse.json(menu, { headers: { "Cache-Control": "no-store" } });
}
