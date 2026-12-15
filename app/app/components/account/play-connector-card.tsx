'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { PlayConnectorLinkForm } from '@/app/components/account/play-connector-link-form';
import { InlineCopy } from '@/app/components/inline-copy';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { apiDelete } from '@/app/lib/api-client';
import type { PlayConnectorStatus } from '@/domain/play-connector.model';

export function PlayConnectorCard({
  connectPath = '/api/play-connector',
  onStatusChange,
  allowDisconnect = true,
  returnPath = null,
}: {
  connectPath?: string;
  onStatusChange?: (status: PlayConnectorStatus) => void;
  allowDisconnect?: boolean;
  returnPath?: string | null;
}) {
  const t = useTranslations('playConnector');
  const [status, setStatus] = useState<PlayConnectorStatus | null>(null);
  const [loading, setLoading] = useState<'load' | 'disconnect' | null>('load');

  const loadStatus = useCallback(async () => {
    setLoading((current) => current ?? 'load');
    try {
      const response = await fetch('/api/play-connector');
      if (!response.ok) {
        throw new Error('load failed');
      }
      const data = (await response.json()) as PlayConnectorStatus;
      setStatus(data);
    } catch {
      toast.error(t('loadFailed'));
    } finally {
      setLoading(null);
    }
  }, [t]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleLinked = (data: PlayConnectorStatus) => {
    setStatus(data);
    onStatusChange?.(data);
  };

  const handleDisconnect = async () => {
    setLoading('disconnect');
    try {
      const response = await apiDelete('/api/play-connector');
      const data = (await response.json()) as PlayConnectorStatus;
      if (!response.ok) {
        throw new Error('disconnect failed');
      }
      setStatus(data);
      onStatusChange?.(data);
      toast.success(t('disconnectSuccess'));
    } catch {
      toast.error(t('disconnectFailed'));
    } finally {
      setLoading(null);
    }
  };

  if (loading === 'load' && status === null) {
    return (
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted h-24 animate-pulse rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  const showForm = status?.status === 'missing' || status?.status === 'failing';
  const disconnectButton = allowDisconnect ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={loading === 'disconnect'}
      onClick={() => void handleDisconnect()}
      className="rounded-full"
    >
      {loading === 'disconnect' ? <Loader2 className="size-4 animate-spin" /> : t('disconnect')}
    </Button>
  ) : null;

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>
          <InlineCopy>{t('description')}</InlineCopy>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-foreground rounded-lg border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm" role="note">
          <div className="flex gap-3">
            <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
            <div>
              <p className="font-medium">{t('credentialsNoticeTitle')}</p>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                <InlineCopy>{t('credentialsNoticeBody')}</InlineCopy>
              </p>
            </div>
          </div>
        </div>

        {status?.status === 'success' ? (
          <div className="space-y-3">
            <p className="text-sm">{t('connectedAs', { email: status.email ?? '' })}</p>
            {status.sessionExpiresAt ? (
              <p className="text-muted-foreground text-sm">
                {t('sessionValidUntil', {
                  date: new Date(status.sessionExpiresAt).toLocaleString(),
                })}
              </p>
            ) : null}
            {disconnectButton}
          </div>
        ) : null}

        {status?.status === 'failing' ? (
          <div className="space-y-3">
            <div className="border-destructive/30 bg-destructive/5 rounded-lg border px-4 py-3">
              <p className="font-medium">{t('failingTitle')}</p>
              <p className="text-muted-foreground mt-1 text-sm">
                <InlineCopy>{t('failingDescription')}</InlineCopy>
              </p>
            </div>
            {disconnectButton}
          </div>
        ) : null}

        {showForm ? (
          <PlayConnectorLinkForm connectPath={connectPath} initialEmail={status?.email} returnPath={returnPath} onLinked={handleLinked} />
        ) : null}
      </CardContent>
    </Card>
  );
}
