import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Enlaces de invitación y de recuperación de contraseña (token_hash).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/admin/cuenta";
  const next = nextParam.startsWith("/admin") ? nextParam : "/admin/cuenta";
  const url = request.nextUrl.clone();
  url.search = "";
  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      url.pathname = next;
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/acceso";
  url.searchParams.set("error", "enlace");
  return NextResponse.redirect(url);
}
