import { notFound } from "next/navigation";
import { LearningProvider } from "@/components/learning/provider";
import { ProfileScreen } from "@/components/account/profile-screen";
import { loadLearningData } from "@/lib/learning/server";
import { loadCommunityData } from "@/lib/community/server";

export default async function Page({params}:{params:Promise<{view?:string[]}>}) {
  const {view=[]}=await params;
  if(view.length && !(view.length===1 && view[0]==="edit")) notFound();
  const [learning,community]=await Promise.all([loadLearningData(true),loadCommunityData()]);
  return <LearningProvider initial={learning}><ProfileScreen edit={view[0]==="edit"} initial={community}/></LearningProvider>;
}
