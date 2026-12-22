'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { authClient } from '@/app/lib/auth';
import { DEFAULT_POST_SIGN_IN_PATH, buildSignInUrlWithReturnPath } from '@/app/lib/sign-in-return-path';
import { LanguageSwitcher } from '@/app/components/language-switcher';
import { UserMenu } from '@/app/components/user-menu';
import { Skeleton } from '@/app/components/ui/skeleton';
import { cn } from '@/app/lib/utils';

import styles from './public-theme.module.css';

const SCROLL_THRESHOLD_PX = 8;

export function PublicHeader() {
  const t = useTranslations('landing');
  const tAuth = useTranslations('auth');
  const { data: session, isPending } = authClient.useSession();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showAuthenticatedUi = mounted && Boolean(session);
  const showGuestUi = mounted && !session;
  const showLoadingUi = !mounted || isPending;

  return (
    <header
      className={cn(
        styles.publicTheme,
        // Radix menus hide the scrollbar while open; this react-remove-scroll class gives a fixed full-width bar
        // the same right margin as the body, so the header does not jump by the scrollbar width.
        'width-before-scroll-bar',
        'fixed inset-x-0 top-(--preview-banner-offset) z-50 transition-[background-color,box-shadow] duration-200',
        scrolled ? styles.headerScrolled : 'bg-[var(--ui-bg)]',
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <Link href="/app" className="inline-flex shrink-0 py-0.5" aria-label={t('brand')}>
          <Image src="/landing/logo.svg" alt="" width={151} height={50} className="h-8 w-auto sm:h-9" priority />
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/app/faq" className={cn(styles.helpLink, 'whitespace-nowrap max-sm:text-sm', showAuthenticatedUi && 'max-sm:hidden')}>
            {t('helpLink')}
          </Link>
          <LanguageSwitcher triggerClassName={cn(styles.langTrigger, 'max-sm:hidden')} showLabel />

          {showLoadingUi ? (
            <Skeleton className="h-10 w-28 rounded-[10px]" />
          ) : showAuthenticatedUi && session ? (
            <UserMenu
              name={session.user.name}
              email={session.user.email}
              image={session.user.image}
              size="sm"
              showMenuIndicator
              showAppSwitcher
              triggerClassName={styles.accountTrigger}
            />
          ) : showGuestUi ? (
            <Link href={buildSignInUrlWithReturnPath(DEFAULT_POST_SIGN_IN_PATH)} className="ui-btn ui-btn-primary ui-btn-sm">
              {tAuth('signIn')}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
