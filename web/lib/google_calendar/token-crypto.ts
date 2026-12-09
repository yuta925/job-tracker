import { decodeOAuthKey, decryptOAuthToken, encryptOAuthToken } from "../oauth/token-crypto.ts";

type TokenKind = "access_token" | "refresh_token";
const version = "v1.";

export function encryptCalendarToken(value: string, userId: string, kind: TokenKind): string {
  const key = decodeOAuthKey(process.env.GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY);
  return version + encryptOAuthToken(value, key, `calendar:${userId}:${kind}`);
}

export function decryptCalendarToken(value: string, userId: string, kind: TokenKind): string {
  if (!value.startsWith(version)) throw new Error("カレンダー連携情報の形式が不明です");
  const key = decodeOAuthKey(process.env.GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY);
  return decryptOAuthToken(value.slice(version.length), key, `calendar:${userId}:${kind}`);
}
