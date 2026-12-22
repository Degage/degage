import Image from 'next/image';

import { InlineCopy } from '@/app/components/inline-copy';
import { cn } from '@/app/lib/utils';

type CommunityVoiceProps = {
  text: string;
  label?: string;
  /** Only pass a real, consented name. Without it the card shows the label instead of a person. */
  attribution?: string;
  photoSrc?: string;
  photoAlt?: string;
  footer?: React.ReactNode;
  className?: string;
};

// Slot for a member's own words. Until real quotes exist it carries existing Dégage copy, never an invented person.
export function CommunityVoice({ text, label, attribution, photoSrc, photoAlt = '', footer, className }: CommunityVoiceProps) {
  return (
    <figure className={cn('ui-panel overflow-hidden', className)}>
      {photoSrc ? (
        <div className="relative aspect-[16/10] w-full">
          <Image src={photoSrc} alt={photoAlt} fill className="object-cover object-[50%_30%]" sizes="(max-width: 1024px) 100vw, 520px" />
        </div>
      ) : null}
      <div className="p-7 sm:p-10">
        <blockquote className="text-lg leading-relaxed text-[var(--ui-ink)]">
          <InlineCopy>{text}</InlineCopy>
        </blockquote>
        {attribution || label ? (
          <figcaption className="mt-6 flex items-center gap-4 text-[15px] font-semibold text-[var(--ui-ink-muted)]">
            {footer}
            <span>{attribution ?? label}</span>
          </figcaption>
        ) : null}
      </div>
    </figure>
  );
}
