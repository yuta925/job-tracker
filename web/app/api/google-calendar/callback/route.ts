import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOAuth2Client, isGoogleCalendarConfigured } from "@/lib/google_calendar/client";
import { upsertGoogleCalendarToken } from "@/lib/google_calendar/queries";

export async function GET(request: NextRequest) {
  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.cookies.set("google_oauth_state", "", {
      path: "/api/google-calendar",
      maxAge: 0,
    });
    return response;
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return finish("/login");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || !state ||
      request.cookies.get("google_oauth_state")?.value !== `${user.id}:${state}`) {
    return finish("/profile?error=oauth_failed");
  }

  if (!isGoogleCalendarConfigured()) return finish("/profile?error=not_configured");

  try {
    const { tokens } = await getOAuth2Client().getToken(code);
    if (!tokens.refresh_token || !tokens.access_token || !tokens.expiry_date) {
      return finish("/profile?error=no_refresh_token");
    }
    await upsertGoogleCalendarToken(user.id, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry_date: tokens.expiry_date,
    });
  } catch {
    return finish("/profile?error=oauth_failed");
  }
  return finish("/profile?connected=true");
}
