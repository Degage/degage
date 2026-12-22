'use client';

import { useEffect, useMemo, useState } from 'react';

import type { District } from '@/domain/district.model';
import {
  INFOSESSION_COMMENTS_MAX_LENGTH,
  INFOSESSION_DEFAULT_DURATION_MINUTES,
  type Infosession,
  type InfosessionInput,
  InfosessionType,
  creatableInfosessionTypes,
} from '@/domain/infosession.model';
import { infosessionDateToLocalInput, infosessionLocalInputToDate } from '@/domain/infosession-time';
import type { Page } from '@/domain/page.model';
import { Button } from '@/app/components/ui/button';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { cn } from '@/app/lib/utils';

import { useInfosessionLabels } from '../lib/use-infosession-labels';
import { UserLookupField, type UserOption } from './user-lookup-field';

const NONE = 'none';

type FormValues = {
  type: InfosessionType;
  typeDescription: string;
  scheduledAt: string;
  durationMinutes: string;
  maxParticipants: string;
  districtId: string;
  host: UserOption | null;
  comments: string;
  isOnline: boolean;
  meetingUrl: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  countryCode: string;
  latitude: string;
  longitude: string;
};

const initialValues = (session: Infosession | null): FormValues => ({
  type: session?.type ?? InfosessionType.OWNER,
  typeDescription: session?.typeDescription ?? '',
  scheduledAt: session ? infosessionDateToLocalInput(session.scheduledAt) : '',
  durationMinutes: String(session?.durationMinutes ?? INFOSESSION_DEFAULT_DURATION_MINUTES),
  maxParticipants: session?.maxParticipants != null ? String(session.maxParticipants) : '',
  districtId: session?.district?.id ?? NONE,
  host: session?.host ? { id: session.host.id, name: session.host.name ?? session.host.id, email: '' } : null,
  comments: session?.comments ?? '',
  isOnline: session?.isOnline ?? false,
  meetingUrl: session?.meetingUrl ?? '',
  street: session?.street ?? '',
  houseNumber: session?.houseNumber ?? '',
  postalCode: session?.postalCode ?? '',
  city: session?.city ?? '',
  countryCode: session?.countryCode ?? 'BE',
  latitude: session?.latitude != null ? String(session.latitude) : '',
  longitude: session?.longitude != null ? String(session.longitude) : '',
});

