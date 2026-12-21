'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { RowSelectionState, VisibilityState, getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';

import { InfosessionWhen } from '@/domain/infosession.filter';
import { type Infosession, InfosessionStatus, InfosessionType } from '@/domain/infosession.model';
import { Page } from '@/domain/page.model';
import { useAdminListUrlSync } from '@/app/admin/admin-list-url-sync';
import { BulkActionsButton } from '@/app/components/bulk-actions-button';
import { BulkDeleteDialog, type BulkDeleteItem } from '@/app/components/bulk-delete-dialog';
import { DeleteConfirmationDialog } from '@/app/components/delete-confirmation-dialog';
import { Button } from '@/app/components/ui/button';
import {
  AdminTablePage,
  DataTable,
  DataTableFacetedFilter,
  DataTablePagination,
  DataTableSearchableMultiselect,
  DataTableToolbar,
  type FacetedFilterOption,
  type SearchableOption,
} from '@/app/components/ui/data-table';
import { DropdownMenuItem } from '@/app/components/ui/dropdown-menu';
import { Skeleton } from '@/app/components/ui/skeleton';
import { useInfosessionLabels } from '@/app/infosessions/lib/use-infosession-labels';
import { apiDelete } from '@/app/lib/api-client';

import { createColumns } from './columns';
import { PostImportDialog } from './components/post-import-dialog';

const DEFAULT_PAGE_SIZE = 20;
const NEEDS_ATTENDANCE = 'needsAttendance';

const SORT_COLUMN_MAP: Record<string, string> = {
  scheduledAt: 'scheduledAt',
  type: 'type',
  createdAt: 'createdAt',
};

interface InfosessionsState {
  data: Infosession[];
  total: number;
  isLoading: boolean;
  error: string | null;
}

