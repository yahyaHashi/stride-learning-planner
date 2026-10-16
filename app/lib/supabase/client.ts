"use client";

import { createBrowserClient } from "@supabase/ssr";
import { authCookieOptions, getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient<Database>(url, key, { cookieOptions: authCookieOptions });
}
