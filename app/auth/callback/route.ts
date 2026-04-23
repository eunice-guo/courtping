import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  const next = searchParams.get("next") ?? "/";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const base = forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin;

  if (errorParam) {
    const msg = encodeURIComponent(
      `${errorParam}${errorDescription ? `: ${errorDescription}` : ""}`,
    );
    return NextResponse.redirect(`${base}/login?error=${msg}`);
  }

  if (!code) {
    return NextResponse.redirect(`${base}/login?error=no_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const msg = encodeURIComponent(`exchange_failed: ${error.message}`);
    return NextResponse.redirect(`${base}/login?error=${msg}`);
  }

  return NextResponse.redirect(`${base}${next}`);
}
