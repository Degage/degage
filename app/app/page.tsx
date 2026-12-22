'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { authClient } from '@/app/lib/auth';
import { LandingPage } from './components/landing/landing-page';

export default function HomePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isPending) return;
    if (session) {
      router.replace('/app/dashboard');
    }
  }, [mounted, isPending, session, router]);

  if (!mounted || isPending || session) {
    return (
      <main className="bg-background flex min-h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-[var(--ui-primary)] border-t-transparent" />
      </main>
    );
  }

  return <LandingPage />;
}
