import { notFound, redirect } from 'next/navigation';
import { steps, nextLearningPath } from '@/lib/learning/model';
import { loadLearningData } from '@/lib/learning/server';
import { LearningProvider } from '@/components/learning/provider';
import { OnboardingScreen } from '@/components/onboarding/onboarding-screen';
export default async function Page({ params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  const match = steps.find(item => item === step);
  if (!match) notFound();
  const data = await loadLearningData();
  if (steps.indexOf(match) > data.profile.onboarding_step) redirect(nextLearningPath(data.profile.onboarding_step));
  return <LearningProvider initial={data}><OnboardingScreen step={match} /></LearningProvider>;
}
