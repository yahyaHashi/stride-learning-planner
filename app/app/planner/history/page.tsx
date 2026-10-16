import { loadLearningData } from '@/lib/learning/server';
import { LearningProvider } from '@/components/learning/provider';
import { SessionHistoryScreen } from '@/components/planner/planner-screen';
export default async function Page() {
  const data = await loadLearningData(true);
  return <LearningProvider initial={data}><SessionHistoryScreen /></LearningProvider>;
}
