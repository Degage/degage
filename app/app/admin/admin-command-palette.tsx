'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CornerDownLeft } from 'lucide-react';

import {
  CAR_SETTINGS_ITEMS,
  CORE_SETTINGS_ITEMS,
  DOCUMENTATION_SUB_ITEMS,
  GEO_SETTINGS_ITEMS,
  MAIN_ITEMS,
  SIDEBAR_SETTINGS_ICONS,
  SIMULATION_ITEMS,
  UNDER_CONSTRUCTION_ITEMS,
} from '@/app/admin/nav-config';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/app/components/ui/command';
import { useAccess } from '@/app/lib/role';

export function AdminCommandPalette() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const t = useTranslations('admin');
  const { hasPermission } = useAccess();
  const visible = <T extends { permission: Parameters<typeof hasPermission>[0] }>(items: readonly T[]) =>
    items.filter((item) => hasPermission(item.permission));

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const run = React.useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t('command.title')}
      description={t('command.description')}
      footer={
        <>
          <CornerDownLeft className="size-4 shrink-0" />
          <span>{t('command.goToPage')}</span>
        </>
      }
    >
      <CommandInput placeholder={t('command.placeholder')} />
      <CommandList>
        <CommandEmpty>{t('command.empty')}</CommandEmpty>

        <CommandGroup heading={undefined}>
          {visible([...MAIN_ITEMS, ...DOCUMENTATION_SUB_ITEMS]).map((item) => {
            const title = t(`${item.translationKey}.title`);
            const searchValue =
              item.translationKey === 'documentationGroups' ? `${title} ${t('documentation.title')} documentation groups` : title;
            return (
              <CommandItem key={item.href} value={searchValue} onSelect={() => run(item.href)}>
                <item.icon />
                {title}
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandGroup heading={t('sidebar.underConstruction')}>
          {visible(UNDER_CONSTRUCTION_ITEMS).map((item) => {
            const title = t(`${item.translationKey}.title`);
            return (
              <CommandItem key={item.href} value={title} onSelect={() => run(item.href)}>
                <item.icon />
                {title}
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandGroup heading={t('sidebar.coreSettings')}>
          {visible(CORE_SETTINGS_ITEMS).map((item) => {
            const title = t(`${item.translationKey}.title`);
            return (
              <CommandItem key={item.href} value={title} onSelect={() => run(item.href)}>
                <SIDEBAR_SETTINGS_ICONS.core />
                {title}
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandGroup heading={t('sidebar.carSettings')}>
          {visible(CAR_SETTINGS_ITEMS).map((item) => {
            const title = t(`${item.translationKey}.title`);
            return (
              <CommandItem key={item.href} value={title} onSelect={() => run(item.href)}>
                <SIDEBAR_SETTINGS_ICONS.car />
                {title}
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandGroup heading={t('sidebar.simulation')}>
          {visible(SIMULATION_ITEMS).map((item) => {
            const title = t(`${item.translationKey}.title`);
            return (
              <CommandItem key={item.href} value={title} onSelect={() => run(item.href)}>
                <SIDEBAR_SETTINGS_ICONS.simulation />
                {title}
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandGroup heading={t('sidebar.geoSettings')}>
          {visible(GEO_SETTINGS_ITEMS).map((item) => {
            const title = t(`${item.translationKey}.title`);
            return (
              <CommandItem key={item.href} value={title} onSelect={() => run(item.href)}>
                <SIDEBAR_SETTINGS_ICONS.geo />
                {title}
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
