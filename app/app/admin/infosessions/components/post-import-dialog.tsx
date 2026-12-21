'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import type { InfosessionPostImportReport } from '@/actions/infosession/post-import';
import { Button } from '@/app/components/ui/button';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { apiPost } from '@/app/lib/api-client';

type PostImportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Dry run first, then the real run: links car onboardings and mails enrollees (and, when ticked, hosts).
export function PostImportDialog({ open, onOpenChange }: PostImportDialogProps) {
  const t = useTranslations('infosessions.postImport');
  const [report, setReport] = useState<InfosessionPostImportReport | null>(null);
  const [includeHostNotices, setIncludeHostNotices] = useState(true);
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (dryRun: boolean) => {
      setBusy(true);
      try {
        const params = new URLSearchParams({ dryRun: String(dryRun), includeHostNotices: String(includeHostNotices) });
        const response = await apiPost(`/api/infosessions/post-import?${params.toString()}`);
        if (!response.ok) {
          toast.error(t('error'));
          return;
        }
        setReport(await response.json());
        if (!dryRun) toast.success(t('done'));
      } finally {
        setBusy(false);
      }
    },
    [includeHostNotices, t],
  );

  useEffect(() => {
    if (!open) return;
    setReport(null);
    void run(true);
    // Only re-check when the dialog opens, not on every checkbox change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>
        {report ? (
          <div className="space-y-2 text-sm">
            <p className="font-medium">{report.dryRun ? t('dryRunReport') : t('runReport')}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t('onboardings', report.onboardings)}</li>
              <li>{t('enrolleeNotices', report.enrolleeNotices)}</li>
              <li>{t('hostNotices', report.hostNotices)}</li>
            </ul>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">{t('loading')}</p>
        )}
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={includeHostNotices} onCheckedChange={(checked) => setIncludeHostNotices(checked === true)} />
          {t('includeHostNotices')}
        </label>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => void run(true)} disabled={busy}>
            {t('dryRun')}
          </Button>
          <Button size="sm" onClick={() => void run(false)} disabled={busy || !report?.dryRun}>
            {t('confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
