import type { ReactNode } from 'react';

import { InlineCopy } from '@/app/components/inline-copy';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { cn } from '@/app/lib/utils';

type AuthCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
  notice?: ReactNode;
  className?: string;
};

export function AuthCard({ title, description, children, notice, className }: AuthCardProps) {
  return (
    <Card
      className={cn(
        'w-full max-w-md gap-7 overflow-hidden pt-0 pb-8 max-sm:gap-6 max-sm:overflow-visible max-sm:rounded-none max-sm:bg-transparent max-sm:pb-0 max-sm:shadow-none',
        className,
      )}
    >
      {notice}
      <CardHeader className={cn('gap-2 px-0 sm:px-8', !notice && 'sm:pt-8')}>
        <CardTitle className="ui-display text-[30px] leading-tight font-bold">{title}</CardTitle>
        {description ? (
          <CardDescription className="text-base">
            <InlineCopy>{description}</InlineCopy>
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="px-0 sm:px-8 [&_[data-slot=input]]:h-[52px] [&_[data-slot=label]]:text-[15px] [&_[data-slot=label]]:font-bold">
        {children}
      </CardContent>
    </Card>
  );
}
