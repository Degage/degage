'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { apiPut } from '@/app/lib/api-client';
import { authClient } from '@/app/lib/auth';
import { playConnectorReturnPath } from '@/app/lib/play-connector-return-path';
import { playConnectorActionErrorCodes } from '@/domain/play-connector.errors';
import type { PlayConnectorStatus } from '@/domain/play-connector.model';

export function PlayConnectorLinkForm({
  connectPath = '/api/play-connector',
  initialEmail = null,
  returnPath = null,
  onLinked,
  submitClassName = 'rounded-full',
  submitSize = 'sm',
}: {
  connectPath?: string;
  initialEmail?: string | null;
  returnPath?: string | null;
  onLinked?: (status: PlayConnectorStatus) => void;
  submitClassName?: string;
  submitSize?: 'sm' | 'default' | 'lg';
}) {
  const t = useTranslations('playConnector');
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [email, setEmail] = useState(initialEmail ?? '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session?.user?.email && !email) {
      setEmail(session.user.email);
    }
  }, [session?.user?.email, email]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await apiPut(connectPath, { email, password });
      const data = (await response.json()) as PlayConnectorStatus & { code?: string };
      if (!response.ok) {
        if (data.code === playConnectorActionErrorCodes.playEmailAlreadyLinked) toast.error(t('emailAlreadyLinked'));
        else if (data.code === playConnectorActionErrorCodes.pcIdMismatch) toast.error(t('playAccountMismatch'));
        else toast.error(t('connectFailed'));
        return;
      }
      setPassword('');
      onLinked?.(data);
      toast.success(t('connectSuccess'));
      const safeReturn = playConnectorReturnPath(returnPath);
      if (safeReturn) {
        router.push(safeReturn);
      }
    } catch {
      toast.error(t('connectFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} autoComplete="off" className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="play-connector-email">{t('email')}</Label>
        <Input
          id="play-connector-email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t('emailPlaceholder')}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="play-connector-password">{t('password')}</Label>
        <Input
          id="play-connector-password"
          type="password"
          autoComplete="off"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <Button type="submit" size={submitSize} disabled={submitting} className={submitClassName}>
        {submitting ? <Loader2 className="size-4 animate-spin" /> : t('connect')}
      </Button>
    </form>
  );
}
