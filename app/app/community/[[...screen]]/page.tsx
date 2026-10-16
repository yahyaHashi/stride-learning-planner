import { isCommunityRoute } from "@/lib/community/routes";
import { notFound } from "next/navigation";
import { loadLearningData } from "@/lib/learning/server";
import { loadCommunityData } from "@/lib/community/server";
import { LearningProvider } from "@/components/learning/provider";
import { CommunityScreen } from "@/components/community/community-screen";
export default async function Page({
  params,
}: {
  params: Promise<{ screen?: string[] }>;
}) {
  const { screen = [] } = await params;
  if (!isCommunityRoute(screen)) notFound();
  const learning = await loadLearningData(true),
    community = await loadCommunityData();
  return (
    <LearningProvider initial={learning}>
      <CommunityScreen screen={screen} initial={community} />
    </LearningProvider>
  );
}
