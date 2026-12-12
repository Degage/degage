'use client';

import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { Check, MoreHorizontal, Pencil } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/app/components/ui/avatar';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Checkbox } from '@/app/components/ui/checkbox';
import { DataTableColumnHeader } from '@/app/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';
import { BetterAuthRole } from '@/domain/better-auth-role.model';
import { User } from '@/domain/user.model';
import { formatDateOrDash } from '@/domain/utils';
import { type UILocale, localeDisplayNames } from '@/i18n/locales';

interface ColumnOptions {
  onSort?: (columnId: string, desc: boolean) => void;
  t: (key: string) => string;
  tShared: (key: string) => string;
}

function getInitials(name: string | null | undefined): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export const createColumns = (options: ColumnOptions): ColumnDef<User>[] => {
  const { t, tShared } = options;
  return [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row" />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'name',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.name')} onSort={options.onSort} />,
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center gap-3">
            <Avatar size="sm">
              {user.image && <AvatarImage src={user.image} alt={user.name ?? ''} />}
              <AvatarFallback className="text-[10px]">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <Link href={`/app/admin/users/${user.id}`} className="font-medium hover:underline">
              {user.name ?? <span className="text-muted-foreground">—</span>}
            </Link>
          </div>
        );
      },
      enableHiding: true,
    },
    {
      accessorKey: 'email',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.email')} onSort={options.onSort} />,
      cell: ({ row }) => {
        return <span className="text-muted-foreground">{row.getValue('email')}</span>;
      },
      enableHiding: true,
    },
    {
      accessorKey: 'role',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.superAdmin')} onSort={options.onSort} />,
      cell: ({ row }) => {
        if (row.original.role !== BetterAuthRole.ADMIN) return <span className="text-muted-foreground">—</span>;
        return <Check className="text-primary size-4" aria-label={t('columns.superAdmin')} />;
      },
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'roles',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.roles')} onSort={options.onSort} />,
      cell: ({ row }) => {
        const roles = row.original.roles;
        if (roles.length === 0) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {roles.map((role) => (
              <Badge key={role.id} variant="outline" className="font-normal">
                {role.name ?? role.code}
              </Badge>
            ))}
          </div>
        );
      },
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'locale',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.language')} onSort={options.onSort} />,
      cell: ({ row }) => {
        const locale = row.getValue('locale') as string | null;
        if (!locale) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{localeDisplayNames[locale as UILocale] ?? locale}</span>;
      },
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'emailVerified',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.verified')} onSort={options.onSort} />,
      cell: ({ row }) => {
        const verified = row.getValue('emailVerified') as boolean;
        return (
          <Badge variant={verified ? 'default' : 'outline'} className="font-normal">
            {verified ? tShared('yes') : tShared('no')}
          </Badge>
        );
      },
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'banned',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.status')} onSort={options.onSort} />,
      cell: ({ row }) => {
        const banned = row.getValue('banned') as boolean | null;
        if (banned) {
          return (
            <Badge variant="destructive" className="font-normal">
              {t('statusBanned')}
            </Badge>
          );
        }
        return <span className="text-sm font-medium text-emerald-600">{t('statusActive')}</span>;
      },
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.created')} onSort={options.onSort} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatDateOrDash(row.getValue('createdAt'))}</span>,
      enableHiding: true,
    },
    {
      accessorKey: 'updatedAt',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.updated')} onSort={options.onSort} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatDateOrDash(row.getValue('updatedAt'))}</span>,
      enableHiding: true,
    },
    {
      id: 'actions',
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-xs">
                <span className="sr-only">{t('actions.openMenu')}</span>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem asChild>
                <Link href={`/app/admin/users/${item.id}`}>
                  <Pencil />
                  {t('actions.edit')}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
};
