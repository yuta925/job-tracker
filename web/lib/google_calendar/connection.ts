"use server";

import { createClient } from "@/lib/supabase/server";
import {
  hasGoogleCalendarToken,
  deleteGoogleCalendarToken,
} from "./queries";
import { isGoogleCalendarConfigured } from "./client";
import type { GoogleCalendarConnectionStatus } from "@/types";

export async function fetchGoogleCalendarStatus(): Promise<GoogleCalendarConnectionStatus> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isGoogleCalendarConfigured()) return { connected: false };
  return { connected: await hasGoogleCalendarToken(user.id) };
}

export async function disconnectGoogleCalendar(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("ログインが必要です");

  await deleteGoogleCalendarToken(user.id);
}
