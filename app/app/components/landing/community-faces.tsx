import Image from 'next/image';

import { cn } from '@/app/lib/utils';

// Face crops from the community photo on degage.be; no names attached on purpose.
const FACE_BATCHES = {
  1: ['/landing/faces/face-1.jpg', '/landing/faces/face-2.jpg', '/landing/faces/face-3.jpg', '/landing/faces/face-4.jpg'],
  2: ['/landing/faces/face-5.jpg', '/landing/faces/face-6.jpg', '/landing/faces/face-7.jpg', '/landing/faces/face-8.jpg'],
} as const;

type CommunityFacesProps = {
  count?: string;
  batch?: keyof typeof FACE_BATCHES;
  className?: string;
};

export function CommunityFaces({ count = '580+', batch = 1, className }: CommunityFacesProps) {
  return (
    <div className={cn('flex shrink-0 items-center', className)} aria-hidden>
      {FACE_BATCHES[batch].map((src, index) => (
        <Image
          key={src}
          src={src}
          alt=""
          width={44}
          height={44}
          className={cn('size-11 rounded-full bg-[var(--ui-surface-2)] object-cover ring-[3px] ring-[var(--ui-bg)]', index > 0 && '-ml-3')}
        />
      ))}
      <span className="ui-avatar -ml-3 size-11 text-[13px] ring-[3px] ring-[var(--ui-bg)]">{count}</span>
    </div>
  );
}
