'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';

import { useInfosessionLabels } from '../lib/use-infosession-labels';

export type UserOption = { id: string; name: string; email: string };

type UserLookupFieldProps = {
  value: UserOption | null;
  onChange: (option: UserOption | null) => void;
  disabled?: boolean;
  autoFocus?: boolean;
};

// Searches members through the infosession lookup: hosts need an exact email or a name prefix.
export function UserLookupField({ value, onChange, disabled, autoFocus }: UserLookupFieldProps) {
  const { t } = useInfosessionLabels();
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<UserOption[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setOptions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/infosessions/users?${new URLSearchParams({ query: trimmed }).toString()}`);
        const data: UserOption[] = response.ok ? await response.json() : [];
        if (!cancelled) setOptions(data);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
        <span>
          <span className="font-medium">{value.name}</span>
          {value.email ? <span className="text-muted-foreground ml-2">{value.email}</span> : null}
        </span>
        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onChange(null)} disabled={disabled} aria-label={t('actions.clear')}>
          <X />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('userLookup.placeholder')}
        disabled={disabled}
        autoFocus={autoFocus}
      />
      {query.trim().length >= 3 ? (
        <ul className="divide-y rounded-md border text-sm">
          {searching && options.length === 0 ? <li className="text-muted-foreground px-3 py-2">{t('userLookup.searching')}</li> : null}
          {!searching && options.length === 0 ? <li className="text-muted-foreground px-3 py-2">{t('userLookup.noResults')}</li> : null}
          {options.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                className="hover:bg-accent w-full px-3 py-2 text-left"
                onClick={() => {
                  onChange(option);
                  setQuery('');
                }}
              >
                <span className="font-medium">{option.name}</span>
                <span className="text-muted-foreground ml-2">{option.email}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-xs">{t('userLookup.hint')}</p>
      )}
    </div>
  );
}
