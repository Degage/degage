'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronsUpDown, CircleHelp, MessagesSquare } from 'lucide-react';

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
import { Avatar, AvatarFallback, AvatarImage } from '@/app/components/ui/avatar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/app/components/ui/collapsible';
import { Separator } from '@/app/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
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
import { useSupportChat } from '@/app/components/support-chat-provider';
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
  const tChat = useTranslations('chat');
  const { isOpen: isChatOpen, toggleChat } = useSupportChat();
  const { hasPermission, hasAnyPermission, isPending } = useAccess();
  const visible = <T extends { permission: Parameters<typeof hasPermission>[0] }>(items: readonly T[]) =>
    items.filter((item) => hasPermission(item.permission));
  const { data: session } = authClient.useSession();
  const pageTitle = usePageTitle(t);
  const docHelpExternalId = pathname ? getAdminDocExternalIdForPath(pathname) : null;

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

  const initials =
    session?.user?.name
      ?.split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) ?? '?';

  return (
    <>
      <AdminCommandPalette />
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild tooltip={t('sidebar.backToApp')}>
                  <Link href="/app">
                    <div
                      className={
                        'bg-primary text-primary-foreground flex aspect-square size-8 ' +
                        'items-center justify-center rounded-lg text-xs font-semibold'
                      }
                    >
                      D
                    </div>
                    <div className="flex flex-col gap-0.5 leading-none">
                      <span className="font-semibold">Dégage</span>
                      <span className="text-muted-foreground text-xs">{t('menu')}</span>
                    </div>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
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
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton type="button" onClick={toggleChat} tooltip={tChat('supportChat')} aria-pressed={isChatOpen}>
                  <MessagesSquare className="size-4 shrink-0" aria-hidden />
                  <span>{tChat('supportChat')}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" tooltip={session.user.name}>
                  <Avatar size="sm">
                    {session.user.image && <AvatarImage src={session.user.image} alt={session.user.name} />}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col gap-0.5 leading-none">
                    <span className="truncate text-sm font-medium">{session.user.name}</span>
                    <span className="text-muted-foreground truncate text-xs">{session.user.email}</span>
                  </div>
                  <ChevronsUpDown className="text-muted-foreground ml-auto h-4 w-4 shrink-0" />
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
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
              <span className="flex items-center gap-1.5">
                <span className="text-sm font-semibold">{pageTitle}</span>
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
            <div className="ml-auto flex items-center gap-2">
              <UserMenu name={session.user.name} email={session.user.email} image={session.user.image} size="sm" />
            </div>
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
