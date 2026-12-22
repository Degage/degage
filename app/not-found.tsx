import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

export default async function NotFound() {
  const t = await getTranslations('notFound');

  return (
    <main className="bg-background text-muted-foreground flex min-h-screen items-center px-4 py-8">
      <div className="mx-auto w-full max-w-[700px]">
        <div className="bg-card rounded-2xl p-8 shadow-[var(--ui-shadow-panel)]" role="status">
          <p className="mb-2 text-center text-sm font-semibold">{t('eyebrow')}</p>
          <h1 className="ui-display text-foreground mb-4 text-center text-[28px] leading-tight font-bold">{t('title')}</h1>
          <p className="mb-8 text-center text-[15px] leading-relaxed">{t('description')}</p>
          <div className="flex justify-center">
            <Link href="/app" className="ui-btn ui-btn-primary">
              {t('homeCta')}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
