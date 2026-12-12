---
name: i18n
description: >-
  Internationalization with next-intl (en, nl, fr): message files, server and
  client translations, links in translated prose (InlineCopy), request locale in
  API routes, translatable database content, and adding a language. Use when
  adding or changing user-visible strings, messages/*.json, locale handling, or
  translated database entities.
---

# Internationalization (i18n)

This app uses `next-intl` for internationalization without URL-based locale routing.

## Configuration

- **Locale config**: `app/i18n/locales.ts` — defines UI and content locales
- **Request config**: `app/i18n/request.ts` — loads messages based on cookie
- **Proxy**: `proxy.ts` — detects locale from Accept-Language header
- **Messages**: `messages/{locale}.json` — translation files

## Supported Languages

- English (en) — default
- Dutch (nl)
- French (fr)

## Locale Storage

Locale preference is stored in:

1. **User profile** (database) for authenticated users
2. **Cookie** for anonymous users

The language switcher (`app/app/components/language-switcher.tsx`) updates both.

## Adding Translations

### UI Translations (Frontend)

Add keys to all message files in `messages/`:

```json
// messages/en.json
{
  "myFeature": {
    "title": "My Feature",
    "description": "Description here"
  }
}
```

### Using Translations

**Server Components:**

```typescript
import { getTranslations } from 'next-intl/server';

export default async function Page() {
  const t = await getTranslations('myFeature');
  return <h1>{t('title')}</h1>;
}
```

**Client Components:**

```typescript
'use client';
import { useTranslations } from 'next-intl';

export function MyComponent() {
  const t = useTranslations('myFeature');
  return <h1>{t('title')}</h1>;
}
```

**With interpolation:**

```typescript
// Message: "welcome": "Hello, {name}!"
t('welcome', { name: user.name });
```

### Links in translated prose

Use `InlineCopy` (`app/app/components/inline-copy.tsx`) for **sentence-level copy** on public and owner screens (landing, simulation, onboarding, dashboard, FAQ intro, auth/account). Admins and translators can embed links in the message string:

```json
"contactSupport": "Questions? Email [support](mailto:hello@example.com) or visit our [website](https://www.example.com)."
```

```tsx
<p>
  <InlineCopy>{t('contactSupport')}</InlineCopy>
</p>
```

Supported syntax: `[label](https://…)`, `[label](http://…)`, `[label](mailto:…)`. Interpolate with `t()` first, then pass the result to `InlineCopy`.

**Use `InlineCopy` for:** paragraphs, banners, field hints, info panels, card descriptions, help text.

**Do not use `InlineCopy` for:** buttons, links, `placeholder`, `aria-label`, `title`, `alt`, CSV/export labels, email subjects, or any other string-typed API. Nested `<a>` inside a button or link is invalid HTML.

For **known destinations owned by the app** (privacy policy, Degapp URL in code), prefer `t.rich` with a mapped tag so the `href` stays in code. `InlineCopy` is for ad-hoc URLs in the copy itself, including translation overrides.

FAQ article bodies are documentation markdown, not `InlineCopy`.

## API Request Context

API routes can access locale via `withContext` wrapper:

```typescript
import { withContext } from '@/api/with-context';
import { getRequestContentLocale } from '@/context/request-context';

export const GET = withContext(async () => {
  const contentLocale = getRequestContentLocale();
  // Use contentLocale for database queries
});
```

## Content Localization (Database)

For translatable database content, use the translation table pattern:

```prisma
model YourEntity {
    id           String                @id @default(uuid())
    code         String                @unique
    translations YourEntityTranslation[]
}

model YourEntityTranslation {
    id       String     @id @default(uuid())
    entityId String
    entity   YourEntity @relation(fields: [entityId], references: [id], onDelete: Cascade)
    locale   String
    name     String

    @@unique([entityId, locale])
}
```

Query with locale from context:

```typescript
import { getRequestContentLocale } from '@/context/request-context';
import { defaultContentLocale } from '@/i18n/locales';

const contentLocale = getRequestContentLocale();

const entities = await prisma.yourEntity.findMany({
  include: {
    translations: {
      where: { locale: { in: [contentLocale, defaultContentLocale] } },
    },
  },
});
```

## Adding a New Language

### UI Language Only

1. Add to `i18n/locales.ts`:
   ```typescript
   export const uiLocales = ['en', 'nl', 'fr', 'de'] as const;
   ```
2. Add display name:
   ```typescript
   export const localeDisplayNames = {
     // ...existing
     de: 'Deutsch',
   };
   ```
3. Create `messages/de.json` with all translations
4. Deploy

### Content Language

1. Add to `contentLocales` in `i18n/locales.ts`
2. Add translations to database (via seed or admin UI)

## Auth screen localization

Auth and account UI use `useTranslations('auth')` from next-intl. Strings live in the `auth` namespace in `messages/{en,nl,fr}.json` (camelCase keys, e.g. `signIn`, `forgotPasswordLink`).

When adding new auth strings, update all three message files and use them in `app/app/components/auth/` or `app/app/components/account/`.

## Key Files

| File                                       | Purpose                                            |
| ------------------------------------------ | -------------------------------------------------- |
| `app/i18n/locales.ts`                      | Locale definitions and helpers                     |
| `app/i18n/request.ts`                      | Server-side message loading                        |
| `proxy.ts`                                 | Locale detection from headers                      |
| `messages/*.json`                          | Translation files                                  |
| `app/app/components/inline-copy.tsx`       | Renders `[label](url)` links in public/owner prose |
| `app/context/request-context.ts`           | AsyncLocalStorage for API context                  |
| `app/api/with-context.ts`                  | API route wrapper                                  |
| `app/api/user/locale/route.ts`             | Locale update endpoint                             |
| `app/app/components/language-switcher.tsx` | Language switcher UI                               |
| `app/app/components/auth/`                 | Auth screens (`useTranslations('auth')`)           |
