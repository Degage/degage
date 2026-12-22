'use client';

import { cn } from '@/app/lib/utils';

import { PublicHeader } from './public-header';
import { SiteFooter } from './site-footer';
import { publicContainer, publicContainerNarrow, publicMainPadTop, publicPagePad } from './public-layout';
import styles from './public-theme.module.css';

type PublicShellProps = {
  children: React.ReactNode;
  className?: string;
};

export function PublicShell({ children, className }: PublicShellProps) {
  return (
    <div className={cn(styles.publicTheme, styles.pageSurface, 'flex min-h-[calc(100vh-var(--preview-banner-offset))] flex-col', className)}>
      <PublicHeader />
      <main className={cn(publicMainPadTop, 'flex-1')}>{children}</main>
      <SiteFooter />
    </div>
  );
}

type PublicPageProps = {
  children: React.ReactNode;
  narrow?: boolean;
  className?: string;
};

export function PublicPage({ children, narrow, className }: PublicPageProps) {
  return <div className={cn(narrow ? publicContainerNarrow : publicContainer, publicPagePad, className)}>{children}</div>;
}
