'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Check, ChevronDown, HandHelping, LayoutDashboard, Shield } from 'lucide-react';

import { AppAreaId, type AppAreaOption, appAreaFromPathname, appAreaOptions, canSwitchApps } from '@/app/lib/app-areas';
import { useAccess } from '@/app/lib/role';
import { Permission } from '@/domain/permission.model';
import { cn } from '@/app/lib/utils';
import { DropdownMenuItem } from './ui/dropdown-menu';
import { UserInitialsAvatar } from '@/app/components/user-initials-avatar';

const areaIcons = {
  [AppAreaId.Regular]: LayoutDashboard,
  [AppAreaId.Volunteer]: HandHelping,
  [AppAreaId.Admin]: Shield,
} as const;

const areaMarkClassName = {
  [AppAreaId.Regular]: 'bg-[var(--ui-success-bg)] text-[var(--ui-success-ink)]',
  [AppAreaId.Volunteer]: 'bg-[var(--ui-info-bg)] text-[var(--ui-info-ink)]',
  [AppAreaId.Admin]: 'bg-[var(--ui-band)] text-foreground',
} as const;

function AppMark({ id, size = 'md' }: { id: AppAreaId; size?: 'sm' | 'md' }) {
  const Icon = areaIcons[id];

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center',
        size === 'sm' ? 'size-5 rounded-md' : 'size-8 rounded-lg',
        areaMarkClassName[id],
      )}
      aria-hidden
    >
      <Icon className={cn(size === 'sm' ? 'size-3' : 'size-4', 'text-current')} />
    </span>
  );
}

export function useAppSwitcherModel() {
  const pathname = usePathname() ?? '';
  const t = useTranslations('apps');
  const { hasPermission, isPending } = useAccess();
  const options = appAreaOptions({
    admin: hasPermission(Permission.ADMIN),
    volunteer: hasPermission(Permission.VOLUNTEER) || hasPermission(Permission.INFOSESSION_HOST) || hasPermission(Permission.INFOSESSION_ADMIN),
  });

  if (isPending || !canSwitchApps(options)) return null;

  const current = appAreaFromPathname(pathname);
  const copy = {
    [AppAreaId.Regular]: { label: t('regular.label'), description: t('regular.description') },
    [AppAreaId.Volunteer]: { label: t('volunteer.label'), description: t('volunteer.description') },
    [AppAreaId.Admin]: { label: t('admin.label'), description: t('admin.description') },
  } as const;

  return {
    options,
    current,
    label: copy[current].label,
    copy,
  };
}

export type AppSwitcherModel = NonNullable<ReturnType<typeof useAppSwitcherModel>>;

function AppSwitcherItem({
  option,
  current,
  label,
  description,
}: {
  option: AppAreaOption;
  current: AppAreaId;
  label: string;
  description: string;
}) {
  const selected = option.id === current;
  const body = (
    <>
      <AppMark id={option.id} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="text-muted-foreground block truncate text-xs font-normal">{description}</span>
      </span>
      {selected ? (
        <Check className="text-foreground size-4 shrink-0 self-center" />
      ) : (
        <span className="size-4 shrink-0 self-center" aria-hidden />
      )}
    </>
  );

  if (option.disabled || !option.href || selected) {
    return (
      <DropdownMenuItem
        disabled={option.disabled}
        aria-current={selected ? 'page' : undefined}
        className={cn('items-center gap-3 py-2', selected && 'bg-accent')}
      >
        {body}
      </DropdownMenuItem>
    );
  }

  return (
    <DropdownMenuItem asChild className="items-center gap-3 py-2">
      <Link href={option.href}>{body}</Link>
    </DropdownMenuItem>
  );
}

export function AppSwitcherMenuItems({ model }: { model: AppSwitcherModel }) {
  return (
    <>
      {model.options.map((option) => (
        <AppSwitcherItem
          key={option.id}
          option={option}
          current={model.current}
          label={model.copy[option.id].label}
          description={model.copy[option.id].description}
        />
      ))}
    </>
  );
}

export function AppSwitcherLabel({ model, name }: { model: AppSwitcherModel; name?: string | null }) {
  const userName = name?.trim();

  return (
    <>
      {userName ? <UserInitialsAvatar name={userName} className="size-6 text-[11px]" /> : <AppMark id={model.current} size="sm" />}
      {userName ? <span className="min-w-0 truncate text-sm font-semibold">{userName}</span> : null}
      <span className={cn('truncate', userName ? 'shrink text-xs font-normal opacity-70' : 'text-sm font-medium')}>{model.label}</span>
      <ChevronDown className="size-3.5 shrink-0 opacity-70 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
    </>
  );
}
