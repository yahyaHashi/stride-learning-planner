import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { nextLearningPath } from "@/lib/learning/model";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { requestOrigin } from "@/lib/api";
import { recoveryUser } from '@/lib/auth/recovery-server';

export async function GET(request: NextRequest) {
  const method = request.nextUrl.searchParams.get("method");
  const social = method === "google" || method === "linkedin";
  const recovery = request.nextUrl.searchParams.get("method") === "recovery" || request.nextUrl.searchParams.get("next") === "/reset-password";
  function invalidRecovery() {
    const response = NextResponse.redirect(new URL('/reset-password?invalid=1', requestOrigin(request)));
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  if (recovery && request.nextUrl.searchParams.has('error')) return invalidRecovery();
  function loginError(code: string) {
    const response = NextResponse.redirect(new URL(`/log-in?authError=${code}`, requestOrigin(request)));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (social && request.nextUrl.searchParams.has("error")) {
    return loginError(request.nextUrl.searchParams.get("error") === "access_denied" ? `${method}-cancelled` : `${method}-failed`);
  }
  if (!hasSupabaseConfig()) {
    if (social) return loginError("accounts-unavailable");
    if (recovery) return invalidRecovery();
    return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
  }
  const code = request.nextUrl.searchParams.get("code");
  let stage = "exchange";
  try {
    if (code) {
      const supabase = await createClient();
      const flowId = request.nextUrl.searchParams.get("sb_flow_id");
      const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
      if (error) console.warn("[auth-callback]", { stage, code: error.code, status: error.status });
      if (!error) {
        // The exchange response comes directly from Auth, not unverified cookie data.
        const user = data.user;
        if (recovery) {
          if (!user || !await recoveryUser(supabase)) return invalidRecovery();
          const response = NextResponse.redirect(new URL('/reset-password', requestOrigin(request)));
          response.headers.set('Cache-Control', 'private, no-store');
          return response;
        }
        stage = "profile";
        const profile = user ? await supabase.from("profiles").select("onboarding_step").eq("id",user.id).single() : null;
        const next = safeRedirectPath(request.nextUrl.searchParams.get("next"), profile?.data ? nextLearningPath(profile.data.onboarding_step) : "/log-in");
        if (social && (!user || !profile?.data)) {
          console.warn("[auth-callback]", { stage, code: profile?.error?.code ?? "profile_unavailable" });
          return loginError(`${method}-failed`);
        }
        const response = NextResponse.redirect(new URL(next, requestOrigin(request)));
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
    }
  } catch {
    // Never log URLs, codes, tokens, cookie values, or provider error text.
    console.warn("[auth-callback]", { stage, code: "unexpected_failure" });
    if (social) return loginError(`${method}-failed`);
    if (recovery) return invalidRecovery();
  }
  if (social) return loginError(`${method}-failed`);
  if (recovery) return invalidRecovery();
  return NextResponse.json(
    { error: "This sign-in link is invalid or expired. Request a new link." },
    { status: 400, headers: { "Cache-Control": "private, no-store" } },
  );
}
