'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ChevronDown, CircleHelp } from 'lucide-react';

import {
  ALL_PAGE_ITEMS,
  CAR_SETTINGS_ITEMS,
  CORE_SETTINGS_ITEMS,
  GEO_SETTINGS_ITEMS,
  MAIN_ITEMS,
  SIDEBAR_SETTINGS_ICONS,
  SIMULATION_ITEMS,
  UNDER_CONSTRUCTION_ITEMS,
} from '@/app/admin/nav-config';
import { getAdminDocExternalIdForPath } from '@/app/admin/admin-doc-help';
import { AdminCommandPalette } from '@/app/admin/admin-command-palette';
import { authClient } from '@/app/lib/auth';
import { buildPostSignInReturnPath, buildSignInUrlWithReturnPath } from '@/app/lib/sign-in-return-path';
import { useAccess } from '@/app/lib/role';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/app/components/ui/collapsible';
import { Separator } from '@/app/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/app/components/ui/sidebar';
import { UserMenu } from '@/app/components/user-menu';

function AdminMainFallback() {
  return (
    <div className="flex min-h-[240px] flex-1 items-center justify-center px-4">
      <div className="bg-muted h-8 w-8 animate-pulse rounded-full" />
    </div>
  );
}

function usePageTitle(t: (key: string) => string) {
  const pathname = usePathname();
  const item = ALL_PAGE_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
  if (!item) return undefined;
  try {
    return t(item.titleKey);
  } catch {
    const key = 'translationKey' in item ? item.translationKey : '';
    return key ? key.charAt(0).toUpperCase() + key.slice(1) : undefined;
  }
}

function AdminLayoutLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="bg-muted h-8 w-8 animate-pulse rounded-full" />
    </div>
  );
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const t = useTranslations('admin');
  const { hasPermission, hasAnyPermission, isPending } = useAccess();
  const visible = <T extends { permission: Parameters<typeof hasPermission>[0] }>(items: readonly T[]) =>
    items.filter((item) => hasPermission(item.permission));
  const { data: session } = authClient.useSession();
  const pageTitle = usePageTitle(t);
  const docHelpExternalId = pathname ? getAdminDocExternalIdForPath(pathname) : null;
  const [searchShortcut, setSearchShortcut] = useState('⌘K');

  useEffect(() => {
    const apple = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
    setSearchShortcut(apple ? '⌘K' : 'Ctrl+K');
  }, []);

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      const returnPath = buildPostSignInReturnPath(pathname ?? '', queryString);
      router.replace(buildSignInUrlWithReturnPath(returnPath));
    }
  }, [isPending, session?.user, pathname, queryString, router]);

  if (isPending) {
    return <AdminLayoutLoading />;
  }

  if (!session?.user) {
    return <AdminLayoutLoading />;
  }

  if (!hasAnyPermission) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">Access Denied</h1>
          <p className="text-muted-foreground mt-2">You do not have permission to access this area.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <AdminCommandPalette />
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip={t('sidebar.backToApp')}>
                  <Link href="/app">
                    <ArrowLeft />
                    <span>{t('sidebar.backToApp')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            <p className="text-sidebar-foreground/45 px-2 text-xs group-data-[collapsible=icon]:hidden">
              {t.rich('sidebar.searchHint', {
                shortcut: searchShortcut,
                kbd: (chunks) => <kbd className="font-sans">{chunks}</kbd>,
              })}
            </p>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>{t('sidebar.administration')}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visible(MAIN_ITEMS).map((item) => {
                    const title = t(`${item.translationKey}.title`);
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton asChild isActive={isActive} tooltip={title}>
                          <Link href={item.href}>
                            <item.icon />
                            <span>{title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {visible(UNDER_CONSTRUCTION_ITEMS).length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel>{t('sidebar.underConstruction')}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {visible(UNDER_CONSTRUCTION_ITEMS).map((item) => {
                      const title = t(`${item.translationKey}.title`);
                      const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                      return (
                        <SidebarMenuItem key={item.href}>
                          <SidebarMenuButton asChild isActive={isActive} tooltip={title}>
                            <Link href={item.href}>
                              <item.icon />
                              <span>{title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            <SidebarGroup>
              <SidebarGroupLabel>{t('sidebar.settings')}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visible(CORE_SETTINGS_ITEMS).length > 0 && (
                    <Collapsible defaultOpen={false} className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton tooltip={t('sidebar.coreSettings')}>
                            <SIDEBAR_SETTINGS_ICONS.core />
                            <span>{t('sidebar.coreSettings')}</span>
                            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {visible(CORE_SETTINGS_ITEMS).map((item) => {
                              const title = t(`${item.translationKey}.title`);
                              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                              return (
                                <SidebarMenuSubItem key={item.href}>
                                  <SidebarMenuSubButton asChild isActive={isActive}>
                                    <Link href={item.href}>
                                      <span>{title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  )}

                  {visible(SIMULATION_ITEMS).length > 0 && (
                    <Collapsible defaultOpen={false} className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton tooltip={t('sidebar.simulation')}>
                            <SIDEBAR_SETTINGS_ICONS.simulation />
                            <span>{t('sidebar.simulation')}</span>
                            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {visible(SIMULATION_ITEMS).map((item) => {
                              const title = t(`${item.translationKey}.title`);
                              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                              return (
                                <SidebarMenuSubItem key={item.href}>
                                  <SidebarMenuSubButton asChild isActive={isActive}>
                                    <Link href={item.href}>
                                      <span>{title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  )}

                  {visible(CAR_SETTINGS_ITEMS).length > 0 && (
                    <Collapsible defaultOpen={false} className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton tooltip={t('sidebar.carSettings')}>
                            <SIDEBAR_SETTINGS_ICONS.car />
                            <span>{t('sidebar.carSettings')}</span>
                            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {visible(CAR_SETTINGS_ITEMS).map((item) => {
                              const title = t(`${item.translationKey}.title`);
                              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                              return (
                                <SidebarMenuSubItem key={item.href}>
                                  <SidebarMenuSubButton asChild isActive={isActive}>
                                    <Link href={item.href}>
                                      <span>{title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  )}

                  {visible(GEO_SETTINGS_ITEMS).length > 0 && (
                    <Collapsible defaultOpen={false} className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton tooltip={t('sidebar.geoSettings')}>
                            <SIDEBAR_SETTINGS_ICONS.geo />
                            <span>{t('sidebar.geoSettings')}</span>
                            <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {visible(GEO_SETTINGS_ITEMS).map((item) => {
                              const title = t(`${item.translationKey}.title`);
                              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                              return (
                                <SidebarMenuSubItem key={item.href}>
                                  <SidebarMenuSubButton asChild isActive={isActive}>
                                    <Link href={item.href}>
                                      <span>{title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
        <SidebarInset>
          <header
            className={
              'bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-(--preview-banner-offset) z-50 ' +
              'flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur'
            }
          >
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            {pageTitle && (
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm font-semibold">{pageTitle}</span>
                {docHelpExternalId && (
                  <Link
                    href={`/app/admin/documentation/${encodeURIComponent(docHelpExternalId)}`}
                    className="text-muted-foreground hover:text-foreground inline-flex shrink-0 rounded-md p-1 transition-colors"
                    title={t('documentation.helpLink')}
                    aria-label={t('documentation.helpLink')}
                  >
                    <CircleHelp className="size-4" />
                  </Link>
                )}
              </span>
            )}
            <UserMenu
              name={session.user.name}
              email={session.user.email}
              image={session.user.image}
              size="sm"
              showMenuIndicator
              showAppSwitcher
              triggerClassName="ml-auto border bg-background"
            />
          </header>
          <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <Suspense fallback={<AdminMainFallback />}>{children}</Suspense>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminLayoutLoading />}>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
