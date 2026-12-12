'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { RowSelectionState, VisibilityState, getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { Ban, UserCheck } from 'lucide-react';

import { Role } from '@/domain/role.model';
import { User } from '@/domain/user.model';
import { Page } from '@/domain/page.model';
import { ALL_USER_STATUSES, UserStatus } from '@/domain/user.filter';
import { useAdminListUrlSync } from '@/app/admin/admin-list-url-sync';
import { useIsMobile } from '@/app/hooks/use-mobile';
import { Skeleton } from '@/app/components/ui/skeleton';
import {
  AdminTablePage,
  DataTable,
  DataTableFacetedFilter,
  DataTablePagination,
  DataTableToolbar,
  FacetedFilterOption,
} from '@/app/components/ui/data-table';
import { createColumns } from './columns';

const DEFAULT_PAGE_SIZE = 20;

interface UsersState {
  data: User[];
  total: number;
  isLoading: boolean;
  error: string | null;
}

const SORT_COLUMN_MAP: Record<string, string> = {
  name: 'name',
  email: 'email',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
};

export default function UsersPage() {
  const t = useTranslations('admin.users');
  const tShared = useTranslations('common');
  const isMobile = useIsMobile();
  const [state, setState] = useState<UsersState>({
    data: [],
    total: 0,
    isLoading: true,
    error: null,
  });

  const { queryInput, setQueryInput, debouncedQuery, pageIndex, pageSize, sorting, csv, setPageIndex, setPageSize, setSort, setCsvParam } =
    useAdminListUrlSync({
      defaultPageSize: DEFAULT_PAGE_SIZE,
      defaultSort: { id: 'updatedAt', desc: true },
      validSortIds: Object.keys(SORT_COLUMN_MAP),
      csvParamNames: ['statuses', 'roles'],
    });

  const statuses = csv.statuses;
  const roles = csv.roles;

  const [roleChoices, setRoleChoices] = useState<Role[]>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    updatedAt: false,
  });
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  useEffect(() => {
    if (isMobile) {
      setColumnVisibility((prev) => ({
        ...prev,
        locale: false,
        emailVerified: false,
        createdAt: false,
        updatedAt: false,
      }));
    }
  }, [isMobile]);

  const handleStatusChange = (values: string[]) => setCsvParam('statuses', values);
  const handleRoleChange = (values: string[]) => setCsvParam('roles', values);

  const handleSort = useCallback(
    (columnId: string, desc: boolean) => {
      setSort(columnId, desc);
    },
    [setSort],
  );

  const columns = useMemo(() => createColumns({ onSort: handleSort, t, tShared }), [handleSort, t, tShared]);

  const statusOptions: FacetedFilterOption[] = useMemo(
    () =>
      ALL_USER_STATUSES.map((status) => ({
        value: status,
        label: status === UserStatus.ACTIVE ? t('statusActive') : t('statusBanned'),
        icon: status === UserStatus.ACTIVE ? UserCheck : Ban,
      })),
    [t],
  );

  useEffect(() => {
    let cancelled = false;
    const loadRoles = async () => {
      const response = await fetch('/api/roles?take=100&sortBy=name&sortOrder=asc');
      if (!response.ok) return;
      const page = (await response.json()) as Page<Role>;
      if (!cancelled) setRoleChoices(page.records);
    };
    void loadRoles();
    return () => {
      cancelled = true;
    };
  }, []);

  const roleOptions: FacetedFilterOption[] = useMemo(
    () => roleChoices.flatMap((role) => (role.id ? [{ value: role.id, label: role.name }] : [])),
    [roleChoices],
  );

  const columnLabels = useMemo(
    () => ({
      name: t('columns.name'),
      email: t('columns.email'),
      role: t('columns.superAdmin'),
      roles: t('columns.roles'),
      locale: t('columns.language'),
      emailVerified: t('columns.verified'),
      banned: t('columns.status'),
      createdAt: t('columns.created'),
      updatedAt: t('columns.updated'),
    }),
    [t],
  );

  const fetchUsers = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const params = new URLSearchParams();
      if (debouncedQuery) params.set('query', debouncedQuery);
      if (statuses.length > 0) params.set('statuses', statuses.join(','));
      if (roles.length > 0) params.set('roles', roles.join(','));
      params.set('skip', String(pageIndex * pageSize));
      params.set('take', String(pageSize));

      if (sorting.length > 0) {
        const sortColumn = SORT_COLUMN_MAP[sorting[0].id];
        if (sortColumn) {
          params.set('sortBy', sortColumn);
          params.set('sortOrder', sorting[0].desc ? 'desc' : 'asc');
        }
      }

      const response = await fetch(`/api/users?${params.toString()}`);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication required');
        }
        if (response.status === 403) {
          throw new Error('Access denied');
        }
        throw new Error('Failed to fetch users');
      }

      const result: Page<User> = await response.json();
      setState({
        data: result.records,
        total: result.total,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      }));
    }
  }, [debouncedQuery, statuses, roles, pageIndex, pageSize, sorting]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const pageCount = Math.ceil(state.total / pageSize);

  const table = useReactTable({
    data: state.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: () => {},
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    manualPagination: true,
    manualSorting: true,
    pageCount,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
    },
  });

  if (state.error) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-destructive font-medium">{state.error}</p>
          <button onClick={fetchUsers} className="text-muted-foreground mt-2 text-sm underline hover:no-underline">
            {t('tryAgain')}
          </button>
        </div>
      </div>
    );
  }

  const filterSlot = (
    <>
      <DataTableFacetedFilter
        title={t('filters.status')}
        options={statusOptions}
        selectedValues={statuses}
        onSelectedChange={handleStatusChange}
      />
      <DataTableFacetedFilter title={t('filters.role')} options={roleOptions} selectedValues={roles} onSelectedChange={handleRoleChange} />
    </>
  );

  return (
    <AdminTablePage
      toolbar={
        <DataTableToolbar
          table={table}
          searchValue={queryInput}
          onSearchChange={setQueryInput}
          searchPlaceholder={t('searchPlaceholder')}
          filterSlot={filterSlot}
          columnLabels={columnLabels}
        />
      }
      tableArea={
        state.isLoading ? (
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        ) : (
          <DataTable table={table} columns={columns} />
        )
      }
      pagination={
        <DataTablePagination
          pageIndex={pageIndex}
          pageSize={pageSize}
          pageCount={pageCount}
          totalItems={state.total}
          selectedCount={Object.keys(rowSelection).length}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
        />
      }
    />
  );
}
