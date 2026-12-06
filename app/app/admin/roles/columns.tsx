'use client';

import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

import { Role } from '@/domain/role.model';
import { formatDateOrDash } from '@/domain/utils';
import { DataTableColumnHeader } from '@/app/components/ui/data-table';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';

interface ColumnOptions {
  onSort?: (columnId: string, desc: boolean) => void;
  onDelete?: (role: Role) => void;
  t: (key: string) => string;
}

export const createColumns = (options: ColumnOptions): ColumnDef<Role>[] => {
  const { t } = options;
  return [
    {
      accessorKey: 'name',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.name')} onSort={options.onSort} />,
      cell: ({ row }) => {
        const role = row.original;
        const name = (
          <span className="inline-flex items-center gap-2">
            <span className="font-medium">{role.name}</span>
            {role.system ? (
              <Badge variant="outline" className="font-normal">
                {t('system')}
              </Badge>
            ) : null}
          </span>
        );
        if (!role.id) return name;
        return (
          <Link href={`/app/admin/roles/${role.id}`} className="hover:underline">
            {name}
          </Link>
        );
      },
      enableHiding: true,
    },
    {
      accessorKey: 'code',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.code')} onSort={options.onSort} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.original.code}</span>,
      enableHiding: true,
    },
    {
      accessorKey: 'description',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.description')} onSort={options.onSort} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.original.description || '—'}</span>,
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
        const role = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-xs">
                <span className="sr-only">{t('actions.openMenu')}</span>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              {role.id ? (
                <DropdownMenuItem asChild>
                  <Link href={`/app/admin/roles/${role.id}`}>
                    <Pencil />
                    {t('actions.edit')}
                  </Link>
                </DropdownMenuItem>
              ) : null}
              {role.system ? null : (
                <DropdownMenuItem variant="destructive" onClick={() => options.onDelete?.(role)}>
                  <Trash2 />
                  {t('actions.delete')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
};
