import { notFound } from 'next/navigation';
import { loadLearningData } from '@/lib/learning/server';
import { LearningProvider } from '@/components/learning/provider';
import { CourseDetailsScreen } from '@/components/courses/courses-screen';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; const data = await loadLearningData(true); if (!data.courses.some(c => c.id === id)) notFound(); return <LearningProvider initial={data}><CourseDetailsScreen courseId={id} /></LearningProvider>; }
