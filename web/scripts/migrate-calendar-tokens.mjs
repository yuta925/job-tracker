import { createClient } from "@supabase/supabase-js";
import {
  decryptCalendarToken,
  encryptCalendarToken,
} from "../lib/google_calendar/token-crypto.ts";
import { decodeOAuthKey } from "../lib/oauth/token-crypto.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

async function migrate() {
  if (!url || !key) throw new Error("missing Supabase configuration");
  decodeOAuthKey(process.env.GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY);

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const table = () => supabase.from("google_calendar_tokens");
  const columns = "id, user_id, access_token, refresh_token";
  const { data: encrypted, error: checkError } = await table()
    .select(columns)
    .eq("encrypted", true)
    .limit(1)
    .maybeSingle();
  if (checkError) throw checkError;
  if (encrypted) {
    decryptCalendarToken(encrypted.refresh_token, encrypted.user_id, "refresh_token");
  }

  let count = 0;
  while (true) {
    const { data: rows, error } = await table()
      .select(columns)
      .eq("encrypted", false)
      .order("id")
      .limit(100);
    if (error) throw error;
    if (!rows.length) break;

    for (const row of rows) {
      const { data, error: updateError } = await table()
        .update({
          access_token: encryptCalendarToken(row.access_token, row.user_id, "access_token"),
          refresh_token: encryptCalendarToken(row.refresh_token, row.user_id, "refresh_token"),
          encrypted: true,
        })
        .eq("id", row.id)
        .eq("encrypted", false)
        .select("id");
      if (updateError) throw updateError;
      count += data.length;
    }
  }
  console.log(`Googleカレンダーの既存トークンを暗号化しました（${count}件）。`);
}

migrate().catch(() => {
  console.error("トークンの移行に失敗しました。接続先・暗号化キー・SQL 0018の適用を確認してください。再実行で未移行分を処理します。");
  process.exitCode = 1;
});
