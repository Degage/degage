'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Car, Check, Leaf, Users, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { InlineCopy } from '@/app/components/inline-copy';
import { LandingFaq } from '@/app/components/landing/landing-faq';
import { LandingHeader } from '@/app/components/landing/landing-header';
import { CommunityFaces } from '@/app/components/landing/community-faces';
import { CommunityVoice } from '@/app/components/landing/community-voice';
import { landingContainer } from '@/app/components/landing/landing-layout';
import { SiteFooter } from '@/app/components/public/site-footer';
import styles from '@/app/components/public/public-theme.module.css';
import { cn } from '@/app/lib/utils';

const KNOCKOUT_KEYS = ['koopgidsKnockout1', 'koopgidsKnockout2', 'koopgidsKnockout3', 'koopgidsKnockout4'] as const;
const IDEAL_KEYS = ['koopgidsIdeal1', 'koopgidsIdeal2', 'koopgidsIdeal3'] as const;
const BENEFIT_KEYS = ['cheaper', 'flexible', 'environment', 'community'] as const;
// Below lg the hero stacks: a wide, capped strip under the text instead of a tall 5:4 photo.
const heroPhotoClassName = cn(
  'relative hidden w-full overflow-hidden rounded-[24px] bg-[var(--ui-band)] md:block',
  'aspect-[16/9] max-h-[420px] lg:aspect-[5/4] lg:max-h-none',
);
const criteriaPanelClassName = 'rounded-2xl border p-7 sm:p-8';
const criteriaRequiredPanelClassName = cn(
  criteriaPanelClassName,
  'border-[color-mix(in_srgb,var(--ui-warning-border)_35%,transparent)] bg-[var(--ui-warning-bg)]',
);
const criteriaIdealPanelClassName = cn(
  criteriaPanelClassName,
  'border-[color-mix(in_srgb,var(--ui-primary)_22%,transparent)] bg-[var(--ui-success-bg)]',
);
const criteriaMarkerClassName = 'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--ui-surface)]';
const BENEFIT_ICONS = { cheaper: Wallet, flexible: Car, environment: Leaf, community: Users } as const;
const ADVANTAGE_KEYS = ['billing', 'insurance', 'platform', 'damage', 'breakdown', 'access', 'parking'] as const;
const ABOUT_STATS = ['owners', 'members', 'years'] as const;
const VIDEOS = [
  { key: 'financial', id: 'ZoDTz8Eh1I4' },
  { key: 'personal', id: 'iSIWTBwmCu8' },
  { key: 'freedom', id: 'W-GVZmw7CGQ' },
] as const;

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
};

function Reveal({ children, className, delayMs = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting) {
          return;
        }

        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        'transition-all duration-500 ease-out motion-reduce:transform-none motion-reduce:opacity-100 motion-reduce:transition-none',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}

function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn(styles.display, 'text-[32px] leading-[1.1] font-bold sm:text-[40px]', className)}>{children}</h2>;
}

