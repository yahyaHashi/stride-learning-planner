import { notFound } from "next/navigation";
import { LearningProvider } from "@/components/learning/provider";
import { LearnerProfileScreen } from "@/components/account/learner-profile-screen";
import { loadLearningData } from "@/lib/learning/server";
import { createClient } from "@/lib/supabase/server";
import { type LearnerProfile } from "@/lib/profiles/model";
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
  const learning=await loadLearningData(true);
  let profile:LearnerProfile|null=null;
  if(!profile && id !== learning.account_id){
    const client=await createClient();
    const {data,error}=await client.rpc('learner_public_profile',{target:id});
    if(error)throw new Error('This learner’s profile could not be loaded. Please try again.');
    profile=data?.[0] ?? null;
  }
  return <LearningProvider initial={learning}><LearnerProfileScreen id={id} initial={profile}/></LearningProvider>;
}