const toNumberOrNull = (value: string): number | null => {
  const trimmed = value.trim().replace(',', '.');
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

type InfosessionFormProps = {
  session: Infosession | null;
  isAdmin: boolean;
  isSubmitting: boolean;
  fieldErrors: Record<string, string>;
  onSubmit: (input: InfosessionInput) => Promise<void>;
  onCancel: () => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-destructive mt-1 text-sm">{message}</p>;
}

export function InfosessionForm({ session, isAdmin, isSubmitting, fieldErrors, onSubmit, onCancel }: InfosessionFormProps) {
  const { t, typeLabel } = useInfosessionLabels();
  const [values, setValues] = useState<FormValues>(() => initialValues(session));
  const [districts, setDistricts] = useState<District[]>([]);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const typeLocked = (session?.enrolledCount ?? 0) > 0;

  useEffect(() => {
    setValues(initialValues(session));
  }, [session]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const response = await fetch('/api/districts?take=100&sortBy=name&sortOrder=asc');
      if (!response.ok) return;
      const page: Page<District> = await response.json();
      if (!cancelled) setDistricts(page.records);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const types = useMemo(() => {
    const allowed = creatableInfosessionTypes(isAdmin);
    return session && !allowed.includes(session.type) ? [session.type, ...allowed] : allowed;
  }, [isAdmin, session]);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setValues((prev) => ({ ...prev, [key]: value }));

  const errorFor = (field: string): string | undefined => {
    const code = localErrors[field] ?? fieldErrors[field];
    if (!code) return undefined;
    const known = ['address_required', 'type_description_required', 'required', 'invalid_date', 'invalid_url'];
    return known.includes(code) ? t(`form.errors.${code}`) : code;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const scheduledAt = infosessionLocalInputToDate(values.scheduledAt);
    if (!scheduledAt) {
      setLocalErrors({ scheduledAt: values.scheduledAt ? 'invalid_date' : 'required' });
      return;
    }
    setLocalErrors({});
    await onSubmit({
      type: values.type,
      typeDescription: values.type === InfosessionType.OTHER ? values.typeDescription : null,
      scheduledAt,
      durationMinutes: toNumberOrNull(values.durationMinutes) ?? INFOSESSION_DEFAULT_DURATION_MINUTES,
      maxParticipants: toNumberOrNull(values.maxParticipants) || null,
      comments: values.comments,
      hostId: isAdmin ? (values.host?.id ?? null) : null,
      districtId: values.districtId === NONE ? null : values.districtId,
      isOnline: values.isOnline,
      meetingUrl: values.isOnline ? values.meetingUrl : null,
      street: values.street,
      houseNumber: values.houseNumber,
      postalCode: values.postalCode,
      city: values.city,
      countryCode: values.countryCode.toUpperCase(),
      latitude: toNumberOrNull(values.latitude),
      longitude: toNumberOrNull(values.longitude),
    });
  };

  const sectionClass = 'space-y-4 rounded-xl border p-4 sm:p-6';

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">{t('form.sections.general')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="infosession-type">{t('fields.type')}</Label>
            <Select value={values.type} onValueChange={(value) => set('type', value as InfosessionType)} disabled={isSubmitting || typeLocked}>
              <SelectTrigger id="infosession-type" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {types.map((type) => (
                  <SelectItem key={type} value={type}>
                    {typeLabel({ type })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {typeLocked ? <p className="text-muted-foreground mt-1 text-xs">{t('form.help.typeLocked')}</p> : null}
            <FieldError message={errorFor('type')} />
          </div>
          {values.type === InfosessionType.OTHER ? (
            <div>
              <Label htmlFor="infosession-type-description">{t('fields.typeDescription')}</Label>
              <Input
                id="infosession-type-description"
                className="mt-1.5"
                value={values.typeDescription}
                maxLength={100}
                onChange={(event) => set('typeDescription', event.target.value)}
                disabled={isSubmitting}
              />
              <FieldError message={errorFor('typeDescription')} />
            </div>
          ) : null}
          <div>
            <Label htmlFor="infosession-scheduled-at">{t('fields.scheduledAt')}</Label>
            <Input
              id="infosession-scheduled-at"
              type="datetime-local"
              className="mt-1.5"
              value={values.scheduledAt}
              onChange={(event) => set('scheduledAt', event.target.value)}
              disabled={isSubmitting}
              required
            />
            <p className="text-muted-foreground mt-1 text-xs">{t('form.help.timeZone')}</p>
            <FieldError message={errorFor('scheduledAt')} />
          </div>
          <div>
            <Label htmlFor="infosession-duration">{t('fields.durationMinutes')}</Label>
            <Input
              id="infosession-duration"
              type="number"
              min={15}
              max={600}
              step={15}
              className="mt-1.5"
              value={values.durationMinutes}
              onChange={(event) => set('durationMinutes', event.target.value)}
              disabled={isSubmitting}
            />
            <FieldError message={errorFor('durationMinutes')} />
          </div>
          <div>
            <Label htmlFor="infosession-max">{t('fields.maxParticipants')}</Label>
            <Input
              id="infosession-max"
              type="number"
              min={1}
              className="mt-1.5"
              value={values.maxParticipants}
              placeholder={t('form.placeholders.unlimited')}
              onChange={(event) => set('maxParticipants', event.target.value)}
              disabled={isSubmitting}
            />
            <FieldError message={errorFor('maxParticipants')} />
          </div>
          <div>
            <Label htmlFor="infosession-district">{t('fields.district')}</Label>
            <Select value={values.districtId} onValueChange={(value) => set('districtId', value)} disabled={isSubmitting}>
              <SelectTrigger id="infosession-district" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t('form.none')}</SelectItem>
                {districts.map((district) => (
                  <SelectItem key={district.id!} value={district.id!}>
                    {district.name}
                  </SelectItem>
                ))}
                {session?.district && !districts.some((district) => district.id === session.district?.id) ? (
                  <SelectItem value={session.district.id}>{session.district.name}</SelectItem>
                ) : null}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground mt-1 text-xs">{t('form.help.district')}</p>
          </div>
          {isAdmin ? (
            <div>
              <Label>{t('fields.host')}</Label>
              <div className="mt-1.5">
                <UserLookupField value={values.host} onChange={(option) => set('host', option)} disabled={isSubmitting} />
              </div>
              <p className="text-muted-foreground mt-1 text-xs">{t('form.help.host')}</p>
            </div>
          ) : null}
        </div>
        <div>
          <Label htmlFor="infosession-comments">{t('fields.comments')}</Label>
          <Textarea
            id="infosession-comments"
            className="mt-1.5"
            rows={4}
            maxLength={INFOSESSION_COMMENTS_MAX_LENGTH}
            value={values.comments}
            onChange={(event) => set('comments', event.target.value)}
            disabled={isSubmitting}
          />
          <p className="text-muted-foreground mt-1 text-xs">{t('form.help.comments')}</p>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">{t('form.sections.place')}</h2>
        <label className="flex items-center gap-2 text-sm font-medium">
          <Checkbox checked={values.isOnline} onCheckedChange={(checked) => set('isOnline', checked === true)} disabled={isSubmitting} />
          {t('fields.isOnline')}
        </label>
        {values.isOnline ? (
          <div>
            <Label htmlFor="infosession-meeting-url">{t('fields.meetingUrl')}</Label>
            <Input
              id="infosession-meeting-url"
              type="url"
              className="mt-1.5"
              placeholder="https://meet.google.com/..."
              value={values.meetingUrl}
              onChange={(event) => set('meetingUrl', event.target.value)}
              disabled={isSubmitting}
            />
            <p className="text-muted-foreground mt-1 text-xs">{t('form.help.meetingUrl')}</p>
            <FieldError message={errorFor('meetingUrl')} />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-6">
            <div className="sm:col-span-4">
              <Label htmlFor="infosession-street">{t('fields.street')}</Label>
              <Input
                id="infosession-street"
                className="mt-1.5"
                value={values.street}
                onChange={(e) => set('street', e.target.value)}
                disabled={isSubmitting}
              />
              <FieldError message={errorFor('street')} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="infosession-house-number">{t('fields.houseNumber')}</Label>
              <Input
                id="infosession-house-number"
                className="mt-1.5"
                value={values.houseNumber}
                onChange={(e) => set('houseNumber', e.target.value)}
                disabled={isSubmitting}
              />
              <FieldError message={errorFor('houseNumber')} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="infosession-postal-code">{t('fields.postalCode')}</Label>
              <Input
                id="infosession-postal-code"
                className="mt-1.5"
                value={values.postalCode}
                onChange={(e) => set('postalCode', e.target.value)}
                disabled={isSubmitting}
              />
              <FieldError message={errorFor('postalCode')} />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="infosession-city">{t('fields.city')}</Label>
              <Input
                id="infosession-city"
                className="mt-1.5"
                value={values.city}
                onChange={(e) => set('city', e.target.value)}
                disabled={isSubmitting}
              />
              <FieldError message={errorFor('city')} />
            </div>
            <div className="sm:col-span-1">
              <Label htmlFor="infosession-country">{t('fields.countryCode')}</Label>
              <Input
                id="infosession-country"
                className="mt-1.5"
                maxLength={2}
                value={values.countryCode}
                onChange={(e) => set('countryCode', e.target.value)}
                disabled={isSubmitting}
              />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="infosession-latitude">{t('fields.latitude')}</Label>
              <Input
                id="infosession-latitude"
                inputMode="decimal"
                className="mt-1.5"
                value={values.latitude}
                onChange={(e) => set('latitude', e.target.value)}
                disabled={isSubmitting}
              />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="infosession-longitude">{t('fields.longitude')}</Label>
              <Input
                id="infosession-longitude"
                inputMode="decimal"
                className="mt-1.5"
                value={values.longitude}
                onChange={(e) => set('longitude', e.target.value)}
                disabled={isSubmitting}
              />
            </div>
            <p className={cn('text-muted-foreground text-xs sm:col-span-6')}>{t('form.help.address')}</p>
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('actions.saving') : session ? t('actions.save') : t('actions.create')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {t('actions.back')}
        </Button>
      </div>
    </form>
  );
}
