// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { decryptCalendarToken, encryptCalendarToken } from "@/lib/google_calendar/token-crypto";

afterEach(() => vi.unstubAllEnvs());

it("カレンダートークンを暗号化し、本人の対応する種類のトークンとして復元する", () => {
  vi.stubEnv("GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
  const ciphertext = encryptCalendarToken("credential", "owner", "access_token");
  expect(ciphertext).toMatch(/^v1\./);
  expect(decryptCalendarToken(ciphertext, "owner", "access_token")).toBe("credential");
  expect(() => decryptCalendarToken(ciphertext, "other", "access_token")).toThrow();
  expect(() => decryptCalendarToken(ciphertext, "owner", "refresh_token")).toThrow();
  expect(() => decryptCalendarToken("credential", "owner", "access_token")).toThrow();
});
