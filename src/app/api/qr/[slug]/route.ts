import QRCode from "qrcode";
import { siteUrl } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * QR de la URL pública estable de una carta. Solo para administradores del
 * restaurante o el administrador general (se comprueba en la base de datos).
 */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const { supabase, user } = await getSessionUser();
  if (!user) return new Response("No autorizado", { status: 401 });
  const { data } = await supabase.from("restaurants").select("slug").eq("slug", slug).maybeSingle();
  if (!data) return new Response("No encontrado", { status: 404 });
  const url = `${siteUrl()}/carta/${data.slug}`;
  const format = new URL(req.url).searchParams.get("format") === "svg" ? "svg" : "png";
  const filename = `qr-carta-${data.slug}.${format}`;
  if (format === "svg") {
    const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
    return new Response(svg, {
      headers: { "Content-Type": "image/svg+xml", "Content-Disposition": `attachment; filename="${filename}"`, "X-Qr-Url": url },
    });
  }
  const png = await QRCode.toBuffer(url, { type: "png", width: 1024, margin: 2, errorCorrectionLevel: "M" });
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Content-Disposition": `attachment; filename="${filename}"`, "X-Qr-Url": url },
  });
}
