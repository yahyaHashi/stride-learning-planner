import { Suspense } from "react";
import { loadLearningData } from "@/lib/learning/server";
import { LearningProvider } from "@/components/learning/provider";
import { PlannerScreen } from "@/components/planner/planner-screen";
export default async function Page() {
  const data = await loadLearningData(true);
  return (
    <LearningProvider initial={data}>
      <Suspense>
        <PlannerScreen />
      </Suspense>
    </LearningProvider>
  );
}
