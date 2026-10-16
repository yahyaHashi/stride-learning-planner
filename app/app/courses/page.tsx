import { loadLearningData } from '@/lib/learning/server';
import { LearningProvider } from '@/components/learning/provider';
import { CoursesScreen } from '@/components/courses/courses-screen';
export default async function Page() { const data = await loadLearningData(true); return <LearningProvider initial={data}><CoursesScreen /></LearningProvider>; }
