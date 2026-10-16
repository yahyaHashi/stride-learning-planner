import { notFound } from 'next/navigation';
import { LearningProvider } from '@/components/learning/provider';
export default function PreviewLayout({ children }: { children: React.ReactNode }) { if (process.env.NODE_ENV === 'production') notFound(); return <LearningProvider preview>{children}</LearningProvider>; }