export default function AdminInfosessionsPage() {
  const t = useTranslations('admin.infosessions');
  const tCommon = useTranslations('admin.common');
  const { typeLabel, statusLabel, dateTime } = useInfosessionLabels();
  const [state, setState] = useState<InfosessionsState>({ data: [], total: 0, isLoading: true, error: null });

  const { queryInput, setQueryInput, debouncedQuery, pageIndex, pageSize, sorting, csv, setPageIndex, setPageSize, setSort, setCsvParam } =
    useAdminListUrlSync({
      defaultPageSize: DEFAULT_PAGE_SIZE,
      defaultSort: { id: 'scheduledAt', desc: true },
      validSortIds: Object.keys(SORT_COLUMN_MAP),
      csvParamNames: ['when', 'types', 'statuses', 'districtIds'],
    });

  const [districtOptions, setDistrictOptions] = useState<SearchableOption[]>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({ pcId: false, createdAt: false });
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [sessionToDelete, setSessionToDelete] = useState<Infosession | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [postImportOpen, setPostImportOpen] = useState(false);

  const districtIds = csv.districtIds;
  useEffect(() => {
    let cancelled = false;
    if (districtIds.length === 0) {
      setDistrictOptions([]);
      return;
    }
    void (async () => {
      const resolved = await Promise.all(
        districtIds.map(async (id) => {
          const response = await fetch(`/api/districts/${encodeURIComponent(id)}`);
          if (!response.ok) return { id, name: id };
          const district = await response.json();
          return { id: district.id, name: district.name };
        }),
      );
      if (!cancelled) setDistrictOptions(resolved);
    })();
    return () => {
      cancelled = true;
    };
  }, [districtIds]);

  const whenOptions: FacetedFilterOption[] = useMemo(
    () => [
      { value: InfosessionWhen.UPCOMING, label: t('filters.whenOptions.upcoming') },
      { value: InfosessionWhen.PAST, label: t('filters.whenOptions.past') },
      { value: NEEDS_ATTENDANCE, label: t('filters.whenOptions.needsAttendance') },
    ],
    [t],
  );
  const typeOptions: FacetedFilterOption[] = useMemo(
    () => Object.values(InfosessionType).map((type) => ({ value: type, label: typeLabel({ type }) })),
    [typeLabel],
  );
  const statusOptions: FacetedFilterOption[] = useMemo(
    () => Object.values(InfosessionStatus).map((status) => ({ value: status, label: statusLabel(status) })),
    [statusLabel],
  );

  // The API filters on one value per field: the last picked option wins.
  const singleValue = useCallback((name: string) => (values: string[]) => setCsvParam(name, values.slice(-1)), [setCsvParam]);

  const handleDeleteRequest = useCallback((session: Infosession) => setSessionToDelete(session), []);

  const columns = useMemo(
    () =>
      createColumns({
        onSort: (columnId, desc) => setSort(columnId, desc),
        onDelete: handleDeleteRequest,
        t: (key, values) => t(key, values),
        typeLabel,
        dateTime,
      }),
    [setSort, handleDeleteRequest, t, typeLabel, dateTime],
  );

  const columnLabels = useMemo(
    () => ({
      type: t('columns.type'),
      status: t('columns.status'),
      district: t('columns.district'),
      host: t('columns.host'),
      enrolledCount: t('columns.registrations'),
      place: t('columns.place'),
      pcId: t('columns.pcId'),
      createdAt: t('columns.created'),
    }),
    [t],
  );

  const buildApiParams = useCallback(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('query', debouncedQuery);
    const when = csv.when[0];
    if (when === NEEDS_ATTENDANCE) {
      params.set('needsAttendance', 'true');
    } else if (when) {
      params.set('when', when);
    }
    if (csv.types[0]) params.set('type', csv.types[0]);
    if (csv.statuses[0]) params.set('status', csv.statuses[0]);
    if (csv.districtIds[0]) params.set('districtId', csv.districtIds[0]);
    if (sorting.length > 0) {
      const sortColumn = SORT_COLUMN_MAP[sorting[0].id];
      if (sortColumn) {
        params.set('sortBy', sortColumn);
        params.set('sortOrder', sorting[0].desc ? 'desc' : 'asc');
      }
    }
    return params;
  }, [debouncedQuery, csv, sorting]);

  const fetchSessions = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const params = buildApiParams();
      params.set('skip', String(pageIndex * pageSize));
      params.set('take', String(pageSize));
      const response = await fetch(`/api/infosessions?${params.toString()}`);
      if (!response.ok) {
        if (response.status === 401) throw new Error('Authentication required');
        if (response.status === 403) throw new Error('Access denied');
        throw new Error(t('loadError'));
      }
      const result: Page<Infosession> = await response.json();
      setState({ data: result.records, total: result.total, isLoading: false, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, isLoading: false, error: error instanceof Error ? error.message : t('loadError') }));
    }
  }, [buildApiParams, pageIndex, pageSize, t]);

  useEffect(() => {
    void fetchSessions();
  }, [fetchSessions]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!sessionToDelete?.id) return;
    const response = await apiDelete(`/api/infosessions/${sessionToDelete.id}`);
    if (response.ok) {
      toast.success(t('delete.success'));
      setSessionToDelete(null);
      void fetchSessions();
    } else if (response.status === 409) {
      toast.error(t('delete.conflict'));
    } else {
      toast.error(t('delete.error'));
    }
  }, [sessionToDelete, fetchSessions, t]);

  const selectedSessions: BulkDeleteItem[] = useMemo(
    () =>
      Object.keys(rowSelection)
        .map((index) => state.data[parseInt(index)])
        .filter(Boolean)
        .map((item) => ({ id: item.id!, label: `${dateTime(item.scheduledAt)} · ${typeLabel(item)}` })),
    [rowSelection, state.data, dateTime, typeLabel],
  );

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
    state: { sorting, columnVisibility, rowSelection },
  });

  if (state.error) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-destructive font-medium">{state.error}</p>
          <button onClick={() => void fetchSessions()} className="text-muted-foreground mt-2 text-sm underline hover:no-underline">
            {t('tryAgain')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <AdminTablePage
        toolbar={
          <DataTableToolbar
            table={table}
            searchValue={queryInput}
            onSearchChange={setQueryInput}
            searchPlaceholder={t('searchPlaceholder')}
            leadingSlot={
              <Button variant="outline" size="sm" asChild>
                <Link href="/app/admin/infosessions/new">
                  <Plus className="mr-1.5 size-4" />
                  {tCommon('actions.new')}
                </Link>
              </Button>
            }
            filterSlot={
              <>
                <BulkActionsButton count={selectedSessions.length} label={t('bulkActions.label')}>
                  <DropdownMenuItem variant="destructive" onClick={() => setBulkDeleteOpen(true)}>
                    <Trash2 />
                    {t('bulkActions.delete')}
                  </DropdownMenuItem>
                </BulkActionsButton>
                <DataTableFacetedFilter
                  title={t('filters.when')}
                  options={whenOptions}
                  selectedValues={csv.when}
                  onSelectedChange={singleValue('when')}
                />
                <DataTableFacetedFilter
                  title={t('filters.type')}
                  options={typeOptions}
                  selectedValues={csv.types}
                  onSelectedChange={singleValue('types')}
                />
                <DataTableFacetedFilter
                  title={t('filters.status')}
                  options={statusOptions}
                  selectedValues={csv.statuses}
                  onSelectedChange={singleValue('statuses')}
                />
                <DataTableSearchableMultiselect
                  title={t('filters.district')}
                  apiPath="districts"
                  selectedValues={districtIds}
                  selectedOptions={districtOptions}
                  onSelectedChange={(values, options) => {
                    setCsvParam('districtIds', values.slice(-1));
                    setDistrictOptions(options.slice(-1));
                  }}
                  placeholder={t('filters.districtPlaceholder')}
                />
              </>
            }
            exportEndpoint="/api/infosessions/export"
            buildExportParams={buildApiParams}
            moreMenuExtra={
              <DropdownMenuItem onClick={() => setPostImportOpen(true)}>
                <Upload />
                {t('actions.finishImport')}
              </DropdownMenuItem>
            }
            columnLabels={columnLabels}
          />
        }
        tableArea={
          state.isLoading ? (
            <div className="divide-y">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4 px-4 py-3">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-40" />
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

      <DeleteConfirmationDialog
        open={sessionToDelete !== null}
        onOpenChange={(open) => !open && setSessionToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={t('delete.title')}
        description={t('delete.description', { name: sessionToDelete ? dateTime(sessionToDelete.scheduledAt) : '' })}
        confirmLabel={t('delete.confirm')}
        cancelLabel={t('delete.cancel')}
      />

      <BulkDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        items={selectedSessions}
        deleteItem={(id) => apiDelete(`/api/infosessions/${id}`)}
        onComplete={() => {
          setRowSelection({});
          void fetchSessions();
        }}
        labels={{
          title: t('bulkDelete.title'),
          description: t('bulkDelete.description', { count: selectedSessions.length }),
          columnName: t('bulkDelete.columnName'),
          columnStatus: t('bulkDelete.columnStatus'),
          confirm: t('bulkDelete.confirm'),
          cancel: t('bulkDelete.cancel'),
          close: t('bulkDelete.close'),
          statusPending: t('bulkDelete.statusPending'),
          statusDeleting: t('bulkDelete.statusDeleting'),
          statusSuccess: t('bulkDelete.statusSuccess'),
          statusError: t('bulkDelete.statusError'),
          statusConflict: t('bulkDelete.statusConflict'),
        }}
      />

      <PostImportDialog open={postImportOpen} onOpenChange={setPostImportOpen} />
    </>
  );
}
