'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { publicContainer, publicFooterPad } from '@/app/components/public/public-layout';
import { useOptionalSupportChat } from '@/app/components/support-chat-provider';
import { cn } from '@/app/lib/utils';

const ORGANISATION_SITE = 'https://www.degage.be';

const CONTACT_EMAILS = [
  { key: 'owners', address: 'deeljeauto@degage.be' },
  { key: 'general', address: 'info@degage.be' },
  { key: 'privacy', address: 'privacy@degage.be' },
] as const;

const linkClass = 'hover:text-[var(--ui-ink)] hover:underline underline-offset-4';

function FooterHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="ui-display mb-3 text-base font-bold text-[var(--ui-ink)]">{children}</h2>;
}

export function SiteFooter() {
  const t = useTranslations('landing.footer');
  const tChat = useTranslations('chat');
  const supportChat = useOptionalSupportChat();

  return (
    <footer className={cn(publicFooterPad, 'border-t border-[var(--ui-hairline)] bg-[var(--ui-band)] text-[15px] text-[var(--ui-ink-muted)]')}>
      <div className={cn(publicContainer, 'grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]')}>
        <div className="sm:col-span-2 lg:col-span-1">
          <Image src="/landing/logo.svg" alt={t('organisation')} width={151} height={50} className="h-9 w-auto" />
          <p className="mt-4 max-w-sm leading-relaxed">{t('about')}</p>
        </div>

        <div>
          <FooterHeading>{t('visitTitle')}</FooterHeading>
          <address className="leading-relaxed not-italic">
            {t('organisation')}
            <br />
            Kerkstraat 108
            <br />
            9000 Gent
          </address>
        </div>

        <div>
          <FooterHeading>{t('contactTitle')}</FooterHeading>
          <ul className="space-y-2">
            {CONTACT_EMAILS.map(({ key, address }) => (
              <li key={key}>
                <span className="block text-sm">{t(`emails.${key}`)}</span>
                <a href={`mailto:${address}`} className={cn(linkClass, 'font-semibold text-[var(--ui-ink)]')}>
                  {address}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <FooterHeading>{t('linksTitle')}</FooterHeading>
          <ul className="space-y-2 font-semibold">
            <li>
              <Link href="/app/simulation" className={linkClass}>
                {t('simulation')}
              </Link>
            </li>
            <li>
              <Link href="/app/faq" className={linkClass}>
                {t('faq')}
              </Link>
            </li>
            {supportChat ? (
              <li>
                <button type="button" className={linkClass} onClick={supportChat.openChat}>
                  {tChat('supportChat')}
                </button>
              </li>
            ) : null}
            <li>
              <a href={`${ORGANISATION_SITE}/over-ons/`} className={linkClass} target="_blank" rel="noreferrer">
                {t('aboutLink')}
              </a>
            </li>
            <li>
              <a href={`${ORGANISATION_SITE}/privacy/`} className={linkClass} target="_blank" rel="noreferrer">
                {t('privacyLink')}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className={cn(publicContainer, 'mt-10 border-t border-[var(--ui-hairline)] pt-6 text-sm')}>
        <p>{t('copyright', { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}
