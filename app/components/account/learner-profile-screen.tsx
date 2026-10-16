"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { useLearning } from "@/components/learning/provider";
import { Icon } from "@/components/learning/primitives";
import { CommunityProvider, useCommunity } from "@/components/community/provider";
import { previewOwner } from "@/lib/community/model";
import { profileInterestLabels, sampleLearners, type LearnerProfile } from "@/lib/profiles/model";
function Content({ id, initial }: { id:string; initial?:LearnerProfile|null }) {
  const { data:learning, preview, path } = useLearning(), {data:community} = useCommunity(), params=useSearchParams();
  const own = id === (preview ? previewOwner : learning.account_id);
  const sample = preview ? sampleLearners.find(item => item.id === id) : undefined;
  const member = preview ? community.members.find(item => item.user_id === id) : undefined;
  const profile: LearnerProfile | null = own ? {id,display_name:learning.profile.display_name,bio:learning.profile.bio ?? "",interests:learning.profile.interests} : initial ?? sample ?? (member ? {id,display_name:member.display_name ?? "Member",bio:"",interests:[]} : null);
  const returnPath=params.get("from");
  const safeReturn=returnPath && (/^\/rankings(?:\/(?:all-time|circles(?:\/all-time)?))?(?:\?[^#]*)?$/.test(returnPath)||/^\/community\/[0-9a-f-]{36}(?:\/members)?$/i.test(returnPath)) ? returnPath : "/rankings";
  return <Dashboard section="Community / Learner profile" variant="community"><main className="account-page learner-public-profile">
    <Link className="account-back" href={path(safeReturn)}><Icon name="arrow-left" screen="41-edit-profile" />{safeReturn.startsWith('/community')?"Back to study group":"Back to rankings"}</Link>
    <header className="account-title"><h1>Learner profile</h1>{own && <Link className="primary-button" href={path('/account/edit')}>Edit your profile</Link>}</header>
    {!profile ? <section className="account-panel"><h2>Profile unavailable</h2><p>This learner’s profile could not be found.</p></section> : <>
      {sample && !own && <p className="learner-profile-example">Example profile: this learner and their details illustrate the design.</p>}
      <section className="account-identity">{own ? <ProfileAvatar size={104} /> : <Image src="/assets/screens/40-your-profile/ui/avatar-placeholder.svg" width={104} height={104} alt="" unoptimized />}<div><h2>{profile.display_name}</h2><p>{own?"You":"Learner"}</p></div></section>
      <section className="account-panel learner-profile-about"><h2>About</h2><p>{profile.bio || "This learner hasn’t added a bio yet."}</p></section>
      <section className="account-panel"><h2>Learning interests</h2><div className="account-interest-chips">{profile.interests.length ? profile.interests.map(interest=><span key={interest}>{profileInterestLabels[interest] ?? interest}</span>) : <p>No learning interests shared yet.</p>}</div></section>
      {preview && !sample && !own && <p className="learner-profile-note">This browser has the member’s name only. Their saved bio and interests will appear when accounts are connected.</p>}
    </>}
  </main></Dashboard>;
}
export function LearnerProfileScreen({id,initial}:{id:string;initial?:LearnerProfile|null}) { return <CommunityProvider><Content id={id} initial={initial}/></CommunityProvider>; }
