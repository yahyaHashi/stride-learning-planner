import { AuthScreen } from "@/components/auth/auth-screen";
import { LearningProvider } from "@/components/learning/provider";
export default async function Page({ searchParams }: { searchParams: Promise<{ flow?: string }> }) { const { flow } = await searchParams; return <LearningProvider><AuthScreen mode="check-email" confirmation={flow === 'confirmation'} /></LearningProvider>; }