export function LandingPage() {
  const t = useTranslations('landing');
  const tSim = useTranslations('simulationPublic.situatie');

  return (
    <div className={cn(styles.publicTheme, styles.pageSurface, 'min-h-[calc(100vh-var(--preview-banner-offset))]')}>
      <LandingHeader />

      <main>
        <section className={cn(landingContainer, 'pt-24 pb-16 sm:pt-28 lg:pt-32 lg:pb-24')}>
          <div className="grid items-center gap-10 lg:grid-cols-[45fr_55fr] lg:gap-14">
            <div>
              <h1 className={cn(styles.display, 'text-[44px] leading-[1.02] font-bold sm:text-[56px] lg:text-[64px]')}>{t('hero.title')}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--ui-ink)] sm:text-xl">
                <InlineCopy>{t('hero.intro')}</InlineCopy>
              </p>
              <div className="mt-8 flex flex-col items-start gap-3">
                <Link
                  href="/app/simulation"
                  className="ui-btn ui-btn-primary w-full pt-3 pb-[15px] text-center text-[17px] whitespace-normal sm:w-auto"
                >
                  {t('hero.cta')}
                </Link>
                <p className={cn('text-[15px]', styles.textMuted)}>
                  <InlineCopy>{t('hero.ctaHint')}</InlineCopy>
                </p>
              </div>
              <div className="mt-10 flex items-center gap-4">
                <CommunityFaces />
                <p className="text-[15px] leading-snug font-semibold text-[var(--ui-ink)]">{t('hero.proof')}</p>
              </div>
            </div>

            <div className={heroPhotoClassName}>
              <Image
                src="/landing/community.jpg"
                alt={t('hero.photoAlt')}
                fill
                priority
                className="object-cover object-[50%_40%]"
                sizes="(max-width: 1024px) 100vw, 620px"
              />
            </div>
          </div>
        </section>

        <section className={cn(styles.band, 'py-20 sm:py-24')}>
          <div className={landingContainer}>
            <Reveal>
              <div className="grid items-start gap-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
                <div>
                  <SectionTitle>{t('about.title')}</SectionTitle>
                  <p className={cn(styles.display, 'mt-5 text-xl leading-snug font-bold text-[var(--ui-ink)]')}>
                    <InlineCopy>{t('about.lead')}</InlineCopy>
                  </p>
                  <p className="mt-4 text-lg leading-relaxed text-[var(--ui-ink)]">
                    <InlineCopy>{t('about.paragraph1')}</InlineCopy>
                  </p>
                  <p className={cn('mt-4 text-base leading-relaxed', styles.textMuted)}>
                    <InlineCopy>{t('about.paragraph2')}</InlineCopy>
                  </p>
                  <dl className="mt-10 grid grid-cols-3 gap-6">
                    {ABOUT_STATS.map((key) => (
                      <div key={key}>
                        <dt className={cn(styles.display, 'text-[40px] leading-none font-bold')}>{t(`about.stats.${key}.value`)}</dt>
                        <dd className={cn('mt-2 text-[15px] font-semibold', styles.textMuted)}>{t(`about.stats.${key}.label`)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <CommunityVoice label={t('voice.label')} text={t('about.paragraph3')} footer={<CommunityFaces batch={2} />} />
              </div>
            </Reveal>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className={landingContainer}>
            <SectionTitle className="mb-12 max-w-2xl">{t('benefits.title')}</SectionTitle>
            <div className="grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
              <Reveal>
                <div className="relative aspect-square w-full overflow-hidden rounded-[24px] bg-[var(--ui-band)]">
                  <Image
                    src="/landing/advantages.jpg"
                    alt={t('advantages.imageAlt')}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 460px"
                  />
                </div>
              </Reveal>
              <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
                {BENEFIT_KEYS.map((key, index) => {
                  const Icon = BENEFIT_ICONS[key];
                  return (
                    <Reveal key={key} delayMs={index * 60}>
                      <Icon className="mb-3 size-6 text-[var(--ui-primary)]" strokeWidth={2} aria-hidden />
                      <h3 className={cn(styles.display, 'text-2xl leading-tight font-bold')}>{t(`benefits.${key}.title`)}</h3>
                      <p className={cn('mt-3 text-base leading-relaxed', styles.textMuted)}>
                        <InlineCopy>{t(`benefits.${key}.desc`)}</InlineCopy>
                      </p>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className={cn(styles.band, 'py-20 sm:py-24')}>
          <Reveal className={landingContainer}>
            <div>
              <div className="max-w-2xl">
                <SectionTitle>{t('eligibility.title')}</SectionTitle>
                <p className="mt-4 text-lg leading-relaxed text-[var(--ui-ink)]">
                  <InlineCopy>{t('eligibility.body')}</InlineCopy>
                </p>
              </div>

              <div className="mt-10 grid gap-5 md:grid-cols-2">
                <div className={criteriaRequiredPanelClassName}>
                  <h3 className="ui-display text-2xl font-bold text-[var(--ui-warning-ink)]">{tSim('koopgidsKnockoutTitle')}</h3>
                  <ul className="mt-5 space-y-3">
                    {KNOCKOUT_KEYS.map((key) => (
                      <li key={key} className="flex gap-3 text-base leading-relaxed text-[var(--ui-ink)]">
                        <span className={cn(criteriaMarkerClassName, 'text-sm font-bold text-[var(--ui-warning-ink)]')} aria-hidden>
                          !
                        </span>
                        <InlineCopy>{tSim(key)}</InlineCopy>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={criteriaIdealPanelClassName}>
                  <h3 className="ui-display text-2xl font-bold text-[var(--ui-success-ink)]">{tSim('koopgidsIdealTitle')}</h3>
                  <ul className="mt-5 space-y-3">
                    {IDEAL_KEYS.map((key) => (
                      <li key={key} className="flex gap-3 text-base leading-relaxed text-[var(--ui-ink)]">
                        <span className={cn(criteriaMarkerClassName, 'text-[var(--ui-primary)]')} aria-hidden>
                          <Check className="size-4" strokeWidth={3} />
                        </span>
                        <InlineCopy>{tSim(key)}</InlineCopy>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-10">
                <Link href="/app/simulation" className="ui-btn ui-btn-primary">
                  {t('eligibility.cta')}
                </Link>
              </div>
            </div>
          </Reveal>
        </section>

        <section className={cn(landingContainer, 'py-20 sm:py-24')}>
          <Reveal>
            <SectionTitle className="max-w-2xl">{t('advantages.title')}</SectionTitle>
            <ul className="mt-8 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {ADVANTAGE_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-3 text-lg text-[var(--ui-ink)]">
                  <Check className="mt-1 size-5 shrink-0 text-[var(--ui-primary)]" strokeWidth={2.5} aria-hidden />
                  <span>{t(`advantages.${key}`)}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section className={cn(styles.band, 'py-20 sm:py-24')}>
          <div className={cn(landingContainer, 'grid items-start gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16')}>
            <Reveal>
              <SectionTitle>{t('faq.title')}</SectionTitle>
              <div className={cn(styles.panel, 'mt-8 px-6 py-2 sm:px-8')}>
                <LandingFaq />
              </div>
              <Link href="/app/faq" className="ui-link mt-6 inline-block text-base">
                {t('footer.faq')} →
              </Link>
            </Reveal>
            <Reveal delayMs={80} className="relative aspect-[3/2] w-full overflow-hidden rounded-[24px] lg:sticky lg:top-24 lg:mt-20">
              <Image src="/landing/hero.jpg" alt={t('faq.imageAlt')} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 480px" />
            </Reveal>
          </div>
        </section>

        <section className={cn(landingContainer, 'py-20 sm:py-24')}>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {VIDEOS.map(({ key, id }, index) => (
              <Reveal key={key} delayMs={index * 80}>
                <article>
                  <div className="aspect-video overflow-hidden rounded-[16px] bg-[var(--ui-ink)]">
                    <iframe
                      src={`https://www.youtube.com/embed/${id}`}
                      title={t(`videos.items.${key}.title`)}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      loading="lazy"
                    />
                  </div>
                  <p className="mt-3 text-[15px] leading-snug font-semibold text-[var(--ui-ink)]">{t(`videos.items.${key}.title`)}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className={cn(styles.highlightBand, 'py-16 sm:py-20')}>
          <div className={cn(landingContainer, 'flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between')}>
            <div className="max-w-xl">
              <SectionTitle>{t('finalCta.title')}</SectionTitle>
              <p className="mt-3 text-lg leading-relaxed text-[var(--ui-ink)]">
                <InlineCopy>{t('finalCta.body')}</InlineCopy>
              </p>
            </div>
            <Link href="/app/simulation" className="ui-btn ui-btn-primary shrink-0">
              {t('finalCta.cta')}
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
