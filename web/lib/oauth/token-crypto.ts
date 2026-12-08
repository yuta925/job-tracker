import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function encryptOAuthToken(value: string, key: Buffer, context?: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  if (context) cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((part) => part.toString("base64url"))
    .join(".");
}

export function decryptOAuthToken(value: string, key: Buffer, context?: string): string {
  const parts = value.split(".");
  if (parts.length !== 3) throw new Error("OAuth連携情報が不正です");
  const [iv, tag, data] = parts.map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  if (context) decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function decodeOAuthKey(value: string | undefined): Buffer {
  const key = Buffer.from(value ?? "", "base64");
  if (key.length !== 32) throw new Error("OAuthトークンの暗号化キーが未設定または不正です");
  return key;
}
