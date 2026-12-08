import "server-only";
import { createClient } from "@supabase/supabase-js";

export function isOAuthStoreConfigured(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}

// Callers must use the verified session user ID for every operation.
export function createOAuthStore() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("OAuth連携の保存先が未設定です");

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
