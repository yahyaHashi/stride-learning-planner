import { Suspense } from "react";
import { loadLearningData } from "@/lib/learning/server";
import { LearningProvider } from "@/components/learning/provider";
import { PlannedSessionScreen } from "@/components/planner/planner-screen";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await loadLearningData(true);
  return (
    <LearningProvider initial={data}>
      <Suspense>
        <PlannedSessionScreen sessionId={id} />
      </Suspense>
    </LearningProvider>
  );
}
