'use client';

import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

import { type Infosession, formatInfosessionAddress } from '@/domain/infosession.model';
import { formatDateOrDash } from '@/domain/utils';
import { Button } from '@/app/components/ui/button';
import { Checkbox } from '@/app/components/ui/checkbox';
import { DataTableColumnHeader } from '@/app/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';
import { InfosessionStatusBadge } from '@/app/infosessions/components/infosession-staff-list';

interface ColumnOptions {
  onSort?: (columnId: string, desc: boolean) => void;
  onDelete?: (session: Infosession) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
  typeLabel: (session: Pick<Infosession, 'type' | 'typeDescription'>) => string;
  dateTime: (value: Date | string) => string;
}

export const createColumns = (options: ColumnOptions): ColumnDef<Infosession>[] => {
  const { t, typeLabel, dateTime } = options;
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
      accessorKey: 'scheduledAt',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.scheduledAt')} onSort={options.onSort} />,
      cell: ({ row }) => (
        <Link href={`/app/admin/infosessions/${row.original.id}`} className="font-medium whitespace-nowrap hover:underline">
          {dateTime(row.original.scheduledAt)}
        </Link>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'type',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.type')} onSort={options.onSort} />,
      cell: ({ row }) => <span className="text-sm">{typeLabel(row.original)}</span>,
      enableHiding: true,
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.status')} />,
      cell: ({ row }) => <InfosessionStatusBadge session={row.original} />,
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'district',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.district')} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.original.district?.name ?? '—'}</span>,
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'host',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.host')} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.original.host?.name ?? '—'}</span>,
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'enrolledCount',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.registrations')} />,
      cell: ({ row }) => {
        const { enrolledCount, maxParticipants } = row.original;
        return (
          <span className="text-sm tabular-nums">{maxParticipants == null ? enrolledCount : `${enrolledCount} / ${maxParticipants}`}</span>
        );
      },
      enableHiding: true,
      enableSorting: false,
    },
    {
      id: 'place',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.place')} />,
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {row.original.isOnline ? t('columns.online') : (formatInfosessionAddress(row.original) ?? '—')}
        </span>
      ),
      enableHiding: true,
      enableSorting: false,
    },
    {
      accessorKey: 'pcId',
      header: ({ column }) => <DataTableColumnHeader column={column} title={t('columns.pcId')} />,
      cell: ({ row }) => <span className="text-muted-foreground text-sm tabular-nums">{row.original.pcId ?? '—'}</span>,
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
      id: 'actions',
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => {
        const session = row.original;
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
                <Link href={`/app/admin/infosessions/${session.id}`}>
                  <Pencil />
                  {t('actions.edit')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => options.onDelete?.(session)}>
                <Trash2 />
                {t('actions.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
};
