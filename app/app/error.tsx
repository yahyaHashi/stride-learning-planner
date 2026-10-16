'use client';
import { PrimaryButton } from '@/components/learning/primitives';
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="loading-screen" style={{ maxWidth: 560, margin: '80px auto' }}><h1 style={{ fontFamily:'var(--stride-heading-font)', fontSize:36, marginBottom:20 }}>Let’s try that again.</h1><p style={{ marginBottom:28 }}>Your learning space could not be loaded. Check your connection and try again.</p><PrimaryButton onClick={reset}>Try again</PrimaryButton></main>;
}
