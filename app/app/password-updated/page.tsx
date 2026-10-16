import { AuthScreen } from "@/components/auth/auth-screen";
import { LearningProvider } from "@/components/learning/provider";
export default function Page() { return <LearningProvider><AuthScreen mode="password-updated" /></LearningProvider>; }
