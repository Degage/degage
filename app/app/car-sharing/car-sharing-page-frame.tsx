'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { PublicPage } from '@/app/components/public/public-shell';
import { cn } from '@/app/lib/utils';
import { CAR_SHARING_MY_CARS_PATH, CAR_SHARING_RESERVATIONS_PATH, CAR_SHARING_SEARCH_PATH } from './access';

const tabs = [
  { href: CAR_SHARING_SEARCH_PATH, label: 'title' },
  { href: CAR_SHARING_RESERVATIONS_PATH, label: 'reservations.title' },
  { href: CAR_SHARING_MY_CARS_PATH, label: 'myCars.title' },
] as const;

export function CarSharingPageFrame({ active, children }: { active: (typeof tabs)[number]['href']; children: ReactNode }) {
  const t = useTranslations('carSharingPage');

  return (
    <PublicPage narrow>
      <nav aria-label={t('title')} className="mb-6 flex flex-wrap gap-x-4 border-b border-stone-200 sm:gap-x-6">
        {tabs.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={active === href ? 'page' : undefined}
            className={cn(
              'border-b-2 px-1 py-2 text-sm font-semibold',
              active === href
                ? 'border-[var(--public-brand)] text-[var(--public-brand)]'
                : 'border-transparent text-stone-600 hover:text-stone-900',
            )}
          >
            {t(label)}
          </Link>
        ))}
      </nav>
      {children}
    </PublicPage>
  );
}
