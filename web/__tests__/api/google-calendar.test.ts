// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  getToken: vi.fn(),
  save: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mocks.getUser } }),
}));
vi.mock("@/lib/google_calendar/client", () => ({
  getOAuth2Client: () => ({ getToken: mocks.getToken }),
  isGoogleCalendarConfigured: () => true,
}));
vi.mock("@/lib/google_calendar/queries", () => ({
  upsertGoogleCalendarToken: mocks.save,
}));

import { GET } from "@/app/api/google-calendar/callback/route";

describe("Google Calendar OAuth callback", () => {
  const tokens = {
    access_token: "access",
    refresh_token: "refresh",
    expiry_date: 1000,
  };

  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: "owner" } } });
    mocks.getToken.mockResolvedValue({ tokens });
  });

  function request(cookie: string) {
    return new NextRequest("https://example.com/api/google-calendar/callback?code=code&state=state", {
      headers: { cookie: `google_oauth_state=${cookie}` },
    });
  }

  it("stateが同じでも別ユーザーのセッションではコードを交換しない", async () => {
    const response = await GET(request("other:state"));
    expect(response.headers.get("location")).toContain("error=oauth_failed");
    expect(mocks.getToken).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("本人のトークンを保存してstateのCookieを消す", async () => {
    const response = await GET(request("owner:state"));
    expect(mocks.save).toHaveBeenCalledWith("owner", tokens);
    expect(response.headers.get("location")).toContain("connected=true");
    expect(response.cookies.get("google_oauth_state")).toMatchObject({
      value: "", maxAge: 0, path: "/api/google-calendar",
    });
  });
});
