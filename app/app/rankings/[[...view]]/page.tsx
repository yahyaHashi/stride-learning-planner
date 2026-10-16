import { notFound } from "next/navigation";
import { LearningProvider } from "@/components/learning/provider";
import { RankingsScreen } from "@/components/rankings/rankings-screen";
import { loadLearningData } from "@/lib/learning/server";
import { loadCommunityData } from "@/lib/community/server";

export default async function Page({ params }: { params: Promise<{ view?: string[] }> }) {
  const { view = [] } = await params;
  const key = view.join("/");
  const selected = key === "" ? "week" : key === "all-time" || key === "circles" || key === "circles/all-time" ? key === "circles/all-time" ? "circles-all-time" : key : null;
  if (!selected) notFound();
  const [learning, community] = await Promise.all([loadLearningData(true), loadCommunityData()]);
  return <LearningProvider initial={learning}><RankingsScreen view={selected} initial={community} /></LearningProvider>;
}
