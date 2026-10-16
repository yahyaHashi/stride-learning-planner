// All three clients must agree so refreshes retain HTTPS-only cookies in production.
export const authCookieOptions = { secure: process.env.NODE_ENV === 'production' };

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Add the Supabase project URL and publishable key to .env.local.");
  }
  const parsed = new URL(url);
  if (!["https:", "http:"].includes(parsed.protocol)) {
    throw new Error("The Supabase URL must use HTTP or HTTPS.");
  }
  return { url, key };
}
