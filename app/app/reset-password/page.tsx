import { AuthScreen } from "@/components/auth/auth-screen";
import { LearningProvider } from "@/components/learning/provider";
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { recoveryUser } from '@/lib/auth/recovery-server';
export default async function Page({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  let invalid = (await searchParams).invalid === '1' || !hasSupabaseConfig();
  if (!invalid) { const client = await createClient(); invalid = !await recoveryUser(client); }
  return <LearningProvider><AuthScreen mode="reset-password" invalid={invalid} /></LearningProvider>;
}
