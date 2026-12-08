import { createOAuthStore } from "@/lib/supabase/oauth-store";
import { decryptCalendarToken, encryptCalendarToken } from "./token-crypto";

export async function hasGoogleCalendarToken(userId: string): Promise<boolean> {
  const { data, error } = await createOAuthStore()
    .from("google_calendar_tokens")
    .select("user_id")
    .eq("user_id", userId)
    .eq("encrypted", true)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function fetchGoogleCalendarToken(userId: string) {
  const { data, error } = await createOAuthStore()
    .from("google_calendar_tokens")
    .select("access_token, refresh_token, expiry_date")
    .eq("user_id", userId)
    .eq("encrypted", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return {
    access_token: decryptCalendarToken(data.access_token, userId, "access_token"),
    refresh_token: decryptCalendarToken(data.refresh_token, userId, "refresh_token"),
    expiry_date: data.expiry_date as number,
    encrypted_refresh_token: data.refresh_token as string,
  };
}

export async function upsertGoogleCalendarToken(
  userId: string,
  tokens: { access_token: string; refresh_token: string; expiry_date: number },
): Promise<void> {
  const { error } = await createOAuthStore()
    .from("google_calendar_tokens")
    .upsert(
      {
        user_id: userId,
        access_token: encryptCalendarToken(tokens.access_token, userId, "access_token"),
        refresh_token: encryptCalendarToken(tokens.refresh_token, userId, "refresh_token"),
        expiry_date: tokens.expiry_date,
        encrypted: true,
      },
      { onConflict: "user_id" },
    );
  if (error) throw error;
}

export async function updateAccessToken(
  userId: string,
  encryptedRefreshToken: string,
  accessToken: string,
  expiryDate: number,
): Promise<void> {
  const { error } = await createOAuthStore()
    .from("google_calendar_tokens")
    .update({
      access_token: encryptCalendarToken(accessToken, userId, "access_token"),
      expiry_date: expiryDate,
    })
    .eq("user_id", userId)
    .eq("refresh_token", encryptedRefreshToken)
    .lte("expiry_date", expiryDate);
  if (error) throw error;
}

export async function deleteGoogleCalendarToken(userId: string): Promise<void> {
  const { error } = await createOAuthStore()
    .from("google_calendar_tokens")
    .delete()
    .eq("user_id", userId);
  if (error) throw error;
}
