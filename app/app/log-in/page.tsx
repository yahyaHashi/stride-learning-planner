import { AuthScreen } from "@/components/auth/auth-screen";
import { LearningProvider } from "@/components/learning/provider";
import { authErrorMessage } from "@/lib/auth/errors";
export default async function Page({ searchParams }: { searchParams: Promise<{ authError?: string | string[]; next?:string | string[] }> }) {
  const { authError, next } = await searchParams;
  return <LearningProvider><AuthScreen mode="log-in" initialError={authErrorMessage(authError)} returnTo={typeof next === "string" && /^\/invite\/[0-9a-f-]{36}$/i.test(next) ? next : undefined} /></LearningProvider>;
}
