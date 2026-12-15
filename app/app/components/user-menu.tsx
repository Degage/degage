'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, CircleUser, Globe, LogOut, MessagesSquare } from 'lucide-react';
import { toast } from 'sonner';

import { localeDisplayNames, uiLocales } from '@/i18n/locales';
import { AppSwitcherLabel, AppSwitcherMenuItems, useAppSwitcherModel } from '@/app/components/app-switcher';
import { useSupportChat } from '@/app/components/support-chat-provider';
import { apiPatch } from '@/app/lib/api-client';
import { authClient } from '@/app/lib/auth';
import { cn } from '@/app/lib/utils';
import { Avatar, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

interface UserMenuProps {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  size?: 'sm' | 'default';
  triggerClassName?: string;
  showMenuIndicator?: boolean;
  showAppSwitcher?: boolean;
}

function useUserMenuModel({ name, email }: Pick<UserMenuProps, 'name' | 'email'>) {
  const displayEmail = email || '';
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('language');
  const tAuth = useTranslations('auth');
  const tChat = useTranslations('chat');
  const { openChat } = useSupportChat();

  const handleSignOut = async () => {
    await authClient.signOut();
  };

  const switchLocale = async (newLocale: string) => {
    const response = await apiPatch('/api/user/locale', { locale: newLocale });
    if (!response.ok) {
      toast.error(t('updateFailed'));
      return;
    }
    toast.success(localeDisplayNames[newLocale as keyof typeof localeDisplayNames]);
    router.refresh();
  };

  const triggerLabel = name?.trim() || email?.trim() || '?';

  return {
    displayEmail,
    locale,
    t,
    tAuth,
    tChat,
    openChat,
    handleSignOut,
    switchLocale,
    triggerLabel,
  };
}

function UserMenuItems({ model, onOpenChat }: { model: ReturnType<typeof useUserMenuModel>; onOpenChat: () => void }) {
  const { displayEmail, locale, t, tAuth, tChat, handleSignOut, switchLocale } = model;

  return (
    <DropdownMenuGroup>
      {displayEmail ? (
        <DropdownMenuLabel className="text-muted-foreground truncate text-xs font-medium">{displayEmail}</DropdownMenuLabel>
      ) : null}
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Globe className="mr-2 h-4 w-4" />
          {t('change')}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup value={locale} onValueChange={switchLocale}>
            {uiLocales.map((code) => (
              <DropdownMenuRadioItem key={code} value={code}>
                {localeDisplayNames[code]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem asChild>
        <Link href="/app/account/settings">
          <CircleUser className="mr-2 h-4 w-4" />
          {tAuth('profile')}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onOpenChat}>
        <MessagesSquare className="mr-2 h-4 w-4" />
        {tChat('supportChat')}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={handleSignOut} variant="destructive">
        <LogOut className="mr-2 h-4 w-4" />
        {tAuth('signOut')}
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
}

function DefaultUserMenu({
  name,
  email,
  image,
  size = 'default',
  triggerClassName,
  showMenuIndicator = false,
  showAppSwitcher = false,
}: UserMenuProps) {
  const model = useUserMenuModel({ name, email });
  const openingChatRef = useRef(false);
  const appSwitcher = useAppSwitcherModel();
  const showSwitcher = Boolean(showAppSwitcher && appSwitcher);
  const buttonSize = size === 'sm' ? 'h-8' : 'h-9';
  const avatarSize = size === 'sm' ? 'sm' : 'default';
  const profileImage = image?.trim() || null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            'group relative rounded-full',
            showSwitcher ? 'max-w-[min(100%,20rem)]' : 'max-w-[min(100%,12rem)]',
            buttonSize,
            // The shared button adds px-3 when it holds an icon; the leading avatar needs the same inset on every side.
            showSwitcher ? 'gap-2 pl-1 has-[>svg]:pl-1' : profileImage ? 'gap-2 px-2' : 'px-3',
            showMenuIndicator && 'pr-2.5 has-[>svg]:pr-2.5',
            triggerClassName,
          )}
        >
          {showSwitcher && appSwitcher ? (
            <AppSwitcherLabel model={appSwitcher} name={model.triggerLabel} />
          ) : (
            <>
              {profileImage ? (
                <Avatar size={avatarSize}>
                  <AvatarImage src={profileImage} alt={model.triggerLabel} />
                </Avatar>
              ) : null}
              <span className="truncate text-sm font-medium">{model.triggerLabel}</span>
              {showMenuIndicator ? (
                <ChevronDown className="size-3.5 shrink-0 opacity-70 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
              ) : null}
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className={showSwitcher ? 'w-72' : 'w-56'}
        onCloseAutoFocus={(event) => {
          if (!openingChatRef.current) return;
          openingChatRef.current = false;
          event.preventDefault();
        }}
      >
        {showSwitcher && appSwitcher ? (
          <>
            <AppSwitcherMenuItems model={appSwitcher} />
            <DropdownMenuSeparator />
          </>
        ) : null}
        <UserMenuItems
          model={model}
          onOpenChat={() => {
            // Let the menu finish closing before the chat opens. Opening it mid-animation cancels the close and leaves both up.
            openingChatRef.current = true;
            window.setTimeout(model.openChat, 200);
          }}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserMenu(props: UserMenuProps) {
  return <DefaultUserMenu {...props} />;
}
