import { AuthScreen } from "@/components/auth/auth-screen";
import { LearningProvider } from "@/components/learning/provider";
export default async function Page({searchParams}:{searchParams:Promise<{next?:string|string[]}>}) {
 const {next}=await searchParams;
 return <LearningProvider><AuthScreen mode="sign-up" returnTo={typeof next === "string" && /^\/invite\/[0-9a-f-]{36}$/i.test(next)?next:undefined}/></LearningProvider>;
}
