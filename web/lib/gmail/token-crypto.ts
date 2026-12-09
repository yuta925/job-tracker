import { decryptOAuthToken, encryptOAuthToken } from "@/lib/oauth/token-crypto";

function encryptionKey(): Buffer {
  const raw = process.env.GMAIL_TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("Gmail連携の暗号化設定が必要です");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("Gmail連携の暗号化キーが不正です");
  return key;
}

export function encryptToken(value: string): string {
  return encryptOAuthToken(value, encryptionKey());
}

export function decryptToken(value: string): string {
  return decryptOAuthToken(value, encryptionKey());
}
