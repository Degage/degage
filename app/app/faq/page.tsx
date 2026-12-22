'use client';

import { useTranslations } from 'next-intl';

import { InlineCopy } from '@/app/components/inline-copy';
import { PublicPage } from '@/app/components/public/public-shell';

import { FaqArticleHero } from './components/faq-article-hero';
import { FaqGroupsList } from './components/faq-groups-list';
import { FaqSearch } from './components/faq-search';
import { useFaqArticlesEnabled } from './use-faq-articles-enabled';

export default function FaqHubPage() {
  const t = useTranslations('faq');
  const showArticles = useFaqArticlesEnabled() === 'enabled';

  return (
    <PublicPage>
      <h1 className="text-foreground mb-2 text-[36px] leading-tight font-bold tracking-tight sm:text-[40px]">{t('title')}</h1>
      <p className="text-muted-foreground max-w-2xl text-[17px] leading-relaxed">
        <InlineCopy>{t('intro')}</InlineCopy>
      </p>
      <div className="mt-8 w-full">
        <FaqSearch />
      </div>
      {showArticles && <FaqArticleHero />}
      <FaqGroupsList />
    </PublicPage>
  );
}
