import { notFound } from 'next/navigation';
import Image from 'next/image';
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { FoundationForm } from './preview-form';

export default function FoundationPage() {
  if (process.env.NODE_ENV !== 'development' && process.env.STRIDE_E2E_ROUTES !== '1') notFound();
  return (
    <main className="mx-auto max-w-4xl px-6 py-12 text-navy">
      <Image src="/assets/stride-logo/stride-logo.svg" alt="Stride" width={154} height={50} priority />
      <p className="mt-10 text-sm text-muted-foreground">Development preview · shared foundation</p>
      <h1 className="mt-2 font-heading text-4xl">Ready to build the learning journeys.</h1>
      <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">Next.js, TypeScript, Tailwind and the shared components run here. The 51-screen asset kit is available under /assets/screens.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-border p-6">
          <h2 className="font-heading text-2xl">Form foundation</h2>
          <p className="mb-6 mt-2 text-sm text-muted-foreground">Validation preview only. This form does not save account data.</p>
          <FoundationForm />
        </section>
        <section className="rounded-xl bg-lilac p-6">
          <h2 className="font-heading text-2xl">Backend connection</h2>
          <p className="mt-3 leading-7">{hasSupabaseConfig() ? 'Supabase environment is configured. Apply migrations and verify a real account before marking the backend connected.' : 'Supabase credentials are pending. Add your project URL and publishable key to .env.local, then apply the migrations.'}</p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">Auth clients, cookie refresh, profile API, database migrations and private storage policies are prepared.</p>
        </section>
      </div>
    </main>
  );
}
