'use client';

import { useTranslations } from 'next-intl';

import { InfosessionType } from '@/domain/infosession.model';
import { InlineCopy } from '@/app/components/inline-copy';

const HARD_CRITERIA = ['euroDiesel', 'camper', 'age', 'mileage', 'company'] as const;
const SHARED_NOTES = ['couples', 'confirmation', 'unenroll', 'bike'] as const;

const listClassName = 'mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed marker:text-[var(--ui-primary)]';
// Alone (borrowers), the notes span the full width, so the bullets flow over two columns.
const wideListClassName =
  'mt-3 list-disc gap-x-10 pl-5 text-[15px] leading-relaxed marker:text-[var(--ui-primary)] md:columns-2 [&>li]:mb-2 [&>li]:break-inside-avoid';

// The practical rules that go with the chosen session type: car guidelines for owners, notes for everyone.
export function MemberGuidelines({ type }: { type: InfosessionType.BORROWER | InfosessionType.OWNER }) {
  const t = useTranslations('infosessions.member.guidelines');
  const typeNote = type === InfosessionType.OWNER ? 'ownerOnline' : 'borrowerGhent';

  return (
    <aside className={type === InfosessionType.OWNER ? 'grid gap-5 lg:grid-cols-2' : undefined}>
      {type === InfosessionType.OWNER ? (
        <section className="ui-panel p-5 sm:p-6">
          <h3 className="ui-display text-[20px] leading-tight font-bold">{t('car.title')}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ui-ink-muted)]">{t('car.intro')}</p>
          <p className="mt-3 text-[15px] leading-relaxed">{t('car.likely')}</p>
          <p className="mt-4 text-[15px] font-bold">{t('car.hardTitle')}</p>
          <ul className={listClassName}>
            {HARD_CRITERIA.map((key) => (
              <li key={key}>{t(`car.hard.${key}`)}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-[16px] bg-[var(--ui-butter)] p-5 sm:p-6">
        <h3 className="ui-display text-[20px] leading-tight font-bold">{t('notes.title')}</h3>
        <ul className={type === InfosessionType.OWNER ? listClassName : wideListClassName}>
          {[typeNote, ...SHARED_NOTES].map((key) => (
            <li key={key}>
              <InlineCopy>{t(`notes.${key}`)}</InlineCopy>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
