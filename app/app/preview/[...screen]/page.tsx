import { isCommunityRoute } from "@/lib/community/routes";
import { notFound } from 'next/navigation';
import { steps } from '@/lib/learning/model';
import { PreviewScreen } from '@/components/learning/preview-screen';
export default async function PreviewPage({ params }: { params: Promise<{ screen: string[] }> }) {
  const { screen } = await params;
  if (!(screen[0] === 'learners' && screen.length === 2 && /^[0-9a-f-]{36}$/i.test(screen[1]) || screen.length === 1 && ['sign-up','log-in','forgot-password','reset-password','check-email','password-updated','dashboard','courses','planner','community','rankings','account','settings','notifications'].includes(screen[0]) || screen[0] === 'rankings' && ['all-time','circles','circles/all-time'].includes(screen.slice(1).join('/')) || screen[0] === 'account' && screen.length === 2 && screen[1] === 'edit' || screen[0] === 'settings' && screen.length === 2 && ['notifications','account','change-password','help','connections'].includes(screen[1]) || screen.length === 2 && ['courses', 'study'].includes(screen[0]) && /^[0-9a-f-]{36}$/i.test(screen[1]) || screen[0] === 'planner' && (screen.length === 2 && (screen[1] === 'new' || screen[1] === 'history' || /^[0-9a-f-]{36}$/i.test(screen[1])) || screen.length === 3 && /^[0-9a-f-]{36}$/i.test(screen[1]) && screen[2] === 'edit') || screen[0] === 'community' && isCommunityRoute(screen.slice(1)) || screen.length === 2 && screen[0] === 'onboarding' && steps.some(step => step === screen[1]))) notFound();
  return <PreviewScreen screen={screen} />;
}
