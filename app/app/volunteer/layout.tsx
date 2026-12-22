'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { PublicShell } from '@/app/components/public/public-shell';
import { VOLUNTEER_APP_HREF } from '@/app/lib/app-areas';
import { authClient } from '@/app/lib/auth';
import { useAccess } from '@/app/lib/role';
import { buildSignInUrlWithReturnPath } from '@/app/lib/sign-in-return-path';
import { Permission } from '@/domain/permission.model';

export default function VolunteerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const { hasPermission } = useAccess();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isPending) return;
    if (!session) {
      router.replace(buildSignInUrlWithReturnPath(pathname ?? VOLUNTEER_APP_HREF));
    }
  }, [mounted, isPending, session, router, pathname]);

  if (!mounted || isPending || !session) {
    return (
      <PublicShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-4 border-[var(--public-brand)] border-t-transparent" />
        </div>
      </PublicShell>
    );
  }

  const canEnter =
    hasPermission(Permission.VOLUNTEER) ||
    hasPermission(Permission.ADMIN) ||
    hasPermission(Permission.INFOSESSION_HOST) ||
    hasPermission(Permission.INFOSESSION_ADMIN);

  if (!canEnter) {
    return (
      <PublicShell>
        <div className="flex min-h-[50vh] items-center justify-center px-4">
          <div className="text-center">
            <h1 className="text-2xl font-semibold">Access Denied</h1>
            <p className="text-muted-foreground mt-2">You do not have permission to access this area.</p>
          </div>
        </div>
      </PublicShell>
    );
  }

  return <PublicShell>{children}</PublicShell>;
}
