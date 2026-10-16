import { loadLearningData } from '@/lib/learning/server';
import { LearningProvider } from '@/components/learning/provider';
import { Dashboard } from '@/components/dashboard/dashboard';
export default async function Page() { const data = await loadLearningData(true); return <LearningProvider initial={data}><Dashboard /></LearningProvider>; }
